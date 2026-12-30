# 长期提效：SKU 规格底价

脚本：`temu-longterm-price-threshold.user.js`，当前版本 `v1.0.2`。安装地址、脚本名与命名空间沿用旧版，无须换安装入口。

## 使用

1. 更新脚本并刷新 TEMU 商品流量视角的长期提效页：`https://agentseller.temu.com/main/adjust-price-manage/high-price*`。
2. 点“长期提效”，打开“SKU 底价”。手动添加规则，或点“提取待提效 SKU”只读扫描规格，再填写底价（元）。提取只覆盖列表返回的待提效商品，不代表全店所有 SKU；不会预填价格。
3. 点“保存本店配置”。也支持批量导入，每行 `规格|底价` 或 `商品限定|规格|底价`。例如：

```text
18in/45cm|17
24in/60cm|25
583001234567|24in/60cm|28
```

4. “仅扫描预览”不写入。查看每款结果，展开 SKU 明细查看当前价、长期目标价、活动目标价、底价及跳过原因。
5. “开始自动提效”重新读取列表和价格，列出本轮达标款数后要求确认，再逐款提交。可随时停止，当前请求结束后停止后续操作。不会自动巡航，刷新不会自动运行。

## 判价规则

- **严格高于**：长期目标价必须 `> 底价`；例如底价 25 元，25.01 元通过，25.00 元和 24.99 元跳过。判断平台目标价，不用当前价代替，也不把底价作为提交报价。
- 同一 SKU 存在 `targetActivitySupplierPrice` 或 `targetActivitySupplierPriceForAllSite` 时，每个活动目标价也必须严格高于底价。缺失/空值表示未提供该活动价；明确的 0 或异常格式不能当作缺失放行。
- 当前价与目标价相同仍可有长期提效机会。只按目标价是否严格高于 SKU 底价判价，不根据当前价与目标价的大小关系推断“无需提效”，也不删掉单个 SKU 后提交其余 SKU。
- 按**整 SPU**提交全部 SKC / SKU。任意 SKU 未配规则、未达标、规格/价格/币种缺失或站点数据不完整，整款跳过，不删掉低价 SKU 后提交。
- 只处理明确 CNY（兼容 RMB / 人民币）的价格；金额接口单位为分，规则单位为元。
- 规格候选来自 `productSkuSpecList`、属性及 `skuSpec` 等规格文本。不把 SKU ID 或货号混进规格。商品限定可填精确 SPU / SKU ID、商品名或货号；数字 ID 不按前缀匹配。
- 限定规则优先于通用规则；规格精确匹配优先于最长包含词；同分采用较高底价。保存时拒绝同一限定/规格的重复规则，导入时按限定/规格合并覆盖。
- 初始规则为空，旧版单一阈值不会自动扩展到所有规格。不同店铺的底价与设置独立。

## 接口及扫描

沿用旧版两个同源接口、查询条件和写入字段，改用 `XMLHttpRequest`（`withCredentials = true`、`mallid` 请求头）避免佳同插件修改 `window.fetch`：

- 列表：`POST /marvel-mms/us/api/kiana/direnjie/high/price/flow/reduce/queryFullHighPriceFlowReduceList`。
- 提交：`POST /marvel-mms/us/api/kiana/direnjie/high/price/flow/reduce/confirmFullProductSkuAdjust`。
- 查询仍为 `page / pageSize / flowReduceStatus: 1 / pageSource: 4 / isMatchIncTag: false`。
- 提交仍为全部 SKU 的 `confirmationList`，保留原目标价、当前价、币种、竞品、活动价及站点字段，`confirmResult: 0 / pageSource: 4 / bizType: 0`。
- 默认每页 100、间隔 1500 毫秒；每轮最多 200 页 / 10000 款。总数不足、重复页面或达到上限会明确提示未覆盖；确认框说明只提交本轮已读且达标的商品。扫描错误则停止，不直接提交已读取部分。

## 回执与恢复

- 配置：`temu_longterm_sku_floor_v1:<mallId>`，本地保存并备份到 GM 存储，不覆盖活动报名或生命周期配置。
- 回执：`temu_longterm_sku_floor_v1:<mallId>:receipts`，在写请求前保存商品和目标意图；存储失败不发请求。Web Lock 按店隔离，避免多个标签页同时提交或覆盖回执。请求前后检查当前店铺，切店停止并要求刷新。
- 成功必须有明确 `confirmSuccessProductCount: 1` 且无产品错误；面板称“接口成功”，最终价格和站点状态仍在 TEMU 后台核实。同商品同目标已有成功回执时，本次跳过，历史成功独立保留。
- 明确业务失败可跳过继续（连续 3 次失败停止），也可设置立即停止。网络/超时、成功数量不明或产品/站点错误均保留“待核对”并停止，不重发，也不自动剔除错误站点后重试。
- 仅具体商品成功数量明确为 0、全部产品错误均为错误码 8、全部消息为“当前供价已无需调整” / `Current price lower than target price`，且没有混合错误、重试项或汇总错误时，记“已跳过”并继续。旧版保存的待核对记录按原回执纠正显示，保留原始回执和目标，不重发；部分成功或其他错误仍停止待核对。
- “复查回执”只读查询；待提效列表有无该商品都不直接判定成功。先到后台核对价格和各站点，仅确认未生效且允许重试后点“已在后台核实，解除待核对”。下次执行重新扫描判价。
- CSV 导出本次逐 SKU 结果；历史回执独立显示、刷新保留。本次明细与显示日志保存在页面内存，刷新清空。日志显示最新 500 条，向下阅读时保留位置；清显示日志不删回执。

## 验证

```bash
node --check temu-longterm-price-threshold.user.js
node --test tests/longterm-threshold.test.cjs
node tests/longterm-threshold-ui.cjs
```

UI 回归需 Playwright 与 Chrome。使用无登录浏览器、拦截全部请求，不提交真实店铺。覆盖严格底价、整款防低价、规格提取/导入、重新读取价格、串行及停止、待核对恢复/不重发、切店、Web Lock、存储失败、分页未覆盖、搜索/导出、滚动位置和小窗口。

2026-12-30 回归：19 项核心测试和 28 个离线 UI 场景通过。包含 `16in/40cm`、目标价 15.19 / 15.53 元、底价 15 元、当前价同目标价的判价与模拟提交，以及明确无需调整、混合错误、部分成功和回执丢失。未在实店执行提效或解除回执。
