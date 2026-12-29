# TEMU 批量设置定制区域

独立脚本 `temu-custom-region.user.js`，当前版本 `1.2.2`。在商品列表人工框选，后台上传区域图并绑定全部 SKU。无需本地 AI、文件夹或上架脚本联动，不修改库存。

## 安装与使用

1. [安装或更新脚本](https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-custom-region.user.js)，刷新[商品列表](https://agentseller.temu.com/goods/list)，点右侧「定制区域」。面板标题应显示 `v1.2.2`。
2. 自动跨页扫描，接近全屏横排展示 3 款，已读取的款先展示。默认第 2 张轮播图作为白底背景，可逐款换图。
3. 单人画一个框，双人画两个框，最多 10 个。框不能重叠或相接。拖框移动、拖角缩放，选中后点「删框」，点「撤销」恢复上一步。点「放大」精细调整，返回后框选保留。
4. 每款独立点「提交」。该卡片立即移出并在原位置补下一款，另外两款的图片、位置和框选保持不变。补图读取与后台上传独立。没有下一款时保留空位置，后续扫描到新款再补入。
5. 后台最多排队 8 款，逐款上传、创建模板、绑定全部尺码并回读核对。可继续画其他款。一款失败后继续处理其余任务，展开底部「异常」处理失败项。
6. 「下一组 3 款」切换整组，存在未提交框选时先确认丢弃。收起面板不停止后台保存，后台归零前请勿刷新、切店、离开或关闭页面。

画布获得焦点后可用 `Enter` 提交当前款。Mac 用 `⌘Z` 撤销，Windows 用 `Ctrl+Z`。`Backspace` / `Delete` 删除选中的框。

每个区域都要求买家上传图片。仅支持已开启定制的全托单 SKC 商品。已配置或已有尺码绑定的款跳过，不覆盖原配置。脚本不改变定制开关、工艺、标题、价格或库存，生命周期 3 保持独立。

## 扫描范围

- 查询独立于网页筛选，每页 50 条，自动跨页，最多 200 页 / 10000 条。超过窗口或接口提前返回不足一页时明确提示未扫描完。
- 点击「停止扫描」后等待当前页返回，已加载的款仍可框选。读取失败会停止扫描并显示原因，保留已经加载的队列。
- 面板打开且页面可见时，每 30 秒检查最新 50 条。「刷新最新 50 条」不清空当前框选。
- 「查找」按 SPU 精确查询。新品未出现在列表时稍后重查，无需重新选择上架文件夹。
- 查找时最多显示 3 款。满额时仅替换没有框选的就绪卡片或已完成、跳过、异常卡片，三款都有未保存内容时要求先提交或切换下一组。

## 请求与图像处理

同源请求均使用 `XMLHttpRequest`，并带当前店铺 `mallid`。读图最多并发 3 款，后台写任务串行。每个请求前确认仍在原店铺商品列表。

| 步骤 | 接口 | 关键数据 |
|---|---|---|
| 列表 | `/visage-agent-seller/product/skc/pageQuery` | `page`、`pageSize:50`，精确查找带 `productIds` |
| 商品详情 | `/visage-agent-seller/product/query` | `productId`、`productEditTaskUid:''`，读取 `carouselImageUrls` 与定制开关 |
| 尺码及绑定 | `/visage-agent-seller/product/customization/template/query` | 核对单 SKC、全部 SKU 与已有模板 |
| 图片签名 | `/general_auth/get_signature` | `sdk_version=js-0.0.40`、`tag_name=product-material-tag`、`scene_id=agent-seller` |
| 上传蒙版 | `/api/galerie/v3/store_image` | 相同 SDK 与素材 tag，表单 `image`、`upload_sign`、`url_width_height` |
| 创建模板 | `/visage-agent-seller/customization/template/add` | `productId`、`surfaces`、`templateType:3` |
| 绑定尺码 | `/visage-agent-seller/product/customization/template/edit` | 每个 `productSkuId` 对应同一 `templateIds` |
| 回读验证 | 与尺码及绑定查询相同 | 全部 SKU 必须仅绑定本次返回的模板 ID |

背景只接受 HTTPS `kwcdn.com` 及其子域图片。背景文件小于 3 MB，宽高各在 800–2000 像素之间。原始像素坐标生成 PNG，框内及右、下边界透明，蒙版小于 5 MB。背景 URL 保留原商品图片地址，不依赖本地图片路径。

每个区域提交 `position:{x,y}`、`dimension:{width,height}` 与 `elements:[{require:true,type:1,maxSize:15728640}]`。提交前重新核对定制状态、SKC、SKU 和所选图片，发生变化时停止该款，要求重新读取和框选。

## 状态与异常恢复

卡片使用固定的三个列位置。点提交时复制独立任务快照，移除原卡片后读取下一款，后台保存使用快照中的图片和框。其他卡片不重建。

「后台」包括正在保存和等待的任务。「已核实」仅表示本页面已回读确认全部 SKU 的定制区域绑定，不代表商品通过审核或已在售。后台队列和未提交框选只保存在当前页面，刷新后不恢复。

创建模板与绑定尺码前，将意图记录在当前网站的 `localStorage`，键为 `temu_custom_region_v1:<mallId>:<productId>`。记录包含 SKC、SKU 集合、阶段、时间，取得模板 ID 后补记该 ID。回读确认全部 SKU 绑定后才清除记录。

支持 `navigator.locks` 时，同一浏览器、同店、同款通过相同键加 Web Lock。浏览器不支持该 API 时仅保证当前页面串行，不协调其他标签页、设备或浏览器配置。

- 未开始创建模板的失败可通过「异常 → 查看并处理」重新读取、框选、提交。
- 已有写前记录或写入回执不明时禁止自动重发。点「查看并处理」定位该款，再点「复查绑定」，只查询区域绑定。
- 复查通过后清除记录并计为已核实。复查不通过时保留记录，去平台确认实际绑定，不要删除记录后盲目重传。
- 创建模板回执丢失且没有模板 ID 时，脚本无法自动确认创建结果，须在平台人工核对。
- 刷新后可按异常 SPU 查找待核对记录。旧版包含库存阶段的记录只复查定制区域，不触发任何库存请求。
- 切店或离开列表后不继续发请求。已发出的写请求结果仍需回原店核对。

## 维护与验证

直接维护仓库中的 `temu-custom-region.user.js`，不通过 `yang-base` 构建。提高 `@version` 并同步无 `GM_info` 时的版本值，根入口与对应 `versions/` 新版副本保持一致，旧副本不改。

```bash
node --check temu-custom-region.user.js
node tests/custom-region-ui.cjs
cmp temu-custom-region.user.js versions/temu-custom-region.1.2.2.user.js
```

浏览器回归依赖 Playwright 和已安装的 Chrome。测试为无登录离线模拟，拦截全部网络请求，不写真实商品。覆盖三款横排、原位置补款、其他卡片框选保留、后台串行上传、放大提交、双区域 PNG、跨页扫描及窗口截断、停止扫描、延迟读图、旧绑定跳过、异常回执复查、店铺与图片变化、缺少第 2 张图，以及所有场景均无库存请求。

真实平台的审核、限流、大批量运行及 ScriptCat 沙盒兼容仍以实际使用结果为准，离线测试不构成实店提交验证。
