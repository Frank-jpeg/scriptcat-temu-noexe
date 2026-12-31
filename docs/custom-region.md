# TEMU 批量设置定制区域

独立脚本 `temu-custom-region.user.js`，当前版本 `1.4.0`。在商品列表人工框选，后台上传区域图并绑定全部 SKU。两种模式均不需要图片文件夹或上架脚本联动，不修改库存。文字模式导入生图 JSON 后自动匹配货号、定位区域和填入颜色及字体，每款独立提交。

## 安装与使用

1. [安装或更新脚本](https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-custom-region.user.js)，刷新[商品列表](https://agentseller.temu.com/goods/list)，点右侧「定制区域」。面板标题应显示 `v1.4.0`。
2. 顶部先选「图片定制」或「文字定制」，再点「开始扫描全部商品」。打开或重新展开面板不会自动扫描，首次选择模式也不会发出扫描请求。开始后跨页扫描，接近全屏横排展示 3 款，已读取的款先展示。默认第 2 张轮播图作为白底背景，可逐款换图。
3. 单人画一个框，双人画两个框，最多 10 个。框不能重叠或相接。拖框移动、拖角缩放，选中后点「删框」，点「撤销」恢复上一步。点「放大」精细调整，返回后框选保留。
4. 图片模式每款独立点「提交」。该卡片立即移出并在原位置补下一款，另外两款的图片、位置和框选保持不变。补图读取与后台上传独立。没有下一款时保留空位置，后续扫描到新款再补入。
5. 图片模式后台同时处理 2 款，每款内部依次上传、创建模板、绑定全部尺码并回读核对。后台最多容纳 8 款（含正在处理），超过两款的任务等待空位，任一款结束后立即补入下一款。可继续画其他款。一款失败后继续处理其余任务，展开底部「异常」处理失败项。
6. 「下一组 3 款」切换整组，存在未提交框选时先确认丢弃。收起面板不停止后台保存，后台归零前请勿刷新、切店、离开或关闭页面。

画布获得焦点后可用 `Enter` 提交当前款。Mac 用 `⌘Z` 撤销，Windows 用 `Ctrl+Z`。`Backspace` / `Delete` 删除选中的框。

图片模式的每个区域都要求买家上传图片。仅支持已开启定制的全托单 SKC 商品。已配置或已有尺码绑定的款跳过，不覆盖原配置。脚本不改变定制开关、工艺、标题、价格或库存，生命周期 3 保持独立。

## 文字模式与批次 JSON

1. 选顶部「文字定制」，导入生图软件的 `_文字定制参数.json`，再点「开始扫描全部商品」。打开、选模式和导入均不自动扫描。也可输入 SPU ID 直接查找一款。
2. 按 SKC 货号匹配，自动读取商品第 2 张轮播白底图、应用区域、DynaPuff、颜色、居中、15 字上限和必填设置。文字模式锁定第 2 张图，不读取本地图片。
3. 查看三个横排卡片，区域无需重新手画。需要时拖动、缩放或数值微调，再逐款点「提交」。卡片原位补下一款，后台同时处理 2 款。
4. 创建后先回读文字模板，通过后绑定全部 SKU，再回读模板和全部尺码。已有绑定不覆盖。

文字模式只将批次匹配款加入待处理队列，图片模式仍扫描全店。已展示卡片及图片框选不会因导入而删除。未匹配款在报告中显示，可稍后刷新最新商品或按 SPU 定位。重复货号、半托商品、已有配置和待核对记录不自动处理。

### 导入格式

支持生图软件真实格式，见 [示例](../examples/custom-region-text-batch.json)。

- 顶层 `version:1`、`coordinate_unit:"pixel"`、`products` 数组。最多 10000 款、5 MB。
- `skc` 是货号字符串，匹配商品列表 `extCode`，只去首尾空格，保留大小写和前导零。`type` 为 `text`。
- `image_width` / `image_height` 为原始底图宽高，800–2000 整数。`region` 中 `x`、`y`、`width`、`height` 是最终白底图坐标，不再套 `transform`。
- `font` 默认 `DynaPuff`，`alignment` 默认 `center`，`maxLength` 默认 15，`required` 默认 `true`。支持 `left` / `center` / `right`、正整数字数和布尔必填值。明确空值不补默认。
- `color` 必填，支持 `#RRGGBB`。每款一种纯色，不同款颜色独立。
- `base_image`、`folder`、`transform`、`font_size`、`font_weight`、`font_width`、`subject_text_origin` 仅供生图参考，不读取本地图片，不当作平台字段。
- `carousel_index` 缺失默认 2，明确指定时只接受 2。

兼容原 `schemaVersion:1,items` 协议，使用 `skcExtCode`、`baseImage:{width,height,carouselIndex:2}` 和 1–10 个 `regions`。旧协议中的本地 `path`、额外 `url` 或其他轮播序号会被拒绝。调整结果导出为该标准协议，文件名 `文字定制批次-调整后.json`，可再次导入。

平台上架处理会放大图片。2026-12-31 核对本批次第 30 款，线上第 2 张图为 1200×1200，导出图为 1024×1024，内容一致。宽高比完全一致时按坐标两端点等比例换算并取整，卡片显示换算尺寸。宽高比不同则停止应用。换算后区域不得越界、重叠或相接。

文字微调、底图与图片模式分别保留。新批次不覆盖已有文字框，提交按钮暂停，点「重新应用导入」确认后才使用新批次。清除批次保留当前框。刷新后批次和框不恢复，刷新前导出。DynaPuff 从官方列表获取，字体预览加载失败时用系统字体示意，提交仍使用已确认的官方字体 ID。画布 `Your Name` 用于位置预览，最终买家排版以平台为准。

### 平台字段与验证依据

2026-12-31 从官方商品配置页面加载的资源核对以下模型。

- `6389.ffc90b95.chunk.js` 的 `31855` 枚举。文字区域 `type:2`，图片区域 `type:1`。左 / 中 / 右为 `textAlign:1/2/3`，标准字体查询 `type:1`。
- `6801.dc3c2b6d.chunk.js` 的 `30227.m` 转换。区域提交 `elements:[{lengthLimit,textAlign,require,type:2}]`、`textColorList:[{red,green,blue}]`、`fontIdList:[fontId]`。区域模板 `templateType:3`，与元素类型分开。
- 官方 `/customization/template/font/batchQuery` 返回 DynaPuff，核对 ID 为 `8873213465`，脚本按名称从当前店官方列表查询，不写死 ID。字体文件来自 `dl.kwcdn.com`。
- `product-list.4839fb85.chunk.js` 的 `90545.Kh` 与 `9254.d82b9d01.chunk.js` 的配置流程确认，文字区域同样生成闭区间透明蒙版。文字预览不烘焙到底图，使用原背景、区域蒙版与独立文字字段提交。

官方配置测试创建请求已被任务本地 mock 拦截，未到平台。该记录未保留请求体，字段依据官方转换源码、字体响应和后续用户授权单款实测核对，mock 不计实店成功。

单款实测已完成，SPU `54617274423`，货号 `2te02261230170236030`。文字模板和全部 3 个尺码回读一致。DynaPuff、`#72D2FF`、居中、15 字、必填，区域 `x:490,y:436,width:223,height:77`。用户已目视确认单款无误，其他 29 款未提交。这批商品与 JSON 用于验证兼容性，脚本不绑定这批货号，后续用户自行导入批次并提交。


## 扫描范围

- 查询独立于网页筛选，每页 50 条，自动跨页，最多 200 页 / 10000 条。超过窗口或接口提前返回不足一页时明确提示未扫描完。
- 点击「停止扫描」后等待当前页返回，已加载的款仍可框选。读取失败会停止扫描并显示原因，保留已经加载的队列。
- 首次手动开始扫描后，面板打开且页面可见时每 30 秒检查最新 50 条。未手动开始前不轮询。「刷新最新 50 条」不清空当前框选。
- 「查找」按 SPU 精确查询。新品未出现在列表时稍后重查，无需重新选择上架文件夹。
- 查找时最多显示 3 款。满额时仅替换没有框选的就绪卡片或已完成、跳过、异常卡片，三款都有未保存内容时要求先提交或切换下一组。

## 请求与图像处理

同源请求均使用 `XMLHttpRequest`，并带当前店铺 `mallid`。读图最多并发 3 款，后台不同商品最多同时处理 2 款，同一商品内部依次执行，保留按店铺和商品隔离的锁与写前记录。每个请求前确认仍在原店铺商品列表。

| 步骤 | 接口 | 关键数据 |
|---|---|---|
| 列表 | `/visage-agent-seller/product/skc/pageQuery` | `page`、`pageSize:50`，精确查找带 `productIds` |
| 商品详情 | `/visage-agent-seller/product/query` | `productId`、`productEditTaskUid:''`，读取 `carouselImageUrls` 与定制开关 |
| 尺码及绑定 | `/visage-agent-seller/product/customization/template/query` | 核对单 SKC、全部 SKU 与已有模板 |
| 图片签名 | `/general_auth/get_signature` | `sdk_version=js-0.0.40`、`tag_name=product-material-tag`、`scene_id=agent-seller` |
| 上传蒙版 | `/api/galerie/v3/store_image` | 相同 SDK 与素材 tag，表单 `image`、`upload_sign`、`url_width_height` |
| 创建模板 | `/visage-agent-seller/customization/template/add` | `productId`、`surfaces`、`templateType:3` |
| 绑定尺码 | `/visage-agent-seller/product/customization/template/edit` | 每个 `productSkuId` 对应同一 `templateIds` |
| 官方字体 | `/visage-agent-seller/customization/template/font/batchQuery` | `{type:1}`，精确查找 DynaPuff |
| 文字模板回读 | `/visage-agent-seller/customization/template/query` | `{templateId}`，核对底图、蒙版、坐标、字数、必填、颜色、字体和对齐 |
| 回读绑定 | 与尺码及绑定查询相同 | 全部 SKU 必须仅绑定本次返回的模板 ID |

背景只接受 HTTPS `kwcdn.com` 及其子域图片。背景文件小于 3 MB，宽高各在 800–2000 像素之间。图片模式按原始像素坐标生成 PNG，框内及右、下边界透明，蒙版小于 5 MB。背景 URL 保留原商品图片地址，不依赖本地图片路径。

图片模式每个区域提交 `position:{x,y}`、`dimension:{width,height}` 与 `elements:[{require:true,type:1,maxSize:15728640}]`。提交前重新核对定制状态、SKC、SKU 和所选图片，发生变化时停止该款，要求重新读取和框选。

## 状态与异常恢复

卡片使用固定的三个列位置。点提交时复制独立任务快照，移除原卡片后读取下一款，后台保存使用快照中的图片和框。其他卡片不重建。

「后台」包括正在保存和等待的任务。「进行中」最多 2 款，「等待」显示尚未启动的任务数，底部按 SPU 分别显示两款的当前阶段。后台达到 8 款时暂时禁用提交，已经画好的框保留，任一款结束后恢复提交。「已核实」仅表示本页面已回读确认全部 SKU 的定制区域绑定，不代表商品通过审核或已在售。后台队列和未提交框选只保存在当前页面，刷新后不恢复。

创建模板与绑定尺码前，将意图记录在当前网站的 `localStorage`，键为 `temu_custom_region_v1:<mallId>:<productId>`。记录包含 SKC、SKU 集合、阶段、时间，取得模板 ID 后补记该 ID。回读确认全部 SKU 绑定后才清除记录。

支持 `navigator.locks` 时，同一浏览器、同店、同款通过相同键加 Web Lock。浏览器不支持该 API 时仅保证当前页面同款不会重复入队及后台最多同时处理 2 款，不协调其他标签页、设备或浏览器配置。

- 未开始创建模板的失败可通过「异常 → 查看并处理」重新读取、框选、提交。
- 已有写前记录或写入回执不明时禁止自动重发。点「查看并处理」定位该款，再点「复查绑定」，只读核对区域绑定，文字模式同时回读完整模板内容。
- 复查通过后清除记录并计为已核实。复查不通过时保留记录，去平台确认实际绑定，不要删除记录后盲目重传。
- 创建模板回执丢失且没有模板 ID 时，脚本无法自动确认创建结果，须在平台人工核对。
- 刷新后可按异常 SPU 查找待核对记录。旧版包含库存阶段的记录只复查定制区域，不触发任何库存请求。
- 切店或离开列表后不继续发请求。已发出的写请求结果仍需回原店核对。

## 维护与验证

直接维护仓库中的 `temu-custom-region.user.js`，不通过 `yang-base` 构建。提高 `@version` 并同步无 `GM_info` 时的版本值，根入口与对应 `versions/` 新版副本保持一致，旧副本不改。

```bash
node --check temu-custom-region.user.js
node tests/custom-region-ui.cjs
cmp temu-custom-region.user.js versions/temu-custom-region.1.4.0.user.js
```

JSON 与文字平台模型单元验证为 `node --test tests/custom-region-text.test.cjs`。

浏览器回归依赖 Playwright 和 Chrome，拦截全部网络请求。覆盖不自动扫描、模式切换、真实生图 JSON、线上第 2 张图、尺寸换算、比例不符拒绝、重复货号、跨页匹配、文字微调和导出、官方字段提交、完整模板回读失败阻止绑定，以及原图片三款横排、原位补款、后台两款并发、写前记录、Web Lock、待核对不重发、跨页上限、异常复查和无库存写入。

真实平台的审核、限流、大批量运行及 ScriptCat 沙盒兼容仍以实际使用结果为准，离线测试不构成实店提交验证。
