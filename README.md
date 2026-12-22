# NodeRename — Loon 集成解析器

在 [mc2u 的资源解析器](https://github.com/mc2u/Loon)(`loon_resource_parser`)基础上,集成了智能重命名(rename.js + NodeRename)。

订阅刷新时,节点名统一改写成直观格式,各部分用空格分隔:

```
旗标 地区 线路 [倍率] [机场]
```

| 原名 | 改写后 |
|---|---|
| 🇺🇸美国高速03_0.1x. LXY | 🇺🇸 美国 高速03 0.1x LXY |
| 🇺🇸美国洛杉矶1号 \| x0.1. JiSu | 🇺🇸 美国 洛杉矶01 0.1x JiSu |
| 🇺🇸美国01原生【2x】. Pokemon² | 🇺🇸 美国 01 原生2x Pokemon² |
| 🇯🇵新加坡02Trojan. Pokemon¹ | 🇸🇬 新加坡 02 Pokemon¹ |
| 🇨🇳台湾高速01. LXY | 🇹🇼 台湾 高速01 LXY |
| 🇹🇼台湾｜推特专线. JiSu | 🇹🇼 台湾 推特专线 JiSu |
| 🇭🇰香港01【1x】. Pokemon¹ | 🇭🇰 香港 01 Pokemon¹ |

1x 不标注;原生 IP 标在倍率前面(`原生2x`);旗标和地名对不上的按地名修正(修掉了 rename.js 里台湾变 🇨🇳 的 bug);重名自动加 `(2)` `(3)` 区分。

## 两个文件

| 文件 | 作用 |
|---|---|
| `NodeRename.lpx` | 插件:元数据 + `[Argument]` 设置项(中文) + `[Script]`(把设置传给 `parser.js`) |
| `parser.js` | 解析器逻辑:订阅刷新时真正处理订阅的脚本(原版 + 智能重命名) |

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

## 配置(20 项)

在插件设置页改,或在订阅的 `argument=` 参数里写,用 `&` 连接多个:

```
argument="out=us&blkey=GPT>AI+NF"
```

也支持 JSON 形式:`argument='{"out":"us","blkey":"GPT>AI"}'`。

**参数名可用中文,也可用英文;布尔值可用 是/否、开/关、真/假、true/false。** 中文输入法下 `=` `&` 打成全角也没关系,会自动转半角。

**输入内容的设置支持空格:** 排序、排除用英文逗号或空格分隔都可以(`香港,日本,新加坡` 或 `香港 日本 新加坡`);保留关键词用 `+` 或空格分隔(`GPT+NF` 或 `GPT NF`);文本替换的旧文本和新文本里本身就可以有空格(逗号才是规则分隔符)。

### 智能重命名(新增,8 项)

| 设置项目 | 中文参数名 | 英文参数名 | 可选值 | 默认 | 说明 |
|---|---|---|---|---|---|
| 智能重命名 | `智能重命名` | `smart` | 是/否 | 是 | 总开关;关了只做原版的事(文本替换/前后缀/排序/排除) |
| 地区输出格式 | `输出格式` | `out` | `中文` `英文缩写` `仅国旗` `英文全称` | 中文 | 地区那段输出成什么样 |
| 分隔符 | `分隔符` | `sep` | 任意字符 | 一个空格 | 各部分之间的分隔符 |
| 显示倍率 | `显示倍率` | `bl` | 是/否 | 是 | 显示倍率,1x 不显示 |
| 标注原生 | `标注原生` | `native` | 是/否 | 是 | 原生 IP 的节点标成 `原生Nx`,如 `原生2x` |
| 保留关键词 | `保留关键词` | `blkey` | `词1+词2>新名` | 空 | 保留在名字里的关键词,`+` 或空格分隔,`>` 改名,如 `GPT>AI+NF`;也可以用来保留 IPLC、家宽、Game 这类特殊标记 |
| 指定机场 | `指定机场` | `provider` | 任意文字 | 空 | 没有机场后缀的节点统一补上这个机场名,如 pokemon² 的节点原始名字里没有 `Pokemon²`,填 `Pokemon²` 就都加上;名字里已经有后缀的节点不受影响 |
| 阻止QUIC | `阻止QUIC` | `blockquic` | `不动` `开` `关` | 不动 | 给节点加上 `block-quic`,开=阻止 QUIC(相当于 `block-quic=true`),关=不阻止(`block-quic=false`),不动=不改(仅 Loon 格式行) |

### 原版设置(mc2u,保留 12 项)

| 设置项目 | 参数名 | 可选值 | 默认 | 说明 |
|---|---|---|---|---|
| 节点前缀 | `pre` | 任意字符 | 空 | 加到所有节点名开头;和名字之间缺分隔符时自动补一个(默认空格),带 `-` `_` `·` 等连接符时直接拼 |
| 节点后缀 | `suf` | 任意字符 | 空 | 加到所有节点名末尾;和名字之间缺分隔符时自动补一个(默认空格),带 `-` `_` `·` 等连接符时直接拼。注意:后缀是给**所有**节点无条件追加的,和 指定机场 不同——指定机场只给没有机场后缀的节点补上,已有的不受影响;想给节点加机场名用 指定机场,不要用后缀 |
| 文本替换 | `rename` | `旧:新,旧2:新2` | 空 | 查找替换;`:` 分旧新,逗号分规则,如 `香港:HK,日本:JP`;匹配字面 `:`、`,`、`\` 写成 `\:`、`\,`、`\\`;专门用来清智能改名漏掉的怪东西。支持**正则**:旧文本写成 `/正则/` 或 `/正则/i`,替换里可用 `$1` `$2` `$&` 引用,如 `/【[^】]*】/:` 删掉所有 `【】` 块。支持**示例**:写 `旧全名=>新全名`,会从两者差异推导规则并应用到所有含相同内容的节点,如 `🇺🇸美国01原生丨直连=>🇺🇸美国01原生` 就会删掉所有节点的 `丨直连` |
| 节点排序 | `sort` | 关键词 | 空 | 按关键词先后顺序排序,逗号或空格分隔,如 `香港,日本,新加坡` |
| 排除节点 | `exc` | 关键词 | 空 | 名称含任一关键词即丢弃,逗号或空格分隔,如 `官网,0.1倍,20倍` |
| 去除 Emoji | `emoji` | 是/否 | 否 | 去掉节点名里的 Emoji 和旗标,不影响自定义加的 Emoji |
| User-Agent | `userAgent` | 任意字符 | Shadowrocket/3308 … | 仅在自定义 UA 开启时生效 |
| 禁用缓存 | `noCache` | 是/否 | 否 | 自定义 UA 拉不到节点时可开 |
| 自定义 UA | `ua` | 是/否 | 否 | 开启后用自定义 User-Agent,解析异常回退 |
| 导入节点 | `importNodes` | 节点链接 | 空 | 粘贴节点链接每行一个(vless://、anytls:// 等),与订阅合并后统一处理 |
| TLS 指纹 | `tlsProfile` | `不处理` `global` `default` `safari-ios18` `safari-ios-26` `chrome` `chrome147` | 不处理 | 修改订阅自带的指纹;safari-ios-26 和 chrome147 为 X25519MLKEM768 |
| 超时配置 | `timeout` | `30` `60` `120` `300` | 30 | 解析器超时时间(秒) |

处理顺序:先智能重命名(地区识别、旗标修正、倍率归一化、原生标注、机场后缀、重名区分),再走原版那套(去 Emoji → 文本替换 → 前缀 → 后缀),最后过滤(排除节点)和排序。这样你以前写的文本替换规则还能继续用,专门兜底智能改名漏掉的怪东西。

## 输入格式

- Loon 节点行(`Name = Trojan,...`)
- `ss://` `trojan://` `vmess://` `vless://` `hysteria2://` 等 URI 列表
- Base64 编码的上述内容
- Clash YAML(`proxies:` 列表,会转成 Loon 行;只支持 ss / trojan / vmess / vless / hysteria2)
- 不认识的格式原样返回,不破坏订阅;处理出错也返回原内容

## 通用性:怪东西清理和按订阅单独设置

清理是通用的,不针对某个机场:

- 所有 `【】` 分组标记都去掉(如 `【北美洲】`、`【欧洲】`、`【亚太】`;倍率 `【2x】` 会先被提取成倍率,不受影响)
- `丨`、`｜` 当分隔符处理;`丨` 后面的协议词(V06/Vless 等)保留成词,`直连` 去掉
- `Trojan`、`三网优化` 这类通用怪词去掉;旗标按地名修正(`🇯🇵新加坡`→`🇸🇬`、`🇨🇳台湾`→`🇹🇼`)

以后新订阅有别的怪东西,不用改脚本,用 **文本替换** 兜底就行:`rename` 里写 `怪词:`(冒号后留空就是删除),多个规则用英文逗号分隔,如 `直连:,【中东】:`。每个订阅的解析器设置是独立的:在订阅编辑页选了 NodeRename 之后,同一页的参数/设置里填的只对这个订阅生效,所以不同订阅可以各设各的 `指定机场`、`保留关键词`、`文本替换`。例如 pokemon² 填 `指定机场=Pokemon²`,良心云什么都不填(名字里本来就有 LXY)。

## 开发

```bash
./build.sh                    # 检查 parser.js 语法并跑测试
node test/test-integrated.js  # 跑测试(103 个真实节点名 + 各配置项 + 空格分隔符)
```

`parser.js` 是解析逻辑的唯一源码(原版 + 智能重命名);`NodeRename.lpx` 是独立的插件文件(元数据 + `[Argument]` 设置项 + `[Script]`),不由 `build.sh` 生成,改设置项直接改 `.lpx`。`.lpx` 的正确性用 Loon 自带的 `loon_plugin_validate` 校验。

`parser-standalone-backup.js` 是之前独立版 `parser.js` 的备份(只有智能重命名,没有原版功能),供对照;`test/test-parser.js` 是它的旧测试。

## License

MIT(原版解析器部分遵循其原作者许可)
