// ==UserScript==
// @name         Temu 商品流量视角-接口版长期提效阈值批处理
// @namespace    local.temu.price-threshold.api
// @version      1.0.1
// @description  按 SKU 规格底价核对长期及活动目标价，整款达标后串行提效；按店保存规则，支持预览、实时明细、导出及待核对恢复。
// @match        https://agentseller.temu.com/main/adjust-price-manage/high-price*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @homepageURL  https://github.com/Frank-jpeg/scriptcat-temu-noexe
// @supportURL   https://github.com/Frank-jpeg/scriptcat-temu-noexe/issues
// @updateURL    https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-longterm-price-threshold.user.js
// @downloadURL  https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-longterm-price-threshold.user.js
// ==/UserScript==

(function () {
  'use strict';
  const SCRIPT_VERSION = '1.0.1';
  const BOT_ID = 'temu-api-longterm-price-bot';
  const STORAGE_PREFIX = 'temu_longterm_sku_floor_v1:';
  const LIST_API = '/marvel-mms/us/api/kiana/direnjie/high/price/flow/reduce/queryFullHighPriceFlowReduceList';
  const CONFIRM_API = '/marvel-mms/us/api/kiana/direnjie/high/price/flow/reduce/confirmFullProductSkuAdjust';
  const MAX_PRODUCTS = 10000;
  const DEFAULT_CONFIG = { rules: [], pageSize: 100, maxPages: 200, delayMs: 1500, stopOnFailure: false };
  const text = value => String(value == null ? '' : value).trim();
  const key = value => text(value).replace(/\s+/g, ' ').toLowerCase();
  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const money = value => value == null ? '—' : '¥' + (value / 100).toFixed(2);
  const validId = value => (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) || (typeof value === 'string' && /^[1-9]\d*$/.test(value));
  function cents(value) {
    if (value == null || typeof value === 'boolean' || !/^\d+(?:\.0+)?$/.test(String(value))) return null;
    const number = Number(value);
    return Number.isSafeInteger(number) ? number : null;
  }
  function floorCents(value) {
    if (!/^\d+(?:\.\d{1,2})?$/.test(text(value))) return null;
    const number = Math.round(Number(value) * 100);
    return Number.isSafeInteger(number) && number > 0 ? number : null;
  }
  function parseRulesText(raw) {
    const rules = [], errors = [], seen = new Set();
    String(raw || '').split(/\r?\n/).forEach((line, index) => {
      line = line.trim();
      if (!line || /^(#|\/\/)/.test(line)) return;
      const parts = line.split(/[|｜]/).map(text);
      const rule = parts.length === 2 ? { scope: '', sku: parts[0], floorPrice: parts[1] }
        : parts.length === 3 ? { scope: parts[0], sku: parts[1], floorPrice: parts[2] } : null;
      if (!rule || !rule.sku || floorCents(rule.floorPrice) == null) {
        errors.push('第 ' + (index + 1) + ' 行：需“规格|底价”或“商品限定|规格|底价”，底价须大于 0 且最多两位小数');
        return;
      }
      const ruleKey = key(rule.scope) + '|' + key(rule.sku);
      if (seen.has(ruleKey)) { errors.push('第 ' + (index + 1) + ' 行：相同商品限定和规格重复'); return; }
      seen.add(ruleKey);
      rules.push({ ...rule, floorPrice: floorCents(rule.floorPrice) / 100 });
    });
    return { rules, errors };
  }
  function rulesToText(rules) {
    return rules.map(rule => [rule.scope, rule.sku, rule.floorPrice].filter((value, index) => index !== 0 || value).join('|')).join('\n');
  }
  function sanitizeConfig(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const rules = Array.isArray(source.rules) ? source.rules.filter(rule => rule && text(rule.sku) && floorCents(rule.floorPrice) != null)
      .map(rule => ({ scope: text(rule.scope), sku: text(rule.sku), floorPrice: floorCents(rule.floorPrice) / 100 })) : [];
    const bounded = (value, min, max, fallback) => value != null && text(value) && Number.isFinite(Number(value)) ? Math.min(max, Math.max(min, Math.floor(Number(value)))) : fallback;
    return { rules, pageSize: bounded(source.pageSize, 1, 200, 100), maxPages: bounded(source.maxPages, 1, 200, 200),
      delayMs: bounded(source.delayMs, 300, 60000, 1500), stopOnFailure: source.stopOnFailure === true };
  }
  function getSkuRows(product) {
    return (Array.isArray(product?.productSkcList) ? product.productSkcList : [])
      .flatMap(skc => Array.isArray(skc?.productSkuList) ? skc.productSkuList : []).filter(Boolean);
  }
  function extractSkuSpec(sku) {
    const values = [];
    const add = value => { if ((typeof value === 'string' || typeof value === 'number') && text(value)) values.push(text(value)); };
    const specs = sku?.productSkuSpecList || sku?.specList || sku?.productPropertyList;
    if (Array.isArray(specs)) specs.forEach(spec => {
      if (spec && typeof spec === 'object') add(spec.specValue ?? spec.value ?? spec.specName ?? spec.name);
      else add(spec);
    });
    if (!values.length && sku?.properties && typeof sku.properties === 'object') {
      Object.values(sku.properties).forEach(value => add(value && typeof value === 'object' ? value.value ?? value.specName : value));
    }
    const direct = [sku?.skuSpec, sku?.spec, sku?.skuName, sku?.productSkuName, sku?.productSkuSpecName, sku?.specName]
      .filter(value => typeof value === 'string' && value.trim()).map(value => value.split(/\r?\n/)
        .filter(line => !/^\s*(SKU\s*ID|货号)\s*[:：]/i.test(line)).join(' ').trim()).filter(Boolean);
    const candidates = [...new Set([values.join('-'), values.join(' '), ...values, ...direct].filter(Boolean))];
    return { display: values.join(' / ') || direct[0] || '', candidates };
  }
  function matchSkuFloorRule(product, sku, rules) {
    const candidates = extractSkuSpec(sku).candidates.map(key);
    let best = null;
    for (const rule of rules || []) {
      const floor = floorCents(rule.floorPrice), pattern = key(rule.sku), scope = key(rule.scope);
      if (floor == null || !pattern) continue;
      if (scope) {
        const ids = [product?.productId, sku?.productSkuId].map(key);
        const names = [product?.productName, product?.extCode, sku?.extCode].map(key);
        if (!ids.includes(scope) && !names.some(name => name && (name === scope || (!/^\d+$/.test(scope) && name.includes(scope))))) continue;
      }
      const exact = candidates.includes(pattern);
      if (!exact && !candidates.some(candidate => candidate.includes(pattern))) continue;
      const score = (scope ? 100000 : 0) + (exact ? 10000 : 0) + pattern.length;
      if (!best || score > best.score || (score === best.score && floor > best.floor)) best = { rule, floor, score };
    }
    return best;
  }
  function getSiteIdList(product) {
    const sites = product?.longTermIncreaseSiteList?.length ? product.longTermIncreaseSiteList : product?.siteList;
    if (!Array.isArray(sites) || !sites.length || sites.some(site => !validId(site?.siteId) || !Number.isSafeInteger(Number(site.siteId)))) return [];
    return [...new Set(sites.map(site => Number(site.siteId)))];
  }
  const isCny = value => ['CNY', 'RMB', '人民币'].includes(text(value).toUpperCase());
  function evaluateProduct(product, rules) {
    const skus = getSkuRows(product), skuDetails = [], reasons = [];
    if (!validId(product?.productId)) reasons.push('缺少有效 productId');
    if (!skus.length || !Array.isArray(product?.productSkcList) || product.productSkcList.some(skc => !Array.isArray(skc?.productSkuList) || !skc.productSkuList.length || skc.productSkuList.some(sku => !sku))) reasons.push('缺少完整 SKU 数据');
    if (!getSiteIdList(product).length) reasons.push('缺少完整提效站点');
    if (cents(product?.flowReduceTagType) == null) reasons.push('缺少提效类型 flowReduceTagType');
    const seen = new Set();
    for (const sku of skus) {
      const spec = extractSkuSpec(sku).display;
      const current = cents(sku.currentSupplierPrice), target = cents(sku.targetSupplierPrice);
      const hit = matchSkuFloorRule(product, sku, rules), failures = [], activity = [];
      if (!validId(sku.productSkuId) || seen.has(String(sku.productSkuId))) failures.push('SKU ID 缺失或重复');
      seen.add(String(sku.productSkuId));
      if (!spec) failures.push('缺少 SKU 规格');
      if (!hit) failures.push('未匹配底价规则');
      if (current == null || target == null || target <= 0) failures.push('当前价或长期目标价缺失/无效');
      if (!isCny(sku.currentSupplierPriceCurrency) || !isCny(sku.targetSupplierPriceCurrency)) failures.push('当前价或长期目标价币种不是 CNY 或缺失');
      for (const field of ['targetActivitySupplierPrice', 'targetActivitySupplierPriceForAllSite']) {
        if (sku[field] == null) continue;
        const value = cents(sku[field]);
        const currency = field === 'targetActivitySupplierPriceForAllSite'
          ? sku.targetActivitySupplierPriceForAllSiteCurrency ?? sku.targetActivitySupplierPriceCurrency : sku.targetActivitySupplierPriceCurrency;
        if (value == null) failures.push('活动目标价格式无效');
        else { activity.push(value); if (hit && value <= hit.floor) failures.push('活动目标价 ' + money(value) + ' ≤ 底价 ' + money(hit.floor)); }
        if (!isCny(currency)) failures.push('活动目标价币种不是 CNY 或缺失');
      }
      if (hit && target != null && target <= hit.floor) failures.push('长期目标价 ' + money(target) + ' ≤ 底价 ' + money(hit.floor));
      skuDetails.push({ skuId: sku.productSkuId, spec: spec || '规格缺失', current, target, activity,
        floor: hit?.floor ?? null, rule: hit ? (hit.rule.scope ? hit.rule.scope + ' | ' : '') + hit.rule.sku : '',
        passed: !failures.length, reason: failures.join('；') || '高于底价' });
      if (failures.length) reasons.push('「' + (spec || 'SKU ' + sku.productSkuId) + '」' + failures.join('；'));
    }
    if (!reasons.length && skuDetails.every(sku => sku.current <= sku.target && !sku.activity.length)) {
      reasons.push('当前供价已无需调整：全部 SKU 当前价不高于长期目标价，且无活动目标价需处理');
    }
    return { ok: !reasons.length, productId: product?.productId, productName: text(product?.productName) || '未命名商品',
      product, skuDetails, skuCount: skus.length, reason: reasons.join('；') || '全部 SKU 的长期及活动目标价均高于底价' };
  }
  function buildConfirmPayload(product) {
    return {
      confirmationList: getSkuRows(product).map(sku => ({
        productId: product.productId, productSkuId: sku.productSkuId,
        flowReduceTagType: product.flowReduceTagType, confirmResult: 0,
        currentSupplierPrice: sku.currentSupplierPrice, currentSupplierPriceCurrency: sku.currentSupplierPriceCurrency,
        targetSupplierPrice: sku.targetSupplierPrice, targetSupplierPriceCurrency: sku.targetSupplierPriceCurrency,
        competitorPlatform: sku.competitor?.competitorPlatform ?? '0', competitorId: sku.competitor?.competitorId ?? null,
        suggestActivitySupplierPrice: sku.suggestActivitySupplierPrice ?? null,
        suggestActivitySupplierPriceCurrency: sku.suggestActivitySupplierPriceCurrency ?? null,
        siteIdList: getSiteIdList(product), targetActivitySupplierPrice: sku.targetActivitySupplierPrice ?? null,
        targetActivitySupplierPriceCurrency: sku.targetActivitySupplierPriceCurrency ?? null,
      })), pageSource: 4, bizType: 0,
    };
  }
  function readProductError(error) {
    const messages = [], codes = [];
    function visit(value) {
      if (!value || typeof value !== 'object') return;
      if (Array.isArray(value)) { value.forEach(visit); return; }
      for (const [name, item] of Object.entries(value)) {
        if (name === 'errorCodeSiteIds' && item && typeof item === 'object' && !Array.isArray(item)) codes.push(...Object.keys(item));
        if (name === 'errorMessages' || name === 'originalErrorMessages') {
          if (Array.isArray(item)) messages.push(...item.filter(message => text(message)).map(text));
          else if (text(item)) messages.push(text(item));
        }
        if (name === 'errorDescMap' && item && typeof item === 'object') messages.push(...Object.values(item).flat().filter(message => text(message)).map(text));
        visit(item);
      }
    }
    visit(error);
    return { messages: [...new Set(messages)], codes: [...new Set(codes)] };
  }
  function isNoAdjustmentReceipt(response) {
    const result = response?.result, errors = result?.priceConfirmProductErrors;
    if (response?.success !== true || cents(result?.confirmSuccessProductCount) !== 0 || !Array.isArray(errors) || !errors.length) return false;
    if (text(result.summaryErrorMsg) || (result.priceConfirmProductRetryList != null && (!Array.isArray(result.priceConfirmProductRetryList) || result.priceConfirmProductRetryList.length))) return false;
    return errors.every(error => {
      const { messages, codes } = readProductError(error);
      return codes.length > 0 && codes.every(code => code === '8') && messages.length > 0
        && messages.every(message => /^(当前供价已无需调整|Current price lower than target price)[。.!！]?$/i.test(message));
    });
  }
  function receiptResult(response) {
    if (!response || typeof response.success !== 'boolean') return { status: 'pending', reason: '回执格式不明，到后台核实；不自动重发' };
    if (!response.success) return { status: 'failed', reason: text(response.errorMsg) || '接口拒绝，错误码 ' + (response.errorCode ?? '未知') };
    const result = response.result, errors = result?.priceConfirmProductErrors;
    if (isNoAdjustmentReceipt(response)) return { status: 'skipped', reason: '平台明确返回“当前供价已无需调整”，成功数量为 0；本款跳过，继续处理其他商品' };
    if (errors != null && (!Array.isArray(errors) || errors.length)) {
      const messages = Array.isArray(errors) ? [...new Set(errors.flatMap(error => readProductError(error).messages))] : [];
      return { status: 'pending', reason: '存在产品/站点错误' + (messages.length ? '：' + messages.slice(0, 3).join('；') : '') + '；到后台核对是否部分生效；不自动重发' };
    }
    if (result?.confirmSuccessProductCount != null && cents(result.confirmSuccessProductCount) === 1) return { status: 'success', reason: '接口成功' + (result.batchId != null ? ' · 批次 ' + result.batchId : '') + '；最终状态请在后台核实' };
    if (result?.confirmSuccessProductCount != null && cents(result.confirmSuccessProductCount) === 0) return { status: 'failed', reason: '接口成功数量为 0，未确认提效' };
    return { status: 'pending', reason: '未返回明确的成功数量，到后台核实；不自动重发' };
  }
  function normalizeJournalEntry(entry) {
    if (entry?.status === 'pending' && isNoAdjustmentReceipt(entry.response)) return { ...entry, ...receiptResult(entry.response) };
    return entry;
  }
  function postTemuXhr(url, body, mallId, timeoutMs = 30000) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url, true); xhr.withCredentials = true; xhr.timeout = timeoutMs;
      xhr.setRequestHeader('content-type', 'application/json'); xhr.setRequestHeader('accept', '*/*'); xhr.setRequestHeader('mallid', mallId);
      xhr.onload = () => {
        if (xhr.status < 200 || xhr.status >= 300) { reject(new Error('HTTP ' + xhr.status)); return; }
        try { resolve(JSON.parse(xhr.responseText)); } catch (_) { reject(new Error('接口返回非 JSON')); }
      };
      xhr.onerror = () => reject(new Error('网络请求失败'));
      xhr.ontimeout = () => reject(new Error('请求超时'));
      xhr.onabort = () => reject(new Error('请求中断'));
      xhr.send(JSON.stringify(body));
    });
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SCRIPT_VERSION, STORAGE_PREFIX, DEFAULT_CONFIG, LIST_API, CONFIRM_API, parseRulesText, rulesToText, sanitizeConfig,
      extractSkuSpec, matchSkuFloorRule, getSkuRows, getSiteIdList, evaluateProduct, buildConfirmPayload, receiptResult, normalizeJournalEntry, isNoAdjustmentReceipt, postTemuXhr, floorCents };
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (document.getElementById(BOT_ID)) return;

  function getMallId() {
    const stored = localStorage.getItem('agentseller-mall-info-id');
    if (validId(stored)) return stored;
    const found = document.cookie.match(/(?:^|;\s*)(?:mallid|mallId|mall_id)=(\d+)/i);
    return found && validId(found[1]) ? found[1] : '';
  }
  const MALL_ID = getMallId(), CONFIG_KEY = STORAGE_PREFIX + MALL_ID, JOURNAL_KEY = CONFIG_KEY + ':receipts';
  const state = { running: false, stop: false, unloading: false, shopChanged: false, tab: 'records', filter: 'all', search: '',
    page: 1, records: [], logs: [], journal: {}, config: sanitizeConfig(DEFAULT_CONFIG), editorRows: [], lastProducts: [],
    stage: '就绪：先填写 SKU 底价，再预览', scanned: 0, total: null, complete: false, runId: '', dirty: false, loaded: false };
  const host = document.createElement('div'); host.id = BOT_ID;
  const root = host.attachShadow({ mode: 'open' }); (document.body || document.documentElement).appendChild(host);
  const q = selector => root.querySelector(selector);
  const labels = { ready: '达标待提交', success: '接口成功', failed: '失败', pending: '待核对', skipped: '已跳过' };
  let renderTimer, scrollRemainder = 0;
  function assertShop() {
    if (state.shopChanged || !MALL_ID || getMallId() !== MALL_ID) { state.shopChanged = true; throw new Error('店铺已切换或无法识别，请刷新页面后再操作'); }
  }
  function reloadJournal() {
    const raw = localStorage.getItem(JOURNAL_KEY);
    if (!raw) { state.journal = {}; return; }
    const journal = JSON.parse(raw);
    if (!journal || typeof journal !== 'object' || Array.isArray(journal) || Object.values(journal).some(item => !item || !['success','pending','failed','skipped'].includes(item.status))) throw new Error('回执记录损坏，请先检查浏览器存储，当前禁止提交');
    // 依据保存的完整回执修正旧版误判，保留商品、目标和原始回执，不重发。
    state.journal = Object.fromEntries(Object.entries(journal).map(([id, entry]) => [id, normalizeJournalEntry(entry)]));
  }
  async function loadConfig() {
    let raw = localStorage.getItem(CONFIG_KEY);
    if (!raw && typeof GM_getValue === 'function') raw = await GM_getValue(CONFIG_KEY, '');
    if (raw) {
      try { state.config = sanitizeConfig(typeof raw === 'string' ? JSON.parse(raw) : raw); }
      catch (_) { log('配置格式损坏，请重新保存底价规则', 'failed'); }
    }
    try { reloadJournal(); } catch (error) { state.shopChanged = true; state.stage = error.message; }
    state.editorRows = state.config.rules.map(rule => ({ ...rule })); state.loaded = true;
    renderRules(); renderSettings(); render();
    const pending = Object.values(state.journal).filter(item => item.status === 'pending');
    if (pending.length) log('恢复 ' + pending.length + ' 款待核对回执；先点“复查回执”，不自动重发', 'pending');
  }
  function readEditor() {
    const rows = state.editorRows.filter(rule => text(rule.sku) || text(rule.scope) || text(rule.floorPrice));
    const parsed = parseRulesText(rows.map(rule => [text(rule.scope), text(rule.sku), text(rule.floorPrice)].join('|')).join('\n'));
    if (parsed.errors.length) throw new Error(parsed.errors.join('；'));
    const number = (selector, min, max) => {
      const raw = q(selector).value;
      if (!/^\d+$/.test(raw) || Number(raw) < min || Number(raw) > max) throw new Error(q(selector).dataset.label + '须为 ' + min + '–' + max + ' 的整数');
      return Number(raw);
    };
    return { rules: parsed.rules, pageSize: number('#page-size', 1, 200), maxPages: number('#max-pages', 1, 200),
      delayMs: number('#delay', 300, 60000), stopOnFailure: q('#failure-policy').value === 'stop' };
  }
  async function saveConfig() {
    assertShop(); const next = readEditor();
    localStorage.setItem(CONFIG_KEY, JSON.stringify(next)); state.config = next; state.dirty = false;
    if (typeof GM_setValue === 'function') {
      try { await GM_setValue(CONFIG_KEY, JSON.stringify(next)); } catch (_) { log('规则已保存到本店本地存储，脚本存储备份失败', 'failed'); }
    }
    render(); return next;
  }
  function saveJournal() { localStorage.setItem(JOURNAL_KEY, JSON.stringify(state.journal)); }
  function log(message, status = 'info') {
    state.logs.unshift({ id: Date.now() + ':' + Math.random(), time: new Date().toLocaleTimeString(), message, status });
    if (state.logs.length > 500) state.logs.length = 500; scheduleRender();
  }
  function scheduleRender() { if (!renderTimer) renderTimer = setTimeout(() => { renderTimer = null; render(); }, 100); }
  async function wait(ms) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (state.stop || state.unloading) return false;
      assertShop(); await new Promise(resolve => setTimeout(resolve, Math.min(100, Math.max(1,end - Date.now()))));
    }
    return !state.stop && !state.unloading;
  }
  async function queryList(page, pageSize) {
    assertShop();
    const data = await postTemuXhr(LIST_API, { page, pageSize, flowReduceStatus: 1, pageSource: 4, isMatchIncTag: false }, MALL_ID);
    assertShop();
    if (!data?.success || !data.result || !Array.isArray(data.result.productList)) throw new Error(text(data?.errorMsg) || '列表接口业务失败或格式异常');
    return data.result;
  }
  function applyJournal(row) {
    if (!validId(row.productId)) return { ...row, status: 'skipped' };
    const receipt = state.journal[String(row.productId)], fingerprint = JSON.stringify(buildConfirmPayload(row.product));
    if (receipt?.status === 'pending') return { ...row, status: 'pending', reason: '上次提交回执不明，先复查回执并到后台核实；不自动重发' };
    if (receipt?.status === 'success' && receipt.fingerprint === fingerprint) return { ...row, status: 'skipped', reason: '同一目标已获接口成功回执，本次不重复提交' };
    if (receipt?.status === 'skipped' && receipt.fingerprint === fingerprint) return { ...row, status: 'skipped', reason: receipt.reason };
    return { ...row, status: row.ok ? 'ready' : 'skipped' };
  }
  async function scan(config) {
    reloadJournal();
    state.records = []; state.lastProducts = []; state.scanned = 0; state.total = null; state.complete = false; state.page = 1;
    const seen = new Set(); let complete = false;
    for (let page = 1; page <= config.maxPages && seen.size < MAX_PRODUCTS; page++) {
      if (state.stop || state.unloading) break;
      state.stage = '正在扫描第 ' + page + ' 页'; render();
      const result = await queryList(page, config.pageSize);
      if (result.total != null) { const total = cents(result.total); if (total == null) throw new Error('列表总数格式异常'); state.total = total; }
      if (state.stop || state.unloading) break;
      let added = 0;
      for (const product of result.productList) {
        const id = validId(product?.productId) ? String(product.productId) : 'invalid:' + page + ':' + added;
        if (seen.has(id)) continue; if (seen.size >= MAX_PRODUCTS) break;
        seen.add(id); added++; state.lastProducts.push(product); state.records.push(applyJournal(evaluateProduct(product, config.rules)));
      }
      state.scanned = seen.size; log('第 ' + page + ' 页读取 ' + result.productList.length + ' 款，本轮累计 ' + state.scanned + ' 款'); render();
      if (state.total != null && state.scanned >= state.total) { complete = true; break; }
      if (!result.productList.length || !added || result.productList.length < config.pageSize) { complete = state.total == null && result.productList.length < config.pageSize; break; }
      if (page < config.maxPages && seen.size < MAX_PRODUCTS && !await wait(config.delayMs)) break;
    }
    state.complete = complete && !state.stop && !state.unloading;
    if (!state.complete) log('扫描未覆盖全部数据：' + (state.total == null ? '总数未知' : Math.max(0,state.total-state.scanned) + ' 款未覆盖') + '；已读 ' + state.scanned + ' 款，上限 ' + config.maxPages + ' 页 / ' + MAX_PRODUCTS + ' 款', 'pending');
    return state.records.filter(row => row.status === 'ready');
  }
  async function withTask(task) {
    if (state.running || !state.loaded) return;
    state.running = true; state.stop = false; state.runId = new Date().toISOString(); render();
    try { assertShop(); await task(); }
    catch (error) { state.stage = (state.shopChanged ? '已停止：' : '操作失败：') + error.message; log(state.stage, 'failed'); }
    finally { state.running = false; if (state.stop && !state.shopChanged) state.stage = '已停止，保留本次明细和回执'; render(); }
  }
  async function preview() {
    await withTask(async () => {
      const config = await saveConfig(); if (!config.rules.length) throw new Error('先填写并保存 SKU 底价规则');
      state.tab = 'records'; const ready = await scan(config); if (state.stop) return;
      state.stage = '预览完成：' + ready.length + ' 款达标，' + (state.records.length-ready.length) + ' 款跳过或待核对；未提交'; log(state.stage);
    });
  }
  async function extractRules() {
    await withTask(async () => {
      // 提取只读，不要求先填底价，也不把空底价保存成可用规则。
      await scan(state.config); const known = new Set(state.editorRows.map(rule => key(rule.sku))); let added = 0, missing = 0;
      for (const product of state.lastProducts) for (const sku of getSkuRows(product)) {
        const info = extractSkuSpec(sku); if (!info.display) { missing++; continue; }
        const spec = info.candidates[0];
        if (!known.has(key(spec))) { known.add(key(spec)); state.editorRows.push({ scope: '', sku: spec, floorPrice: '' }); added++; }
      }
      state.dirty = state.dirty || added > 0; state.tab = 'rules'; renderRules();
      state.stage = '提取完成：新增 ' + added + ' 个规格' + (missing ? '，' + missing + ' 个 SKU 缺少规格' : '') + '；填写底价后保存'; log(state.stage);
    });
  }
  async function submit() {
    await withTask(async () => {
      const config = await saveConfig(); if (!config.rules.length) throw new Error('先填写并保存 SKU 底价规则');
      if (!navigator.locks?.request) throw new Error('浏览器不支持 Web Lock，请使用新版 Chrome / Edge');
      await navigator.locks.request(CONFIG_KEY + ':submit', { ifAvailable: true }, async lock => {
        if (!lock) throw new Error('其他标签页正在提交本店提效，等待其结束后再操作');
        state.tab = 'records'; const ready = await scan(config);
        if (state.stop || state.unloading) return;
        if (!ready.length) { state.stage = '本轮没有达标可提交商品，查看跳过原因'; return; }
        const confirmed = window.confirm('本店 ' + MALL_ID + '，本次准备提效 ' + ready.length + ' 款 / ' + ready.reduce((sum,row)=>sum+row.skuCount,0) + ' 个 SKU。\n\n每个 SKU 的长期目标价及存在的活动目标价必须严格高于所配底价；等于底价不提效。提交采用平台目标价，不把底价作为报价。\n' + (state.complete ? '本轮扫描完成。' : '本轮未覆盖全部数据，仅提交已读取且达标的商品。') + '\n\n确认正式提交长期提效？');
        if (!confirmed) { state.stage = '已取消提交，保留本次预览'; return; }
        let failures = 0;
        for (let index = 0; index < ready.length; index++) {
          if (state.stop || state.unloading) break; assertShop();
          const row = ready[index], checked = applyJournal(evaluateProduct(row.product, config.rules));
          if (checked.status !== 'ready') { Object.assign(row, checked); continue; }
          const payload = buildConfirmPayload(row.product), fingerprint = JSON.stringify(payload), id = String(row.productId);
          // 先持久保存写入意图，再发送请求。刷新或断网后只复查，不重发。
          state.journal[id] = { status:'pending', fingerprint, productId:row.productId, productName:row.productName, time:new Date().toISOString(), reason:'提交中，尚未取得回执' };
          try { saveJournal(); } catch (error) {
            reloadJournal(); row.status = 'skipped'; row.reason = '写前记录保存失败，本款未提交；检查浏览器存储后重新运行';
            throw new Error(row.reason + '：' + error.message);
          }
          row.status = 'pending'; row.reason = '提交中，等待接口回执';
          state.stage = '正在提交 ' + (index+1) + '/' + ready.length + '：SPU ' + row.productId; render();
          try {
            const response = await postTemuXhr(CONFIRM_API, payload, MALL_ID), result = receiptResult(response);
            Object.assign(row, result); state.journal[id] = { ...state.journal[id], ...result, response }; saveJournal();
          } catch (error) {
            row.status = 'pending'; row.reason = error.message + '；结果不明，到后台核实；不自动重发';
            state.journal[id] = { ...state.journal[id], status:'pending', reason:row.reason };
            try { saveJournal(); } catch (_) { row.reason += '；回执保存失败，保留写前记录'; }
          }
          log('SPU ' + row.productId + '：' + row.reason, row.status); render(); assertShop();
          if (row.status === 'pending') { state.stage = '已停止：存在待核对回执，先到后台核实'; break; }
          if (row.status === 'failed') failures++; else failures = 0;
          if (row.status === 'failed' && (config.stopOnFailure || failures >= 3)) { state.stage = '已停止：提交失败，请查看本次明细'; break; }
          if (index < ready.length-1 && !await wait(config.delayMs)) break;
          if (index === ready.length-1) state.stage = '本轮提交完成，查看接口回执；最终状态请在后台核实';
        }
      });
    });
  }
  async function reviewReceipts() {
    await withTask(async () => {
      if (!navigator.locks?.request) throw new Error('浏览器不支持 Web Lock，请使用新版 Chrome / Edge');
      await navigator.locks.request(CONFIG_KEY + ':submit', { ifAvailable: true }, async lock => {
        if (!lock) throw new Error('其他标签页正在提交本店提效，等待其结束后再复查');
        await scan(state.config); const present = new Set(state.lastProducts.map(product=>String(product.productId)));
        for (const receipt of Object.values(state.journal).filter(item=>item.status==='pending')) {
          const message = present.has(String(receipt.productId)) ? '仍在待提效列表，到后台核对价格和各站点结果' : '本次列表中未见该款，仍须在后台核实是否已生效';
          receipt.reviewNote = message; const row = state.records.find(item=>String(item.productId)===String(receipt.productId));
          if (row) row.reason = message + '；不自动重发';
        }
        saveJournal(); state.tab = 'receipts'; state.stage = '只读复查完成；列表有无该款均不替代后台结果核实';
      });
    });
  }
  async function releaseReceipt(id) {
    if (state.running) return; assertShop();
    if (!navigator.locks?.request) throw new Error('浏览器不支持 Web Lock，请使用新版 Chrome / Edge');
    await navigator.locks.request(CONFIG_KEY + ':submit', { ifAvailable: true }, lock => {
      if (!lock) throw new Error('其他标签页正在提交本店提效，等待其结束后再核实');
      assertShop(); reloadJournal();
      if (state.journal[id]?.status !== 'pending') return;
      if (!window.confirm('SPU ' + id + '：请先在 TEMU 后台核对长期目标价、活动价和各站点结果。\n\n仅在确认本次未生效、且可以再次提交后解除待核对；解除后下次执行会重新扫描并判价。\n\n已完成后台核对，确认解除？')) return;
      delete state.journal[id]; saveJournal(); state.stage = 'SPU ' + id + ' 已解除待核对，下次执行重新扫描'; log(state.stage); render();
    });
  }

  const statusClass = status => ['success','failed','pending','skipped','ready'].includes(status) ? status : 'info';
  function captureView(container) {
    const scrollTop = container.scrollTop, top = container.getBoundingClientRect().top;
    const anchor = scrollTop > 0 && [...container.querySelectorAll('[data-row-key]')].find(item=>item.getBoundingClientRect().bottom>top);
    return { scrollTop, anchorKey:anchor ? anchor.dataset.rowKey : undefined, offset:anchor?anchor.getBoundingClientRect().top-top:0,
      open:[...container.querySelectorAll('details[open]')].map(item=>item.dataset.detailsKey) };
  }
  function restoreView(container, view) {
    container.querySelectorAll('details').forEach(item=>{ if(view.open.includes(item.dataset.detailsKey)) item.open=true; });
    container.scrollTop=view.scrollTop;
    const anchor=view.anchorKey && [...container.querySelectorAll('[data-row-key]')].find(item=>item.dataset.rowKey===view.anchorKey);
    if(anchor) {
      // 浏览器把 scrollTop 取整，保留小数余量，避免连续更新累计半像素偏移。
      const wanted = container.scrollTop + anchor.getBoundingClientRect().top - container.getBoundingClientRect().top - view.offset + scrollRemainder;
      container.scrollTop = wanted;
      scrollRemainder = Math.abs(wanted - container.scrollTop) < 1 ? wanted - container.scrollTop : 0;
    } else scrollRemainder = 0;
  }
  function render() {
    if(!q('#stage')) return;
    q('#stage').textContent=state.stage; q('#stage').classList.toggle('alert',state.shopChanged||!MALL_ID);
    q('#dirty').textContent=state.dirty?'有未保存修改':'本店已保存 '+state.config.rules.length+' 条规则';
    const counts={scanned:state.scanned,ready:0,success:0,failed:0,pending:0,skipped:0};
    state.records.forEach(row=>{ if(counts[row.status]!==undefined) counts[row.status]++; });
    Object.entries(counts).forEach(([name,count])=>{ q('#count-'+name).textContent=count; });
    q('#coverage').textContent=state.total==null?'本次读取 '+state.scanned+' 款':'本次读取 '+state.scanned+' / '+state.total+' 款'+(state.complete?'':' · 未覆盖全部数据');
    q('#progress').style.width=Math.min(100,state.total?state.scanned/state.total*100:0)+'%';
    root.querySelectorAll('[data-busy]').forEach(button=>{ button.disabled=state.running||state.shopChanged||!MALL_ID||!state.loaded; });
    q('[data-action=stop]').disabled=!state.running||state.stop;
    q('#rules-body').querySelectorAll('input,button').forEach(input=>{ input.disabled=state.running; });
    q('#settings').querySelectorAll('input,select').forEach(input=>{ input.disabled=state.running; });
    q('#import-text').disabled=state.running;
    root.querySelectorAll('[data-tab]').forEach(button=>button.classList.toggle('active',button.dataset.tab===state.tab));
    root.querySelectorAll('[data-view]').forEach(view=>{ view.hidden=view.dataset.view!==state.tab; });
    if(state.tab==='rules'||state.tab==='settings') return;
    const body=q('.body'),view=captureView(body);
    if(state.tab==='records') renderRecords();
    if(state.tab==='logs') q('#logs').innerHTML=state.logs.length?state.logs.map(item=>`<div class="log ${statusClass(item.status)}" data-row-key="${escape(item.id)}"><span>${escape(item.time)}</span> ${escape(item.message)}</div>`).join(''):'<div class="empty">本次还没有日志</div>';
    if(state.tab==='receipts') renderReceipts();
    restoreView(body,view);
  }
  function renderRecords() {
    const filtered=state.records.filter(row=>(state.filter==='all'||row.status===state.filter)&&(!state.search||key([row.productId,row.productName,row.reason,...row.skuDetails.map(sku=>[sku.spec,sku.skuId].join(' '))].join(' ')).includes(key(state.search))));
    const pages=Math.max(1,Math.ceil(filtered.length/40)); state.page=Math.min(state.page,pages);
    q('#record-note').textContent='匹配 '+filtered.length+' 款 · 第 '+state.page+'/'+pages+' 页 · 每页 40 款';
    q('[data-action=prev]').disabled=state.page<=1; q('[data-action=next]').disabled=state.page>=pages;
    q('#records').innerHTML=filtered.slice((state.page-1)*40,state.page*40).map(row=>`
      <article class="record ${statusClass(row.status)}" data-row-key="${escape(row.productId)}">
        <div class="record-head"><span class="badge ${statusClass(row.status)}">${escape(labels[row.status])}</span><strong>${escape(row.productName)}</strong></div>
        <div class="muted">SPU ${escape(row.productId)} · ${row.skuCount} 个 SKU</div><div class="reason">${escape(row.reason)}</div>
        <details data-details-key="${escape(row.productId)}"><summary>SKU 价格与底价明细</summary><div class="table-wrap"><table><thead><tr><th>规格 / SKU ID</th><th>当前价</th><th>长期目标价</th><th>活动目标价</th><th>底价</th><th>判定</th></tr></thead><tbody>${row.skuDetails.map(sku=>`<tr><td>${escape(sku.spec)}<small>${escape(sku.skuId)}</small></td><td>${money(sku.current)}</td><td>${money(sku.target)}</td><td>${sku.activity.map(money).join(' / ')||'—'}</td><td>${money(sku.floor)}<small>${escape(sku.rule)}</small></td><td>${escape(sku.reason)}</td></tr>`).join('')}</tbody></table></div></details>
      </article>`).join('')||'<div class="empty">填写 SKU 底价后，点“仅扫描预览”查看每款判定。未匹配规则的商品整款跳过。</div>';
  }
  function renderReceipts() {
    const items=Object.values(state.journal).sort((a,b)=>String(b.time).localeCompare(String(a.time)));
    q('#receipts').innerHTML=items.map(item=>`<article class="record ${statusClass(item.status)}" data-row-key="${escape(item.productId)}"><div class="record-head"><span class="badge ${statusClass(item.status)}">${escape(labels[item.status])}</span><strong>${escape(item.productName)}</strong></div><div class="muted">SPU ${escape(item.productId)} · ${escape(item.time)}</div><p>${escape(item.reason)}</p>${item.reviewNote?'<p>'+escape(item.reviewNote)+'</p>':''}${item.status==='pending'?`<button data-action="release" data-id="${escape(item.productId)}" data-busy>已在后台核实，解除待核对</button>`:''}<details data-details-key="receipt:${escape(item.productId)}"><summary>接口回执</summary><pre>${escape(JSON.stringify(item.response??{reason:item.reason},null,2))}</pre></details></article>`).join('')||'<div class="empty">没有提交回执。回执按本店保存，刷新后保留。</div>';
    q('#receipts').querySelectorAll('[data-busy]').forEach(button=>{ button.disabled=state.running||state.shopChanged||!MALL_ID; });
  }
  function renderRules() {
    q('#rules-body').innerHTML=state.editorRows.map((rule,index)=>`<tr data-rule-index="${index}"><td><input data-rule-field="scope" aria-label="商品限定" placeholder="留空：全店通用" value="${escape(rule.scope)}"></td><td><input data-rule-field="sku" aria-label="SKU 规格" placeholder="例如 24in/60cm" value="${escape(rule.sku)}"></td><td><input data-rule-field="floorPrice" aria-label="底价（元）" type="number" min="0.01" step="0.01" placeholder="填写底价" value="${escape(rule.floorPrice)}"></td><td><button data-action="remove-rule" data-index="${index}" aria-label="删除规则">删除</button></td></tr>`).join('');
  }
  function renderSettings() {
    q('#page-size').value=state.config.pageSize; q('#max-pages').value=state.config.maxPages;
    q('#delay').value=state.config.delayMs; q('#failure-policy').value=state.config.stopOnFailure?'stop':'continue';
  }
  function resetScroll() { scrollRemainder=0; q('.body').scrollTop=0; }
  function download(name,value,type) {
    const url=URL.createObjectURL(new Blob([value],{type})),a=document.createElement('a');
    a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  function exportCsv() {
    const cell=value=>{ let v=String(value??''); if(/^[=+\-@\t\r]/.test(v)) v="'"+v; return '"'+v.replace(/"/g,'""')+'"'; };
    const rows=[['本次运行','店铺','本次结果','SPU','商品名','SKU ID','规格','当前价','长期目标价','活动目标价','底价','SKU 判定','本次说明']];
    for(const row of state.records) for(const sku of row.skuDetails.length?row.skuDetails:[{}]) rows.push([state.runId,MALL_ID,labels[row.status],row.productId,row.productName,sku.skuId,sku.spec,money(sku.current),money(sku.target),sku.activity?.map(money).join(' / '),money(sku.floor),sku.reason,row.reason]);
    download('temu-longterm-'+MALL_ID+'-'+Date.now()+'.csv','\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
  }
  function safeAction(action) { Promise.resolve().then(action).catch(error=>{ state.stage=error.message; log(error.message,'failed'); render(); }); }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button'); if(!button||button.disabled) return;
    if(button.dataset.tab) { state.tab=button.dataset.tab; resetScroll(); render(); return; }
    const action=button.dataset.action;
    if(action==='open'||action==='close') { q('.panel').hidden=action==='close'; render(); return; }
    if(action==='preview') return safeAction(preview);
    if(action==='submit') return safeAction(submit);
    if(action==='extract') return safeAction(extractRules);
    if(action==='review') return safeAction(reviewReceipts);
    if(action==='release') return safeAction(()=>releaseReceipt(button.dataset.id));
    if(action==='save') return safeAction(async()=>{ await saveConfig(); state.stage='本店 SKU 底价和运行设置已保存'; render(); });
    if(action==='stop') { state.stop=true; state.stage='已请求停止，当前请求结束后停止后续操作'; render(); return; }
    if(action==='add-rule') { state.editorRows.push({scope:'',sku:'',floorPrice:''}); state.dirty=true; renderRules(); render(); q('#rules-body tr:last-child [data-rule-field=sku]').focus(); }
    if(action==='remove-rule') { state.editorRows.splice(Number(button.dataset.index),1); state.dirty=true; renderRules(); render(); }
    if(action==='import') return safeAction(()=>{
      const parsed=parseRulesText(q('#import-text').value); if(parsed.errors.length) throw new Error(parsed.errors.join('；'));
      if(!parsed.rules.length) throw new Error('粘贴有效的底价规则后再导入');
      const merged=new Map(state.editorRows.filter(rule=>text(rule.sku)).map(rule=>[key(rule.scope)+'|'+key(rule.sku),rule]));
      parsed.rules.forEach(rule=>merged.set(key(rule.scope)+'|'+key(rule.sku),rule)); state.editorRows=[...merged.values()]; state.dirty=true; renderRules(); state.stage='已导入 '+parsed.rules.length+' 条规则，点击保存后生效'; render();
    });
    if(action==='export-rules') return safeAction(()=>download('temu-longterm-rules-'+MALL_ID+'.txt',rulesToText(readEditor().rules),'text/plain;charset=utf-8'));
    if(action==='export') exportCsv();
    if(action==='export-logs') download('temu-longterm-log-'+MALL_ID+'.txt',state.logs.slice().reverse().map(item=>'['+item.time+'] '+item.message).join('\n')+'\n\n回执：\n'+JSON.stringify(state.journal,null,2),'text/plain;charset=utf-8');
    if(action==='clear-logs') { state.logs=[]; render(); }
    if(action==='prev'||action==='next') { state.page+=action==='prev'?-1:1; resetScroll(); render(); }
  });
  root.addEventListener('input',event=>{
    const field=event.target.dataset.ruleField;
    if(field) { state.editorRows[Number(event.target.closest('tr').dataset.ruleIndex)][field]=event.target.value; state.dirty=true; q('#dirty').textContent='有未保存修改'; }
    if(event.target.id==='search') { state.search=event.target.value; state.page=1; resetScroll(); scheduleRender(); }
    if(event.target.closest('#settings')) { state.dirty=true; q('#dirty').textContent='有未保存修改'; }
  });
  root.addEventListener('change',event=>{
    if(event.target.id==='filter') { state.filter=event.target.value; state.page=1; resetScroll(); render(); }
    if(event.target.closest('#settings')) { state.dirty=true; q('#dirty').textContent='有未保存修改'; }
  });
  function bindDrag(element,handle) {
    let drag;
    handle.addEventListener('pointerdown',event=>{
      if(event.button!==0||event.target.closest('button,input,select,textarea,a')) return;
      const rect=element.getBoundingClientRect(); drag={x:event.clientX,y:event.clientY,left:rect.left,top:rect.top}; handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener('pointermove',event=>{
      if(!drag) return; element.style.right='auto';
      element.style.left=Math.max(0,Math.min(innerWidth-element.offsetWidth,drag.left+event.clientX-drag.x))+'px';
      element.style.top=Math.max(0,Math.min(innerHeight-element.offsetHeight,drag.top+event.clientY-drag.y))+'px';
    });
    const finish=()=>{drag=null;}; handle.addEventListener('pointerup',finish); handle.addEventListener('pointercancel',finish);
  }

  root.innerHTML=`
    <style>
      :host { all:initial; } * { box-sizing:border-box; } [hidden] { display:none!important; }
      .launch,.panel { position:fixed; z-index:2147483647; font:13px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif; color:#273043; }
      .launch { right:20px; top:110px; border:1px solid #f4b6cb; border-radius:12px; background:#fff5f8; box-shadow:0 4px 18px #ac517326; display:flex; align-items:center; gap:6px; padding:5px 8px; }
      .grip { cursor:grab; color:#b85c7b; padding:4px; touch-action:none; user-select:none; }
      .panel { top:12px; right:12px; width:min(980px,calc(100vw - 24px)); height:min(850px,calc(100vh - 24px)); background:#f8f9fc; border:1px solid #e4dce3; border-radius:16px; box-shadow:0 16px 60px #20203438; display:flex; flex-direction:column; overflow:hidden; }
      button { font:inherit; font-weight:600; cursor:pointer; padding:7px 12px; border:1px solid #dde0e7; border-radius:8px; color:#394155; background:white; white-space:nowrap; }
      button:hover { border-color:#eaa6bd; background:#fff4f8; } button:disabled { opacity:.5; cursor:not-allowed; }
      button.pink,button.active { color:#a93259; border-color:#ecadc4; background:#fff0f5; } button.primary { color:white; border-color:#c94370; background:#c94370; } button.danger { color:#b63535; border-color:#ebbbbb; background:#fff5f5; }
      .head { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:12px 18px; background:white; border-bottom:1px solid #e8e8ee; cursor:grab; touch-action:none; }
      .head strong { font-size:17px; } .head small { display:block; color:#778096; font-size:12px; cursor:default; } .version { font-size:12px; color:#ad4769; }
      .actions,.toolbar,.footer { display:flex; flex-wrap:wrap; align-items:center; gap:7px; } .actions { padding:10px 18px 6px; }
      .overview { padding:0 18px 10px; } .stats { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:7px; }
      .stat { padding:8px; background:white; border:1px solid #e3e5ed; border-radius:10px; } .stat b { display:block; font-size:21px; line-height:1.2; } .stat span { font-size:12px; color:#737d90; }
      .stat.success { background:#f0fbf5; border-color:#c8ead6; } .stat.failed,.stat.pending { background:#fff6f3; border-color:#f0d1c4; }
      #stage { margin-top:8px; font-weight:600; word-break:break-word; max-height:60px; overflow:auto; } #stage.alert { color:#b22f37; } #coverage { color:#778096; font-size:12px; }
      .progress { height:4px; background:#e9e7ed; margin-top:5px; border-radius:9px; overflow:hidden; } #progress { height:100%; background:#d45e87; }
      .tabs { display:flex; gap:5px; padding:7px 18px; background:white; border-block:1px solid #e6e7ed; overflow-x:auto; flex-shrink:0; }
      .tabs button { border-color:transparent; } .tabs button.active { border-color:#f0bdd0; }
      .body { flex:1; min-height:0; overflow:auto; padding:14px 18px; overflow-anchor:none; }
      .footer { padding:9px 18px; background:white; border-top:1px solid #e5e6ed; justify-content:space-between; }
      .head,.actions,.overview,.footer { flex-shrink:0; }
      .muted,.note { color:#778096; font-size:12px; } .note { line-height:1.7; margin:8px 0 12px; } .toolbar { margin-bottom:10px; } .toolbar .search { flex:1; min-width:150px; }
      input,select,textarea { font:inherit; color:#30394c; border:1px solid #d8ddea; border-radius:7px; background:white; padding:7px 9px; max-width:100%; }
      input:focus,select:focus,textarea:focus { outline:2px solid #f3c5d5; outline-offset:1px; } textarea { width:100%; min-height:100px; resize:vertical; }
      .record { background:white; border:1px solid #e0e4ed; border-left:4px solid #a7afbf; border-radius:10px; padding:12px; margin-bottom:10px; overflow-wrap:anywhere; }
      .record.ready { border-left-color:#d87396; } .record.success { border-left-color:#369969; } .record.failed { border-left-color:#d54b4b; } .record.pending { border-left-color:#de9253; }
      .record-head { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:3px; } .badge { padding:2px 8px; font-size:12px; border-radius:6px; background:#eef0f5; color:#6d768a; }
      .badge.ready { background:#fff0f6; color:#ad4269; } .badge.success { background:#eafaef; color:#27794c; } .badge.failed { background:#ffeded; color:#b43d3d; } .badge.pending { background:#fff0df; color:#a66827; }
      .reason { margin:6px 0; } summary { cursor:pointer; color:#69758b; font-size:12px; } details { border-top:1px dashed #e5e6ee; padding-top:7px; margin-top:7px; }
      .table-wrap { overflow:auto; margin:8px 0; border:1px solid #e4e6ed; border-radius:8px; } table { width:100%; border-collapse:collapse; font-size:12px; } th,td { text-align:left; padding:8px; border-bottom:1px solid #eceef3; min-width:80px; vertical-align:top; } th { background:#f4f6fa; color:#68748a; white-space:nowrap; } td small { display:block; color:#8b94a5; }
      #rules-body input { width:100%; min-width:100px; } #rules-body td:nth-child(2) { width:36%; } #rules-body td:last-child { min-width:64px; }
      .empty { padding:28px 12px; text-align:center; color:#7e879b; background:white; border:1px dashed #dce1ec; border-radius:10px; }
      #settings { display:grid; grid-template-columns:1fr 1fr; gap:14px; padding:14px; background:white; border:1px solid #e2e5ed; border-radius:10px; } #settings label { display:flex; flex-direction:column; gap:6px; }
      .log { padding:9px; border-bottom:1px solid #e6e8ef; background:white; overflow-wrap:anywhere; } .log span { color:#919aae; font-size:12px; } .log.failed { color:#b63c3c; } .log.pending { color:#a66827; } pre { white-space:pre-wrap; word-break:break-all; max-height:260px; overflow:auto; font-size:12px; }
      @media(max-width:640px) { .head,.actions,.tabs,.footer { padding-left:10px; padding-right:10px; } .body { padding:10px; } .overview { padding-inline:10px; } .stats { grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px; } .stat { padding:5px 8px; } .stat b { font-size:18px; } .head strong { font-size:15px; } button { padding:6px 8px; } #settings { grid-template-columns:1fr; } }
      @media(max-height:500px) { .head { padding-block:6px; } .head small { font-size:11px; } .actions { padding-block:5px; gap:5px; } .actions button { font-size:12px; padding:5px 7px; } .overview { padding-bottom:4px; } .stats { grid-template-columns:repeat(6,minmax(0,1fr)); gap:4px; } .stat { padding:3px; } .stat b { font-size:17px; } .stat span { font-size:10px; } .tabs { padding-block:4px; } .footer { padding-block:5px; } #stage { margin-top:4px; font-size:12px; max-height:36px; } }
    </style>
    <div class="launch"><span class="grip" title="按住拖动">⋮⋮</span><button class="pink" data-action="open">长期提效 v${SCRIPT_VERSION}</button></div>
    <section class="panel" hidden>
      <div class="head"><div><strong>SKU 底价长期提效 <span class="version">v${SCRIPT_VERSION}</span></strong><small>当前店铺 ${escape(MALL_ID||'未识别，请刷新')} · 平台目标价严格高于底价才提效</small></div><button data-action="close" aria-label="收起面板">收起</button></div>
      <div class="actions"><button class="pink" data-action="preview" data-busy>仅扫描预览</button><button class="primary" data-action="submit" data-busy>开始自动提效</button><button class="danger" data-action="stop" disabled>停止</button><button data-action="review" data-busy>复查回执</button><button data-action="export">导出本次明细</button></div>
      <div class="overview"><div class="stats">${[['scanned','本次扫描'],['ready','达标待提交'],['success','接口成功'],['skipped','本次跳过'],['failed','失败'],['pending','待核对']].map(([name,label])=>`<div class="stat ${name}"><b id="count-${name}">0</b><span>${label}</span></div>`).join('')}</div><div id="stage"></div><div id="coverage"></div><div class="progress"><div id="progress"></div></div></div>
      <div class="tabs"><button data-tab="records" class="active">本次明细</button><button data-tab="rules">SKU 底价</button><button data-tab="settings">运行设置</button><button data-tab="receipts">历史回执</button><button data-tab="logs">日志</button></div>
      <div class="body">
        <div data-view="records"><div class="toolbar"><select id="filter" aria-label="结果筛选"><option value="all">全部结果</option>${Object.entries(labels).map(([value,label])=>`<option value="${value}">${label}</option>`).join('')}</select><input id="search" class="search" placeholder="搜索 SPU / SKU / 规格 / 跳过原因" aria-label="搜索本次明细"></div><div class="toolbar"><span class="muted" id="record-note"></span><button data-action="prev">上一页</button><button data-action="next">下一页</button></div><div id="records"></div></div>
        <div data-view="rules" hidden><div class="toolbar"><button class="pink" data-action="add-rule" data-busy>添加规则</button><button data-action="extract" data-busy>提取待提效 SKU</button><button data-action="export-rules" data-busy>导出规则</button></div><div class="note">底价单位：元。长期目标价和存在的活动目标价都必须 &gt; 底价；等于不提效。任一 SKU 未配规则或未达标，整款跳过。商品限定留空为全店通用，可填精确 SPU / SKU ID、商品名或货号；限定规则优先，规格先精确匹配，再匹配最长包含词。提取规格不会替你填写底价。</div><div class="table-wrap"><table><thead><tr><th>商品限定（选填）</th><th>SKU 规格</th><th>底价（元）</th><th>操作</th></tr></thead><tbody id="rules-body"></tbody></table></div><details><summary>批量粘贴规则</summary><p class="note">每行：规格|底价，或 商品限定|规格|底价。导入会合并；同一限定和规格以导入值覆盖。</p><textarea id="import-text" aria-label="批量规则" placeholder="24in/60cm|25&#10;商品A|18in/45cm|17"></textarea><button data-action="import" data-busy>导入到规则表</button></details></div>
        <div data-view="settings" hidden><div id="settings"><label>每页商品数<input id="page-size" data-label="每页数量" type="number" min="1" max="200"></label><label>最多扫描页数<input id="max-pages" data-label="扫描页数" type="number" min="1" max="200"></label><label>请求间隔（毫秒）<input id="delay" data-label="请求间隔" type="number" min="300" max="60000"></label><label>明确失败后的处理<select id="failure-policy"><option value="continue">跳过继续；连续 3 次失败停止</option><option value="stop">立即停止</option></select></label></div><p class="note">每轮最多 200 页 / 10000 款，未覆盖数据会提示。每款逐个提交；写入超时、断网或回执不明会停止并保留待核对记录，不自动重发。规则和运行设置按本店保存；刷新不自动运行。</p></div>
        <div data-view="receipts" hidden><p class="note">历史回执按本店保存，与本次计数分开。接口成功不代表所有站点已经生效。待核对先“复查回执”，再到 TEMU 后台检查；仅确认未生效且可重试后解除。</p><div id="receipts"></div></div>
        <div data-view="logs" hidden><div class="toolbar"><button data-action="export-logs">导出日志与回执</button><button data-action="clear-logs">清空显示日志</button><span class="muted">显示最近 500 条；清日志不删除回执</span></div><div id="logs"></div></div>
      </div><div class="footer"><span class="muted" id="dirty"></span><button class="pink" data-action="save" data-busy>保存本店配置</button></div>
    </section>`;
  bindDrag(q('.panel'),q('.head')); bindDrag(q('.launch'),q('.grip'));
  window.addEventListener('resize',()=>{
    for(const el of [q('.panel'),q('.launch')]) {
      if(el.hidden) continue; const rect=el.getBoundingClientRect();
      if(rect.right>innerWidth||rect.bottom>innerHeight||rect.left<0||rect.top<0) { el.style.left=Math.max(0,Math.min(innerWidth-el.offsetWidth,rect.left))+'px'; el.style.top=Math.max(0,Math.min(innerHeight-el.offsetHeight,rect.top))+'px'; el.style.right='auto'; }
    }
  });
  window.addEventListener('pagehide',()=>{state.unloading=true;state.stop=true;});
  window.addEventListener('pageshow',()=>{state.unloading=false;});
  window.addEventListener('storage',event=>{
    if(event.key==='agentseller-mall-info-id'&&getMallId()!==MALL_ID) { state.shopChanged=true;state.stop=true;state.stage='店铺已切换，请刷新页面后再操作';render(); }
  });
  render(); safeAction(loadConfig);
})();
