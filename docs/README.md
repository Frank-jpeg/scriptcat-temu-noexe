# 文档入口

首次使用先看根目录 [README](../README.md) 的安装地址；维护前看 [AGENTS.md](../AGENTS.md)。根目录 `.user.js` 是稳定安装入口，`versions/` 保存维护版本副本，`archive/` 是归档参考。

## 使用与故障恢复

- [长期提效 SKU 底价](longterm-sku-floor.md)：目标价严格高于底价，全部 SKU 达标才按整 SPU 提交；明确无需调整与待核对回执分别处理。
- [流量增长 SKU 底价](flow-growth-sku-floor.md)：非服饰同 SPU 每天一个 SKU、每 SKU 最多三次，人工改选、写前计次与回执恢复。
- [营销活动自动报名](auto-activity-enroll.md)：活动价默认不低于底价、整 SPU 校验、服饰 SKC、折扣活动和清仓保护。
- [单店价格申报](single-store-price-rule.md)：纯规格匹配、调整 / 不调整、价差保护和旧标签页存储兼容。
- [生命周期共享运行日志](lifecycle-log-panel.md)：面板归属、阅读位置、搜索、统计口径与排障。
- [独立定制区域](custom-region.md)：手动选择模式再扫描、三款固定位置框选、后台两款并发、文字批次 JSON 预览与接口待接入、异常定位与绑定复查。
- [全托商品上架操作](../商品上架全托版自改版-说明.md)：模板、图片目录、草稿 / 正式上架、队列与结果。
- [主图视频当前搜索条件](main-video-current-search.md)：沿用网页筛选，逐页补缺视频。

## 维护与验证

- [上架构建交接](listing-maintenance.md)：仓库外 `yang-base` 源码、构建与产物核验，禁止直接编辑打包文件。
- [佳同插件与 XHR](jiatong-fetch-xhr.md)：沙盒 `fetch` 冲突、现役版本、精确回滚与模拟测试。
- [拒绝核价验证](batch-reject-validation.md)：生命周期 7 的阈值、循环、刷新与异常恢复。
- [到货区域验证](category-area-validation.md)：生命周期 8 的分页窗口、启停、布局与模拟测试。
- [类目名称缓存](category-name-cache.md)：精确查询父级下的目标 ID，仅缓存显示名称。
- [资质上传验证](qualification-validation.md)：生命周期 9 的 FCM / FCM DoC、模板与回读边界。
- [上游对比](../UPSTREAM.md)：注明日期的基线快照与重新对比方法，不是上游现役版本目录。
- [归档手动实拍图](../archive/TEMU实拍图直传-自改版批量版-说明.md)：历史标签图接口；日常自动处理使用生命周期 6。

## 测试环境

单元测试使用 Node.js 内置 `node:test`。UI 测试还需 Node 能解析 `playwright`，并安装 Chrome 或测试所需的 Chromium。各测试使用隔离页面与模拟响应，不能用真实商品提交代替回归。

Mac / zsh 可在独立临时目录安装测试依赖，不向发行仓库加入 `node_modules`：

```bash
TEMU_TEST_RUNTIME="${TMPDIR:-/tmp}/temu-test-runtime"
npm install --prefix "$TEMU_TEST_RUNTIME" playwright
"$TEMU_TEST_RUNTIME/node_modules/.bin/playwright" install chromium
export NODE_PATH="$TEMU_TEST_RUNTIME/node_modules"
node tests/log-panel-ui.cjs
node tests/longterm-threshold-ui.cjs
node tests/flow-growth-ui.cjs
```

流量增长、长期提效和日志 UI 测试在 Mac 默认使用 `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`；其他测试的浏览器选择变量见各自说明。Windows 的发布命令见根 README 的 PowerShell 示例。

Git 推送只同步仓库文件。ScriptCat / 油猴还须检查更新，已打开的 TEMU 标签页须刷新，并核对面板版本。本地规则、回执和当日额度不通过 Git 在不同浏览器或设备间同步。
