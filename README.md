# NodeRename — Loon 集成解析器

在 [mc2u 的资源解析器](https://github.com/mc2u/Loon)(`loon_resource_parser`)基础上,集成规则改名。不做自动识别,所有改名都在设置里配,通用性更强:以后新订阅有怪名字,不用改脚本,在订阅的解析器设置里加一条文本替换规则就行。

文本替换支持四种写法(都在 **文本替换** 这一项里,用英文逗号分隔多条规则):

| 写法 | 例子 | 效果 |
|---|---|---|
| 字面 `旧:新` | `🇭🇰【亚洲】香港03丨直连 \| 0.1x:香港03_0.1x pokemon` | 直接改名,所有含这段文字的节点都改 |
| 模板 | `🇭🇰【亚洲】$香港03$丨直连 \| $0.1x$:$香港03$+'_'+$0.1x$+'  pokemon'` | `$...$` 包裹要保留的文字,`'...'` 插入字面,`+` 连接,变成 `香港03_0.1x pokemon` |
| 正则 `/正则/` | `/【[^】]*】/:` | 删掉所有 `【】` 块;替换可用 `$1` `$2` `$&` |
| 示例 `旧全名=>新全名` | `🇺🇸美国01原生丨直连=>🇺🇸美国01原生` | 从两者差异推导规则,删掉所有节点的 `丨直连` |

## 两个文件

| 文件 | 作用 |
|---|---|
| `NodeRename.lpx` | 插件:元数据 + `[Argument]` 设置项(中文) + `[Script]`(把设置传给 `parser.js`) |
| `parser.js` | 解析器逻辑:订阅刷新时真正处理订阅的脚本(原版 + 规则改名) |

关键点:插件是靠 `.lpx` 里的 `[Script]` 把设置传给 JS 的:

```
generic then script("https://.../parser.js", {${pre}, ${suf}, ...}) with tag="NodeRename", timeout=${timeout}
```

Loon 把 `${参数名}` 换成设置值组成 `$argument` 对象传给 JS。之前那版 `.lpx` 只有 `[Argument]`、没有 `[Script]`,所以刷新后名字不变——这版修好了。

`reference/mc2u/` 里是原版解析器的原文件(`loon_resource_parser.lpx` / `loon_resource_parser.js`),供对照。

## 安装

仓库地址:`https://github.com/unyu/loon-node-rename-parser`。

### 方式一:插件形式(推荐)

在 Loon 里导入插件:

```
loon://import?plugin=https://raw.githubusercontent.com/unyu/loon-node-rename-parser/main/NodeRename.lpx
```

然后在订阅设置里把「解析器」选成 **NodeRename 集成解析器**。先在 pokemon² 上试,确认名字变了再换其他订阅;良心云要把原来那个解析器插件替掉。

### 方式二:直接当解析器脚本

订阅的 `parser-plugin` 填:

```
parser-plugin=https://raw.githubusercontent.com/unyu/loon-node-rename-parser/main/parser.js
```

或用导入链接:

```
loon://import?parser=https://raw.githubusercontent.com/unyu/loon-node-rename-parser/main/parser.js
```

### 方式三:全局解析器

主配置 `[General]` 里:

```
resource-parser = https://raw.githubusercontent.com/unyu/loon-node-rename-parser/main/parser.js
```

订阅开启 `parser-enabled=true` 即可。

### 本地测试(不用等 GitHub)

把 `parser.js` 放到 iPhone 的 Loon `Script` 目录(文件 App → 我的 iPhone → Loon → Script),在订阅的解析器列表里直接选它(或在订阅的 `argument=` 里写参数),刷新订阅看名字变没变。

## 配置(13 项)

在插件设置页改,或在订阅的 `argument=` 参数里写,用 `&` 连接多个:

```
argument="rename=香港:HK"
```

也支持 JSON 形式:`argument='{"rename":"香港:HK"}'`。

**参数名可用中文,也可用英文;布尔值可用 是/否、开/关、真/假、true/false。** 中文输入法下 `=` `&` 打成全角也没关系,会自动转半角。

**输入内容的设置支持空格:** 排序、排除用英文逗号或空格分隔都可以(`香港,日本,新加坡` 或 `香港 日本 新加坡`);文本替换的旧文本和新文本里本身就可以有空格(逗号才是规则分隔符)。

### 设置一览

| 设置项目 | 参数名 | 可选值 | 默认 | 说明 |
|---|---|---|---|---|
| 阻止QUIC | `blockquic` | `不动` `开` `关` | 不动 | 给节点加上 `block-quic`,开=阻止 QUIC(相当于 `block-quic=true`),关=不阻止(`block-quic=false`),不动=不改(仅 Loon 格式行) |
| 节点前缀 | `pre` | 任意字符 | 空 | 加到所有节点名开头;和名字之间缺分隔符时自动补一个空格,带 `-` `_` `·` 等连接符时直接拼 |
| 节点后缀 | `suf` | 任意字符 | 空 | 加到所有节点名末尾;和名字之间缺分隔符时自动补一个空格,带 `-` `_` `·` 等连接符时直接拼;是给**所有**节点无条件追加的 |
| 文本替换 | `rename` | 见下 | 空 | 所有改名都在这里配,支持四种写法:字面、模板、正则、示例(见顶部表格) |
| 节点排序 | `sort` | 关键词 | 空 | 按关键词先后顺序排序,逗号或空格分隔,如 `香港,日本,新加坡` |
| 排除节点 | `exc` | 关键词 | 空 | 名称含任一关键词即丢弃,逗号或空格分隔,如 `官网,0.1倍,20倍` |
| 去除 Emoji | `emoji` | 是/否 | 否 | 去掉节点名里的 Emoji 和旗标,不影响自定义加的 Emoji |
| User-Agent | `userAgent` | 任意字符 | Shadowrocket/3308 … | 仅在自定义 UA 开启时生效 |
| 禁用缓存 | `noCache` | 是/否 | 否 | 自定义 UA 拉不到节点时可开 |
| 自定义 UA | `ua` | 是/否 | 否 | 开启后用自定义 User-Agent,解析异常回退 |
| 导入节点 | `importNodes` | 节点链接 | 空 | 粘贴节点链接每行一个(vless://、anytls:// 等),与订阅合并后统一处理 |
| TLS 指纹 | `tlsProfile` | `不处理` `global` `default` `safari-ios18` `safari-ios-26` `chrome` `chrome147` | 不处理 | 修改订阅自带的指纹;safari-ios-26 和 chrome147 为 X25519MLKEM768 |
| 超时配置 | `timeout` | `30` `60` `120` `300` | 30 | 解析器超时时间(秒) |

处理顺序:去 Emoji → 文本替换(字面/模板/正则/示例) → 前缀 → 后缀,最后过滤(排除节点)和排序。所有改名都由设置里的规则决定,不做自动识别。

## 输入格式

- Loon 节点行(`Name = Trojan,...`)
- `ss://` `trojan://` `vmess://` `vless://` `hysteria2://` 等 URI 列表
- Base64 编码的上述内容
- Clash YAML(`proxies:` 列表,会转成 Loon 行;只支持 ss / trojan / vmess / vless / hysteria2)
- 不认识的格式原样返回,不破坏订阅;处理出错也返回原内容

## 通用性:按订阅单独设置

没有自动识别,所有改名都由设置里的规则决定,所以新订阅不用改脚本,在它的解析器设置里加规则就行。每个订阅的解析器设置是独立的:在订阅编辑页选了 NodeRename 之后,同一页的参数/设置里填的只对这个订阅生效,不同订阅可以各设各的规则。例如 pokemon² 的文本替换填 `丨直连:,【北美洲】:`,良心云填自己那套,互不干扰。

常见清理都是一条文本替换规则的事:

- 删怪词:`直连:,【中东】:,Trojan:`(冒号后留空就是删除)
- 删所有 `【】` 块:`/【[^】]*】/:`
- 改名:`香港:HK,日本:JP`

## 开发

```bash
./build.sh                    # 检查 parser.js 语法并跑测试
node test/test-integrated.js  # 跑测试(字面/模板/正则/示例 + 原版功能)
```

`parser.js` 是解析逻辑的唯一源码(原版 + 规则改名);`NodeRename.lpx` 是独立的插件文件(元数据 + `[Argument]` 设置项 + `[Script]`),不由 `build.sh` 生成,改设置项直接改 `.lpx`。`.lpx` 的正确性用 Loon 自带的 `loon_plugin_validate` 校验。

`parser-standalone-backup.js` 是之前独立版 `parser.js` 的备份(只有智能重命名,没有原版功能),供对照;`test/test-parser.js` 是它的旧测试。`parser-smart-backup.js` 是去掉智能重命名之前那版 `parser.js` 的备份。

## License

MIT(原版解析器部分遵循其原作者许可)
