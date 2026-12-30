# 佳同跨境插件 `fetch` 冲突与 XHR 改造 / 回滚记录

XHR 改造基线核对于 2026-12-19，现役版本清单同步于 2026-12-29。

## 1. 冲突原因

安装了**佳同跨境插件**（页面含 `jtyt-cj-quickiframe-page`）的浏览器会改写页面 `window.fetch` 为非原生包装函数。

- 使用 `@grant GM_*` 的脚本运行在 ScriptCat Proxy 沙盒中，在沙盒内直接调用被插件改写过的 `fetch(...)` 会因 `this` 绑定异常抛出 `TypeError: Illegal invocation`。
- 该异常常被脚本外层 `catch` 吞并，例如 5 / 5B / 6 启动请求 `userInfo` 失败时会提示“获取店铺列表失败，请确认已登录 TEMU 商家后台。”（`2026.1219.1` 起已在括号内附带真实 `e.message` 便于排障）。
- 使用 `@grant none` 的脚本（如生命周期 7、8、9）直接运行在页面主世界，不受此沙盒代理冲突影响。

## 2. 统一修复约定

凡使用 `@grant GM_*` 沙盒、请求 TEMU 商家后台同源接口的脚本，**不得直接调用页面 `fetch(...)`**，必须使用同源 `XMLHttpRequest`（带 `withCredentials = true`、`accept`、`content-type`、`mallid` 等请求头），或在跨域场景使用 `GM_xmlhttpRequest`。

## 3. 已改造脚本与精确回滚基线

> 注意：ScriptCat 仅在 `@version` 严格递增时才会推送更新。如需回滚某个脚本，切回旧代码后**必须把 `@version` 提高到大于当前已发布版本**，并同步新增对应 `versions/` 副本后再推送。

| 脚本 | 现役版本 | 改造提交 | 改造前基线提交 / 副本 | 备注 |
|---|---|---|---|---|
| `temu-life-1-price.user.js` | `2026.1219.7` | `ddd9193` | `2e43f46`（纯 XHR 改动见 `git show ddd9193 -- temu-life-1-price.user.js`） | 后续 `c356d34..1280f01` 迭代了日志面板/工具箱/配置弹窗，`2026.1219.7` 保留日志阅读位置，勿直接整文件退回 `2e43f46` |
| `temu-life-2-jit.user.js` | `2026.1217.1` | `ddd9193` | `2e43f46` | 仅改同源请求为 XHR |
| `temu-life-3-stock.user.js` | `2026.1217.1` | `e6b4fe6` | `ddd9193` | 全托/半托库存请求改 XHR |
| `temu-life-4-confirm.user.js` | `2026.1217.1` | `ddd9193` | `2e43f46` | 仅改同源请求为 XHR |
| `temulife5-自动商品合规.user.js` | `2026.1219.1` | `deb35be` | `1280f01` | `postTemu` 改 XHR；报错附带 `e.message` |
| `temulife5b-自动商品合规-半托版.user.js` | `2026.1219.1` | `deb35be` | `1280f01` | 同上 |
| `temulife6-自动实拍图.user.js` | `2026.1219.1` | `deb35be` | `1280f01` | `postAutoRealPhotoTemu` 改 XHR；报错附带 `e.message` |
| `批量报名流量增长.user.js` | `4.0.0` | `2e43f46` | `c7f58e8`（`versions/批量报名流量增长.3.6.0.user.js`） | `api()` 保留 `xhrPost`；新增规格底价与非服饰每日单 SKU 保护，见 [流量增长 SKU 底价](flow-growth-sku-floor.md) |
| `商品上架全托版自改版.user.js` | `1.7.24` | `v1.7.15` 起 | 见 [构建交接](listing-maintenance.md) | 查重 `skc/pageQuery` 走 XHR |
| `temu-auto-activity-enroll.user.js` | `1.0.1` | `dba487a` | 初始版本即用 XHR | `postTemuXhr` 同源 XHR，详见 [营销活动自动报名](auto-activity-enroll.md) |
| `temu-longterm-price-threshold.user.js` | `1.0.2` | `48908c8` | `versions/temu-longterm-price-threshold.0.3.1.user.js` | SKU 底价与面板重构，原两个接口/提交协议保留，请求改同源 XHR；1.0.2 允许目标价高于底价的同价商品达标，具体拒绝回执仍独立处理，见 [长期提效 SKU 底价](longterm-sku-floor.md) |

### 回滚操作模板（以单个生命周期脚本为例）

```powershell
# 1. 从基线提交恢复目标脚本代码（例如回滚 5、5B、6）
git checkout 1280f01 -- temulife5-自动商品合规.user.js

# 2. 手动把 @version 提高到高于当前线上版本（例如 2026.1219.2），并复制到 versions/
# 3. 语法校验 + 单测 + 推送
node --check temulife5-自动商品合规.user.js
node --test tests/lifecycle-xhr.test.cjs
```

仅回退生命周期 1 的 XHR 而不丢 `2026.1219.1..6` 的 UI 改动时，应运行 `git show ddd9193 -- temu-life-1-price.user.js` 对照只还原请求函数，然后提高 `@version` 和 `NOEXE_UI_VERSION`。

## 4. 尚未改造的潜在风险脚本（截至 2026-12-29）

以下脚本同时使用了 `@grant GM_*` 和裸 `fetch(...)`；在装有佳同跨境插件的浏览器里若出现 `Illegal invocation` 或接口异常，按同一方案改用同源 `XMLHttpRequest` 即可：

- `archive/合规中心-实拍图-自改版.user.js`（`2026.0731.2`，已归档日常不用，2 处 `fetch`）
- `TEMU单店巡查脚本.user.js`（`1.9.34`，2 处 `fetch`）

## 5. 回归验证

```powershell
node --test tests/lifecycle-xhr.test.cjs
```

该测试覆盖生命周期 1、2、3、4、5、5B、6 在模拟环境中的 XHR 正常响应、业务失败、HTTP 异常、响应异常、断网、中断与超时路径。
