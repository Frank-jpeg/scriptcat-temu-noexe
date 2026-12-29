# 上游脚本对比

本仓库的生命周期 1-9（含 5B）fork/改造或扩展自同事 TonyTonyYang 的脚本站，去掉了本地下载器依赖，改成单文件版。本文档记录上游现状和差异，方便以后同步。

**上游地址**：https://www.goldabcd.com/temu.html
**脚本目录**：`https://www.goldabcd.com/scriptcat/<脚本名>.user.js`
**基线对比时间**：2026-08-04；第 7 个拒绝核价与第 8 个到货区域脚本于 2026-09-30 单独对比并接入，其余清单保留基线日期。

---

## 一、核心差异：本地端口版 vs 单文件版

上游脚本靠一个本地服务提供公共函数和配置：

```js
// @grant        GM_xmlhttpRequest
// @connect      127.0.0.1
// @require      http://127.0.0.1:3000/js/public.js?v=4
```

`public.js` 里有 `getSkey` / `postTemu` / `postLocal`，配置也从 `LOCAL_SERVER + "/getConfig"` 拉（`theName: "全局设置"` / `"阶梯核价设置"`）。所以上游脚本必须先跑那个下载器 EXE。

本仓库版本把 `public.js` 内联，配置改成脚本内的可视化面板（`GM_getValue` / `GM_setValue`），因此不需要下载器。生命周期 1-4 使用 `goldabcd_noexe_config_v1`，生命周期 5、6 分别使用独立配置键，模板不会互相覆盖。

当前共享配置和运行日志面板只由生命周期 1 创建。生命周期 2-9（含 5B）不再各自复制面板代码，只通过 `goldabcd-noexe-log-event` 向生命周期 1 发送日志；因此停用生命周期 1 不影响 2-9（含 5B）的业务执行，但共享面板和日志筛选不会出现。日志保存在页面内存，不跨刷新保留。

关键兼容点：`postTemu` 用 `headers: { "mallid": mallId }` 指定目标店铺，不用切换页面。生命周期 6 为避免与生命周期 5 同页轮询时串店，每次请求显式传入自己的 `mallId`，不改写 `window.mallId`。

### 生命周期 5、6 的当前处理边界

- 生命周期 5 使用 `task_status_list: [2]`、`goods_status_list: [1, 2]` 扫描全部待办合规任务，不限定制造商任务类型。参考模板缺少必填任务时提示并跳过提交，GCC 与土耳其负责人按现有代码保留特殊处理。`edit_compliance.success` 表示接口接受提交，没有回读确认全部合规任务完成。
- 生命周期 5 按 `cat_id` 选模板，模板 `rep_detail_list` 只保留 `default_select` 项；`task_type=166` 的包装材质任务另做 SKU 映射。
- 生命周期 6 只扫描并复查 `check_type_status_list: [1]`，同时检查 `can_edit`、SKU 和“制造商信息”状态 `3`。它按 `cat_id` 选模板，把模板 `label_image_list` 中 `position=1/2` 的全部图片应用到目标全部 SKU。
- 生命周期 6 首次延迟 1 分钟，之后每 15 分钟轮店，2.5 秒单任务提交；`confirm_type=4` 是确认提交模式，不是实拍图状态 `4`。

---

## 二、原 4 个上新生命周期脚本的差异

对比方法：提取上游全部函数名、接口路径、请求体字段、中文提示语，逐项在本仓库对应文件中检索。

| 脚本 | 上游版本 | 本仓库文件 | 函数缺口 | 字段缺口 |
|---|---|---|---|---|
| 上新生命周期-1-提交核价 | 2026.0611.3 | `temu-life-1-price.user.js` | **`rotatingQuote`** | 无 |
| 上新生命周期-2-开通JIT | 2026.0612.1 | `temu-life-2-jit.user.js` | 无 | 无 |
| 上新生命周期-3-增加库存 | 2026.0612.1 | `temu-life-3-stock.user.js` | 无 | 无 |
| 上新生命周期-4-确认商品信息 | 2026.0611.2 | `temu-life-4-confirm.user.js` | 无 | 无 |

未匹配到的接口路径全部属于本地端口版机制，不算功能缺失：

- `/js/public`、`/getConfig`、`/isInprocessing`、`/scriptcat/` —— 本地服务
- `/api/seller/auth/userInfo` —— 上游用它枚举账号下全部店铺，本仓库改为读配置面板的 `config.malls`

未匹配到的中文串经核对全是 `console.log` 调试输出（`"没有需要核价的商品"`、`"加库存成功"`、`")已被删除"` 等），以及上游本地配置相关的 `"全局设置"`。`PriceMultiple`（倍数）本仓库有，见 `temu-life-1-price.user.js`。

### 唯一的功能缺口：`rotatingQuote`（多店轮询）

上游 1-提交核价 独有，本仓库未实现：

```js
setInterval(rotatingQuote, 1000 * 5)          // 每 5 秒一轮

async function rotatingQuote() {
    if (isInprocessing) return;               // 互斥锁
    isInprocessing = true;

    let mall = mallList[currentMallIndex];
    mallId = mall.mallId;
    window.mallId = mallId;                   // 切换目标店铺
    isSemiHosted = mall.mallMode;             // 0 全托 / 1 半托

    if (globalSetting.isEnableRotatingQuote && mallList.length > 1) currentMallIndex++;

    getConfigData = await postLocal(LOCAL_SERVER + "/getConfig", { mallId, theName: "阶梯核价设置" });
    isSemiHosted ? await timerFunForSemi() : await timerFun();
}
```

店铺列表来自 `api/seller/auth/userInfo` 的 `result.mallList`，当前页面所在店铺会被挪到第一位。

三点注意：

1. `isEnableRotatingQuote` 开关控制的不是"是否轮询"，而是"是否前进"。关掉时 `currentMallIndex` 不递增，定时器照跑但永远停在 `mallList[0]`。
2. 上游有个隐患：`rotatingQuote` 末尾的 `isInprocessing = false` 是注释掉的，解锁动作在 `timerFun` 内部。若 `timerFun` 某条分支提前 return 而未解锁，轮询会永久卡死。
3. 若要移植到本仓库，`postTemu` 的 `mallid` 请求头机制已兼容，只需补：店铺列表来源（抄 `userInfo` 接口，或用配置面板已有的 `config.malls`，字段 `mallId`/`mallName`/`isSemiHosted` 结构对得上）、轮询调度与互斥锁、面板开关。

### 本仓库反而多出的功能

`temu-life-4-confirm.user.js` 有上游 4-确认商品信息 没有的接口：

```
lich-mms/audit/edit/task/product/batchAdd
lich-mms/audit/edit/task/product/pageQuery
visage-agent-seller/product/edit/task/reply
```

### 对比方法的局限

上述比对覆盖函数名、接口路径、请求体字段、中文提示语四个维度。若上游在已有函数内部改动了纯数值逻辑（核价系数、重试次数判断等），这套方法检测不到。需要彻底确认时应逐行精读 `timerFun` / `timerFunForSemi`。

---

## 三、拒绝核价接入及仍未 fork 的脚本

| 脚本 | 对比版本 | 当前状态 |
|---|---|---|
| 上新生命周期-1-拒绝核价（全托+半托） | 用户提供的 2026.0913.1 | 已改造为 `temu-life-7-reject.user.js` |
| 上新生命周期-1-单次核价（全托+半托） | 2026.0528.1 | 未 fork |

这两个功能在 2026-08-04 基线中就已存在，当时未取。第 7 个现在包含以下刻意差异：

- 上游以 `times > 输入值` 拒绝，默认 0；自改版按用户要求改成 `times >= 输入值`，默认 9，仅接受正整数。
- 移除本地 `public.js`、getSkey/本地服务依赖；只读当前页面共享配置，显式以当前店铺 mallId 发请求。
- 上游点击后扫描执行，没有保存启用状态或完成后重新轮询；自改版启用后自动扫描并串行拒绝；当前每轮结束 6 小时继续，按店铺保存启用状态，刷新后 5 秒恢复。
- 去掉全托中按 1pc/2pc 自动改标题的逻辑；只处理待确认核价。
- 上游拒绝代码未见与提交核价的互斥；提交脚本 `isInprocessing` 只协调自身。上游用提交 `≤上限` 与拒绝 `>阈值` 可形成互斥范围，但两个值独立设置。
- 按用户要求不增加跨脚本互斥，不改动第 1 个的报价调度；第 7 个独立运行，只向共享日志面板发事件。
- 第 7 个沿用上游接口：全托 `/price-review-order/no-bom/review`；半托 `/price/bargain-no-bom/batch`、`supplierResult: 3`。

2026-09-30 另行读取公开的提交核价版本为 `2026.0730.1`（只核对次数/互斥代码，并非重新完成全仓库上游对比）；本地 public.js 内部行为未经验证。实店接口仍需实际使用验证，测试没有提交真实核价单。

---

## 四、上游全部脚本清单（35 个）

以下按版本日期倒序，保留 2026-08-04 的基线快照，不表示上游当前没有新版本；后续单项对比见第 7、8 个章节。

| 版本 | 脚本 | 说明 |
|---|---|---|
| 2026.0727.1 | 销售管理-备货商品销售记录 | |
| 2026.0727.1 | 商品列表-上架商品-创建模板 | 全托+半托 |
| 2026.0727.1 | 商品列表-半托上架商品 | 半托 |
| 2026.0727.1 | **合规中心-商品合规-自动版** | 全托+半托，已 fork 为 `temulife5-自动商品合规.user.js` |
| 2026.0725.1 | 商品列表-快速更新商品图片-只更新指定图片 | |
| 2026.0724.1 | 媒体平台图片采集-精准采集-Temu | |
| 2026.0709.1 | 全局-重要数据监控 | |
| 2026.0701.1 | 商品列表-上架商品-动态SKU | 全托，用于上架采集的商品，SKC 图片数量与 SKU 不固定 |
| 2026.0621.1 | 我的备货单-获取订单数据 | |
| 2026.0620.1 | 营销活动(全部)-自动报名-全托管 | |
| 2026.0617.1 | 商品列表-上架商品-多并发 | 全托 |
| 2026.0612.2 | **合规中心-实拍图-自动版** | 全托+半托，已 fork 为 `temulife6-自动实拍图.user.js`，仅处理待传图状态 1 |
| 2026.0612.1 | **上新生命周期-3-增加库存** | 全托+半托，已 fork |
| 2026.0612.1 | **上新生命周期-2-开通JIT** | 已 fork |
| 2026.0611.3 | **上新生命周期-1-提交核价** | 全托+半托，已 fork |
| 2026.0611.2 | **上新生命周期-4-确认商品信息** | 全托+半托，已 fork |
| 2026.0611.1 | 合规中心-实拍图 | 全托+半托 |
| 2026.0610.1 | 商品广告-自动化控制广告ROAS | 全托 |
| 2026.0609.1 | 商品广告-自动报广告 | 全托 |
| 2026.0607.1 | 合规中心-商品合规 | 全托+半托 |
| 2026.0528.1 | 上新生命周期-1-单次核价 | 全托+半托，未 fork |
| 2026.0518.2 | 销售管理-修改期望到货区域 | |
| 2026.0517.1 | 媒体平台图片采集-Pinterest | |
| 2026.0514.1 | 合规中心-包装清单与清关属性维护 | |
| 2026.0507.1 | 营销活动(单个)-自动报名-半托管 | |
| 2026.0331.1 | 上新生命周期-1-拒绝核价 | 基线版本；后以用户提供 2026.0913.1 改造为生命周期 7 |
| 2026.0314.2 | 商品列表-批量设置定制区域 | |
| 2026.0307.1 | 商品列表-批量替换标题中的指定文本 | |
| 2026.0302.1 | 媒体平台图片采集-小红书 | |
| 2026.0302.1 | 媒体平台图片采集-Temu | |
| 2026.0228.2 | 首页-批量下架简易版 | |
| 2026.0111.1 | 首页-全店批量下架 | |
| 2025.1115.1 | 商品列表-快速更新商品图片 | |
| 2025.1114.1 | 商品广告-半托自动报广告 | |
| （无版本号） | 营销活动(单个)-自动报名-全托管 | |

---

## 五、以后怎么重新对比

```bash
# 1. 抓取脚本列表
curl -sL https://www.goldabcd.com/temu.html -o /tmp/temu.html
grep -oE 'href="https://www\.goldabcd\.com/scriptcat/[^"]+\.user\.js"' /tmp/temu.html \
  | sed 's/href="//;s/"$//' | sort -u > /tmp/urls.txt

# 2. 下载并列出版本
mkdir -p /tmp/upstream && cd /tmp/upstream
while read -r u; do curl -sL "$u" -o "$(basename "$u")"; done < /tmp/urls.txt
for f in *.user.js; do
  printf "%s\t%s\n" "$(grep -m1 '@version' "$f" | awk '{print $NF}')" "$f"
done | sort -r

# 3. 与本仓库对比（以 2-开通JIT 为例）
#    提取上游函数名，逐个在本仓库文件中检索
grep -ohE "(async )?function [a-zA-Z_][a-zA-Z0-9_]*" "上新生命周期-2-开通JIT.user.js" \
  | awk '{print $NF}' | sort -u | while read -r fn; do
    grep -q "\b$fn\b" "temu-life-2-jit.user.js" || echo "缺少函数: $fn"
  done
```

上游 `@version` 可以信（对方按日期规范维护），本仓库 `@version` 用于自身更新比较，不能用来判断是否落后于上游（fork 后独立维护，与上游日期无对应关系）。判断是否落后，看代码而非版本号。

## 生命周期 8：按类目自动设置到货区域

2026-09-30 基于用户提供的上游“销售管理-修改期望到货区域”`2026.0518.2` 改造，文件为 `temu-life-8-area.user.js`。

上游固定整店转换方向、加载后自动执行一轮，依赖本地 public.js，并隐藏其他插件界面。自改版去掉这些依赖和界面副作用，首次关闭，由用户输入代表 SPU 查询末级类目，逐条保存广东/义乌规则后统一开始；全部规则一起运行，暂停保留规则，按店铺记住启用状态，刷新后 5 秒恢复，每轮结束 6 小时后继续。

查询接口 `pageQuerySkcPickOutConfig` 已只读验证，直接带 leafCatId/leafCatName、cat4Id/cat4Name、区域及可编辑标记。写接口沿用 `editExpectReceiveArea`，字段 `exceptReceiveAreaConfigType` 和 `productSkcIdList`。

WorkBuddy 提供的参考脚本位于 `G:\2026-09-30-16-43-14\temu-期望到货区域-按类目批量修改.user.js`，只读参考其 10000 查询窗口限制，未删除/改写，也未注入真实页面。8 按目标方向分轮查询并明确标识不完整结果，避免把窗口内没匹配商品当成全店完成。

第 8 个配置查询复用 `/api/kiana/mms/robin/searchForChainSupplier` 的 `productSpuIdList`，只请求一个 SPU，不读取全店类目。返回商品 ID 必须一致，末级 ID 取 `catIdList` 最后一项。`2026.0930.3` 起，当商品响应缺少名称时，以倒数第二个父级 ID 查询 `/anniston-agent-seller/category/children/list`，精确匹配 `catId` 和 `parentCatId` 后缓存 `catName`。该名称接口已只读验证，不需要全站类目库；旧模板合并及迁移规则见 README。
