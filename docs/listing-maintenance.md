# 全托上架脚本：构建与交接

发行仓库保存安装产物、版本副本和回归测试。**实际源码在 Windows 维护机**：`G:\workbuddy工作目录\2026-12-04-15-50-31\temu\yang-base`。只有发行仓库时不能按这条链重建，先取得此源码目录。使用和排障见[操作说明](../商品上架全托版自改版-说明.md)。

| 要修改的行为 | 源码位置 |
|---|---|
| 商品查询转提交、模板字段、草稿回读比较 | `template-model.js`；模板采集入口由 `build.py` 注入，编辑页按钮在 `template-ui.js` |
| 查重、双款调度、图片回执与核验、提交队列 | `main-run.js`：`runListingProducts`、`collectListingImages`、`verifyListingImages` |
| 文件匹配、JPEG/MD5、素材上传 | 查 `build.py` 的 `resolveImageFile` / `computeFileInfo` 与 `local-adapter.js` 的 `storeImage`。改变算法要测试最终产物，不仅测试源码副本。 |
| 进度、模板设置、结果导出 | `wizard-ui.js`；CSV 内容、批次标识和账本状态在 `resume-ledger.js` |

**数据流。** `product/query` 返回的是查询模型：例如 `productPropertyList`、`productSkcList[].productSkuList[]`。`buildTemplateModel` 显式转换属性、规格和仓储包装字段，保留零值、接口单位与逐 SKU 对应关系。`buildListingSubmitModel` 复制模板后覆盖新款数据。模板格式 `2` 才允许启动；不能靠给老模板加标记来恢复它原先删掉的字段。

**执行与故障边界。** 每批固定两个工作位，每款最多六个图片任务。图片回执含序号、MD5 和 URL；在款内序列化写账本。查重后准备提交体，先核图，再进入同一串行队列建或复用草稿。写请求前记录意图。`draft/add` 或最终提交回执不明进入 `uncertain`；草稿保存成功但 `draft/query` 不一致也进入 `uncertain`，不可自动重发或删除草稿。正式发布用 `product/add`，不将草稿回读当作发布成功证明。店铺 Web Lock 不覆盖其他配置或设备。

**本次结果与历史记录。** `main-run.js` 的 `runRows` 只记录本轮按货号的决定。`resume-ledger.js` 的 `listingResultsCsv` 将它与持久记录并列导出：同批同操作重复时，本次为「跳过」，原 `done`、草稿号及成功时间不变。待核对和排除名单不计为重复。`draftSavedAt`、`publishedAt` 分别记录脚本确认保存／上架提交成功的时间；旧记录只在操作、成功状态和固定成功原因都吻合时取 `updatedAt`。不要用人工标记、跳过或导出时间补成功时间。

**SKU 条码。** 采集时逐 SKU 保存原商品的条码列表，提交草稿和上架时沿用该值。旧模板缺失字段时，每批只读一次原商品，按规格 ID 匹配后补入本批副本；空列表是明确值。规格无法唯一匹配时停止。

**接口要点。** `skc/pageQuery` 通过 XHR 用 `skuExtCodes` 查货号，避免页面 fetch 被扩展改写。查询失败或返回列表不完整时停止该款，保留原草稿号；新素材经 `material/create` 查重，未命中则 **POST** `general_auth/get_signature`，再用 FormData **POST** `/api/galerie/v3/store_image`。上传结果取 JSON 顶层 `url`，而非 `body.url`。商品图以本款有效回执为准，模板外包装图单独比对。正式与草稿使用同一组装逻辑，最终写入分别走 `/visage-agent-seller/product/add` 与 `/visage-agent-seller/product/draft/save`。

## 构建、验证、发行

1. 在 `yang-base/build.py` 提升 `SCRIPT_VERSION`，修改对应模块。保留杨总上游原版与旧版快照。
2. 在 `yang-base` 依次执行 `python -X utf8 build.py` 和 `python -X utf8 bundle.py`。将生成的 `商品列表-上架商品-多并发-纯浏览器.user.js` 复制到仓库根 `商品上架全托版自改版.user.js` 和 `versions/商品上架全托版自改版.<版本>.user.js`。
3. 在源码目录执行 `node modecheck.cjs`、`node ledger.test.cjs`、`node resume-smoke.cjs`。冒烟使用隔离 Chromium 和模拟接口，不使用登录店铺试发。
4. 在发行仓库执行 `node --test tests/listing-concurrency.test.cjs tests/listing-specs.test.cjs tests/listing-upload.test.cjs` 及 [AGENTS.md](../AGENTS.md) 的仓库检查。比较稳定入口和对应版本副本的 SHA-256，核对脚本头、面板版本、更新地址后提交推送。

## 验证证据与上游差异

- v1.7.5 的草稿能保存，但实店回读发现商品属性为空；`success` 不证明字段完整。v1.7.6 重存模板复测后，用户在真实草稿箱确认成功，未逐类目验证。
- v1.7.13 的隔离浏览器冒烟通过 49 项，覆盖默认收起、模板独立保存／取消、旧图序转换和数字图序提交，含同批重复存草稿零平台请求、导出逐行跳过与成功时间，覆盖双栏浮层、窄屏、固定总进度与无损收起；两款各 6 图时，模拟素材请求峰值 12、建草稿／保存／正式上架写请求峰值 1。不是实店测速；没有用真实发布来做回归。
- 杨总原版 `LIMIT_COUNT=2` 是两个任务包，包内逐款。佳同 3.9.3 所检查的插件路径，调度函数本地测得 2 款 × 6 图；客户端历史日志测到的是本地读图峰值 6，不能推出发往 TEMU 的并发或吞吐量。两者都不是本脚本的运行依赖。

- v1.7.19 的全托《商品合规声明》V1.0 在默认收起的「上架设置」里默认开启，使用独立店铺键 `yangLocal:<mallId>:listing:complianceEnabled` 保存；开启时正式上架和失败重跑携带协议并要求上架二次确认，关闭时在平台请求前阻止开始并展开设置。换模板、文件、模式及结束运行不清除设置，运行中禁用开关；草稿不提交声明。隔离浏览器覆盖默认开启／收起、取消、重跑、关闭阻止提交、店铺设置保存与运行锁定。另用相同的单 SKU 靠垫提交模板和六张方图运行杨总原版及新版的逐款组装代码，统一草稿号、图序和价格后，结构化比较仅新版多出本款英文标题 `productI18nReqs`。此对照从同一提交模板开始，不验证下载器内部对原始查询数据的转换。
