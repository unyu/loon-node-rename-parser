# NodeRename — Loon 集成解析器

在 [mc2u 的资源解析器](https://github.com/mc2u/Loon)(`loon_resource_parser`)基础上,只加了空格支持。

## 两个文件

| 文件 | 作用 |
|---|---|
| `NodeRename.lpx` | 插件:元数据 + `[Argument]` 设置项(中文) + `[Script]`(把设置传给 `parser.js`) |
| `parser.js` | 解析器逻辑:订阅刷新时真正处理订阅的脚本(原版 + 空格支持) |

关键点:插件是靠 `.lpx` 里的 `[Script]` 把设置传给 JS 的:

```
generic then script("https://raw.githubusercontent.com/unyu/loon-node-rename-parser/main/parser.js", {${pre}, ${suf}, ...}) with tag="NodeRename", ...
```

## 安装

### 方式一:插件形式(推荐)

在 Loon 里打开安装链接:

```
loon://import?plugin=https://raw.githubusercontent.com/unyu/loon-node-rename-parser/main/NodeRename.lpx
```

装好后,在订阅的编辑页把 解析器 选成 NodeRename,在同一页的 参数/设置 里填规则,刷新订阅。

### 方式二:直接当解析器脚本

把 `parser.js` 的链接填到订阅的 解析器 字段,或在订阅的 `argument=` 里写参数:

```
https://raw.githubusercontent.com/unyu/loon-node-rename-parser/main/parser.js
```

### 方式三:全局解析器

在 Loon 配置 `[General]` 里写:

```
resource-parser = https://raw.githubusercontent.com/unyu/loon-node-rename-parser/main/parser.js
```

订阅开启 `parser-enabled=true` 即可。

### 本地测试(不用等 GitHub)

把 `parser.js` 放到 iPhone 的 Loon `Script` 目录(文件 App → 我的 iPhone → Loon → Script),在订阅的解析器列表里直接选它(或在订阅的 `argument=` 里写参数),刷新订阅看名字变没变。

## 配置(12 项)

在插件设置页改,或在订阅的 `argument=` 参数里写,用 `&` 连接多个:

```
argument="rename=香港:HK"
```

也支持 JSON 形式:`argument='{"rename":"香港:HK"}'`。

**参数名可用中文,也可用英文;布尔值可用 是/否、开/关、真/假、true/false。** 中文输入法下 `=` `&` 打成全角也没关系,会自动转半角。

**输入内容的设置支持空格:** 排序、排除用英文逗号或空格分隔都可以(`香港,日本,新加坡` 或 `香港 日本 新加坡`);文本替换的旧文本和新文本里本身就可以有空格(逗号才是规则分隔符);多个空格不合并,原样保留。

| 设置项目 | 参数名 | 可选值 | 默认 | 说明 |
|---|---|---|---|---|
| 节点前缀 | `pre` | 任意字符 | 空 | 加到所有节点名开头;和名字之间缺分隔符时自动补一个空格,带 `-` `_` `·` 等连接符时直接拼 |
| 节点后缀 | `suf` | 任意字符 | 空 | 加到所有节点名末尾;和名字之间缺分隔符时自动补一个空格,带 `-` `_` `·` 等连接符时直接拼 |
| 文本替换 | `rename` | `旧:新,旧2:新2` | 空 | 查找替换;`:` 分旧新,逗号分规则,如 `香港:HK,日本:JP`;匹配字面 `:`、`,`、`\` 写成 `\:`、`\,`、`\\` |
| 节点排序 | `sort` | 关键词 | 空 | 按关键词先后顺序排序,逗号或空格分隔,如 `香港,日本,新加坡` |
| 排除节点 | `exc` | 关键词 | 空 | 名称含任一关键词即丢弃,逗号或空格分隔,如 `官网,0.1倍,20倍` |
| 去除 Emoji | `emoji` | 是/否 | 否 | 去掉节点名里的 Emoji 和旗标,不影响自定义加的 Emoji |
| 显示倍率 | `bl` | 是/否 | 是 | 把节点名里的倍率归一化成 数字x 的形式,如 `_0.1x`、`\| 0.1x`、`\| x0.1`、`【2x】`、末尾 `2x`、`ˣ²`、粘连 `0.5x`(如 `日本010.5x`)都认,1x 不显示;关闭后原样保留 |
| User-Agent | `userAgent` | 任意字符 | Shadowrocket/3308 … | 仅在自定义 UA 开启时生效 |
| 禁用缓存 | `noCache` | 是/否 | 否 | 自定义 UA 拉不到节点时可开 |
| 自定义 UA | `ua` | 是/否 | 否 | 开启后用自定义 User-Agent,解析异常回退 |
| 导入节点 | `importNodes` | 节点链接 | 空 | 粘贴节点链接每行一个(vless://、anytls:// 等),与订阅合并后统一处理 |
| TLS 指纹 | `tlsProfile` | `不处理` `global` `default` `safari-ios18` `safari-ios-26` `chrome` `chrome147` | 不处理 | 修改订阅自带的指纹;safari-ios-26 和 chrome147 为 X25519MLKEM768 |
| 超时配置 | `timeout` | `30` `60` `120` `300` | 30 | 解析器超时时间(秒) |

处理顺序:去 Emoji → 前缀 → 后缀 → 文本替换 → 倍率归一化(只有文本替换没动倍率时才做) → 重名处理。

**重名说明:** 处理后同名的节点在核心后面加角标区分,如 `香港01`、`香港01²`、`香港01³`;角标在倍率和后缀前面,如 `香港01² 2x Pokemon²`,不会加到倍率或后缀上面,也不会让 Loon 在末尾贴数字(`香港011`、`香港01后缀1`)。倍率不同的同名节点不算重名(如 `香港01 2x` 和 `香港01 0.1x` 各留各的);`【1x】` 去掉后和无倍率的重名也会区分。无新增设置项,默认开启。

**空格说明:** Loon 的输入框会裁掉首尾空格,所以节点后缀框里直接加前导空格没用;要用文本替换补空格,在文本替换里加一条 ` Pokemon²:   Pokemon²`(把后缀前的一个空格扩成三个),如果这是唯一一条规则,在前面再加一条占位规则(如 `美国:美国,`),不然 Loon 会把开头的空格也裁掉。

## 输入格式

- Loon 节点行(`Name = Trojan,...`)
- `ss://` `trojan://` `vmess://` `vless://` `hysteria2://` 等 URI 列表
- Base64 编码的上述内容
- Clash YAML(`proxies:` 列表,会转成 Loon 行;只支持 ss / trojan / vmess / vless / hysteria2)
- 不认识的格式原样返回,不破坏订阅;处理出错也返回原内容

## 按订阅单独设置

每个订阅的解析器设置是独立的:在订阅编辑页选了 NodeRename 之后,同一页的参数/设置里填的只对这个订阅生效,不同订阅可以各设各的规则。

## 开发

```bash
./build.sh                    # 检查 parser.js 语法并跑测试
node test/test-integrated.js  # 跑测试(字面文本替换 + 空格支持 + 原版功能)
```

`parser.js` 是解析逻辑的唯一源码(原版 + 空格支持);`NodeRename.lpx` 是独立的插件文件(元数据 + `[Argument]` 设置项 + `[Script]`),不由 `build.sh` 生成,改设置项直接改 `.lpx`。`.lpx` 的正确性用 Loon 自带的 `loon_plugin_validate` 校验。

`parser-standalone-backup.js` 是之前独立版 `parser.js` 的备份(只有智能重命名,没有原版功能),供对照;`test/test-parser.js` 是它的旧测试。`parser-smart-backup.js` 是带智能重命名那版 `parser.js` 的备份。`parser-template-backup.js` 是带模板/正则/示例写法那版 `parser.js` 的备份。

## License

MIT(原版解析器部分遵循其原作者许可)
