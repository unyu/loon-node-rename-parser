// 集成解析器测试:mc2u 原版 + 空格支持(字面文本替换,多个空格不合并)
// 用法:node test/test-integrated.js
const fs = require('fs');
const integratedCode = fs.readFileSync('/home/hatch/workspace/loon-node-rename-parser/parser.js', 'utf8');

function runIntegrated(resourceText, argument) {
  const logs = [];
  global.$resourceType = 1;
  global.$resource = resourceText;
  global.$argument = argument;
  global.$done = out => { global.__out = out; };
  const origLog = console.log;
  console.log = (...a) => { logs.push(a.join(' ')); };
  try { eval(integratedCode); } finally { console.log = origLog; }
  return { out: global.__out || '', logs };
}

let pass = 0, fail = 0;
function check(label, actual, expected) {
  if (actual === expected) pass++;
  else { fail++; console.log(`  FAIL ${label}\n    实际: ${actual}\n    期望: ${expected}`); }
}
function renameOne(name, argument) {
  const out = runIntegrated(`${name} = trojan, example.com, 443, password="x"`, argument).out;
  return out.split(' = ')[0];
}
function namesOf(text) {
  return text.split('\n').filter(l => l.includes(' = ')).map(l => l.split(' = ')[0]);
}

// ---------- 1. 文本替换:字面 ----------
console.log('=== 1. 文本替换:字面 ===');
check('字面替换', renameOne('🇺🇸美国01', { rename: '美国:US' }), '🇺🇸US01');
check('直接写原名:改后名', renameOne('🇭🇰【亚洲】香港03丨直连 | 0.1x', { rename: '🇭🇰【亚洲】香港03丨直连 | 0.1x:香港03_0.1x  pokemon' }), '香港03_0.1x  pokemon');
check('字面替换所有含该文字的节点', namesOf(runIntegrated(['🇺🇸美国01丨直连 = trojan, example.com, 443, password="x"', '🇯🇵日本02丨直连 = vless, example.com, 443, uuid="x"'].join('\n'), { rename: '丨直连:' }).out).join('|'), '🇺🇸美国01|🇯🇵日本02');
check('多条规则逗号分隔', renameOne('🇺🇸【北美洲】美国01原生丨直连【2x】', { rename: '【北美洲】:,丨:,直连:' }), '🇺🇸美国01原生 2x');
check('字面替换为空就是删除', renameOne('🇺🇸美国01Trojan', { rename: 'Trojan:' }), '🇺🇸美国01');
check('旧/新文本里可以有空格', renameOne('🇺🇸美国 01', { rename: '美国 01:US 01' }), '🇺🇸US 01');

// ---------- 2. 多个空格不合并 ----------
console.log('=== 2. 多个空格不合并 ===');
check('替换结果里的双空格保留', renameOne('🇭🇰【亚洲】香港03丨直连 | 0.1x', { rename: '🇭🇰【亚洲】香港03丨直连 | 0.1x:香港03_0.1x  pokemon' }), '香港03_0.1x  pokemon');
check('原名里的双空格保留', renameOne('🇺🇸美国  01', {}), '🇺🇸美国  01');

// ---------- 2b. 倍率归一化 ----------
console.log('=== 2b. 倍率归一化 ===');
check('下划线_2x', renameOne('🇺🇸美国01原生_2x', { suf: 'Pokemon²' }), '🇺🇸美国01原生 2x Pokemon²');
check('中括号【2x】', renameOne('🇺🇸美国01原生【2x】', { suf: 'Pokemon²' }), '🇺🇸美国01原生 2x Pokemon²');
check('中括号【1x】不标', renameOne('🇭🇰香港01【1x】', {}), '🇭🇰香港01');
check('下划线_0.1x', renameOne('🇺🇸美国高速01_0.1x', {}), '🇺🇸美国高速01 0.1x');
check('竖线 | 0.1x', renameOne('🇺🇸美国01 | 0.1x', {}), '🇺🇸美国01 0.1x');
check('竖线 | x0.1', renameOne('🇺🇸美国洛杉矶1号 | x0.1', {}), '🇺🇸美国洛杉矶1号 0.1x');
check('末尾 2x', renameOne('🇰🇷韩国01三网优化 2x', {}), '🇰🇷韩国01三网优化 2x');
check('上标ˣ²', renameOne('🇺🇸美国01ˣ²', {}), '🇺🇸美国01 2x');
check('粘连 0.5x(如 日本010.5x)', renameOne('🇯🇵日本010.5x Lxy', {}), '🇯🇵日本01 Lxy 0.5x');
check('粘连 0.5x + 后缀', renameOne('🇯🇵日本010.5x', { suf: 'Lxy' }), '🇯🇵日本01 0.5x Lxy');
check('粘连 10 号 0.5x', renameOne('🇯🇵日本100.5x Lxy', {}), '🇯🇵日本10 Lxy 0.5x');
check('bl 关=原样保留', renameOne('🇺🇸美国01原生_2x', { bl: false, suf: 'Pokemon²' }), '🇺🇸美国01原生_2x Pokemon²');
check('bl 中文关', renameOne('🇺🇸美国01原生_2x', { '显示倍率': '否', suf: 'Pokemon²' }), '🇺🇸美国01原生_2x Pokemon²');

// ---------- 2c. 重名处理 ----------
console.log('=== 2c. 重名处理 ===');
function renameMany(lines, arg) {
  return namesOf(runIntegrated(lines.join('\n'), arg || {}).out);
}
var dup = renameMany([
  '🇭🇰香港01丨直连 = trojan, a.com, 443, password="x"',
  '🇭🇰香港01丨V6 = trojan, b.com, 443, password="x"',
  '🇭🇰香港01丨直连 = trojan, c.com, 443, password="x"'
], { rename: '丨直连:,丨V6:' });
check('重名加角标', dup.join('|'), '🇭🇰香港01|🇭🇰香港01²|🇭🇰香港01³');
var dupSuf = renameMany([
  '🇭🇰香港01丨直连 = trojan, a.com, 443, password="x"',
  '🇭🇰香港01丨V6 = trojan, b.com, 443, password="x"'
], { rename: '丨直连:,丨V6:', suf: 'Pokemon²' });
check('重名角标加在后缀前', dupSuf.join('|'), '🇭🇰香港01 Pokemon²|🇭🇰香港01² Pokemon²');
var dupMult = renameMany([
  '🇭🇰香港01【1x】 = trojan, a.com, 443, password="x"',
  '🇭🇰香港01 = trojan, b.com, 443, password="x"'
], {});
check('1x 去掉后重名也区分', dupMult.join('|'), '🇭🇰香港01|🇭🇰香港01²');
var dupNoNum = renameMany([
  '🇭🇰香港丨直连 = trojan, a.com, 443, password="x"',
  '🇭🇰香港丨V6 = trojan, b.com, 443, password="x"'
], { rename: '丨直连:,丨V6:' });
check('无数字重名也加角标', dupNoNum.join('|'), '🇭🇰香港|🇭🇰香港²');
var dupDiffMult = renameMany([
  '🇭🇰香港01_2x = trojan, a.com, 443, password="x"',
  '🇭🇰香港01_0.1x = trojan, b.com, 443, password="x"'
], {});
check('倍率不同不算重名', dupDiffMult.join('|'), '🇭🇰香港01 2x|🇭🇰香港01 0.1x');

// ---------- 3. 原版功能:pre / suf / emoji / sort / exc ----------
console.log('=== 3. 原版功能:pre / suf / emoji / sort / exc ===');
check('pre', renameOne('🇺🇸美国01', { pre: 'VIP-' }), 'VIP-🇺🇸美国01');
check('suf', renameOne('🇺🇸美国01', { suf: '-专线' }), '🇺🇸美国01-专线');
check('suf 无空格自动补空格', renameOne('🇺🇸美国01', { suf: 'Pokemon²' }), '🇺🇸美国01 Pokemon²');
check('pre 无空格自动补空格', renameOne('🇺🇸美国01', { pre: 'VIP' }), 'VIP 🇺🇸美国01');
check('emoji 去除', renameOne('🇺🇸美国01🎉', { emoji: true }), '美国01');
const three = ['🇺🇸美国01. LXY', '🇯🇵日本01. LXY', '🇭🇰香港01. LXY'].map(n => `${n} = trojan, example.com, 443, password="x"`).join('\n');
check('sort 逗号分隔', namesOf(runIntegrated(three, { sort: '香港,日本,美国' }).out).join('|'), '🇭🇰香港01. LXY|🇯🇵日本01. LXY|🇺🇸美国01. LXY');
check('sort 空格分隔', namesOf(runIntegrated(three, { sort: '香港 日本 美国' }).out).join('|'), '🇭🇰香港01. LXY|🇯🇵日本01. LXY|🇺🇸美国01. LXY');
check('exc 逗号分隔', namesOf(runIntegrated(three, { exc: '日本,香港' }).out).join('|'), '🇺🇸美国01. LXY');
check('exc 空格分隔', namesOf(runIntegrated(three, { exc: '日本 香港' }).out).join('|'), '🇺🇸美国01. LXY');

// ---------- 4. 字符串形式 argument ----------
console.log('=== 4. 字符串形式 argument ===');
check('字符串参数', renameOne('🇺🇸美国01', 'rename=美国:US'), '🇺🇸US01');
check('字符串中文参数', renameOne('🇺🇸美国01', '文本替换=美国:US'), '🇺🇸US01');

// ---------- 5. 非节点内容与容错 ----------
console.log('=== 5. 非节点内容与容错 ===');
const junk = 'hello world, not a subscription';
check('非节点内容原样返回', runIntegrated(junk, {}).out, junk);
check('空输入原样返回', runIntegrated('', {}).out, '');

console.log(`\n通过 ${pass} / 失败 ${fail}`);
if (fail) process.exit(1);
