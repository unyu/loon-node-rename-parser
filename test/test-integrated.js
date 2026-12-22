// 集成解析器测试:mc2u 原版功能 + 智能重命名 + 空格分隔符
const fs = require('fs');
const integratedCode = fs.readFileSync('/home/hatch/workspace/loon-node-rename-parser/parser.js', 'utf8');
const standaloneCode = fs.readFileSync('/home/hatch/workspace/loon-node-rename-parser/parser-standalone-backup.js', 'utf8');

// 集成版需要 $resourceType=1(nodes);独立版不需要
function runIntegrated(resourceText, argument) {
  let out = null, logs = [];
  global.$resourceType = 1;
  global.$resource = resourceText;
  global.$argument = argument;
  global.$arguments = undefined;
  global.$httpClient = undefined;
  global.$resourceUrl = undefined;
  global.$done = (r) => { out = r; };
  const origLog = console.log;
  console.log = (...a) => { logs.push(a.join(' ')); };
  try { eval(integratedCode); } finally { console.log = origLog; }
  return { out, logs };
}
function runStandalone(resourceText, argument) {
  let out = null, logs = [];
  global.$resource = resourceText;
  global.$argument = argument;
  global.$arguments = undefined;
  global.$done = (r) => { out = r; };
  const origLog = console.log;
  console.log = (...a) => { logs.push(a.join(' ')); };
  try { eval(standaloneCode); } finally { console.log = origLog; }
  return { out, logs };
}

let pass = 0, fail = 0;
function check(label, actual, expected) {
  if (actual === expected) { pass++; }
  else { fail++; console.log(`  FAIL ${label}\n    实际: ${actual}\n    期望: ${expected}`); }
}
function renameOne(name, argument) {
  const { out } = runIntegrated(`${name} = trojan, example.com, 443, password="x"`, argument);
  return out.split(' = ')[0];
}
function namesOf(text) {
  return text.split('\n').filter(l => l.trim()).map(l => l.split(' = ')[0]);
}

// ---------- 1. 103 个真实节点:集成版与独立版输出一致 ----------
const NAMES = [
  '🇯🇵日本高速01_0.5x. LXY','🇯🇵日本高速02_0.5x. LXY','🇯🇵日本高速03_0.5x. LXY',
  '🇭🇰香港高速01. LXY','🇭🇰香港高速02. LXY','🇭🇰香港高速03. LXY','🇭🇰香港高速04. LXY','🇭🇰香港高速05. LXY',
  '🇸🇬新加坡高速01. LXY','🇸🇬新加坡高速02. LXY','🇸🇬新加坡高速03. LXY','🇸🇬新加坡高速04. LXY',
  '🇸🇬新加坡高速05. LXY','🇸🇬新加坡高速06. LXY','🇸🇬新加坡高速07. LXY','🇸🇬新加坡高速08. LXY',
  '🇯🇵日本高速01. LXY','🇯🇵日本高速02. LXY','🇯🇵日本高速03. LXY','🇯🇵日本高速04. LXY','🇯🇵日本高速05. LXY',
  '🇺🇸美国高速01_0.1x. LXY','🇺🇸美国高速02_0.1x. LXY','🇺🇸美国高速03_0.1x. LXY','🇺🇸美国高速04_0.1x. LXY','🇺🇸美国高速05_0.1x. LXY',
  '🇬🇧英国伦敦01_0.1x. LXY','🇬🇧英国伦敦02_0.1x. LXY',
  '🇨🇳台湾高速01. LXY','🇨🇳台湾高速02. LXY',
  '🇺🇸美国洛杉矶01_0.01x. LXY','🇺🇸美国洛杉矶02_0.01x. LXY',
  '🇸🇬新加坡专线01. LXY','🇸🇬新加坡专线02. LXY',
  '🇯🇵日本专线01. LXY','🇯🇵日本专线02. LXY','🇯🇵日本专线03. LXY','🇯🇵日本专线04. LXY',
  '🇬🇧英国伦敦01_0.1x. LXY2','🇬🇧英国伦敦02_0.1x. LXY2',
  '🇺🇸美国01_0.1x. LXY','🇺🇸美国02_0.1x. LXY','🇺🇸美国03_0.1x. LXY','🇺🇸美国04_0.1x. LXY','🇺🇸美国05_0.1x. LXY',
  '🇺🇸美国洛杉矶1号. JiSu','🇺🇸美国洛杉矶2号. JiSu','🇺🇸美国洛杉矶3号. JiSu','🇺🇸美国洛杉矶4号. JiSu','🇺🇸美国洛杉矶5号. JiSu',
  '🇯🇵日本东京1号. JiSu','🇯🇵日本东京2号. JiSu','🇯🇵日本东京3号. JiSu',
  '🇺🇸美国凤凰城01 | 0.1x. JiSu','🇺🇸美国凤凰城02 | 0.1x. JiSu','🇺🇸美国凤凰城03 | 0.1x. JiSu',
  '🇺🇸美国凤凰城04. JiSu','🇺🇸美国凤凰城05. JiSu','🇺🇸美国凤凰城06. JiSu',
  '🇹🇼台湾｜推特专线. JiSu',
  '🇺🇸美国洛杉矶1号 | x0.1. JiSu','🇺🇸美国洛杉矶2号 | x0.1. JiSu','🇺🇸美国洛杉矶3号 | x0.1. JiSu',
  '🇭🇰香港01. Pokemon¹','🇭🇰香港02. Pokemon¹','🇭🇰香港03. Pokemon¹',
  '🇸🇬新加坡01. Pokemon¹','🇸🇬新加坡02. Pokemon¹','🇸🇬 新加坡01. Pokemon¹',
  '🇯🇵新加坡02Trojan. Pokemon¹',
  '🇯🇵日本01. Pokemon¹','🇯🇵日本02. Pokemon¹',
  '🇰🇷韩国01三网优化 2x. Pokemon¹',
  '🇺🇸美国01原生【2x】. Pokemon¹','🇺🇸美国02原生【2x】. Pokemon¹',
  '🇭🇰香港01【1x】. Pokemon¹','🇭🇰香港02【1x】. Pokemon¹',
  '🇸🇬新加坡01【1x】. Pokemon¹','🇸🇬新加坡02【1x】. Pokemon¹',
  '🇯🇵日本01【1x】. Pokemon¹','🇯🇵日本02【1x】. Pokemon¹',
  '🇺🇸美国01【1x】. Pokemon¹','🇺🇸美国02【1x】. Pokemon¹',
  '🇭🇰香港01. Pokemon²','🇭🇰香港02. Pokemon²','🇭🇰香港03. Pokemon²',
  '🇸🇬新加坡01. Pokemon²','🇸🇬新加坡02. Pokemon²','🇸🇬 新加坡01. Pokemon²',
  '🇯🇵新加坡02Trojan. Pokemon²',
  '🇯🇵日本01. Pokemon²','🇯🇵日本02. Pokemon²',
  '🇰🇷韩国01三网优化 2x. Pokemon²',
  '🇺🇸美国01原生【2x】. Pokemon²','🇺🇸美国02原生【2x】. Pokemon²',
  '🇭🇰香港01【1x】. Pokemon²','🇭🇰香港02【1x】. Pokemon²',
  '🇸🇬新加坡01【1x】. Pokemon²','🇸🇬新加坡02【1x】. Pokemon²',
  '🇯🇵日本01【1x】. Pokemon²','🇯🇵日本02【1x】. Pokemon²',
  '🇺🇸美国01【1x】. Pokemon²','🇺🇸美国02【1x】. Pokemon²',
];
console.log('=== 1. 103 个真实节点:集成版与独立版输出一致 ===');
const loonInput = NAMES.map(n => `${n} = trojan, example.com, 443, password="x"`).join('\n');
const intOut = runIntegrated(loonInput, {}).out;
const stdOut = runStandalone(loonInput, {}).out;
check('103 节点输出与独立版一致', intOut, stdOut);
const intNames = namesOf(intOut);
check('103 个节点都输出了', intNames.length, 103);
check('示例:美国高速03', intNames[23], '🇺🇸 美国 高速03 0.1x LXY');
check('示例:美国01原生', intNames[73], '🇺🇸 美国 01 原生2x Pokemon¹');
check('示例:新加坡02Trojan 旗标修正+重名', intNames[69], '🇸🇬 新加坡 02 (2) Pokemon¹');
check('示例:台湾旗标修正', intNames[28], '🇹🇼 台湾 高速01 LXY');
check('示例:台湾推特专线', intNames[59], '🇹🇼 台湾 推特专线 JiSu');
check('示例:重名加(2)(3)', intNames.filter(n => /\(\d+\)/.test(n)).length, 16);

// ---------- 2. smart 关 = 原版行为 ----------
console.log('=== 2. smart 关 = 原版行为 ===');
check('smart=false 不改名', renameOne('🇺🇸美国高速03_0.1x. LXY', { smart: false }), '🇺🇸美国高速03_0.1x. LXY');
check('smart=false 时 rename 仍生效', renameOne('🇺🇸美国高速03_0.1x. LXY', { smart: false, rename: '美国:US' }), '🇺🇸US高速03_0.1x. LXY');

// ---------- 3. out 输出格式 ----------
console.log('=== 3. out 输出格式 ===');
check('out=us', renameOne('🇺🇸美国高速03_0.1x. LXY', { out: 'us' }), '🇺🇸 US 高速03 0.1x LXY');
check('out=英文缩写(中文值)', renameOne('🇺🇸美国高速03_0.1x. LXY', { out: '英文缩写' }), '🇺🇸 US 高速03 0.1x LXY');
check('out=仅国旗', renameOne('🇺🇸美国高速03_0.1x. LXY', { out: 'gq' }), '🇺🇸 高速03 0.1x LXY');
check('out=英文全称', renameOne('🇺🇸美国高速03_0.1x. LXY', { out: 'quan' }), '🇺🇸 United States 高速03 0.1x LXY');

// ---------- 4. 分隔符与倍率/原生开关 ----------
console.log('=== 4. 分隔符与倍率/原生开关 ===');
check('sep=·', renameOne('🇺🇸美国高速03_0.1x. LXY', { sep: '·' }), '🇺🇸·美国·高速03·0.1x·LXY');
check('bl=false 不显示倍率', renameOne('🇺🇸美国高速03_0.1x. LXY', { bl: false }), '🇺🇸 美国 高速03 LXY');
check('native=false 不标原生', renameOne('🇺🇸美国01原生【2x】. Pokemon²', { native: false }), '🇺🇸 美国 01 2x Pokemon²');
check('bl=false 且 native 节点', renameOne('🇺🇸美国01原生【2x】. Pokemon²', { bl: false }), '🇺🇸 美国 01 Pokemon²');

// ---------- 5. 空格分隔符:sort / exc / blkey ----------
console.log('=== 5. 空格分隔符:sort / exc / blkey ===');
const three = ['🇺🇸美国01. LXY', '🇯🇵日本01. LXY', '🇭🇰香港01. LXY'].map(n => `${n} = trojan, example.com, 443, password="x"`).join('\n');
check('sort 用空格分隔', namesOf(runIntegrated(three, { sort: '日本 香港 美国' }).out).join('|'), '🇯🇵 日本 01 LXY|🇭🇰 香港 01 LXY|🇺🇸 美国 01 LXY');
check('sort 用逗号分隔', namesOf(runIntegrated(three, { sort: '日本,香港,美国' }).out).join('|'), '🇯🇵 日本 01 LXY|🇭🇰 香港 01 LXY|🇺🇸 美国 01 LXY');
check('exc 用空格分隔', namesOf(runIntegrated(three, { exc: '日本 香港' }).out).join('|'), '🇺🇸 美国 01 LXY');
check('exc 用逗号分隔', namesOf(runIntegrated(three, { exc: '日本,香港' }).out).join('|'), '🇺🇸 美国 01 LXY');
check('blkey 用空格分隔', renameOne('🇺🇸美国01GPT. LXY', { blkey: 'GPT NF' }), '🇺🇸 美国 01 GPT LXY');
check('blkey 用+分隔', renameOne('🇺🇸美国01GPT. LXY', { blkey: 'GPT+NF' }), '🇺🇸 美国 01 GPT LXY');
check('blkey 改名 >', renameOne('🇺🇸美国01GPT. LXY', { blkey: 'GPT>AI' }), '🇺🇸 美国 01 AI LXY');
check('blkey 中文值', renameOne('🇺🇸美国01GPT. LXY', { '保留关键词': 'GPT>AI' }), '🇺🇸 美国 01 AI LXY');

// ---------- 6. 原版功能:rename / pre / suf / emoji ----------
console.log('=== 6. 原版功能:rename / pre / suf / emoji ===');
check('rename 文本替换', renameOne('🇺🇸美国高速03_0.1x. LXY', { rename: '高速:快速' }), '🇺🇸 美国 快速03 0.1x LXY');
check('rename 删除怪东西', renameOne('🇺🇸【北美洲】美国01原生丨直连【2x】', { rename: '【北美洲】:,丨:,直连:' }), '🇺🇸 美国 01 原生2x');
check('rename 正则删【】', renameOne('🇺🇸美国【北美洲】01', { smart: false, rename: '/【[^】]*】/:' }), '🇺🇸美国01');
check('rename 正则 $1 引用', renameOne('🇯🇵日本01丨V06', { smart: false, rename: '/丨(\\w+)$/:[$1]' }), '🇯🇵日本01[V06]');
check('rename 正则忽略大小写', renameOne('🇺🇸美国01Trojan', { smart: false, rename: '/trojan/i:' }), '🇺🇸美国01');
check('rename 正则无效回退字面', renameOne('🇺🇸美国01', { smart: false, rename: '/[/:X' }), '🇺🇸美国01');
check('rename 示例推导删丨直连', namesOf(runIntegrated(['🇺🇸美国01原生丨直连 = trojan, example.com, 443, password="x"', '🇯🇵日本02丨直连 = vless, example.com, 443, uuid="x"'].join('\n'), { smart: false, rename: '🇺🇸美国01原生丨直连=>🇺🇸美国01原生' }).out).join('|'), '🇺🇸美国01原生|🇯🇵日本02');
check('rename 示例改名', renameOne('🇺🇸美国01GPT', { smart: false, rename: '🇺🇸美国01GPT=>🇺🇸美国01AI' }), '🇺🇸美国01AI');
check('rename 值里有空格', renameOne('🇺🇸美国高速03_0.1x. LXY', { rename: '美国 高速:美国快线' }), '🇺🇸 美国快线03 0.1x LXY');
check('pre 前缀', renameOne('🇺🇸美国高速03_0.1x. LXY', { pre: 'VIP-' }), 'VIP-🇺🇸 美国 高速03 0.1x LXY');
check('suf 后缀', renameOne('🇺🇸美国高速03_0.1x. LXY', { suf: '-专线' }), '🇺🇸 美国 高速03 0.1x LXY-专线');
check('emoji 去除', renameOne('🇺🇸美国高速03_0.1x. LXY', { emoji: true }), '美国 高速03 0.1x LXY');

// ---------- 7. 字符串形式 argument(直接当解析器用) ----------
console.log('=== 7. 字符串形式 argument ===');
check('字符串 argument', renameOne('🇺🇸美国高速03_0.1x. LXY', 'out=us&sep=·'), '🇺🇸·US·高速03·0.1x·LXY');
check('字符串 中文参数', renameOne('🇺🇸美国高速03_0.1x. LXY', '输出格式=英文缩写'), '🇺🇸 US 高速03 0.1x LXY');
check('字符串 smart=false', renameOne('🇺🇸美国高速03_0.1x. LXY', 'smart=false'), '🇺🇸美国高速03_0.1x. LXY');

// ---------- 8. 非节点内容原样返回 / 出错不坏订阅 ----------
console.log('=== 8. 非节点内容与容错 ===');
const junk = 'hello world, not a subscription';
check('非节点内容原样返回', runIntegrated(junk, {}).out, junk);
check('空内容', runIntegrated('', {}).out, '');

// ---------- 9. 阻止QUIC ----------
console.log('=== 9. 阻止QUIC ===');
function fullLine(name, argument) {
  const { out } = runIntegrated(`${name} = trojan, example.com, 443, password="x"`, argument);
  return out;
}
check('blockquic=开', fullLine('🇺🇸美国高速03_0.1x. LXY', { blockquic: 'on' }), '🇺🇸 美国 高速03 0.1x LXY = trojan, example.com, 443, password="x",block-quic=true');
check('blockquic=中文开', fullLine('🇺🇸美国高速03_0.1x. LXY', { blockquic: '开' }), '🇺🇸 美国 高速03 0.1x LXY = trojan, example.com, 443, password="x",block-quic=true');
check('blockquic=关', fullLine('🇺🇸美国高速03_0.1x. LXY', { blockquic: 'off' }), '🇺🇸 美国 高速03 0.1x LXY = trojan, example.com, 443, password="x",block-quic=false');
check('blockquic 不动(默认)', fullLine('🇺🇸美国高速03_0.1x. LXY', {}), '🇺🇸 美国 高速03 0.1x LXY = trojan, example.com, 443, password="x"');

// ---------- 10. pokemon² 清理:【大洲】/丨协议词/指定机场/原生无倍率 ----------
console.log('=== 10. pokemon² 清理:【大洲】/丨协议词/指定机场/原生无倍率 ===');
check('去【北美洲】+丨直连+原生2x+指定机场', renameOne('🇺🇸美国【北美洲】01丨直连原生2x', { provider: 'Pokemon²' }), '🇺🇸 美国 01 原生2x Pokemon²');
check('丨V06 保留成词+指定机场', renameOne('🇺🇸美国【北美洲】01丨V06', { provider: 'Pokemon²' }), '🇺🇸 美国 01 V06 Pokemon²');
check('丨Vless 保留成词+指定机场', renameOne('🇯🇵日本01丨Vless', { provider: 'Pokemon²' }), '🇯🇵 日本 01 Vless Pokemon²');
check('丨直连去掉不撞名', namesOf(runIntegrated(['🇯🇵日本01丨Vless = vless, example.com, 443, uuid="x"', '🇯🇵日本02丨直连 = vless, example.com, 443, uuid="x"', '🇯🇵日本01丨V06 = vless, example.com, 443, uuid="x"', '🇯🇵日本02丨V06 = vless, example.com, 443, uuid="x"'].join('\n'), { provider: 'Pokemon²' }).out).join('|'), '🇯🇵 日本 01 Vless Pokemon²|🇯🇵 日本 02 Pokemon²|🇯🇵 日本 01 V06 Pokemon²|🇯🇵 日本 02 V06 Pokemon²');
check('原生无倍率只显示原生(不标1x)', renameOne('🇺🇸美国01原生. Pokemon²', {}), '🇺🇸 美国 01 原生 Pokemon²');
check('指定机场不覆盖已有后缀', renameOne('🇺🇸美国高速03_0.1x. LXY', { provider: 'Pokemon²' }), '🇺🇸 美国 高速03 0.1x LXY');
check('指定机场中文参数', renameOne('🇺🇸美国【北美洲】01丨直连原生2x', { '指定机场': 'Pokemon²' }), '🇺🇸 美国 01 原生2x Pokemon²');
check('｜推特专线保留线路名', renameOne('🇹🇼台湾｜推特专线. JiSu', {}), '🇹🇼 台湾 推特专线 JiSu');
check('【】通用去掉:欧洲', renameOne('🇪🇺德国【欧洲】01', {}), '🇩🇪 德国 01');
check('【】通用去掉:亚太', renameOne('🇸🇬新加坡【亚太】02', {}), '🇸🇬 新加坡 02');
check('直连单独成词去掉', renameOne('🇯🇵日本02 直连', {}), '🇯🇵 日本 02');

// ---------- 11. 前后缀自动补分隔符 ----------
console.log('=== 11. 前后缀自动补分隔符 ===');
check('suf 无空格自动补空格', renameOne('🇺🇸美国高速03_0.1x. LXY', { suf: 'Pokemon²' }), '🇺🇸 美国 高速03 0.1x LXY Pokemon²');
check('suf 带 - 直接拼', renameOne('🇺🇸美国高速03_0.1x. LXY', { suf: '-专线' }), '🇺🇸 美国 高速03 0.1x LXY-专线');
check('pre 带 - 直接拼', renameOne('🇺🇸美国高速03_0.1x. LXY', { pre: 'VIP-' }), 'VIP-🇺🇸 美国 高速03 0.1x LXY');
check('pre 无空格自动补空格', renameOne('🇺🇸美国高速03_0.1x. LXY', { pre: 'VIP' }), 'VIP 🇺🇸 美国 高速03 0.1x LXY');

console.log(`\n通过 ${pass} / 失败 ${fail}`);
process.exit(fail ? 1 : 0);
