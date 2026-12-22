// 集成解析器测试:规则改名版(无智能重命名,所有改名都在设置里配)
// 用法:node test/test-integrated.js
const fs = require('fs');
const integratedCode = fs.readFileSync('/home/hatch/workspace/loon-node-rename-parser/parser.js', 'utf8');

function runIntegrated(resourceText, argument) {
const logs = [];
global.$resourceType = 1;
global.$resource = resourceText;
global.$argument = argument;
global.$done = out => { global.__out = out;};
const origLog = console.log;
console.log = (...a) => { logs.push(a.join(' '));};
try { eval(integratedCode);} finally { console.log = origLog;}
return { out: global.__out || '', logs};
}

let pass = 0, fail = 0;
function check(label, actual, expected) {
if (actual === expected) pass++;
else { fail++; console.log(` FAIL ${label}\n 实际: ${actual}\n 期望: ${expected}`);}
}
function renameOne(name, argument) {
const out = runIntegrated(`${name} = trojan, example.com, 443, password="x"`, argument).out;
return out.split(' = ')[0];
}
function namesOf(text) {
return text.split('\n').filter(l => l.includes(' = ')).map(l => l.split(' = ')[0]);
}
function fullLine(name, argument) {
return runIntegrated(`${name} = trojan, example.com, 443, password="x"`, argument).out.trim();
}

// ---------- 1. 文本替换:字面 ----------
console.log('=== 1. 文本替换:字面 ===');
check('字面替换', renameOne('🇺🇸美国01', { rename: '美国:US'}), '🇺🇸US01');
check('直接写原名:改后名', renameOne('🇭🇰【亚洲】香港03丨直连 | 0.1x', { rename: '🇭🇰【亚洲】香港03丨直连 | 0.1x:香港03_0.1x pokemon'}), '香港03_0.1x pokemon');
check('字面替换所有含该文字的节点', namesOf(runIntegrated(['🇺🇸美国01丨直连 = trojan, example.com, 443, password="x"', '🇯🇵日本02丨直连 = vless, example.com, 443, uuid="x"'].join('\n'), { rename: '丨直连:'}).out).join('|'), '🇺🇸美国01|🇯🇵日本02');
check('多条规则逗号分隔', renameOne('🇺🇸【北美洲】美国01原生丨直连【2x】', { rename: '【北美洲】:,丨:,直连:'}), '🇺🇸美国01原生【2x】');
check('字面替换为空就是删除', renameOne('🇺🇸美国01Trojan', { rename: 'Trojan:'}), '🇺🇸美国01');

// ---------- 2. 文本替换:模板 ----------
console.log('=== 2. 文本替换:模板 ===');
check('模板写法(用户例子)', renameOne('🇭🇰【亚洲】香港03丨直连 | 0.1x', { rename: '🇭🇰【亚洲】$香港03$丨直连 | $0.1x$:$香港03$+\'_\'+$0.1x$+\' pokemon\''}), '香港03_0.1x pokemon');
check('模板全角单引号', renameOne('🇭🇰【亚洲】香港03丨直连 | 0.1x', { rename: '🇭🇰【亚洲】$香港03$丨直连 | $0.1x$:$香港03$+’_’+$0.1x$+’ pokemon’'}), '香港03_0.1x pokemon');
check('模板调换顺序', renameOne('🇺🇸美国01丨直连', { rename: '🇺🇸$美国01$丨直连:$美国01$'}), '美国01');
check('模板只留保留部分', renameOne('🇯🇵日本01丨V06', { rename: '🇯🇵$日本01$丨V06:$日本01$'}), '日本01');
check('模板插入字面', renameOne('🇺🇸美国01', { rename: '$美国01$:$美国01$+\'专线\''}), '🇺🇸美国01专线');

// ---------- 3. 文本替换:正则 ----------
console.log('=== 3. 文本替换:正则 ===');
check('正则删', renameOne('🇺🇸美国【北美洲】01', { rename: '/【[^】]*】/:'}), '🇺🇸美国01');
check('正则 $1 引用', renameOne('🇯🇵日本01丨V06', { rename: '/丨(\\w+)$/:[$1]'}), '🇯🇵日本01[V06]');
check('正则忽略大小写', renameOne('🇺🇸美国01Trojan', { rename: '/trojan/i:'}), '🇺🇸美国01');
check('正则无效回退字面', renameOne('🇺🇸美国01', { rename: '/[/:X'}), '🇺🇸美国01');

// ---------- 4. 文本替换:示例 ----------
console.log('=== 4. 文本替换:示例 ===');
check('示例推导删丨直连', namesOf(runIntegrated(['🇺🇸美国01原生丨直连 = trojan, example.com, 443, password="x"', '🇯🇵日本02丨直连 = vless, example.com, 443, uuid="x"'].join('\n'), { rename: '🇺🇸美国01原生丨直连=>🇺🇸美国01原生'}).out).join('|'), '🇺🇸美国01原生|🇯🇵日本02');
check('示例改名', renameOne('🇺🇸美国01GPT', { rename: '🇺🇸美国01GPT=>🇺🇸美国01AI'}), '🇺🇸美国01AI');

// ---------- 5. 原版功能:pre / suf / emoji / sort / exc ----------
console.log('=== 5. 原版功能:pre / suf / emoji / sort / exc ===');
check('pre', renameOne('🇺🇸美国01', { pre: 'VIP-'}), 'VIP-🇺🇸美国01');
check('suf', renameOne('🇺🇸美国01', { suf: '-专线'}), '🇺🇸美国01-专线');
check('suf 无空格自动补空格', renameOne('🇺🇸美国01', { suf: 'Pokemon²'}), '🇺🇸美国01 Pokemon²');
check('pre 无空格自动补空格', renameOne('🇺🇸美国01', { pre: 'VIP'}), 'VIP 🇺🇸美国01');
check('emoji 去除', renameOne('🇺🇸美国01🎉', { emoji: true}), '美国01');
const three = ['🇺🇸美国01. LXY', '🇯🇵日本01. LXY', '🇭🇰香港01. LXY'].map(n => `${n} = trojan, example.com, 443, password="x"`).join('\n');
check('sort 逗号分隔', namesOf(runIntegrated(three, { sort: '香港,日本,美国'}).out).join('|'), '🇭🇰香港01. LXY|🇯🇵日本01. LXY|🇺🇸美国01. LXY');
check('sort 空格分隔', namesOf(runIntegrated(three, { sort: '香港 日本 美国'}).out).join('|'), '🇭🇰香港01. LXY|🇯🇵日本01. LXY|🇺🇸美国01. LXY');
check('exc 逗号分隔', namesOf(runIntegrated(three, { exc: '日本,香港'}).out).join('|'), '🇺🇸美国01. LXY');
check('exc 空格分隔', namesOf(runIntegrated(three, { exc: '日本 香港'}).out).join('|'), '🇺🇸美国01. LXY');

// ---------- 6. 字符串形式 argument ----------
console.log('=== 6. 字符串形式 argument ===');
check('字符串参数', renameOne('🇺🇸美国01', 'rename=美国:US'), '🇺🇸US01');
check('字符串中文参数', renameOne('🇺🇸美国01', '文本替换=美国:US'), '🇺🇸US01');

// ---------- 7. 非节点内容与容错 ----------
console.log('=== 7. 非节点内容与容错 ===');
const junk = 'hello world, not a subscription';
check('非节点内容原样返回', runIntegrated(junk, {}).out, junk);
check('空输入原样返回', runIntegrated('', {}).out, '');

// ---------- 8. 阻止QUIC ----------
console.log('=== 8. 阻止QUIC ===');
check('blockquic 开', fullLine('🇺🇸美国01', { blockquic: 'on'}).endsWith(',block-quic=true'), true);
check('blockquic 关', fullLine('🇺🇸美国01', { blockquic: 'off'}).endsWith(',block-quic=false'), true);
check('blockquic 默认不动', fullLine('🇺🇸美国01', {}).includes('block-quic'), false);

console.log(`\n通过 ${pass} / 失败 ${fail}`);
if (fail) process.exit(1);
