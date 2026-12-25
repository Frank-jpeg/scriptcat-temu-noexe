# 营销活动自动报名脚本（SKU 底价 + 实时进度）

对应脚本：`temu-auto-activity-enroll.user.js`（当前 `v1.0.1`），页面入口：`https://agentseller.temu.com/activity/marketing-activity*`。

## 接口与请求方式

全部同源接口走 `postTemuXhr`（`XMLHttpRequest` + `withCredentials = true` + `mallid` 请求头），不使用裸 `fetch`，避免佳同跨境插件改写 `window.fetch` 触发 `Illegal invocation`：

- `POST /api/kiana/gamblers/marketing/enroll/activity/list`：活动列表（含 `thematicList`）
- `POST /api/kiana/gamblers/marketing/enroll/activity/thematic/list`：主题活动列表
- `POST /api/kiana/gamblers/marketing/enroll/activity/detail`：活动详情（`canEnroll`、`tieredThreshold`）
- `POST /api/kiana/gamblers/marketing/enroll/scroll/match`：分页拉取可报名商品（`rowCount: 50`，用 `searchScrollContext` 翻页）
- `POST /api/kiana/gamblers/marketing/enroll/submit`：正式报名提交（按 `batchSize` 分批）
- 半托探测只读接口：`/api/kiana/gamblers/marketing/enroll/semi/scroll/match`

## 活动类型与提交字段

价格型活动（金额为分，转元比较）读取 `suggestActivityPrice` 作为活动价；折扣型活动 `51/52/53` 按 `Math.floor(dailyPrice * suggestActivityDiscount / 100)` 计算折后价（分），提交 `activityDiscount` 而非 `activityPrice`：

- 价格型：`1` 限时秒杀、`5` 官方大促、`13` 大促进阶、`27` 清仓甩卖、`31` 团购活动、`32` 超级万人团、`101` 秒杀进阶、`127` 清仓进阶
- 折扣型：`51` 跨店满减、`52` 个性化折扣、`53` 促销活动加补
- 场次：类型 `5`、`32` 需附带 `suggestEnrollSessionIdList` 作为 `sessionIds`，无推荐场次则跳过
- 阶梯折上折：活动详情 `tieredThreshold.openTier` 为真时，按二档/三档最低折后价校验底价，并在提交 payload 附带 `tieredActivityPrice`；配置 `skipTieredActivity` 可整类跳过
- 币种：默认 `requireCnyOnly` 开启，非 CNY 的 SKU/SKC 跳过防误判

## SKU 底价规则与整 SPU 防亏钱边界

- 规则格式：2 段 `规格|底价`（全店通用）或 3 段 `商品限定|规格|底价`（`scope` 可匹配 `productId`、`productName`、`extCode`、`skuId`）；支持半角 `|`、全角 `｜` 与 `#`/`//` 注释行。
- 匹配优先级：带 `scope` > 全店规则；规格精确匹配 > 最长子串匹配（大小写不敏感）；SKU 规格从 `sku.properties` 拼接候选（兼容 `spec` / `skuName` / `extCode` 回退）。
- 判定：`compareMode` 默认 `gte`（`活动价 >= 底价` 才报），可选 `gt`（严格大于）。
- **整 SPU 防亏钱（硬边界）**：官方 UI 报名按整 SPU 提交（`followRowKey: "goodsInfo"`），接口不支持同一 SPU 只报部分 SKU。因此只要该 SPU 内任意 1 个 SKU 低于底价、未配规则、非 CNY 或缺少活动价/折扣字段，整个 SPU 跳过并记录具体规格与价格；服饰类按 SKC 取该 SKC 下所有 SKU 的最高底价校验。
- 其它过滤：活动类型勾选、最低折扣门槛、最低站点数、活动名/商品名排除关键词、活动库存上下限、单活动最大扫描页数。

## 清仓拦截

- 清仓判定 `isClearanceActivity`：类型 `27`/`127`，或活动名/主题名包含“清仓”。
- 双重拦截：`shouldScanActivity` 在活动队列过滤时拦截，`isClearanceActivity` 在类型与名称上同时兜底；默认 `allowClearance = false`，仅面板显式开启后才放行。

## 运行模式与实时进度面板

- 仅扫描预览（`preview`）：只读查询与判定，不调用 `submit`。
- 手动执行（`live`）：二次确认后按设定轮次（默认 1 轮）运行。
- 定时巡航（`cruise`）：开启后每轮结束按 `cruiseIntervalHours`（默认 6 小时）循环；刷新后 5 秒恢复；手动停止或触发致命/写入熔断会停止。
- 面板显示实时阶段、当前活动与页码、已扫/达标/成功/失败/跳过计数、活动进度、日志与商品明细（最多 800 条），支持导出 CSV；请求间隔默认 1800ms，限流/429 指数退避，连续 3 次写入失败触发熔断停止。

## 一键提取店铺 SKU 与半托边界

- 只读抽样：优先按活动类型顺序最多探测 12 个活动，命中 3 个或采集 100 款商品即停止；把新规格加入规则表，底价按日常价向上取整预填，需人工核对后再运行。
- 若全托管接口抽样不到商品，会探测半托接口 `/semi/scroll/match` 并提示当前为半托管店铺；本脚本当前仅支持全托管活动接口。

## 存储隔离

- 配置键：`temu_auto_activity_enroll_v1:<mallId>`，旧/全局回退键 `temu_auto_activity_enroll_v1:global`，按店铺隔离，不覆盖生命周期脚本配置。
- 保存内容：活动类型、清仓开关、比较模式、过滤阈值、批次大小、请求间隔、最大页数、手动轮次、巡航开关与间隔、SKU 底价规则。

## 回归验证

```bash
node --check temu-auto-activity-enroll.user.js
node --test tests/activity-enroll.test.cjs
```

测试覆盖规则解析与优先级、清仓双重拦截、价格型与折扣型活动边界、阶梯折上折最低档校验、多 SKU 整单防亏钱、场次 `sessionIds`、非 CNY/库存上限/队列去重/提取新 SKU/限流识别。
