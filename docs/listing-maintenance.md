# 全托上架脚本：构建与交接

当前发行版 **v1.7.24**，稳定入口为根目录 `商品上架全托版自改版.user.js`，对应副本在 `versions/商品上架全托版自改版.1.7.24.user.js`。操作步骤见[使用说明](../商品上架全托版自改版-说明.md)。

## 维护入口

Mac 维护目录为仓库同级的 `../yang-base/`。由 v1.7.22 可读模块恢复，修改前重建与原发行文件逐字节一致，基线备份为同级的 `yang-base-1.7.22-backup.zip`。Mac 使用 `build.py` 注入版本并组装模块，再运行 `bundle.py` 检查并输出。表格文件读取与图片匹配在 `files.js`，模板采集入口在 `capture.js`，队列在 `listing-queue.js`，面板初始化和定时刷新在 `panel.js`。Windows 工程未随本次同步，后续构建须先对齐 v1.7.24，防止旧工程覆盖队列和定制设置。

发行仓库只保存安装产物、版本副本和回归测试。原 Windows 维护机源码在 `G:\workbuddy工作目录\2026-12-04-15-50-31\temu\yang-base`；Mac 使用上方同级源码目录。缺少当前机器对应源码目录时不能按本链重建；不要直接编辑打包文件、上层旧原型或 `upstream/` 原版。源码目录不随发行仓库推送，修改前先备份；`D:\临时备份` 是 Windows 维护机的备份约定，Mac 使用本机可用目录。

| 修改内容 | 源码位置 |
|---|---|
| 模板采集、查询转提交、条码与尺码表、草稿回读 | `template-model.js`；采集入口在 `capture.js`，编辑页按钮在 `template-ui.js` |
| 查重、双款调度、图片核验、草稿与正式提交 | `main-run.js` |
| 图片匹配、JPEG/MD5 与上传 | `files.js` 的 `resolveImageFile` / `computeFileInfo`；`local-adapter.js` 的 `storeImage` |
| 浮层、图序价格、自动携带合规声明、进度 | `wizard-ui.js` |
| 续跑账本、本次结果、CSV 与时间 | `resume-ledger.js` |

## 模板与提交字段

原版依赖本地下载器与公共库。自改版直接读取 `product/query`，用 `buildTemplateModel` 将查询字段转成提交字段，再用 `buildListingSubmitModel` 复制成每款独立的提交体。二者不是同一数据模型，不能把查询 `result` 原样提交，也不能把改版描述成仅修改原版界面。

- 商品属性：`productPropertyList` → `productPropertyReqs`；规格属性：`productSpecPropertyVOS` → `productSpecPropertyReqs`。
- 主销售规格：`productSkcSpecList` → `mainProductSkuSpecReqs`；每个 SKU：`productSkuSpecList` → `productSkuSpecReqs`。保留零值、规格 ID 与每行对应关系。
- 仓储、产地、包装、成分等保留模板值和接口单位。新款的标题、货号、商品图片与提交价格按本批输入替换；原商品身份和原商品图片不套入新品。
- 每个 SKU 保留模板条码的值、类型、顺序和前导零。旧模板缺失条码字段时，每批只读一次 `sourceProductId` 原商品，用 `parentSpecId + specId` 唯一匹配后补入本批副本，不改已存模板。明确的空条码列表保持为空；无法唯一匹配或缺原商品 ID 时停止并提示重存模板。
- `sizeTemplateIds` 与 `showSizeTemplateIds` 保留现有列表；缺失或 `null` 转为 `[]`，非数组拒绝。格式正确不证明平台一定允许该类目没有尺码表。
- `templateFormat: 2` 才可运行。早期格式不完整应重存原商品模板，不能靠加版本标记恢复丢失数据。

## 合规声明与界面

面板每次打开页面默认收起；展开是宽浮层，总进度位于顶部，收起不停止任务。v1.7.21 起不显示「上架设置」、声明链接和勾选框。正式上架与正式失败重跑在用户确认本批上架后自动携带商品合规声明，不读取 v1.7.19 的旧开关键 `yangLocal:<mallId>:listing:complianceEnabled`，旧值为 false 也不会阻止提交。

「只存草稿／正式上架」选择保存到独立店铺键 `yangLocal:<mallId>:listing:actionMode`。每次切换即保存，刷新或重建面板恢复选择；首次或无效值默认草稿。恢复正式上架选择不会自动启动，普通上架与正式失败重跑都要再次确认。协议版本为 `V1.0`，地址为 `https://bdl.cdnfe.com/upload_bdl/seller-protocol/00f56a69-7bee-4768-8cef-e1682ffd58e3.html`，正式请求发送 `productComplianceStatementReq`；草稿移除该字段，不沿用模板旧声明。

图序直接填数字，支持空格或逗号。每 SKU 单独设置图片与价格；「管理模板 → 编辑规则」可保存或取消修改。v1.7.22 起，SKU 主图编号可超出轮播、详情和素材图编号范围，例如目录含 `07_尺寸图.png` 时可填 7；运行时按文件名严格查图，缺图或序号歧义会报错。

## 执行、续跑与结果

每批两个工作位，每款最多六个图片任务。图回执按本款序号、MD5、URL 归位，款内串行写账本。先查重、准备并核图，再进入共用串行队列创建或复用草稿及最终写入。

`skc/pageQuery` 通过 XHR 和 `skuExtCodes` 查询，避免页面 fetch 被扩展改写。接口失败或返回不完整时停止该款，不把异常当作没有重复商品。新素材先用 `material/create` 查重，未命中依次 POST `general_auth/get_signature` 与 FormData `/api/galerie/v3/store_image`；图片 URL 取返回 JSON 顶层 `url`。

- 写请求前先记意图。`draft/add` 或最终提交回执不明进入 `uncertain`，不能自动重发或删除草稿。
- 草稿保存走 `product/draft/save`，之后 `draft/query` 回读关键字段；不一致或查询失败为待核对。
- 正式上架走 `product/add`，不以草稿回读或进度 100% 证明上架成功。
- 同表同操作完成后再跑为重复跳过；存草稿与正式上架是不同操作，可复用原草稿。失败续跑应使用原表和原文件夹，保留文件名、货号及文件属性，不靠换货号绕过查重。
- Web Lock 只协调同一浏览器配置下同店任务，不覆盖其他设备、配置或插件。

`runRows` 记录本轮决定，持久记录保留历史完成状态。面板和 CSV 先显示本次成功、失败或跳过，累计成功单列；不为显示跳过覆盖旧成功。CSV 的 `draftSavedAt`、`publishedAt` 是脚本确认对应成功的时间，缺失不猜填。人工标记、导出时间和跳过时间不能冒充成功时间。

上传记录使用独立店铺键 `yangLocal:<mallId>:listing:uploadLog`，保留最新 30 次。开始、结束更新同一个记录，结果取本轮 `runRows`，不把历史成功当本次成功。记录包含表格名、所选图片顶层目录名、操作、开始／结束时间及结果，可在进度区查看和下载 TXT；刷新恢复。目录输入只能提供 `webkitRelativePath`，不含盘符和完整路径。日志保存异常单独提示，不改变商品账本或提交结果。

## 常见错误定位

| 提示 | 检查与下一步 |
|---|---|
| `pageItems` 或查货号失败 | 核对实际版本与本次结果；v1.7.15 起查重走 XHR。不完整查询停止当前款，保留原草稿。 |
| `Product SKU barcode cannot be empty` | 核对原商品对应 SKU 条码及已存模板字段；v1.7.16 起继承条码并补读旧模板缺失值。 |
| `Size Chart ID List cannot be empty` | v1.7.17 起发送数组格式；若仍报错，在原商品检查平台要求的尺码表并重存模板。 |
| 合规声明未签署 | v1.7.21 起正式提交自动携带声明，不展示设置。核对面板版本和本次回执。 |
| 待核对 | 先按货号查草稿箱或商品列表，确认结果后再人工标记；不自动重发。 |

不能仅凭用户粘贴的一条错误或单笔历史时间判定其来源。核对同一店铺、商品、本次记录和当前界面；不同阶段的旧错误不能当作本次提交回执。

## 定制开关及工艺转换

v1.7.24 按 TEMU 编辑页 8577.f98c9577.chunk.js 转换。将查询字段 `productWhExtAttr.personalizationSwitch` 放到请求顶层 `personalizationSwitch`，开启时将 `productSaleExtAttr.productCustomizationTechnology` 转到 `productSaleExtAttrReq.customizedTechnologyReq`，仅带 technologyType、firstType、twiceType。旧模板若保留工艺却缺开关，运行前读取对应原商品验证，仅补提交副本。原商品无法验证时禁止按普通商品继续。组合工艺至少包含两个不同的子工艺。

佳同 3.7.8 的模板转换也将定制开关放在顶层，并单独转换工艺。杨总创建模板脚本 2026.1209.1 将查询结果交给本地下载器，多并发版 2026.1227.1 与动态 SKU 版 2026.1217.1 复用模板，未验证下载器内部转换。

定制草稿随原有回读校验。正式提交成功后按新 SPU 查询开关与工艺，未确认则转为待核对并停止后续提交。买家定制内容另行维护。已用真实编辑页只读数据核对差异，使用离线模拟验证新旧模板、普通商品、工艺丢失与队列暂停，未实店发布验证。

## 构建与发行

1. 在 `yang-base/build.py` 提升 `SCRIPT_VERSION`，修改对应模块。
2. 依次运行 `python -X utf8 build.py`、`python -X utf8 bundle.py`。
3. 将生成的 `商品列表-上架商品-多并发-纯浏览器.user.js` 复制到稳定入口及对应版本副本；旧副本不改。
4. Mac 在发行仓库运行 `node tests/listing-queue-ui.cjs`（需 Playwright 和 Chrome），搭配下方单元测试。原 Windows 源码目录运行 `node modecheck.cjs`、`node ledger.test.cjs`、`node resume-smoke.cjs`；后者用隔离 Chromium 和模拟接口。
5. 发行仓库运行 `node --test tests/listing-concurrency.test.cjs tests/listing-specs.test.cjs tests/listing-upload.test.cjs` 及 [AGENTS.md](../AGENTS.md) 要求的检查。比较稳定入口和新版副本 SHA-256，核对头部、面板版本和更新地址，再提交推送。

禁止用真实正式发布来验证改动；文档修改不需要重发脚本或提高版本。

## 验证范围

- v1.7.23 使用隔离 Chromium 拦截全部请求，验证队列接续、上移和移除、重复拦截、入队确认与取消、停止后继续、切店、回执不明、限流恢复和再次限流、草稿回读、配置变化和缺图。未做真实发布。

- v1.7.21 已通过发行仓库 81 项测试、隔离浏览器 51 项、账本 28 项，以及模式、语法和产物哈希检查。模拟覆盖声明控件不显示、自动携带协议、取消与重跑确认、草稿／正式上架模式按店保存和面板恢复不运行，两款各六图的素材请求峰值 12，商品写请求峰值 1。
- 2026-12-09 用户反馈单款实店正式上传成功，并提供新商品编辑链接（`productId=58664654599`）。用户随后自行核对，取消了助手的两商品比较；助手没有完成逐字段在线比较，不能据此宣布所有字段一致、审核通过或前台在售。v1.7.21 的界面、模式记忆和上传记录改动只做过模拟验证。
- 同一单 SKU 靠垫提交模板、六张方图、相同草稿号和价格下，执行杨总原版与改版逐款组装代码，结构化比较仅新版多出本款英文标题 `productI18nReqs`。该比较从同一提交模板开始，不覆盖下载器内部转换、所有类目或实店完整请求。
- 杨总原版 `LIMIT_COUNT=2` 是两个任务包，包内逐款。佳同 3.9.3 所检查调度路径本地测到两款 × 六图，客户端读图日志不能证明发往 TEMU 的实际并发或吞吐量。两者均非本脚本运行依赖。实店大批量速度、限流和全类目字段兼容未验证。

## 文件夹成功标记：可行性研究（未实现）

2026-12-09 用户提出商品文件夹成功后追加 `(已上传)`，本阶段仅研究，不修改运行功能。当前选目录使用 `input[type=file].webkitdirectory`，只得到 `File` 与 `webkitRelativePath`，没有本地改名权限。隔离 Chrome 158 功能探针确认 `FileSystemDirectoryHandle.prototype.move` 为 `undefined`；[Chrome 官方 File System Access 文档](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access)也说明 move 尚不支持目录，不能承诺改用目录选择器就能原地改名。

可行路径是本地 PowerShell 辅助脚本读取导出 CSV 后改名，或通过受限定的本地服务在批次结束时自动改名；普通网页脚本或扩展本身不能直接完成。标记只针对对应商品正式提交已确认成功的目录，失败、待核对及仅存草稿不记为已上传；父目录只有内部全部商品均确认完成才可标记。重复跳过不等于本次上架成功，需核对历史正式提交记录。

改名要在本批结束后统一处理。当前子目录匹配要求文件夹名与表格 A 列完全一致，顶层目录名也参与批次指纹；实现前需兼容固定后缀、避免重复追加与同名冲突、保留原批次和货号，并确认结果映射、读写授权范围及改名后的续跑。禁止通过复制整个目录后删除原目录来模拟改名。
