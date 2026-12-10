// ==UserScript==
// @name         Temu 商品流量视角-接口版长期提效阈值批处理
// @namespace    local.temu.price-threshold.api
// @version      0.3.1
// @description  接口版：全量扫描待处理 SPU，按所有小规格目标价不低于阈值筛选，逐个提交长期提效；带预览、进度日志和失败处理策略。
// @match        https://agentseller.temu.com/main/adjust-price-manage/high-price*
// @run-at       document-idle
// @grant        GM_addStyle
// @grant        unsafeWindow
// @homepageURL  https://github.com/Frank-jpeg/scriptcat-temu-noexe
// @supportURL   https://github.com/Frank-jpeg/scriptcat-temu-noexe/issues
// @updateURL    https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-longterm-price-threshold.user.js
// @downloadURL  https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-longterm-price-threshold.user.js
// ==/UserScript==

(function () {
  'use strict';

  const BOT_ID = 'temu-api-longterm-price-bot';
  const LIST_API = '/marvel-mms/us/api/kiana/direnjie/high/price/flow/reduce/queryFullHighPriceFlowReduceList';
  const CONFIRM_API = '/marvel-mms/us/api/kiana/direnjie/high/price/flow/reduce/confirmFullProductSkuAdjust';

  const DEFAULTS = {
    thresholdYuan: 15,
    pageSize: 100,
    delayMs: 1500,
    errorStrategy: 'skip',
  };

  const state = {
    running: false,
    stop: false,
    previewRows: [],
    lastScan: null,
    errorDetails: [],
  };

  addStyle(`
    #${BOT_ID} {
      position: fixed;
      right: 18px;
      top: 86px;
      z-index: 2147483647;
      width: 420px;
      max-height: calc(100vh - 110px);
      background: #111827;
      color: #f9fafb;
      border-radius: 12px;
      box-shadow: 0 12px 36px rgba(0,0,0,.32);
      font: 13px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
      padding: 12px;
      transition: width .18s ease, padding .18s ease, border-radius .18s ease;
    }
    #${BOT_ID} * { box-sizing: border-box; }
    #${BOT_ID}.collapsed {
      width: 176px;
      padding: 0;
      border-radius: 999px;
      overflow: hidden;
    }
    #${BOT_ID} .title {
      font-weight: 800;
      font-size: 15px;
      margin-bottom: 8px;
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:8px;
    }
    #${BOT_ID}.collapsed .title {
      margin: 0;
      padding: 8px 10px;
    }
    #${BOT_ID} .title-left { min-width:0; }
    #${BOT_ID} .title-text { display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    #${BOT_ID} .small { color:#9ca3af; font-size:12px; font-weight:400; }
    #${BOT_ID}.collapsed .small,
    #${BOT_ID}.collapsed .body { display:none; }
    #${BOT_ID} .grid { display:grid; grid-template-columns: 1fr 1fr; gap:8px; }
    #${BOT_ID} label { display:block; color:#d1d5db; margin-top:7px; }
    #${BOT_ID} input,
    #${BOT_ID} select {
      width:100%;
      margin-top:4px;
      border:1px solid #4b5563;
      background:#1f2937;
      color:#fff;
      border-radius:7px;
      padding:6px 8px;
      outline:none;
    }
    #${BOT_ID} .check { display:flex; align-items:center; gap:7px; margin-top:9px; color:#d1d5db; }
    #${BOT_ID} .check input { width:auto; margin:0; }
    #${BOT_ID} .btns { display:grid; grid-template-columns: 1fr 1fr 1fr; gap:8px; margin-top:10px; }
    #${BOT_ID} button {
      border:0;
      border-radius:8px;
      padding:7px 8px;
      cursor:pointer;
      font-weight:700;
      background:#e5e7eb;
      color:#111827;
    }
    #${BOT_ID} button.primary { background:#34d399; }
    #${BOT_ID} button.warn { background:#fbbf24; }
    #${BOT_ID} button.danger { background:#f87171; color:#fff; }
    #${BOT_ID} button.mini {
      flex: 0 0 auto;
      padding: 4px 8px;
      border:1px solid #4b5563;
      background:#374151;
      color:#fff;
      font-size:12px;
    }
    #${BOT_ID} button:disabled { opacity:.55; cursor:not-allowed; }
    #${BOT_ID} .stats {
      margin-top:10px;
      display:grid;
      grid-template-columns: repeat(4, 1fr);
      gap:6px;
    }
    #${BOT_ID} .stat {
      background:#1f2937;
      border:1px solid #374151;
      border-radius:8px;
      padding:6px;
      text-align:center;
    }
    #${BOT_ID} .stat b { display:block; color:#fff; font-size:15px; }
    #${BOT_ID} .stat span { color:#9ca3af; font-size:11px; }
    #${BOT_ID} .bar { margin-top:9px; height:8px; border-radius:999px; background:#374151; overflow:hidden; }
    #${BOT_ID} .bar > div { height:100%; width:0%; background:#34d399; transition:width .2s; }
    #${BOT_ID} .log {
      margin-top:10px;
      height:190px;
      overflow:auto;
      white-space:pre-wrap;
      background:#030712;
      border:1px solid #374151;
      border-radius:9px;
      padding:8px;
      color:#d1d5db;
    }
    #${BOT_ID} .hint { margin-top:8px; color:#fbbf24; font-size:12px; }
  `);

  initPanel();

  function addStyle(text) {
    if (typeof GM_addStyle === 'function') GM_addStyle(text);
    else {
      const s = document.createElement('style');
      s.textContent = text;
      document.head.appendChild(s);
    }
  }

  function initPanel() {
    if (document.getElementById(BOT_ID)) return;
    const root = document.createElement('div');
    root.id = BOT_ID;
    root.innerHTML = `
      <div class="title">
        <span class="title-left">
          <span class="title-text">Temu 接口版长期提效</span>
          <span class="small">v0.3.1 全量扫描</span>
        </span>
        <button id="tp-toggle" class="mini" type="button" title="收起面板">收起</button>
      </div>
      <div class="body">
      <div class="grid">
        <label>最低价格（元，含等于）
          <input id="tp-threshold" type="number" step="0.01" value="${DEFAULTS.thresholdYuan}">
        </label>
        <label>每页数量
          <input id="tp-page-size" type="number" step="1" value="${DEFAULTS.pageSize}">
        </label>
        <label>扫描范围
          <input type="text" value="按接口总数自动扫描" readonly>
        </label>
        <label>提交范围
          <input type="text" value="本轮全部符合条件的 SPU" readonly>
        </label>
        <label>提交间隔 ms
          <input id="tp-delay" type="number" step="100" value="${DEFAULTS.delayMs}">
        </label>
        <label>已预览可提交
          <input id="tp-ready-count" type="text" value="0" readonly>
        </label>
        <label>错误策略
          <select id="tp-error-strategy">
            <option value="skip" selected>失败跳过继续（推荐）</option>
            <option value="stop">失败立即停止</option>
            <option value="retry_without_error_sites">剔除失败站点重试一次（谨慎）</option>
          </select>
        </label>
      </div>
      <div class="btns">
        <button id="tp-test">测试接口</button>
        <button id="tp-preview" class="warn">预览校验</button>
        <button id="tp-submit" class="primary">开始提交</button>
        <button id="tp-stop" class="danger">停止</button>
        <button id="tp-clear">清日志</button>
        <button id="tp-export">导出日志</button>
      </div>
      <div class="stats">
        <div class="stat"><b id="s-scanned">0</b><span>扫描SPU</span></div>
        <div class="stat"><b id="s-ready">0</b><span>可提交</span></div>
        <div class="stat"><b id="s-done">0</b><span>已成功</span></div>
        <div class="stat"><b id="s-fail">0</b><span>失败/跳过</span></div>
      </div>
      <div class="bar"><div id="tp-progress"></div></div>
      <div class="hint">筛选规则：每个 SPU 下所有小规格的长期目标申报价和活动目标价（如有）都必须 ≥ 阈值，否则整 SPU 跳过。自动扫描接口返回的全部页面。</div>
      <div class="log" id="tp-log">先点“测试接口”，再点“预览校验”。不会自动提交。</div>
      </div>
    `;
    document.body.appendChild(root);

    q('#tp-toggle').addEventListener('click', togglePanel);
    q('#tp-test').addEventListener('click', testApi);
    q('#tp-preview').addEventListener('click', preview);
    q('#tp-submit').addEventListener('click', submitPreview);
    q('#tp-stop').addEventListener('click', () => {
      state.stop = true;
      log('已请求停止，会在当前请求结束后停止。');
    });
    q('#tp-clear').addEventListener('click', () => {
      state.errorDetails = [];
      setLog('');
    });
    q('#tp-export').addEventListener('click', exportLog);

    setCollapsed(localStorage.getItem(`${BOT_ID}:collapsed`) === '1');
  }

  function togglePanel() {
    const root = document.getElementById(BOT_ID);
    setCollapsed(!root.classList.contains('collapsed'));
  }

  function setCollapsed(collapsed) {
    const root = document.getElementById(BOT_ID);
    if (!root) return;
    root.classList.toggle('collapsed', collapsed);
    const btn = q('#tp-toggle');
    if (btn) {
      btn.textContent = collapsed ? '展开' : '收起';
      btn.title = collapsed ? '展开面板' : '收起面板';
    }
    localStorage.setItem(`${BOT_ID}:collapsed`, collapsed ? '1' : '0');
  }

  function q(sel) {
    return document.querySelector(`#${BOT_ID} ${sel}`);
  }

  function settings() {
    const thresholdYuan = num('#tp-threshold', DEFAULTS.thresholdYuan);
    const pageSize = Math.min(200, Math.max(1, Math.floor(num('#tp-page-size', DEFAULTS.pageSize))));
    const delayMs = Math.max(300, Math.floor(num('#tp-delay', DEFAULTS.delayMs)));
    const errorStrategy = q('#tp-error-strategy')?.value || DEFAULTS.errorStrategy;
    if (!Number.isFinite(thresholdYuan) || thresholdYuan < 0) throw new Error('阈值价格无效');
    return {
      thresholdYuan,
      thresholdCents: Math.round(thresholdYuan * 100),
      pageSize,
      delayMs,
      errorStrategy,
      stopOnError: errorStrategy === 'stop',
    };
  }

  function num(sel, fallback) {
    const n = Number(q(sel).value);
    return Number.isFinite(n) ? n : fallback;
  }

  function setButtons(disabled) {
    ['#tp-test', '#tp-preview', '#tp-submit'].forEach(sel => {
      q(sel).disabled = disabled;
    });
  }

  function setLog(text) {
    const el = q('#tp-log');
    el.textContent = text;
    el.scrollTop = el.scrollHeight;
  }

  function log(msg) {
    const el = q('#tp-log');
    const line = `[${new Date().toLocaleTimeString()}] ${msg}`;
    el.textContent = el.textContent ? `${el.textContent}\n${line}` : line;
    el.scrollTop = el.scrollHeight;
    console.log('[Temu接口长期提效]', msg);
  }

  function stat(id, value) {
    q(id).textContent = String(value);
  }

  function progress(done, total) {
    const pct = total ? Math.max(0, Math.min(100, Math.round((done / total) * 100))) : 0;
    q('#tp-progress').style.width = `${pct}%`;
  }

  function exportLog() {
    const baseLog = q('#tp-log').textContent || '';
    const detail = state.errorDetails.length
      ? `\n\n---- 详细错误 JSON ----\n${JSON.stringify(state.errorDetails, null, 2)}`
      : '';
    const blob = new Blob([baseLog + detail], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `temu-longterm-log-${Date.now()}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  async function testApi() {
    if (state.running) return;
    setButtons(true);
    try {
      const cfg = settings();
      log('测试列表接口：只读请求 page=1。');
      const data = await queryList(1, Math.min(cfg.pageSize, 20));
      const products = data?.result?.productList || [];
      log(`接口可用：返回 ${products.length} 条；待处理总数=${data?.result?.total ?? '未知'}。`);
    } catch (e) {
      log(`接口测试失败：${e.message}`);
      log('如果这里失败，通常是页面登录失效或接口反爬头限制；脚本不会提交。');
    } finally {
      setButtons(false);
    }
  }

  async function preview() {
    if (state.running) return;
    setButtons(true);
    state.previewRows = [];
    state.lastScan = null;
    stat('#s-scanned', 0);
    stat('#s-ready', 0);
    stat('#s-done', 0);
    stat('#s-fail', 0);
    progress(0, 1);

    try {
      const cfg = settings();
      log(`开始预览：阈值 ≥ ¥${cfg.thresholdYuan.toFixed(2)}，自动扫描全部页面，每页=${cfg.pageSize}。`);
      const allProducts = [];
      let total = null;
      let scanComplete = true;

      let page = 1;
      while (true) {
        if (state.stop) break;
        const data = await queryList(page, cfg.pageSize);
        const list = data?.result?.productList || [];
        total = data?.result?.total ?? total;
        allProducts.push(...list);
        log(`已读取第 ${page} 页：${list.length} 个 SPU。`);
        progress(page, Math.max(page, Math.ceil((total || allProducts.length) / cfg.pageSize)));
        if (!list.length) {
          if (total != null && allProducts.length < total) scanComplete = false;
          break;
        }
        if (total != null && allProducts.length >= total) break;
        if (page >= 10000) throw new Error(`接口数据超过 10000 页扫描保护上限，当前已读取 ${allProducts.length} 个 SPU`);
        page++;
      }
      if (state.stop) scanComplete = false;

      const checked = allProducts.map(p => evaluateProduct(p, cfg.thresholdCents));
      const ready = checked.filter(x => x.ok);
      const skipped = checked.length - ready.length;
      state.previewRows = ready;
      state.lastScan = { cfg, checkedAt: new Date().toISOString(), total, scanned: checked.length, scanComplete };

      stat('#s-scanned', checked.length);
      stat('#s-ready', ready.length);
      stat('#s-fail', skipped);
      q('#tp-ready-count').value = String(ready.length);

      log(`预览完成：扫描 ${checked.length} 个 SPU，可提交 ${ready.length} 个，跳过 ${skipped} 个。`);
      if (!scanComplete) log(`扫描未完成：接口总数为 ${total}，实际仅返回 ${checked.length} 个 SPU。请检查接口分页状态后重新预览。`);
      if (ready.length) {
        const sample = ready.slice(0, 12)
          .map(x => `${x.productId}｜SKU ${x.skuCount}｜最低目标价 ¥${(x.minPrice / 100).toFixed(2)}`)
          .join('\n');
        log(`可提交样例：\n${sample}`);
      }

      const badSamples = checked.filter(x => !x.ok).slice(0, 8);
      if (badSamples.length) {
        log(`跳过样例：\n${badSamples.map(x => `${x.productId}｜${x.reason}`).join('\n')}`);
      }
    } catch (e) {
      log(`预览失败：${e.message}`);
    } finally {
      state.stop = false;
      setButtons(false);
    }
  }

  async function submitPreview() {
    if (state.running) return;

    let cfg;
    try {
      cfg = settings();
    } catch (e) {
      log(`参数错误：${e.message}`);
      return;
    }

    const rows = state.previewRows.slice();
    if (!rows.length) {
      log('没有可提交数据。请先点“预览校验”。');
      return;
    }

    const minPrice = Math.min(...rows.map(x => x.minPrice));
    const skuCount = rows.reduce((s, x) => s + x.skuCount, 0);
    const strategyLabel = errorStrategyLabel(cfg.errorStrategy);
    const ok = window.confirm(
      `准备按接口逐个提交 ${rows.length} 个 SPU / ${skuCount} 个小规格。\n` +
      `阈值：所有小规格长期目标价及存在的活动目标价都必须 ≥ ¥${cfg.thresholdYuan.toFixed(2)}。\n` +
      `本轮最低目标价：¥${(minPrice / 100).toFixed(2)}。\n` +
      `错误策略：${strategyLabel}。\n\n确认提交？`
    );
    if (!ok) return;

    state.running = true;
    state.stop = false;
    setButtons(true);
    stat('#s-done', 0);
    stat('#s-fail', 0);
    progress(0, rows.length);

    let done = 0;
    let fail = 0;
    state.errorDetails = [];

    try {
      for (let i = 0; i < rows.length; i++) {
        if (state.stop) {
          log('收到停止请求，终止后续提交。');
          break;
        }

        const row = rows[i];
        const recheck = evaluateProduct(row.product, cfg.thresholdCents);
        if (!recheck.ok) {
          fail++;
          stat('#s-fail', fail);
          log(`跳过 ${row.productId}：提交前复检失败：${recheck.reason}`);
          if (cfg.stopOnError) break;
          continue;
        }

        try {
          log(`提交 ${i + 1}/${rows.length}：SPU ${row.productId}，SKU=${row.skuCount}，最低目标价 ¥${(row.minPrice / 100).toFixed(2)}`);
          const payload = buildConfirmPayload(row.product);
          const resp = await postJson(CONFIRM_API, payload);
          if (!resp?.success) {
            throw new Error(resp?.errorMsg || `接口返回失败 code=${resp?.errorCode ?? 'unknown'}`);
          }

          const errors = resp?.result?.priceConfirmProductErrors || [];
          if (errors.length) {
            recordError(row.productId, 'confirm_product_errors', { errors, resp });

            if (cfg.errorStrategy === 'retry_without_error_sites') {
              const failedSiteIds = collectErrorSiteIds(errors);
              const stripped = stripErrorSitesFromPayload(payload, failedSiteIds);
              if (!failedSiteIds.size) {
                throw new Error(`接口返回产品错误，但没有可识别失败站点：${summarizeProductErrors(errors)}`);
              }
              if (!stripped.payload.confirmationList.length) {
                throw new Error(`全部站点均被接口判错，未重试：${summarizeProductErrors(errors)}`);
              }

              log(`产品错误 ${row.productId}：${summarizeProductErrors(errors)}。剔除失败站点 ${failedSiteIds.size} 个后重试一次，剩余提交项 ${stripped.payload.confirmationList.length}。`);
              const retryResp = await postJson(CONFIRM_API, stripped.payload);
              if (!retryResp?.success) {
                throw new Error(retryResp?.errorMsg || `剔除失败站点重试失败 code=${retryResp?.errorCode ?? 'unknown'}`);
              }
              const retryErrors = retryResp?.result?.priceConfirmProductErrors || [];
              if (retryErrors.length) {
                recordError(row.productId, 'retry_product_errors', { errors: retryErrors, resp: retryResp });
                throw new Error(`剔除失败站点重试仍失败：${summarizeProductErrors(retryErrors)}`);
              }

              done++;
              stat('#s-done', done);
              log(`成功 ${row.productId}（剔除失败站点后）：confirmSuccessProductCount=${retryResp?.result?.confirmSuccessProductCount ?? '未知'}，batchId=${retryResp?.result?.batchId ?? '无'}`);
              progress(i + 1, rows.length);
              if (i < rows.length - 1) await sleep(cfg.delayMs);
              continue;
            }

            throw new Error(`接口返回产品错误：${summarizeProductErrors(errors)}`);
          }

          done++;
          stat('#s-done', done);
          log(`成功 ${row.productId}：confirmSuccessProductCount=${resp?.result?.confirmSuccessProductCount ?? '未知'}，batchId=${resp?.result?.batchId ?? '无'}`);
        } catch (e) {
          fail++;
          stat('#s-fail', fail);
          log(`失败 ${row.productId}：${e.message}`);
          if (cfg.stopOnError) break;
        }

        progress(i + 1, rows.length);
        if (i < rows.length - 1) await sleep(cfg.delayMs);
      }
    } finally {
      state.running = false;
      state.stop = false;
      setButtons(false);
      progress(done + fail, rows.length);
      log(`提交结束：成功 ${done}，失败/跳过 ${fail}。建议重新预览刷新状态。`);
    }
  }

  async function queryList(page, pageSize) {
    return postJson(LIST_API, {
      page,
      pageSize,
      flowReduceStatus: 1,
      pageSource: 4,
      isMatchIncTag: false,
    });
  }

  async function postJson(url, body) {
    const fetchFn = (typeof unsafeWindow !== 'undefined' && unsafeWindow.fetch) ? unsafeWindow.fetch.bind(unsafeWindow) : window.fetch.bind(window);
    const mallid = getCookie('mallid') || getCookie('mallId') || '';
    const headers = {
      'content-type': 'application/json',
      'accept': '*/*',
    };
    if (mallid) headers.mallid = mallid;

    const res = await fetchFn(url, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify(body),
    });

    const text = await res.text();
    let json;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      throw new Error(`接口返回非 JSON：HTTP ${res.status}，${text.slice(0, 300)}`);
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}：${JSON.stringify(json).slice(0, 300)}`);
    }
    return json;
  }

  function getCookie(name) {
    const m = document.cookie.match(new RegExp(`(?:^|; )${escapeRegExp(name)}=([^;]*)`));
    return m ? decodeURIComponent(m[1]) : '';
  }

  function escapeRegExp(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function evaluateProduct(product, thresholdCents) {
    const skuRows = getSkuRows(product);
    if (!product?.productId) return bad(product, '缺少 productId', skuRows);
    if (!skuRows.length) return bad(product, '没有 SKU 小规格', skuRows);

    const siteIds = getSiteIdList(product);
    if (!siteIds.length) return bad(product, '缺少提效站点 siteIdList', skuRows);

    const allPrices = [];
    for (const sku of skuRows) {
      if (!sku?.productSkuId) return bad(product, '存在 SKU 缺少 productSkuId', skuRows);
      if (!Number.isFinite(sku.currentSupplierPrice)) return bad(product, `SKU ${sku.productSkuId} 缺少当前申报价`, skuRows);
      if (!Number.isFinite(sku.targetSupplierPrice)) return bad(product, `SKU ${sku.productSkuId} 缺少长期目标申报价`, skuRows);
      if (sku.targetSupplierPrice < thresholdCents) {
        return bad(product, `SKU ${sku.productSkuId} 长期目标价 ¥${fmt(sku.targetSupplierPrice)} < 阈值`, skuRows);
      }
      allPrices.push(sku.targetSupplierPrice);

      // 页面长期提效有时会同时降低活动申报价；存在就必须也过阈值。
      const activityPrices = [
        sku.targetActivitySupplierPrice,
        sku.targetActivitySupplierPriceForAllSite,
      ].filter(Number.isFinite);

      for (const p of activityPrices) {
        if (p < thresholdCents) {
          return bad(product, `SKU ${sku.productSkuId} 活动目标价 ¥${fmt(p)} < 阈值`, skuRows);
        }
        allPrices.push(p);
      }
    }

    return {
      ok: true,
      productId: product.productId,
      product,
      skuCount: skuRows.length,
      minPrice: Math.min(...allPrices),
      maxPrice: Math.max(...allPrices),
      reason: 'OK',
    };
  }

  function bad(product, reason, skuRows) {
    return {
      ok: false,
      productId: product?.productId || 'unknown',
      product,
      skuCount: skuRows?.length || 0,
      minPrice: null,
      maxPrice: null,
      reason,
    };
  }

  function getSkuRows(product) {
    return (product?.productSkcList || []).flatMap(skc => skc?.productSkuList || []).filter(Boolean);
  }

  function getSiteIdList(product) {
    const list = product?.longTermIncreaseSiteList?.length ? product.longTermIncreaseSiteList : product?.siteList;
    return (list || []).map(x => x?.siteId).filter(x => Number.isFinite(x));
  }

  function buildConfirmPayload(product) {
    return {
      confirmationList: getSkuRows(product).map(sku => ({
        productId: product.productId,
        productSkuId: sku.productSkuId,
        flowReduceTagType: product.flowReduceTagType,
        confirmResult: 0,
        currentSupplierPrice: sku.currentSupplierPrice,
        currentSupplierPriceCurrency: sku.currentSupplierPriceCurrency,
        targetSupplierPrice: sku.targetSupplierPrice,
        targetSupplierPriceCurrency: sku.targetSupplierPriceCurrency,
        competitorPlatform: sku.competitor?.competitorPlatform ?? '0',
        competitorId: sku.competitor?.competitorId ?? null,
        suggestActivitySupplierPrice: sku.suggestActivitySupplierPrice ?? null,
        suggestActivitySupplierPriceCurrency: sku.suggestActivitySupplierPriceCurrency ?? null,
        siteIdList: getSiteIdList(product),
        targetActivitySupplierPrice: sku.targetActivitySupplierPrice ?? null,
        targetActivitySupplierPriceCurrency: sku.targetActivitySupplierPriceCurrency ?? null,
      })),
      pageSource: 4,
      bizType: 0,
    };
  }

  function fmt(cents) {
    return (Number(cents) / 100).toFixed(2);
  }

  function errorStrategyLabel(strategy) {
    if (strategy === 'stop') return '失败立即停止';
    if (strategy === 'retry_without_error_sites') return '剔除失败站点重试一次（谨慎）';
    return '失败跳过继续（推荐）';
  }

  function recordError(productId, stage, detail) {
    const item = {
      time: new Date().toISOString(),
      productId,
      stage,
      detail,
    };
    state.errorDetails.push(item);
    console.warn('[Temu接口长期提效][详细错误]', item);
  }

  function summarizeProductErrors(errors) {
    return (errors || []).map(err => {
      const codeSiteText = Object.entries(err?.errorCodeSiteIds || {})
        .map(([code, ids]) => `错误码${code}:${Array.isArray(ids) ? ids.length : 0}站点`)
        .join('，') || '无站点错误码';
      const messages = []
        .concat(err?.errorMessages || [])
        .concat(err?.originalErrorMessages || [])
        .concat(Object.values(err?.errorDescMap || {}))
        .flat()
        .filter(Boolean)
        .map(x => String(x))
        .join('；');
      return `productId=${err?.productId ?? '未知'}，${codeSiteText}${messages ? `，${messages.slice(0, 180)}` : ''}`;
    }).join(' | ');
  }

  function collectErrorSiteIds(errors) {
    const set = new Set();
    for (const err of errors || []) {
      for (const ids of Object.values(err?.errorCodeSiteIds || {})) {
        if (!Array.isArray(ids)) continue;
        for (const id of ids) {
          const n = Number(id);
          if (Number.isFinite(n)) set.add(n);
        }
      }
    }
    return set;
  }

  function stripErrorSitesFromPayload(payload, failedSiteIds) {
    const cloned = JSON.parse(JSON.stringify(payload));
    cloned.confirmationList = (cloned.confirmationList || []).map(item => {
      const siteIdList = Array.isArray(item.siteIdList) ? item.siteIdList : [];
      return {
        ...item,
        siteIdList: siteIdList.filter(id => !failedSiteIds.has(Number(id))),
      };
    }).filter(item => item.siteIdList.length > 0);
    return { payload: cloned };
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
})();
