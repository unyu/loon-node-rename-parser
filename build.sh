#!/bin/bash
# 检查 parser.js 语法并跑测试
# parser.js 是集成解析器:mc2u loon_resource_parser(原版)+ 智能重命名。
# NodeRename.lpx 是独立的插件文件(元数据 + [Argument] 设置项 + [Script]),
# 不再由 parser.js 生成。Loon 的 .lpx 必须是 INI 格式,不能直接放 JS。
# .lpx 的正确性用 Loon 自带的 loon_plugin_validate 校验。
set -e
cd "$(dirname "$0")"
node --check parser.js && echo "parser.js 语法 OK"
node test/test-integrated.js 2>&1 | tail -3
echo "NodeRename.lpx: $(wc -c < NodeRename.lpx) bytes (独立文件,需用 loon_plugin_validate 校验)"
