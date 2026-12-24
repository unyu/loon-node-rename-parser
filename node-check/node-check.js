// NodeCheck - 直接问 Google,检测策略组里每个节点能不能用 Gemini
// 原理:对每个节点发一次 https://gemini.google.com/ 请求,Google 按出口 IP 做地区校验。
// 返回 200 且拿到 Gemini 页面 = 这个出口 IP 能用;陷入重定向死循环 = 被地区校验拦住;
// 请求本身失败(超时、DNS 等)= 节点不通。比查 IP 是不是机房 IP 更直接,因为问的就是 Google 自己。
// 检测完:如果当前选中的节点不可用,自动把策略组切换到第一个可用节点;当前节点可用就不动。
// 用法:装成 Loon 插件后,手动点一下就跑一遍,也可以每天定时跑一次。
// 手动跑:每次都发通知告诉你结果;定时跑:只在切换了节点、或一个可用节点都没有、或检测失败时通知,平时不打扰。
// 节点名单不用写死,运行时直接读策略组的成员,订阅更新了也不用改脚本。

(function () {
  var REQUEST_TIMEOUT = 10000; // 单个节点最多等 10 秒
  var GAP_MS = 500; // 两次请求之间隔 500ms
  var MAX_ELAPSE_MS = 240000; // 整轮最多跑 4 分钟,超时就按已有结果汇报
  var SKIP_NAMES = { DIRECT: 1, REJECT: 1, PROXY: 1, FINAL: 1 };
  var GEMINI_URL = 'https://gemini.google.com/';

  // $argument 是字符串:"策略组名" 或 "策略组名|auto"(定时跑)。
  // 兼容对象形式 {group, cron},定时跑的入口会在 $argument 里带上 cron。
  var arg = {};
  if (typeof $argument === 'string' && $argument) {
    var parts = $argument.split('|');
    arg.group = parts[0];
    arg.cron = parts[1] === 'auto' ? 'auto' : undefined;
  } else if (typeof $argument === 'object' && $argument) {
    arg = $argument;
  }
  var group = arg.group || '美国手动策略';
  var isAuto = !!arg.cron;
  var startedAt = Date.now();
  var stoppedEarly = false;

  function log(msg) {
    console.log('[NodeCheck] ' + msg);
  }

  function finish(results, note) {
    var total = results.length;
    var candidates = results.filter(function (r) { return r.ok; });
    var blocked = results.filter(function (r) { return !r.ok && r.blocked; });
    var failed = results.filter(function (r) { return !r.ok && !r.blocked; });

    // 当前选中节点是否可用;不可用且有候选时,自动切到第一个可用节点
    var current = '';
    try { current = $config.getSelectedPolicy(group) || ''; } catch (e) {}
    var currentUsable = candidates.some(function (r) { return r.node === current; });
    var switchedTo = null;
    var switchFailed = false;
    if (!note && candidates.length > 0 && !currentUsable) {
      var target = candidates[0].node;
      try {
        if ($config.setSelectPolicy(group, target)) {
          switchedTo = target;
        } else {
          switchFailed = true;
        }
      } catch (e) {
        switchFailed = true;
      }
    }

    var lines = results.map(function (r) {
      if (r.ok) return r.node + ' | 可用 (HTTP 200)';
      if (r.blocked) return r.node + ' | 被地区校验拦住' + (r.status ? ' (HTTP ' + r.status + ')' : ' (重定向过多)');
      return r.node + ' | 节点不通: ' + (r.error || '未知错误');
    });
    log('策略组 ' + group + ' 共 ' + total + ' 个节点' + (stoppedEarly ? '(未跑完)' : '') +
      ',可用 ' + candidates.length + ',被拦 ' + blocked.length + ',不通 ' + failed.length +
      ',当前选中 ' + (current || '未知') + (currentUsable ? '(可用)' : '(不可用)'));
    if (switchedTo) log('已切换到 ' + switchedTo);
    if (switchFailed) log('切换失败,请手动切换');
    lines.forEach(function (l) { log(l); });

    try {
      $persistentStore.write(JSON.stringify({
        time: new Date().toISOString(),
        group: group,
        total: total,
        candidates: candidates.map(function (r) { return r.node; }),
        blocked: blocked.length,
        failed: failed.length,
        current: current,
        switchedTo: switchedTo
      }), 'node-check-last');
    } catch (e) { /* 存不下来不影响汇报 */ }

    var title = 'Gemini 节点检测';
    var subtitle = group + ':可用 ' + candidates.length + '/' + total +
      (switchedTo ? ',已切换' : '') + (stoppedEarly ? '(未跑完)' : '');
    var switchLine = switchedTo ? '已自动切换到 ' + switchedTo + '。\n' :
      (switchFailed ? '切换失败,请手动切换到可用节点。\n' : '');
    if (isAuto) {
      // 定时跑:平时不打扰,只在切换了节点、或一个可用节点都没有、或检测失败时通知
      if (note) {
        $notification.post(title, subtitle, note);
      } else if (switchedTo) {
        $notification.post(title, subtitle, switchLine + '可用节点:\n' + candidates.slice(0, 6).map(function (r) {
          return r.node;
        }).join('\n') + (candidates.length > 6 ? '\n…' : ''));
      } else if (candidates.length === 0) {
        $notification.post(title, subtitle, '一个可用节点都没有,当前节点也不可用。完整明细看脚本日志。');
      }
    } else {
      var body = '';
      if (note) {
        body = note;
      } else if (candidates.length > 0) {
        body = switchLine + (currentUsable ? '当前节点可用,未切换。\n' : '') + '可用节点:\n' + candidates.slice(0, 6).map(function (r) {
          return r.node;
        }).join('\n') + (candidates.length > 6 ? '\n…' : '') +
          '\n打开 Gemini 验证一下,完整明细看脚本日志。';
      } else {
        body = '没有可用节点' + (switchFailed ? ',切换失败' : '') + '。完整明细看脚本日志。';
      }
      $notification.post(title, subtitle, body);
    }
    $done();
  }

  function probe(nodes) {
    var results = [];
    var seen = {};
    var i = 0;
    function next() {
      if (i >= nodes.length || Date.now() - startedAt > MAX_ELAPSE_MS) {
        if (i < nodes.length) stoppedEarly = true;
        finish(results);
        return;
      }
      var name = nodes[i++];
      if (seen[name]) { next(); return; }
      seen[name] = true;
      $httpClient.get({
        url: GEMINI_URL,
        node: name,
        timeout: REQUEST_TIMEOUT
      }, function (err, resp, data) {
        var r = { node: name };
        if (err) {
          // 被地区校验拦住时表现为重定向过多,节点本身不通则是超时、DNS 之类的错误
          r.ok = false;
          r.blocked = String(err).indexOf('redirect') !== -1;
          r.error = String(err).slice(0, 80);
        } else {
          r.status = resp && resp.status;
          r.ok = r.status === 200;
          r.blocked = !r.ok;
        }
        results.push(r);
        setTimeout(next, GAP_MS);
      });
    }
    next();
  }

  function onMembers(members) {
    // 官方文档:getSubPolicies 的回调收到的是 JSON 字符串,要先解析成数组
    if (typeof members === 'string') {
      try { members = members ? JSON.parse(members) : []; }
      catch (e) { members = []; }
    }
    if (!members || !members.length) {
      finish([], '策略组 ' + group + ' 里没有读到节点,请检查策略组名字。');
      return;
    }
    var nodes = members.map(function (m) {
      if (typeof m === 'string') return m;
      return m.name || m.policy || m.node || String(m);
    }).filter(function (n) { return n && !SKIP_NAMES[n.toUpperCase()]; });
    if (!nodes.length) {
      finish([], '策略组 ' + group + ' 里没有读到节点,请检查策略组名字。');
      return;
    }
    probe(nodes);
  }

  try {
    if ($config && typeof $config.getSubPolicies === 'function') {
      var ret = $config.getSubPolicies(group, onMembers);
      // 有的实现会直接返回数组而不是走回调
      if (Array.isArray(ret)) onMembers(ret);
    } else {
      finish([], '当前 Loon 版本不支持读取策略组成员(getSubPolicies),请升级 Loon 后再试。');
    }
  } catch (e) {
    finish([], '读取策略组失败:' + String(e).slice(0, 80));
  }
})();

