# 单店巡查脚本：价格申报 SKU 底价规则

对应脚本：`TEMU单店巡查脚本.user.js`（当前 `v1.9.31`），页面入口：`https://agentseller.temu.com/main/adjust-price-manage/order-price`。

## 匹配与动作规则

1. **SKU 底价规则（推荐，2 段）**：`SKU规格|底价`（支持半角 `|` 与全角 `｜`，支持 `#` / `//` 注释行）。
   - `申报价格 >= 底价` → 选 **调整**（若开启价差保护且 `当前价 - 申报价 > 阈值`，降级为 **不调整**）。
   - `申报价格 < 底价` → 选 **不调整**。
2. **旧版关键词规则（兼容，4 段）**：`关键词|最小价|最大价|动作`，仅在 SKU 规则未命中时按商品标题兜底。
3. **优先级**：SKU 规格精确匹配（大小写不敏感）> SKU 规格最长子串匹配 > 旧版关键词匹配。
4. **未命中规则**：**不勾选、不提交，留给人工处理**。

## DOM 提取与弹窗行匹配

- **SKU 规格提取（`extractSkuCellInfo`）**：只取 SKU 单元格内的纯规格文本（如 `16in/40cm`），剥离 `SKU ID:` 与 `货号:`，防止数字编号误命中规则。
- **批量调价确认弹窗（`matchModalRuleForRow`）**：优先按 `单号`（`HJD...`）、其次按 `SKU ID`、最后无 ID 时按勾选顺序回退匹配，避免弹窗行序变化错选单选框。
- **价差保护（`resolvePriceRuleFinalAction`）**：`protectDiff` 默认开启、默认阈值 `1`；计算差值做浮点精度收敛（`Math.round(..., 4)`），避免 `19.30 - 18.20` 类浮点误判。

## 面板编辑与存储隔离

- 面板「价格规则」默认提供三列格子编辑器（`SKU 规格` | `底价(¥)` | `删`），支持 `+ 添加一行`、`提取当前页SKU`（大小写不敏感去重）、`清空旧规则`、`保存规则`，并保留折叠的「批量文本编辑」。
- **V2 独立存储键（关键边界）**：
  - `PRICE_RULES_V2_KEY = '__temu_single_store_script_v8_price_rules_v2'` 保存新版规则，读取时最高优先级。
  - `CONFIG_KEY = '__temu_single_store_script_v8_config'` 写入时通过 `buildLegacySafeConfigRecord` 保留旧版 4 段兼容文本；`loadConfig()` 为纯读取，不写回覆盖。
  - 原因：同浏览器若存在未刷新的 `v1.9.28` 旧标签页，其 1.2 秒定时器只认 4 段规则并会自动触发 `repaired` 覆写 `CONFIG_KEY`。隔离后旧标签页不会冲掉新版 SKU 底价规则。

## 回归验证

```bash
node --check TEMU单店巡查脚本.user.js
node --test tests/price-rule.test.cjs
```

测试覆盖 2 段/4 段解析与非法输入报错、格子编辑器拆分/合成/当前页 SKU 去重、SKU 单元格剥离 ID/货号、底价边界与优先级、价差保护浮点精度、弹窗按单号/`SKU ID` 匹配及 `PRICE_RULES_V2_KEY` 旧版隔离。
