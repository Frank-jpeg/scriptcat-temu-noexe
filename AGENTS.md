# AGENTS.md instructions

- 始终使用简体中文回复，保持简洁。
- 当前目录是独立 Git 仓库：`Frank-jpeg/scriptcat-temu-noexe`。
- 远程仓库推送方式**因机器而异**，先确认自己在哪台：
  - **macOS 维护机**（本地目录 `/Users/mini/Desktop/codex项目/TEMU 脚本`）：用 SSH `git@github.com:Frank-jpeg/scriptcat-temu-noexe.git`，已验证可用；HTTPS 可能超时。
  - **Windows 机**：目录 `G:\temu脚本`，用 HTTPS + gh：`git -c 'credential.helper=!gh auth git-credential' push origin HEAD:main`。代理以本机实际配置为准，不写死旧端口。

## 发布规则

- 用户已要求推送时，完成修改和验证后直接提交推送，再核对本地与远程提交一致，不重复请求确认。
- 修改任意 `.user.js` 后，必须提高脚本头部 `@version`，否则 ScriptCat / 油猴可能不会更新。
- 如果同一脚本内存在 `NOEXE_UI_VERSION`、`SCRIPT_VERSION` 或 `VERSION`，版本号要和 `@version` 同步。
- 商品上架脚本的面板标题必须显示当前版本号，放在店铺名前，便于用户确认实际运行版本；从构建版本注入，不独立手写。
- `@updateURL` 和 `@downloadURL` 必须指向 `https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/...`。
- 重命名 `.user.js` 时，必须同步脚本头 `@updateURL` / `@downloadURL`、README 安装地址，并告诉用户旧脚本要重装一次。
- 旧地址 `jianpanlan0-svg/scriptcat-temu-noexe` 依赖 GitHub 转移重定向；不要在旧账号重新创建同名仓库。
- `jianpanlan0-svg/scriptcat-temu-backup-data` 是“商品信息抓取下载”脚本使用的备份数据仓库，除非用户明确要求，不要改成 `Frank-jpeg`。

## 商品上架脚本边界

- 在仓库外 `yang-base` 改源码再构建，禁止直接编辑打包产物；源码路径、产物和回归入口见[构建交接](docs/listing-maintenance.md)。
- 商品准备可并发，建草稿和最终提交必须串行；保留写前意图、待核对不重发和正式上架二次确认。不能用真实发布验证脚本。
- 商品未覆盖的字段按模板逐 SKU 保留，查询模型与提交模型须显式转换；缺失字段与明确空值不能混用。正式上架自动携带商品合规声明，不展示声明设置／勾选框；草稿／正式上架模式按店记住，恢复选择不自动运行，正式上架二次确认仍保留。
- 排障先核对当前版本和本次回执；区分用户反馈成功、接口成功、字段完整及审核在售，不用单条历史记录否定当前界面。
- 面板和导出表先说这次做了什么，例如「2 款重复，已跳过」。把累计成功单列，不得为了显示跳过而覆盖旧成功记录；失败或待核对要写明下一步。

## 独立定制区域脚本边界

- `temu-custom-region.user.js` 直接维护仓库源码，不通过 `yang-base` 构建，不联动上架任务、不修改库存和生命周期 3。
- 图片模式保留人工框选、横排三个固定位置及每款独立提交。提交后原位补下一款，其他卡片与框选不重建，后台最多 2 款。文字模式每页最多 30 款，提供本页及全部已扫描 JSON 匹配款提交，默认 3 款并发、可选 2 / 3 / 4，后台按容量自动接续，同一商品内部上传、创建、绑定和核对依次执行。批量点击时固定名单、坐标和文字设置，限流停止后续写入，回执不明不重发。
- 写前记录按店铺和商品隔离，回执不明只复查、不自动重发。保留同源 XHR、当前店校验与 Web Lock。只处理全托单 SKC 定制款，已有绑定不覆盖。
- 写入失败须留存阶段、原错误、HTTP 状态、平台错误码与超时 / 断网类别，刷新后仍可查看、导出。缺模板 ID 明确说明无法确认原创建结果，不清记录、不猜 ID。旧文字回执可只读恢复底图与区域预览，恢复不提交。
- 跨页扫描每页 50，最多 200 页 / 10000 条，未覆盖数据明确提示。异常移出卡片后必须保留定位与复查入口。
- 打开面板不自动扫描，先选顶部图片 / 文字模式再手动开始。两种模式分别保留框选，图片提交链不改。文字 JSON 是独立本地模型，按 SKC 货号精确匹配，坐标须与底图原始尺寸一致。
- 文字批次按 SKC 货号匹配，只取线上第 2 张图。region 已是最终底图坐标，不再套 transform；同宽高比放大按端点等比例换算并提示，比例不同不应用。文字字段按已核实官方模型显式转换，DynaPuff 从官方列表查询，创建与绑定后均回读完整文字内容；蒙版遵循已核实的官方 90545.Kh，保留原图片流程。
- 使用、接口及恢复见 [定制区域说明](docs/custom-region.md)，回归 `node tests/custom-region-ui.cjs`（需 Playwright 和 Chrome，拦截全部请求，不写实店）。

## 生命周期脚本边界

- 共享配置、统一可收起拖拽工具箱（透明底、自适应按钮宽度）和运行日志面板只由 `temu-life-1-price.user.js` 创建；生命周期 2-9 只发送 `goldabcd-noexe-log-event`。修改工具箱、配置弹窗或日志面板/筛选项时改生命周期 1 并提高其版本，不要把整套面板复制回 2-9。
- 共享日志自动新增或合并时保留阅读位置、展开明细和搜索焦点；主动改筛选可置顶。实现与回归见 [生命周期共享日志](docs/lifecycle-log-panel.md)。
- 生命周期 5、5B、6 使用各自独立配置键，不能合并到生命周期 1-4 的 `goldabcd_noexe_config_v1`。
- 凡使用 `@grant GM_*` 沙盒并请求 TEMU 同源接口的脚本（含生命周期 1-6 / 5B 及流量增长），不得改回裸 `fetch(...)`，须使用同源 `XMLHttpRequest`，避免佳同跨境插件改写 `window.fetch` 引发 `Illegal invocation`；改造清单、回滚基线与残余风险见 [佳同插件冲突与 XHR 改造](docs/jiatong-fetch-xhr.md)。
- 生命周期 7 启用后每轮结束 6 小时自动循环，阈值用 `>=`；按店铺保存阈值、类型与启用状态，刷新恢复。不可夹带改标题。用户明确不需要与提交核价互斥；不要为此改动第 1 个的报价逻辑或调度。
- 修改生命周期 1-9（含 5B）或其他维护版本副本的脚本时，根目录稳定入口与 `versions/` 中对应新版副本内容保持一致；旧副本不修改。拒绝核价测试见 `tests/batch-reject.test.cjs`，XHR 回归测试见 `tests/lifecycle-xhr.test.cjs`。
- 生命周期 7、8 的按钮统一粉色，开关/运行状态用文字显示；配置面板沿用 5、6 的按钮下方紧凑白底粉边样式，不随开关切换为绿色或橙色。
- 生命周期 7、8 不拦截刷新；页面离开造成的请求中断不得保存为停用。纯扫描的超时、网络错误、HTTP 408/429/5xx 保持开启，按各自原间隔重新扫描；业务/认证/格式错误、写入失败或结果不明、7 的提交后复查失败以及手动暂停仍关闭。回归检查：`node tests/navigation-ui.cjs`、`node tests/read-recovery-ui.cjs`（需 Playwright）。
- 生命周期 8 使用独立的 `goldabcd_category_area_v1:<mallId>` 保存类目规则与启停状态；按末级类目 ID 匹配，未配置不改。配置类目只允许精确查询代表 SPU，不退回全店扫描。运行查询每页 50，最多 200 页，不越过 10000 窗口；存在未覆盖数据必须显式提示。
- 生命周期 7、8 均在每轮结束后等 6 小时再检查；手动开启立即运行，刷新恢复开启状态后 5 秒运行。
- 生命周期 8 的名称按需查询父级子类目接口，精确匹配目标 ID 后保存到独立的 `goldabcd_category_names_v1:<mallId>`；不附带全站类目库、不定时重爬。名称只用于显示，不修改匹配 ID 或扩展到子类目。接口与缓存边界见 [类目名称查询](docs/category-name-cache.md)。

## 单店巡查脚本边界

- `TEMU单店巡查脚本.user.js` 的价格申报规则保存在独立键 `PRICE_RULES_V2_KEY`，不得合并回 `CONFIG_KEY`，写 `CONFIG_KEY` 时须保留旧版 4 段兼容文本且 `loadConfig()` 不做读时写回，避免同浏览器未刷新的 `v1.9.28` 标签页定时覆写丢失规则。
- 价格申报按 SKU 单元格纯规格（剥离 `SKU ID` / `货号`）匹配底价（`>= 底价` 调整、`< 底价` 不调整），未命中保持未勾选留人工，确认弹窗按 `单号` / `SKU ID` 优先匹配；规则与边界见 [价格申报 SKU 底价规则](docs/single-store-price-rule.md)，回归测试为 `tests/price-rule.test.cjs`。

## 营销活动自动报名脚本边界

- `temu-auto-activity-enroll.user.js` 按整 SPU 提交，不能改成同 SPU 只报部分 SKU：整 SPU 内任意 1 个 SKU 低于底价或未配规则即整单跳过并写明规格与价格（官方 `followRowKey: "goodsInfo"` 整 SPU 报名）；服饰类按 SKC 取该 SKC 下最高底价校验。
- 价格型活动按 `suggestActivityPrice`（分转元），折扣型 `51/52/53` 按 `Math.floor(dailyPrice * suggestActivityDiscount / 100)` 校验并提交 `activityDiscount`，阶梯折上折按最低档价校验，`5/32` 须带 `sessionIds`；清仓 `27/127` 或名称含“清仓”默认双重拦截，仅显式 `allowClearance` 放行。
- 同源请求用 `postTemuXhr`（`XMLHttpRequest`），不得改回裸 `fetch`；配置键 `temu_auto_activity_enroll_v1:<mallId>` 按店铺隔离。规则、接口与验证见 [营销活动自动报名](docs/auto-activity-enroll.md)，回归测试 `tests/activity-enroll.test.cjs`。

## 长期提效脚本边界

- `temu-longterm-price-threshold.user.js` 按 SKU 规格匹配底价，长期目标价和存在的活动目标价须严格 `> 底价`；等于不提效，任一 SKU 未配规则或未达标整 SPU 跳过，不删低价 SKU 后提交。沿用原列表/确认接口及完整 SKU、站点、目标价字段，使用同源 XHR。
- `temu_longterm_sku_floor_v1:<mallId>` 独立按店保存规则，回执在其 `:receipts` 下按商品隔离；写前持久意图、Web Lock 和当前店校验保留。回执不明停止、只复查不重发，不自动剔除失败站点重试。正式执行重新扫描并确认，刷新不自动运行。
- 扫描最多 200 页 / 10000 款，未覆盖明确提示；本次结果与历史回执分开，滚动和展开明细不随更新复位。说明及恢复见 [长期提效 SKU 底价](docs/longterm-sku-floor.md)，回归 `node --test tests/longterm-threshold.test.cjs`、`node tests/longterm-threshold-ui.cjs`（Playwright / Chrome，无登录且拦截全部请求）。
- 不根据当前价与长期目标价的关系预判无需提效：两价相同仍按目标价严格高于 SKU 底价判断。仅具体商品的明确零成功、仅错误码 8 且全部消息为“当前供价已无需调整”的回执记跳过继续；按原回执恢复状态，保留原始回执、不重发，不把一款回执扩展到其他同价商品。混合错误、部分成功或未知仍待核对停止。

## 流量增长脚本边界

- `批量报名流量增长.user.js` 按 `specList` 纯规格匹配 SKU 底价，降价后及活动价（沿用降价后减 1 分）都须严格 `> 底价`；未配规则不提交。不按当前价与目标价关系预判，不联动长期提效配置。
- 非服饰同 SPU 每天只操作一个 SKU，默认只选官方顺序中第一个达标项，提交前可手动改选并取消同 SPU 原勾选；每 SKU 当日最多三次，不自动连报。写前保存按店的当日 SKU 绑定和请求次数，刷新、重新扫描、人工解除回执均不清除。服饰按真实 `isApparel` 及平台 SKC 单元提交。
- 沿用原流量增长接口、原档位及完整提交字段；同源 XHR、按店 Web Lock、当前店校验、写前持久意图、提交前复查报价与每日额度保留。未知回执停止、只读复查不重发；新增增长记录、人民币供价等于本次目标且商品和 SKU 均无待处理才可确认完成。
- 配置 `temu_flow_growth_sku_v1:<mallId>`、回执 `:receipts` 独立按店保存；扫描每页 50，最多 200 页 / 10000 款，未覆盖明确提示。用法及本地次数覆盖范围见 [流量增长 SKU 底价](docs/flow-growth-sku-floor.md)，回归 `node --test tests/flow-growth.test.cjs`、`node tests/flow-growth-ui.cjs`（无登录、拦截全部请求）。

## 检查命令

```bash
# Windows PowerShell：Get-ChildItem -Recurse -Filter '*.user.js' | ForEach-Object { node --check $_.FullName }
find . -name '*.user.js' -print0 | xargs -0 -n1 node --check
rg -n 'jianpanlan0-svg/scriptcat-temu-noexe|@version|@updateURL|@downloadURL|NOEXE_UI_VERSION|SCRIPT_VERSION' .
node --test tests/price-rule.test.cjs tests/lifecycle-xhr.test.cjs tests/batch-reject.test.cjs tests/auto-reject.test.cjs tests/category-area.test.cjs tests/category-names.test.cjs tests/qualification.test.cjs tests/activity-enroll.test.cjs tests/longterm-threshold.test.cjs tests/flow-growth.test.cjs
```
