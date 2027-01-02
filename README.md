# ScriptCat TEMU NoEXE Scripts

TEMU ScriptCat 自改版脚本，去掉本地下载器依赖，并支持 GitHub raw 自动更新。

当前仓库：`Frank-jpeg/scriptcat-temu-noexe`

使用、接口、维护与验证的完整入口见 [文档目录](docs/README.md)。

## 安装地址

- TEMU 批量设置定制区域 v1.5.1（独立安装） https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-custom-region.user.js
  - 在[商品列表](https://agentseller.temu.com/goods/list)点「定制区域」，先选择图片或文字模式，再点「开始扫描全部商品」，打开不自动扫描。图片模式接近全屏横排显示 3 款，每款提交后原位补款。后台最多容纳 8 款（含正在处理），文字批量任务超过容量时自动接续，面板分别显示本次结果、进行中和等待数量。
  - 图片模式保持三款横排、逐款提交和后台两款。文字模式导入生图 JSON，按 SKC 货号匹配、读取线上第 2 张图，每页最多 30 款，可滚动检查或放大微调。点「提交本页 XX 款」或「全部提交 XX 款」自动处理，默认 3 款并发，可选 2 / 3 / 4。固定本次名单和设置，限流暂停后续任务，回执不明只复查。文字模板和全部尺码仍完整回读，不读取本地图片、不改库存。
  - 默认第 2 张轮播图，人工框选，支持放大。自动跨页扫描，每页 50 条，上限 200 页 / 10000 条，未覆盖数据明确提示。只处理全托单 SKC 定制款，旧绑定跳过，不修改库存。
  - 后台归零前请勿刷新或切店。异常可定位并复查，回执不明不自动重发。使用、接口、恢复与离线验证见[定制区域说明](docs/custom-region.md)。
  - 写入失败原错误、HTTP 状态、平台错误码及超时 / 断网类别保存在商品回执中，刷新后可查看或「导出回执」。缺少模板 ID 不自动恢复；旧文字回执恢复底图和区域预览，旧记录未保存的错误不能补回。
- 1 提交核价: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-life-1-price.user.js
- 2 开通JIT: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-life-2-jit.user.js
- 3 增加库存: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-life-3-stock.user.js
- 4 确认商品信息: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-life-4-confirm.user.js
- 5 自动商品合规（全托，扫描全部待办合规任务）: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temulife5-%E8%87%AA%E5%8A%A8%E5%95%86%E5%93%81%E5%90%88%E8%A7%84.user.js
- 5B 自动商品合规（半托专用，扫描 task_type 166/4）: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temulife5b-%E8%87%AA%E5%8A%A8%E5%95%86%E5%93%81%E5%90%88%E8%A7%84-%E5%8D%8A%E6%89%98%E7%89%88.user.js
- 6 自动实拍图: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temulife6-%E8%87%AA%E5%8A%A8%E5%AE%9E%E6%8B%8D%E5%9B%BE.user.js
- 7 批量自动拒绝核价: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-life-7-reject.user.js
- 8 按类目自动设置到货区域: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-life-8-area.user.js
- 9 按模板自动上传资质（FCM / FCM DoC）: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-life-9-qualification.user.js
- TEMU营销活动自动报名（SKU底价+清仓保护+实时进度面板）: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-auto-activity-enroll.user.js
- 批量报名流量增长（SKU 规格底价 v4.0.0 + 非服饰每日单 SKU 限制）: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/%E6%89%B9%E9%87%8F%E6%8A%A5%E5%90%8D%E6%B5%81%E9%87%8F%E5%A2%9E%E9%95%BF.user.js
- Temu 商品流量视角-长期提效（SKU 规格底价 v1.0.2）: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-longterm-price-threshold.user.js
- TEMU商品信息抓取下载: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/TEMU%E5%95%86%E5%93%81%E4%BF%A1%E6%81%AF%E6%8A%93%E5%8F%96%E4%B8%8B%E8%BD%BD.user.js
- TEMU商品列表导出: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/TEMU%E5%95%86%E5%93%81%E5%88%97%E8%A1%A8%E5%AF%BC%E5%87%BA.user.js
- TEMU单店巡查脚本: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/TEMU%E5%8D%95%E5%BA%97%E5%B7%A1%E6%9F%A5%E8%84%9A%E6%9C%AC.user.js
- 商品主图视频批量更新: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/%E5%95%86%E5%93%81%E4%B8%BB%E5%9B%BE%E8%A7%86%E9%A2%91%E6%89%B9%E9%87%8F%E6%9B%B4%E6%96%B0.user.js
- Temu 销售管理备货计算: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/Temu%E9%94%80%E5%94%AE%E7%AE%A1%E7%90%86%E5%A4%87%E8%B4%A7%E8%AE%A1%E7%AE%97.user.js
- 商品上架全托版自改版: https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/%E5%95%86%E5%93%81%E4%B8%8A%E6%9E%B6%E5%85%A8%E6%89%98%E7%89%88%E8%87%AA%E6%94%B9%E7%89%88.user.js
  - 说明文档：[商品上架全托版自改版-说明.md](%E5%95%86%E5%93%81%E4%B8%8A%E6%9E%B6%E5%85%A8%E6%89%98%E7%89%88%E8%87%AA%E6%94%B9%E7%89%88-%E8%AF%B4%E6%98%8E.md)（模板与配图、草稿核验、重复跳过和 CSV 时间怎么看）；[构建与维护](docs/listing-maintenance.md)。当前 v1.7.25 在顶部固定显示当前批次的完整图片文件夹名、表格、时间和颜色区分的本次结果，下方上传记录保持原样。支持继承定制开关和工艺，自动核对保留了工艺的旧模板，定制商品提交后回读验证。支持上传中添加下一批，只需选择表格和图片文件夹。正式任务入队时确认，按顺序自动接续。同批最多 2 款 × 每款 6 图，商品写请求逐款执行；正式上架自动带商品合规声明，不展示设置或勾选框；按店铺记住草稿／正式上架选择，刷新不自动运行，上架与失败重跑仍须确认；进度区保存最新 30 次表格、图片目录名、操作时间与结果，可下载 TXT。

以后修改脚本时提高 `@version` 并推送到 GitHub，ScriptCat 的“检查更新”即可更新。

## 规格底价脚本

长期提效、流量增长、营销活动报名是三个独立脚本，分别安装，规则与回执不互相覆盖。按 SKU 规格填写本店底价后，先扫描预览，再确认提交。

| 脚本 | 当前版本 / 比较价格 | 提交范围与边界 |
|---|---|---|
| [长期提效](docs/longterm-sku-floor.md) | `1.0.2`；长期目标价及存在的活动目标价均 `> 底价` | 全部 SKU 达标才提交整 SPU；同当前价仍可达标，具体明确拒绝回执单独处理 |
| [流量增长](docs/flow-growth-sku-floor.md) | `4.0.0`；降价后价及活动价均 `> 底价` | 非服饰每 SPU 每天一个 SKU、每 SKU 最多三次；默认选第一个达标项，提交前可改选，不自动连报 |
| [活动报名](docs/auto-activity-enroll.md) | `1.0.1`；有效活动价默认 `>= 底价`，可选严格 `>` | 任一 SKU 未达标 / 未配规则就整 SPU 跳过；服饰按 SKC 最高底价校验，默认不报清仓 |

长期提效与流量增长的初始规则为空，旧统一底价不会自动套入规格规则。流量增长先扫描，再提取规格、填底价并保存；当日次数只覆盖本脚本的写前记录，其他插件或手工操作仍受平台校验。两者回执不明只复查，不自动重发。

`商品主图视频批量更新` v1.5.1 运行在 TEMU 图片/视频更新任务页。先在网页选择“全部”和所需商品分类，点击网页“查询”；脚本沿用该次查询的分类、状态、货号、语言等条件及每页条数，不再无条件扫描全店。上传一次视频后，每页检查完成立即提交该页缺视频的商品，再读取下一页。默认实际更新，“仅预览，不提交”为可选项、默认关闭；“同时补详情视频”默认关闭，开启后也只补详情空项。已有视频即使质量不佳也不会替换。

安装或更新后刷新页面，并重新点击网页“查询”以同步范围。额外类目限制通常留空。说明与版本边界见 [主图视频当前搜索条件](docs/main-video-current-search.md)。

已安装旧文件名 `合规中心-商品合规-自动版-自改版.user.js` 的用户，自动商品合规需要删除旧脚本后按第 5 个新地址重装一次；配置 key 未改，模板配置通常会保留。

`temulife5b-自动商品合规-半托版.user.js` 是独立的半托专用版本，配置 key 为 `goldabcd_noexe_auto_compliance_semi_config_v1`，与原版完全隔离，两个脚本可以同时装、互不覆盖；按钮和面板的 DOM id、坐标、菜单命令也全部错开，同一页面上两个按钮并存。半托版首次安装需要在它自己的 5B 面板里重新保存一次模板 SPU（配置不与原版共享）。

## 维护发布

Windows 维护目录：`G:\temu脚本`；macOS：`/Users/mini/Desktop/codex项目/TEMU 脚本`。
Windows 使用 HTTPS + `gh` 凭据，macOS 可使用已配置的 SSH。按当前机器验证连接，不复用另一台机器的密钥假设。

Mac / zsh：

```bash
find . -name '*.user.js' -print0 | xargs -0 -n1 node --check
node --test tests/price-rule.test.cjs tests/lifecycle-xhr.test.cjs tests/batch-reject.test.cjs tests/auto-reject.test.cjs tests/category-area.test.cjs tests/category-names.test.cjs tests/qualification.test.cjs tests/activity-enroll.test.cjs tests/longterm-threshold.test.cjs tests/flow-growth.test.cjs
git push origin HEAD:main
```

Windows / PowerShell：

```powershell
Get-ChildItem -Recurse -Filter '*.user.js' | ForEach-Object { node --check $_.FullName }
node --test tests/price-rule.test.cjs tests/lifecycle-xhr.test.cjs tests/batch-reject.test.cjs tests/auto-reject.test.cjs tests/category-area.test.cjs tests/category-names.test.cjs tests/qualification.test.cjs tests/activity-enroll.test.cjs tests/longterm-threshold.test.cjs tests/flow-growth.test.cjs
git -c 'credential.helper=!gh auth git-credential' push origin HEAD:main
```

发布新版时：

1. 修改对应脚本源码。商品上架脚本必须在仓库外 `yang-base` 改源码再构建，不能直接改打包产物，步骤见[构建交接](docs/listing-maintenance.md)。
2. 提高脚本头部的 `@version`，另存带版本号副本到 `versions/`；稳定安装入口保持不变。
3. 如果脚本内还有 `NOEXE_UI_VERSION`、`SCRIPT_VERSION` 或 `VERSION`，同步改成同一版号。
4. 确认 `@updateURL` 和 `@downloadURL` 指向 `Frank-jpeg/scriptcat-temu-noexe`。
5. 提交并推送到 `main`。
6. 核对本地 `HEAD` 与远程 `main` 提交一致、安装入口版本正确、工作区干净。迁移或重命名安装地址时，再核对旧 raw 地址仍可重定向。

Git 推送不会自动替换已打开页面中的脚本。ScriptCat / 油猴检查更新后刷新 TEMU 标签页，核对面板版本；本地规则和回执不通过 Git 跨浏览器同步。文档修改不改变脚本版本。UI 回归依赖与命令见 [测试环境](docs/README.md#测试环境)。

如果重命名 `.user.js`，必须同步脚本头 `@updateURL` / `@downloadURL`、README 安装地址，并提醒已安装旧文件名的用户重装一次。

旧仓库地址 `jianpanlan0-svg/scriptcat-temu-noexe` 已转移到 `Frank-jpeg/scriptcat-temu-noexe`。不要在旧账号重新创建同名仓库，否则旧用户的自动更新重定向可能失效。

### 版本号格式：不要统一

本仓库并存两套 `@version` 格式，这是刻意保留的：

| 脚本 | 格式 | 示例 |
|---|---|---|
| `temu-life-*` / `temulife*` 生命周期脚本 | 日期式（继承自上游） | `2026.0804.1` |
| 其余自写脚本 | 语义式 | `4.30.0`、`8.5.1`、`1.9.7` |

ScriptCat 靠比较 `@version` 大小决定是否更新。若把日期式改成语义式（如 `2026.0704.2` → `1.0.0`），会被判定为**降级**，不仅当次不更新，之后也再升不上去（除非版本号始终大于 `2026.x`）。

版本比较只在同一个脚本内部进行，跨脚本不比较。两套格式并存不影响任何功能。

## 上游对比

生命周期 1-9（含 5B 半托版，共 10 个脚本）fork/改造或扩展自 https://www.goldabcd.com/temu.html ，去掉了本地下载器依赖。上游现状、差异清单和重新对比的方法见 [UPSTREAM.md](UPSTREAM.md)。

注意本仓库的 `@version` 与上游日期无对应关系，判断是否落后要看代码，不能看版本号。

## 配置说明

脚本默认配置为空。请求使用当前 TEMU 页面登录态和当前页面 mallId；店铺没配置时默认按全托运行。

半托店铺需要在“修改配置”里添加当前店铺，并打开半托开关。提交核价脚本还需要先导入阶梯核价 JSON，否则没有价格规则可用。

生命周期 1-9（含 5B 半托版，共 10 个脚本）都运行在 `https://agentseller.temu.com/newon/product-select*`。需要保持这个页面和浏览器打开；1-6 按各自启用状态定时扫描，第 7、8 个启用后自动循环并记住启用状态。关闭页面、休眠电脑或浏览器冻结后台标签后不会继续执行。

第 7、8 个 `2026.1001.1` 起，运行中刷新不再由脚本弹出“重新加载此网站”确认；刷新取消请求不会关闭已保存的开关，页面重新加载后 5 秒自动继续。第 7 个 `2026.1001.2`、第 8 个 `2026.1001.4` 起，纯扫描遇到 30 秒超时、网络中断或 HTTP 408/429/5xx 会显示“保持开启”，按原间隔再扫描（7、8 均为 6 小时），不使用失败扫描的旧清单。手动暂停、业务或认证错误、响应格式错误、写入失败及提交结果不明仍保存关闭。

共享配置、可收起拖拽工具箱和运行日志只由生命周期 1 创建，2-9（含 5B）只发送日志事件。其他脚本可独立运行；停用生命周期 1 时没有共享面板。日志只保存在当前页面，刷新清空。自动更新日志保留阅读位置、已展开明细和搜索焦点；手动切换脚本、视图或搜索条件从顶部展示。

日志面板当前为 `2026.1219.7`；显示口径、维护入口和滚动回归见 [生命周期共享日志](docs/lifecycle-log-panel.md)。

为兼容佳同跨境插件（其会改写页面 `window.fetch`），使用 `@grant GM_*` 的生命周期 1-6（含 5B）及流量增长脚本均已改为同源 `XMLHttpRequest`；完整改造清单、回滚基线与残余风险见 [佳同插件冲突与 XHR 改造](docs/jiatong-fetch-xhr.md)。

第 7 个 `2026.0930.3`、第 8 个 `2026.0930.4` 起，外部按钮统一为与 5、6 相同的粉色，开关状态仍由文字显示。配置框在按钮下方展开，采用约 430px 宽的白底、粉色边框和紧凑输入/操作按钮；列表内部滚动。

第 8 个 `2026.1001.2` 将面板精简为规则列表和两行输入，开启/暂停共用一个位置，说明默认折叠。列表保留类目名称、ID、备注和到货区域；悬停类目可查看代表 SPU 和类目路径，编辑时也会回填 SPU。

### 8 按类目自动设置到货区域

1. 安装第 8 个，打开上新生命周期页面，点击外部按钮展开面板。首次默认关闭。
2. 输入代表商品 **SPU**，点“查询类目”，只精确查询这个商品，不扫描全店、不要求填写类目 ID。当前不支持输入 SKC。
3. 选择广东或义乌，可填备注，再点“保存规则”。列表显示备注、SPU、末级类目、目标区域，并支持编辑/删除。继续添加其他商品；同一类目再次保存会更新该类目已有规则。
4. 点“开启自动设置”：全部已保存规则一起运行，立即处理一轮，`2026.1001.5` 起每轮结束 6 小时再查。开启后原位置显示“暂停”，暂停后可以编辑；未保存编辑先保存或清空。
5. 配置保存在 `goldabcd_category_area_v1:<mallId>`；新版 `schemaVersion: 2` 保存规则和开关，刷新时开启状态 5 秒后恢复。旧版多套模板合并成规则列表，同类目冲突优先原选中模板；迁移后暂停供核对，原配置备份到同名键加 `:before-v2`。

查询复用自动实拍图的 SPU 接口，严格校验返回 SPU 和末级类目 ID。第 8 个 `2026.0930.3` 起，如果商品响应无名称，首次使用类目路径中的父级 ID 查询一次名称接口，精确匹配目标 ID 后缓存；后续查询和刷新复用缓存，不附带或下载全站类目库。后台仍按末级类目 ID 匹配，同名不同 ID 分开处理。

名称单独缓存在 `goldabcd_category_names_v1:<mallId>`，没有定时过期，名称失败不缓存。旧规则已有缓存时自动补名；尚未查过名称的旧规则点“编辑 → 查询类目 → 保存规则”即可补全，备注和到货区域保留。名称接口失败时仍可用已确定的 ID 保存规则，并显示原因；不会把商品标题或备注冒充类目名。接口与验证说明见 [类目名称查询](docs/category-name-cache.md)。

只修改“区域与规则不一致、且允许编辑”的 SKC，广东/义乌分组，每批最多 50 个，间隔 2 秒。纯查询的临时网络错误保持开启，6 小时后重新扫描；提交失败或结果不明时暂停，不自动重试写请求。这里只修改期望区域，不保证实际仓库分配。

**10000 条查询上限：**添加规则只查询代表 SPU；运行时仍需查询待改商品，按目标区域查询相反区域及就近推荐，成功修改的商品下一轮退出查询，从而逐步处理后续数据。如果前 10000 条均为未配置/不可编辑商品，后续数据仍可能被挡住；界面会提示“仍有未覆盖数据”，不会显示全部完成。

第 1 个自 `2026.0930.2` 起提供“8 到货区域”日志筛选，该次改动未改变报价业务。第 8 个可独立运行；更新第 1 个可在共享日志中按 8 筛选。验证细节见 [生命周期 8 验证记录](docs/category-area-validation.md)。

### 9 按模板自动上传资质


第 9 个脚本 `2026.1031.2` 参考第 5 个自动合规界面，支持一个店铺保存多个“模板名称 + 模板 SPU”。保存模板时自动读取 FCM（132）和 FCM DoC（1208），无需先点读取，也无需填写目标 SPU。点击“启用自动上传”后，脚本一次读取完整商品快照，再按每个模板的末级类目处理待上传商品；每个末级类目只能配置一个模板。使用模板原始文件 URL，无需本地文件；已有文件或审核记录会跳过。FCM 保留目标商品自己的实拍图，缺图跳过并提示先运行第 6 个脚本。提交后读取详情核对文件。

每轮结束 6 小时后再次检查，刷新后 5 秒恢复；配置按店铺隔离，切店暂停并提示刷新。旧版升级会备份旧配置、保留原模板并暂停，需重新点击开启。面板支持模板列表的编辑、删除和新建，运行时锁定修改；自动避开窗口边缘，小屏可在面板内滚动。第 1 个 `2026.1024.1` 已提供“9 资质上传”日志筛选。协议、实测范围与检查命令见 [资质上传验证记录](docs/qualification-validation.md)。
### 7 批量自动拒绝核价

1. 安装或更新第 7 个到 `2026.1001.3`。可独立使用；第 1 个的 `2026.0930.1` 已支持“7 拒绝核价”日志筛选；查看第 8 个筛选需要第 1 个 `2026.0930.2`。
2. 打开“7、批量自动拒绝核价”，检查店铺类型，输入次数下限（默认 9）。**次数 ≥9 且待卖家确认**的核价单会被拒绝，第 9 次包含在内。
3. 点一次“保存并启用自动拒绝”：立即自动扫描、拒绝；每轮结束 6 小时后再检查。不用点扫描或逐轮确认。
4. 次数、全托/半托和启用状态按店铺保存。刷新后，已启用的店铺会在 5 秒后自动继续。首次安装默认未启用。外部按钮保持粉色，直接显示“已开启／已关闭”，执行期间显示“已开启·运行中”。
5. “停用自动拒绝”会取消下一轮并阻止提交下一单，已发出的请求等待返回。修改次数或店铺类型时，先停用，再保存并启用。

结果与日志保留本轮单据明细。提交前扫描遇到临时网络错误，保持开启并在 6 小时后重新扫描；提交失败、提交后复查失败、业务/认证/格式错误或切店时暂停并显示原因，处理后可重新启用；不会循环重试失败写请求。

第 7 个不比较价格、不读取阶梯报价规则、不修改标题，也不干预第 1 个的自动报价。需要页面和浏览器保持打开；电脑休眠或浏览器冻结页面时不会继续执行。编号 7 是工具编号，不要求先完成实拍图。

配置保存在独立的 `goldabcd_auto_reject_v1:<mallId>` 键，不覆盖生命周期 1-6 的配置。没有自己的已保存设置时，全托/半托初始值读取共享店铺配置；未配置默认全托。

带版本号的副本保存在 `versions/`，稳定安装入口仍使用仓库根目录文件。验证记录见 [批量拒绝核价验证记录](docs/batch-reject-validation.md)。

### 5 自动商品合规

`temulife5-自动商品合规.user.js` 不再依赖 `127.0.0.1:3000`。首次安装默认停用，打开 TEMU 商品选择页后先在第 5 个按钮里保存当前店铺“合规参考模板SPU”，再点“启用自动合规”。启用后脚本每 15 分钟轮询一个店铺，按模板SPU与目标商品相同的 TEMU `cat_id` 复制当前待办合规信息并提交。

自动商品合规当前扫描全部 `task_status_list: [2]`（待处理）合规任务（已移除 `task_type_list: [60]` 限制），按模板 SPU 同 `cat_id` 的合规字段逐项核对并提交；模板缺少目标商品所需属性时会在日志中提示具体缺失项。日志里的“合规成功”只表示 `edit_compliance` 接口返回成功，不代表页面上的全部合规任务都已完成；出现部分合规或模板缺字段时需要在页面复查剩余任务。

#### 5B 半托专用版

`temulife5b-自动商品合规-半托版.user.js` 与第 5 个脚本同源，只改了扫描入口和隔离项：

- 扫描入口改为 `task_type_list: [166, 4]`。原地实测：半托店铺（`mallMode = 1`）的待合规任务只有 166（包装材料信息收集）和 4（加州 65 号提案），`task_type 60` 在 1/2/3/4/5 全部状态下均为 0 条，所以原版在半托店铺会一直停在 `0/0/0`。
- 遇到全托店铺（`mallMode = 0`）直接跳过并记日志，不提交任何数据。
- 只扫 `task_status_list: [2]`（待处理）。`st = 5`（待确认）的加州65 任务不碰 —— 那是平台自动填入后等卖家确认的，脚本不覆盖；要改就在页面上手工确认。
- 加州65 号提案（`task_type 4`）完全照参考模板 SPU 的原值提交，脚本自身不做业务判断。本店马克杯（`cat_id 10856`）模板里的正确值形如
  `properties = {"1000000001": [1000010001], "1000000002": [1000010131, 1000010485]}`，
  即警示类型 `Chemical/化学品`，管控化学物质 `Cadmium and cadmium compounds/镉及镉化合物` + `Lead and lead compounds/铅和铅化合物`。
- 已实测：半托店 49 个马克杯的 166 / 4 两类任务全部提交成功；按模板值把这 49 个统一纠正为「化学品 + 镉 + 铅」。首次使用仍建议先小批量验证模板 SPU 能取到明细数据。

### 6 自动实拍图

`temulife6-自动实拍图.user.js` 同样默认停用。先在第 6 个按钮里保存当前店铺已有实拍图的模板SPU，再启用自动实拍图。页面加载且启用后约 1 分钟开始扫描，之后每 15 分钟轮询一个店铺，并以 2.5 秒单任务方式提交。

自动实拍图只扫描并在提交前复查状态 `1`（待传图）；状态 `4`（图中标签有异常）不会进入队列。目标商品还必须可编辑、有 SKU，并且“制造商信息”状态为 `3`（已完成）。模板与目标按 TEMU `cat_id` 匹配，模板 `label_image_list` 中 `position=1/2` 的全部图片会复制到目标商品的全部 SKU。

### 已归档实拍图脚本（日常不用）

日常自动实拍图只使用上方的 **生命周期 6（`temulife6-自动实拍图.user.js`）**。以下两个手动点名补图脚本已移入 `archive/` 归档，避免误装：

- `archive/合规中心-实拍图-自改版.user.js`（`@name` 已改为 `【已归档】合规中心-实拍图-自改版`）
- `archive/temu实拍图直传自改版批量版.user.js`（`@name` 已改为 `【已归档】TEMU实拍图直传-自改版批量版`，说明见 [archive/TEMU实拍图直传-自改版批量版-说明.md](archive/TEMU%E5%AE%9E%E6%8B%8D%E5%9B%BE%E7%9B%B4%E4%BC%A0-%E8%87%AA%E6%94%B9%E7%89%88%E6%89%B9%E9%87%8F%E7%89%88-%E8%AF%B4%E6%98%8E.md)）

归档脚本只供历史参考，不作为日常自动实拍图入口；指定 SPU 手动补标签图的历史协议见上方归档说明。

## TEMU单店巡查脚本

`TEMU单店巡查脚本.user.js` 跑在 TEMU 卖家后台，按面板勾选项逐页巡查，结果汇总到一个弹窗。当前 11 项：抽检结果明细、JIT 逾期、待发货低申报价、合规中心、VMI 未收货、收货异常通知、违规信息、店铺限制、价格申报、退货包裹、资金余额。

`v1.9.34` 修复浏览器自动填充后，页面仍提示「请输入手机号码／邮箱／密码」的问题。提交前向登录表单同步输入框已有内容，保留已经选中的登录方式，避免重复切换重置填充值。此修复直接在脚本内执行，无需额外程序。账号密码确实为空时仍需先填入，脚本不保存账号密码。

「价格申报自动助手」（当前 `v1.9.34`，详细规则与存储设计见 [价格申报 SKU 底价规则](docs/single-store-price-rule.md)）：

- 在面板「价格规则」中直接按格子填写 **SKU 规格**（如 `16in/40cm`）与 **底价 (¥)**，支持 `+ 添加一行`、`提取当前页SKU`、`清空旧规则` 与折叠式「批量文本编辑」。
- 判定逻辑：`申报价格 >= 底价` 选 **调整**（开启价差保护且降价超阈值时自动改选 **不调整**）；`申报价格 < 底价` 选 **不调整**；未命中任何规则的 SKU **不勾选、留给人工**。仍兼容旧 4 段关键词规则兜底。
- 批量确认弹窗按 `单号` / `SKU ID` 匹配单选框，不依赖行序；新版规则保存在独立存储键，防止同浏览器未刷新的旧标签页覆盖规则。

`1.9.27` 新增「检查收货异常通知」，对应 库存管理 → 收货/入库异常处理 → 异常通知（`/wms/exception/notice`）。范围**固定为当天**（00:00:00 ~ 23:59:59），当天有待处理记录就标红；「异常处理」页（`/wms/exception/handle`）与通知页共用同一个 JS chunk 和同一个接口，只是多渲染一列「操作」，所以脚本只查一次，处理去 handle 页做。

数据走接口，失败自动降级读页面表格：

- `POST /athena/mms/exception/get/total`，body `{}` → `{untreatedNum, treatedNum}`，是全店累计口径，只作参考显示、不参与标红
- `POST /athena/mms/exception/page/query/exception`，body 需 `haveSolved`（0=待处理，1=已处理）、`pageNum`、`pageSize`、`exceptionTypeList`、`subExceptionTypeList`、`timeTypeRange:{type:0, startTime, endTime}`；缺时间范围报「不能为null」
- 请求头必须带 `mallid`，从 `localStorage['db-MallId']` 取（兜底 `mall-info-id`），**不在 cookie 里**；页面请求另带 `anti-content`，但接口不校验，脚本不带也能通

## TEMU商品信息抓取下载

图片默认存到 `下载目录/店铺名/`，销量 TXT 也在同一个文件夹。`4.31.0` 起，点“批量下载符合条件商品”后的确认弹窗里多了“文件夹后缀”：填了就是 `店铺名_后缀/`，内置预选词 马克杯 / 帽子 / 洗手液，也能自由输入（自动去掉非法字符、首尾 `_` 和 `-`，上限 40 字）；留空则与以前完全一致。后缀会记住上次的值，面板状态区会显示当前后缀。

已抓取店铺清单支持备份到私有仓库 `jianpanlan0-svg/scriptcat-temu-backup-data` 的 `temu-scraped-shops.json`。

首次使用需要在脚本的“管理/备份已抓取店铺”里填写 GitHub Token。Token 只保存在脚本猫本地，不写入本仓库脚本代码。

保存 Token 后，脚本启动时会每天最多自动合并同步一次；手动上传或合并同步成功后，当天不会再自动同步。

## TEMU营销活动自动报名

`temu-auto-activity-enroll.user.js`（当前 `v1.0.1`）运行在 `https://agentseller.temu.com/activity/marketing-activity*`，全程同源 `XMLHttpRequest` 兼容佳同插件。规则、接口、存储与验证见 [营销活动自动报名](docs/auto-activity-enroll.md)。

- 按 **SKU 规格** 设底价（2 段 `规格|底价` 或 3 段 `商品限定|规格|底价`），活动价 `>= 底价` 才报；面板支持格子编辑与「一键提取店铺 SKU」（只读抽样并预填底价，需人工核对）。
- **整 SPU 防亏钱**：官方按整 SPU 报名（`followRowKey: "goodsInfo"`），不支持同 SPU 只报部分 SKU；因此整 SPU 内任意 1 个 SKU 低于底价或未配规则即整单跳过，并记录具体规格与价格。
- **清仓默认不报**：类型 `27`/`127` 或活动名含“清仓”双重拦截，仅在面板显式允许清仓后才报。
- 价格型活动按 `suggestActivityPrice`（分转元）校验；折扣型 `51/52/53` 按 `Math.floor(dailyPrice * suggestActivityDiscount / 100)` 校验并提交 `activityDiscount`；含阶梯折上折按最低档价校验；`5/32` 需带 `sessionIds`。
- 支持「仅扫描预览」、手动执行（二次确认）与定时巡航（默认每 6 小时，刷新 5 秒恢复）；实时进度面板显示当前活动、页码、达标/成功/失败/跳过计数与明细，支持导出 CSV；限流退避，连续 3 次写入失败熔断停止。
- 配置按店铺隔离保存在 `temu_auto_activity_enroll_v1:<mallId>`；当前仅支持全托管活动接口，半托店铺提取 SKU 时会给出提示。
