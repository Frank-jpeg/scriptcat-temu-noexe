// ==UserScript==
// @name         批量报名流量增长
// @namespace    https://github.com/Frank-jpeg/scriptcat-temu-noexe
// @version      4.0.0
// @description  按 SKU 规格匹配底价，降价后及活动价严格高于底价才报名；非服饰同 SPU 每天只操作一个 SKU、每 SKU 最多三次。按店保存规则与回执，预览后确认、同源 XHR 串行提交，待核对不重发。
// @author       洋芋
// @match        https://agentseller.temu.com/main/flow-grow*
// @grant        GM_getValue
// @grant        GM_setValue
// @run-at       document-idle
// @noframes
// @homepageURL  https://github.com/Frank-jpeg/scriptcat-temu-noexe
// @supportURL   https://github.com/Frank-jpeg/scriptcat-temu-noexe/issues
// @updateURL    https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/%E6%89%B9%E9%87%8F%E6%8A%A5%E5%90%8D%E6%B5%81%E9%87%8F%E5%A2%9E%E9%95%BF.user.js
// @downloadURL  https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/%E6%89%B9%E9%87%8F%E6%8A%A5%E5%90%8D%E6%B5%81%E9%87%8F%E5%A2%9E%E9%95%BF.user.js
// ==/UserScript==

(function () {
  'use strict';
  const SCRIPT_VERSION = '4.0.0';

  const CFG_KEY = 'temu_flow_growth_sku_v1';
  const DEFAULTS = { rules: [], maxSku: 0, batch: 10, delay: 900 };
  const text = value => String(value == null ? '' : value).trim();
  const key = value => text(value).replace(/\s+/g, ' ').toLowerCase();
  const validId = value => /^[1-9]\d*$/.test(String(value));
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
    const parsed = parseRulesText(rulesToText(Array.isArray(source.rules) ? source.rules : []));
    if (parsed.errors.length) throw new Error(parsed.errors.join('；'));
    const bounded = (value, min, max, fallback) => Number.isFinite(Number(value)) ? Math.min(max, Math.max(min, Math.floor(Number(value)))) : fallback;
    return { rules: parsed.rules, maxSku: bounded(source.maxSku, 0, 100000, 0), batch: bounded(source.batch, 1, 100, 10), delay: bounded(source.delay, 300, 60000, 900) };
  }
  function specOf(sku) {
    const values = (Array.isArray(sku.specList) ? sku.specList : []).map(value => typeof value === 'object' && value ? value.specValue ?? value.value ?? value.specName ?? value.name : value)
      .filter(value => typeof value === 'string' || typeof value === 'number').map(text).filter(Boolean);
    const direct = text(sku.skuSpec).split(/\r?\n/).filter(line => !/^\s*(SKU\s*ID|货号)\s*[:：]/i.test(line)).join(' ').trim();
    return { display: values.join(' / ') || direct, candidates: [...new Set([values.join(' / '), values.join('-'), values.join(' '), ...values, direct].filter(Boolean))] };
  }
  function matchSkuFloorRule(product, sku, rules) {
    const candidates = specOf(sku).candidates.map(key);
    let best = null;
    for (const rule of rules || []) {
      const floor = floorCents(rule.floorPrice), pattern = key(rule.sku), scope = key(rule.scope);
      if (floor == null || !pattern) continue;
      if (scope) {
        const ids = [product.productId, sku.productSkcOrSkuId].map(key);
        const names = [product.productName, product.extCode, sku.productSkcOrSkuCode].map(key);
        if (!ids.includes(scope) && !names.some(name => name && (name === scope || (!/^\d+$/.test(scope) && name.includes(scope))))) continue;
      }
      const exact = candidates.includes(pattern);
      if (!exact && !candidates.some(candidate => candidate.includes(pattern))) continue;
      const score = (scope ? 100000 : 0) + (exact ? 10000 : 0) + pattern.length;
      if (!best || score > best.score || (score === best.score && floor > best.floor)) best = { rule, floor, score };
    }
    return best;
  }
  function judgeSku(p, s, rules) {
    const spec = specOf(s).display, hit = matchSkuFloorRule(p, s, rules);
    const row = { _p: p, _s: s, cat: '', catPath: '', pid: p.productId, skuId: s.productSkcOrSkuId,
      isApparel: p.isApparel, name: p.productName || '商品 ' + p.productId, pic: p.pics?.[0] || '', spec,
      curFen: cents(s.currencySupplyPrice), afterFen: null, actFen: null, floorFen: hit?.floor ?? null,
      rule: hit ? [hit.rule.scope, hit.rule.sku].filter(Boolean).join(' | ') : '', tier: null, reason: '', picked: false };
    const reject = (status, reason) => Object.assign(row, { status, reason });
    if (!validId(row.pid) || !validId(row.skuId) || typeof p.isApparel !== 'boolean') return reject('none', '商品 ID / SKU ID 或服饰类型缺失，不能提交');
    if (p.asyncSubmitIsPending || s.asyncSubmitIsPending) return reject('pending', '平台有待处理报名，先核实；不重复提交');
    if (s.increaseFlowRecordId || s.hasPreSubmit) return reject('done', s.hasPreSubmit ? '已有待处理的预报名' : '已经在流量增长中');
    if (!spec || !hit) return reject('unmatched', spec ? '未匹配 SKU 规格底价规则' : '缺少 SKU 规格');
    if (row.curFen == null || !['CNY', 'RMB', '人民币'].includes(text(s.currencyType).toUpperCase())) return reject('none', '当前供价或 CNY 币种缺失/无效');
    const tiers = Array.isArray(s.suggestPricePartList) ? s.suggestPricePartList.slice() : [];
    if (!tiers.length) return reject('none', '平台没给降价档位，当前不可报名');
    if (tiers.some(tier => cents(tier?.suggestSupplyPrice) == null || cents(tier?.index) == null || Number(tier.index) <= 0 || Number(tier.suggestSupplyPrice) <= 0)) return reject('none', '平台降价档位数据不完整');
    tiers.sort((a, b) => b.suggestSupplyPrice - a.suggestSupplyPrice);
    row.tier = tiers[0]; row.afterFen = Number(row.tier.suggestSupplyPrice); row.actFen = row.afterFen - 1;
    if (row.afterFen <= hit.floor || row.actFen <= hit.floor) return reject('floor', '降价后 ¥' + (row.afterFen/100).toFixed(2) + '、活动 ¥' + (row.actFen/100).toFixed(2) + '，须严格高于底价 ¥' + (hit.floor/100).toFixed(2));
    return reject('ok', '规格「' + spec + '」：降价后和活动价均高于底价 ¥' + (hit.floor/100).toFixed(2));
  }
  function dayKey(time = Date.now()) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(time));
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return values.year + '-' + values.month + '-' + values.day;
  }
  const rowKey = row => String(row.pid) + ':' + String(row.skuId);
  function productInfo(row) {
    return { isTemp: false, productId: row.pid, productSkcOrSkuId: row.skuId, isApparel: row.isApparel,
      adjustSupplyPrice: row.afterFen, index: row.tier.index, upRate: row.tier.upRate ?? null, upNum: row.tier.upNum ?? 0,
      currencyType: 'CNY', acceptAdjustActPrice: true };
  }
  const fingerprint = row => JSON.stringify(productInfo(row));
  const emptyLedger = () => ({ days: {}, entries: {} });
  function normalizeLedger(raw) {
    const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
    if (!object(raw) || !object(raw.days) || !object(raw.entries)) throw new Error('操作回执损坏，先核实本店记录；不能重置后提交');
    for (const date of Object.keys(raw.days)) {
      const day = raw.days[date];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !object(day) || !object(day.products) || !object(day.counts)) throw new Error('当日额度记录损坏');
      if (Object.values(day.counts).some(count => !Number.isInteger(count) || count < 0) || Object.values(day.products).some(id => !validId(id))) throw new Error('当日额度记录损坏');
    }
    for (const entry of Object.values(raw.entries)) if (!object(entry) || !validId(entry.pid) || !validId(entry.skuId)
      || !['pending','submitted','failed','released'].includes(entry.status) || !object(entry.record) || !object(entry.payload)
      || typeof entry.fingerprint!=='string' || !Number.isFinite(entry.time) || (entry.history!=null&&!Array.isArray(entry.history))) throw new Error('操作回执格式不完整');
    return raw;
  }
  function serverDayMap(rows, day = dayKey()) {
    const map = new Map();
    for (const row of rows) {
      if (row.isApparel !== false) continue;
      const s = row._s;
      for (const [present, timestamp] of [[s?.increaseFlowRecordId,s?.increaseFlowRecordCreatedAt],[s?.hasPreSubmit,s?.preSubmitCreatedAt]]) {
        if (!present) continue;
        const known = timestamp != null && Number.isFinite(Number(timestamp)) && Number(timestamp) > 0;
        if (known && dayKey(Number(timestamp)) !== day) continue;
        const id = String(row.pid);
        if (!map.has(id)) map.set(id,new Set());
        map.get(id).add(known ? String(row.skuId) : 'unknown');
      }
    }
    return map;
  }
  function quotaReason(row, ledger, day = dayKey(), server = new Map()) {
    const entry = ledger.entries[rowKey(row)];
    if (entry?.status === 'pending') return '存在待核对回执，先复查；不重发';
    if (entry?.status === 'submitted' && entry.fingerprint === fingerprint(row)) return '本商品本目标已有成功回执，不重复报名';
    if (row.isApparel === false) {
      if (Object.values(ledger.entries).some(e => String(e.pid) === String(row.pid) && e.status === 'pending')) return '同 SPU 存在待核对回执，先复查；不换 SKU 提交';
      const used = ledger.days[day]?.products[String(row.pid)];
      if (used != null && String(used) !== String(row.skuId)) return '同 SPU 今日已操作 SKU ' + used + '；明天再操作其他 SKU';
      const official = server.get(String(row.pid));
      if (official?.has('unknown')) return '同 SPU 已有报名，操作日期不明；先到后台核实今日额度';
      if (official && [...official].some(id => id !== String(row.skuId))) return '同 SPU 后台今日已操作其他 SKU；明天再操作';
      if ((ledger.days[day]?.counts[rowKey(row)] || 0) >= 3) return '本 SKU 今日已发送 3 次；明天再操作';
    }
    return '';
  }
  function defaultSelection(rows, ledger, maxSku = 0, day = dayKey()) {
    const seen = new Set(), server = serverDayMap(rows, day); let count = 0;
    for (const row of rows) {
      row.picked = false;
      if (row.status !== 'ok') continue;
      const reason = quotaReason(row, ledger, day, server);
      if (reason) { row.status = 'limit'; row.reason = reason; continue; }
      if (row.isApparel === false && seen.has(String(row.pid))) { row.reason += '；同 SPU 默认只选第一个达标 SKU，可手动改选'; continue; }
      if (row.isApparel === false) seen.add(String(row.pid));
      if (maxSku > 0 && count >= maxSku) continue;
      row.picked = true; count++;
    }
    return rows;
  }
  function uniqueSelection(rows) {
    const seen = new Set();
    return rows.filter(row => { if (row.isApparel !== false) return true; const id=String(row.pid); if (seen.has(id)) return false; seen.add(id); return true; });
  }
  function reserveAttempt(ledger, row, now = Date.now()) {
    const day = dayKey(now), reason = quotaReason(row, ledger, day);
    if (reason) throw new Error(reason);
    const next = JSON.parse(JSON.stringify(ledger));
    const record = next.days[day] || (next.days[day] = { products: {}, counts: {} });
    const id = rowKey(row);
    if (row.isApparel === false) { record.products[String(row.pid)] = String(row.skuId); record.counts[id] = (record.counts[id] || 0) + 1; }
    const display = Object.fromEntries(['pid','skuId','isApparel','name','pic','spec','curFen','afterFen','actFen','floorFen','rule','tier','cat','catPath'].map(k => [k,row[k]]));
    const previous=next.entries[id];
    const history=previous ? [...(previous.history||[]),Object.fromEntries(Object.entries(previous).filter(([name])=>name!=='history'))] : [];
    next.entries[id] = { pid: row.pid, skuId: row.skuId, status: 'pending', day, time: now, fingerprint: fingerprint(row), payload: productInfo(row), record: display, history,
      beforeRecordId: row._s?.increaseFlowRecordId ?? null, reason: '已保存写前意图，等待接口回执' };
    for (const old of Object.keys(next.days).sort().slice(0,-8)) delete next.days[old];
    return next;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SCRIPT_VERSION, CFG_KEY, parseRulesText, rulesToText, sanitizeConfig, specOf, matchSkuFloorRule, judgeSku, dayKey,
      rowKey, productInfo, fingerprint, emptyLedger, normalizeLedger, serverDayMap, quotaReason, defaultSelection, uniqueSelection, reserveAttempt };
    return;
  }

  if (window.__tfgV3) return;
  window.__tfgV3 = true;

  // 配置和回执按店隔离，旧版全局底价不作为规格规则兜底。
  let mallId = getMallId(), cfg = { ...DEFAULTS, rules: [] }, ledger = emptyLedger(), storageError = '';
  const storageKey = suffix => CFG_KEY + ':' + mallId + (suffix || '');
  function readStored(name, fallback) {
    let raw = localStorage.getItem(name);
    if (raw == null && typeof GM_getValue === 'function') raw = GM_getValue(name, '');
    if (!raw) return fallback;
    if (typeof raw !== 'string') throw new Error('本店保存数据格式错误');
    return JSON.parse(raw);
  }
  function refreshLedger() { ledger = normalizeLedger(readStored(storageKey(':receipts'), emptyLedger())); return ledger; }
  function loadStore() {
    try {
      if (!mallId) throw new Error('读不到当前店铺标识，请刷新已登录后台');
      cfg = sanitizeConfig(readStored(storageKey(), DEFAULTS)); refreshLedger(); storageError = '';
    } catch (e) { storageError = e.message; }
  }
  async function persist(name, value) {
    const raw = JSON.stringify(value);
    localStorage.setItem(name, raw);
    if (localStorage.getItem(name) !== raw) throw new Error('本店存储校验失败，未提交');
    if (typeof GM_setValue === 'function') await GM_setValue(name, raw);
  }
  const saveLedger = async next => { await persist(storageKey(':receipts'), next); ledger = next; renderReceipts(); };
  const sameShop = () => { if (!mallId || getMallId() !== mallId) throw new Error('店铺已切换，停止；请刷新页面后重新扫描'); };
  async function withShopLock(work) {
    if (!navigator.locks?.request) throw new Error('浏览器不支持 Web Lock，不能提交');
    return navigator.locks.request(CFG_KEY + ':' + mallId, { mode: 'exclusive', ifAvailable: true }, async lock => {
      if (!lock) throw new Error('本店另一标签页正在操作，结束后再试');
      sameShop(); refreshLedger(); return work();
    });
  }
  loadStore();

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  // ============ 接口 ============
  const BASE = '/api/kiana/marvel-mms/cyborg/fully/increase/flow/';

  function getMallId() {
    const direct = localStorage.getItem('agentseller-mall-info-id');
    if (validId(direct)) return direct;
    const m = document.cookie.match(/(?:^|;\s*)mall_?id=(\d+)/i);
    if (m) return m[1];
    for (const k of Object.keys(localStorage)) {
      const v = localStorage.getItem(k) || '';
      const mm = v.match(/"mallId":(\d{8,})/);
      if (mm && /mall/i.test(k)) return mm[1];
    }
    return null;
  }

  function api(path, body) {
    return xhrPost(BASE + path, body || {});
  }

  // 商品列表接口带完整类目树；流量增长那套接口一个类目字段都没有
  // 必须用 XHR：佳同跨境插件 hook 了 window.fetch，会把这类请求打崩
  const CAT_API = '/visage-agent-seller/product/skc/pageQuery';

  function xhrPost(path, body) {
    return new Promise((resolve, reject) => {
      const mallid = mallId || getMallId();
      try { sameShop(); } catch(e) { reject(e); return; }
      if (!mallid) return reject(new Error('读不到 mallid，请确认已登录卖家后台'));
      const x = new XMLHttpRequest();
      x.open('POST', path, true);
      x.withCredentials = true;
      x.timeout = 30000;
      x.setRequestHeader('content-type', 'application/json');
      if (mallid) x.setRequestHeader('mallid', mallid);
      x.onreadystatechange = () => {
        if (x.readyState !== 4) return;
        try { sameShop(); } catch(e) { reject(e); return; }
        if (x.status < 200 || x.status >= 300) return reject(new Error('HTTP ' + x.status));
        let j;
        try { j = JSON.parse(x.responseText || '{}'); } catch (e) { return reject(new Error('返回不是 JSON')); }
        if (!j.success) { const error=new Error(j.errorMsg || j.errorCode || '接口报错'); error.business=j.success===false;error.response=j;return reject(error); }
        resolve(j.result || {});
      };
      x.onerror = () => reject(new Error('网络错误'));
      x.ontimeout = () => reject(new Error('请求超时'));
      x.onabort = () => reject(new Error('请求中断'));
      x.send(JSON.stringify(body));
    });
  }

  // productId → { leaf, path }，一次最多 100 个 ID
  // 连发几十批时偶尔有批次抽风返回空，所以跑完一轮会把没拿到的 ID 补查两轮
  async function loadCatMap(pids, onProgress) {
    const map = new Map();

    const fetchBatch = async (ids) => {
      const res = await xhrPost(CAT_API, { pageSize: 1000, page: 1, productIds: ids });
      let got = 0;
      for (const it of (res.pageItems || [])) {
        const cs = it.categories || {};
        const names = [];
        for (let i = 1; i <= 10; i++) {
          const c = cs['cat' + i];
          if (c && c.catName) names.push(c.catName);
        }
        const leaf = (it.leafCat && it.leafCat.catName) || names[names.length - 1] || '';
        if (!leaf) continue;
        map.set(it.productId, { leaf, path: names.join(' > ') || leaf });
        got++;
      }
      return got;
    };

    const runPass = async (ids, conc, size, gap, retry) => {
      const chunks = [];
      for (let i = 0; i < ids.length; i += size) chunks.push(ids.slice(i, i + size));
      let idx = 0, done = 0, hit = 0;
      const worker = async () => {
        while (idx < chunks.length) {
          const my = chunks[idx++];
          if (S.stop) return;
          try { hit += await fetchBatch(my); } catch (e) { /* 没拿到的留到补查轮 */ }
          done++;
          if (onProgress) onProgress({ done, total: chunks.length, retry, hit });
          if (gap) await sleep(gap);
        }
      };
      await Promise.all(Array.from({ length: Math.min(conc, chunks.length) }, worker));
      return hit;
    };

    // 一次问上千个商品会被平台软限流（返回成功但列表为空），所以放慢节奏
    await runPass(pids, 2, 100, 200, false);

    for (let round = 0; round < 2 && !S.stop; round++) {
      const miss = pids.filter(id => !map.has(id));
      if (!miss.length) break;
      if (onProgress) onProgress({ wait: true, miss: miss.length, round: round + 1 });
      await sleep(12000);
      if (S.stop) break;
      await runPass(miss, 1, 50, 400, true);
    }
    return map;
  }

  // ============ 状态 ============
  const ST = {
    ok:        { text: '可提交',   cls: 'ok' },
    submitted: { text: '已报名',   cls: 'sub' },
    pending:   { text: '待确认',   cls: 'pend' },
    floor:     { text: '未达底价', cls: 'warn' },
    unmatched: { text: '未配规格', cls: 'warn' },
    limit:     { text: '已跳过', cls: 'muted' },
    done:      { text: '已报过名', cls: 'muted' },
    none:      { text: '无降价档', cls: 'muted' },
    fail:      { text: '提交失败', cls: 'err' }
  };

  const S = {
    phase: 'idle',    // idle | scanning | ready | submitting | done
    rows: [],
    filter: 'all',
    cat: 'all',
    catMap: null,
    catBusy: false,
    q: '',
    page: 0,
    pages: 0,
    scanned: 0,
    stop: false,
    shop: null,
    tip: '',
    incomplete: ''
  };

  const yuan = (fen) => (fen == null ? '—' : (fen / 100).toFixed(2));
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  // ============ 样式 ============
  const CSS = `
  #tfg-root{position:fixed;inset:0;z-index:2147483000;pointer-events:none}
  #tfg-root *{box-sizing:border-box}
  .tfg-rules{flex:0 0 auto;max-height:40vh;overflow:auto;padding:10px 24px;background:#fafafc;border-bottom:1px solid #ececf0;font-size:12px}
  .tfg-rules[hidden]{display:none}.tfg-rules p{margin:0 0 8px}.tfg-rules table{border-collapse:collapse;width:min(100%,820px)}
  .tfg-rules td,.tfg-rules th{padding:4px;text-align:left}.tfg-rules input{width:100%;min-width:50px;padding:5px;border:1px solid #d8d8de;border-radius:5px}
  .tfg-rules th:first-child{width:30%}.tfg-rules th:nth-child(3){width:100px}.tfg-rule-scroll{max-height:180px;overflow:auto}
  .tfg-rules button{padding:5px 10px;border:1px solid #d8d8de;border-radius:5px;background:white;cursor:pointer}.tfg-rule-actions{display:flex;gap:6px;align-items:center;margin:8px 0;flex-wrap:wrap}
  .tfg-rules textarea{display:block;width:100%;height:100px;padding:8px}.tfg-rules details{margin-top:6px}.tfg-receipt{padding:6px 0;border-bottom:1px solid #eee;overflow-wrap:anywhere}


  /* 收起后的小胶囊 */
  .tfg-fab{position:fixed;right:20px;bottom:20px;pointer-events:auto;display:none;
    align-items:center;gap:8px;padding:10px 18px;border-radius:999px;cursor:pointer;
    background:#0071e3;color:#fff;font:600 13px/1 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;
    box-shadow:0 6px 22px rgba(0,113,227,.4);transition:transform .15s}
  .tfg-fab:hover{transform:translateY(-2px)}
  .tfg-fab b{font-weight:700}

  .tfg-mask{position:fixed;inset:0;pointer-events:auto;display:none;
    background:rgba(20,20,24,.42);backdrop-filter:blur(3px);
    align-items:center;justify-content:center;
    font:14px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;
    color:#1d1d1f;-webkit-font-smoothing:antialiased}
  .tfg-mask.on{display:flex}
  .tfg-panel{position:relative;width:calc(100vw - 40px);height:calc(100vh - 40px);max-width:1680px;
    display:flex;flex-direction:column;background:#fff;border-radius:18px;overflow:hidden;
    box-shadow:0 24px 80px rgba(0,0,0,.34),0 0 0 1px rgba(0,0,0,.05)}

  /* 头部 */
  .tfg-head{flex:0 0 auto;display:flex;align-items:center;gap:14px;padding:16px 24px;
    border-bottom:1px solid #ececf0;background:#fff}
  .tfg-logo{width:32px;height:32px;border-radius:9px;background:linear-gradient(135deg,#0071e3,#34c759);
    display:flex;align-items:center;justify-content:center;color:#fff;font-size:16px;flex:0 0 auto}
  .tfg-h1{font-size:17px;font-weight:600;letter-spacing:.2px}
  .tfg-h1 i{font-style:normal;font-weight:400;color:#86868b;font-size:13px;margin-left:8px}
  .tfg-head .tfg-shop{margin-left:auto;font-size:12.5px;color:#86868b;display:flex;gap:14px}
  .tfg-shop b{color:#1d1d1f;font-weight:600}
  .tfg-x{border:0;background:#f5f5f7;color:#86868b;width:32px;height:32px;border-radius:9px;
    cursor:pointer;font-size:18px;line-height:1;flex:0 0 auto}
  .tfg-x:hover{background:#e8e8ed;color:#1d1d1f}

  /* 参数行 */
  .tfg-cfg{flex:0 0 auto;display:flex;align-items:center;gap:10px;flex-wrap:wrap;
    padding:12px 24px;background:#fafafc;border-bottom:1px solid #ececf0;font-size:13px;color:#3c3c43}
  .tfg-cfg label{display:flex;align-items:center;gap:6px}
  .tfg-cfg input[type=number]{width:78px;padding:6px 9px;border:1px solid #d8d8de;border-radius:8px;
    background:#fff;font:inherit;font-weight:600;text-align:right;outline:none;color:#1d1d1f}
  .tfg-cfg input[type=number]:focus{border-color:#0071e3;box-shadow:0 0 0 3px rgba(0,113,227,.14)}
  .tfg-cfg .tfg-sep{width:1px;height:18px;background:#e0e0e6;margin:0 4px}
  .tfg-link{margin-left:auto;font-size:12.5px;color:#0071e3;cursor:pointer;user-select:none}
  .tfg-adv{display:none;flex-basis:100%;gap:10px;align-items:center;padding-top:4px}
  .tfg-adv.on{display:flex}

  /* 统计卡 */
  .tfg-stats{flex:0 0 auto;display:flex;gap:10px;padding:14px 24px 6px}
  .tfg-card{flex:1;min-width:0;border:1px solid #e6e6ec;border-radius:12px;padding:10px 14px;
    background:#fff;cursor:pointer;transition:border-color .12s,background .12s}
  .tfg-card:hover{border-color:#c9c9d1}
  .tfg-card.on{border-color:#0071e3;background:#f2f8ff;box-shadow:0 0 0 1px #0071e3 inset}
  .tfg-card .n{font-size:26px;font-weight:600;line-height:1.15;letter-spacing:-.5px}
  .tfg-card .l{font-size:12px;color:#86868b;margin-top:2px}
  .tfg-card.ok .n{color:#1a7f37}
  .tfg-card.sub .n{color:#0071e3}
  .tfg-card.warn .n{color:#ff9500}
  .tfg-card.pend .n{color:#b26a00}
  .tfg-card.muted .n{color:#86868b}

  /* 筛选条 */
  .tfg-bar{flex:0 0 auto;display:flex;align-items:center;gap:8px;padding:10px 24px 10px}
  .tfg-chip{padding:6px 13px;border-radius:999px;border:1px solid #e0e0e6;background:#fff;
    font-size:12.5px;color:#3c3c43;cursor:pointer;user-select:none}
  .tfg-chip:hover{background:#f5f5f7}
  .tfg-chip.on{background:#1d1d1f;border-color:#1d1d1f;color:#fff}
  .tfg-chip b{margin-left:5px;font-weight:600;opacity:.75}
  .tfg-search{margin-left:auto;position:relative}
  .tfg-search input{width:250px;padding:7px 12px 7px 30px;border:1px solid #e0e0e6;border-radius:999px;
    font:inherit;font-size:12.5px;outline:none;background:#fafafc}
  .tfg-search input:focus{border-color:#0071e3;background:#fff;box-shadow:0 0 0 3px rgba(0,113,227,.12)}
  .tfg-search svg{position:absolute;left:10px;top:50%;transform:translateY(-50%);width:13px;height:13px;opacity:.4}

  /* 类目条 */
  .tfg-catbar{flex:0 0 auto;display:flex;align-items:center;gap:7px;padding:0 24px 10px;
    overflow-x:auto;overflow-y:hidden;white-space:nowrap}
  .tfg-catbar::-webkit-scrollbar{height:0}
  .tfg-catbar .lb{font-size:12px;color:#a1a1a6;flex:0 0 auto;margin-right:1px}
  .tfg-cc{padding:5px 12px;border-radius:8px;border:1px solid #e0e0e6;background:#fff;
    font-size:12.5px;color:#3c3c43;cursor:pointer;user-select:none;flex:0 0 auto;
    transition:background .12s,border-color .12s,color .12s}
  .tfg-cc:hover{background:#f5f5f7}
  .tfg-cc.on{background:#0071e3;border-color:#0071e3;color:#fff}
  .tfg-cc b{margin-left:5px;font-weight:600;opacity:.65}
  .tfg-cc.on b{opacity:.85}

  /* 提交确认层 */
  .tfg-cf{position:absolute;inset:0;display:none;align-items:center;justify-content:center;
    background:rgba(20,20,24,.4);backdrop-filter:blur(2px);z-index:6}
  .tfg-cf.on{display:flex}
  .tfg-cfbox{width:460px;max-width:calc(100% - 60px);background:#fff;border-radius:16px;padding:24px;
    box-shadow:0 20px 60px rgba(0,0,0,.3);font-size:13px}
  .tfg-cfbox h3{margin:0 0 14px;font-size:17px;font-weight:600;color:#1d1d1f}
  .tfg-cfrow{display:flex;justify-content:space-between;gap:20px;padding:9px 0;
    border-bottom:1px solid #f2f2f5}
  .tfg-cfrow:last-of-type{border-bottom:0}
  .tfg-cfrow span{color:#86868b;flex:0 0 auto}
  .tfg-cfrow b{color:#1d1d1f;font-weight:600;text-align:right;word-break:break-all}
  .tfg-cfwarn{margin-top:12px;padding:10px 12px;border-radius:10px;background:#fff8e6;
    color:#a05a00;font-size:12.5px;line-height:1.65}
  .tfg-cfact{display:flex;justify-content:flex-end;gap:10px;margin-top:18px}

  /* 表格 */
  .tfg-thead{flex:0 0 auto;display:grid;grid-template-columns:38px 52px minmax(0,1fr) 140px 80px 84px 84px 72px 104px;
    align-items:center;gap:0;padding:0 24px;height:34px;background:#fafafc;
    border-top:1px solid #ececf0;border-bottom:1px solid #ececf0;font-size:12px;color:#86868b}
  .tfg-list{flex:1 1 auto;overflow-y:auto;overflow-x:hidden;position:relative;background:#fff}
  .tfg-sizer{position:relative;width:100%}
  .tfg-view{position:absolute;top:0;left:0;right:0;will-change:transform}
  .tfg-tr{display:grid;grid-template-columns:38px 52px minmax(0,1fr) 140px 80px 84px 84px 72px 104px;
    align-items:center;padding:0 24px;height:64px;border-bottom:1px solid #f2f2f5;font-size:13px}
  .tfg-tr:hover{background:#fafafc}
  .tfg-td{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .tfg-chk input{width:16px;height:16px;accent-color:#0071e3;cursor:pointer}
  .tfg-chk input:disabled{cursor:default;opacity:.35}
  .tfg-pic img{width:44px;height:44px;border-radius:8px;object-fit:cover;background:#f0f0f3;display:block}
  .tfg-name{line-height:1.3;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;
    -webkit-box-orient:vertical;padding-right:14px;font-size:13px;color:#1d1d1f}
  .tfg-name i{display:block;font-style:normal;font-size:11px;color:#a1a1a6;margin-top:1px}
  .tfg-spec{font-size:12px;color:#6e6e73}
  .tfg-num{text-align:right;font-variant-numeric:tabular-nums;color:#6e6e73;padding-right:6px}
  .tfg-num.strong{color:#1d1d1f;font-weight:600}
  .tfg-jd{text-align:center}
  .tfg-tag{display:inline-block;padding:3px 9px;border-radius:6px;font-size:11.5px;font-weight:500}
  .tfg-tag.ok{background:#e7f7ec;color:#1a7f37}
  .tfg-tag.sub{background:#e6f1fd;color:#0066cc}
  .tfg-tag.warn{background:#fff5e5;color:#c26a00}
  .tfg-tag.pend{background:#fff2dc;color:#b26a00}
  .tfg-tag.muted{background:#f2f2f5;color:#86868b}
  .tfg-tag.err{background:#fdeceb;color:#c1272d}
  .tfg-empty{padding:70px 24px;text-align:center;color:#a1a1a6;font-size:13.5px;line-height:2}

  /* 底部 */
  .tfg-foot{flex:0 0 auto;display:flex;align-items:center;gap:16px;padding:14px 24px;
    border-top:1px solid #ececf0;background:#fafafc}
  .tfg-prog{flex:1;min-width:0}
  .tfg-prog .txt{font-size:12.5px;color:#6e6e73;margin-bottom:6px;min-height:18px}
  .tfg-prog .txt b{color:#1d1d1f}
  .tfg-prog .bar{height:6px;border-radius:3px;background:#e8e8ed;overflow:hidden}
  .tfg-prog .bar>i{display:block;height:100%;width:0;border-radius:3px;
    background:linear-gradient(90deg,#0071e3,#34c759);transition:width .25s}
  .tfg-act{display:flex;align-items:center;gap:10px;flex:0 0 auto}
  .tfg-btn{border:1px solid #d8d8de;background:#fff;color:#1d1d1f;padding:11px 20px;border-radius:11px;
    font:600 14px/1 inherit;cursor:pointer;white-space:nowrap}
  .tfg-btn:hover{background:#f5f5f7}
  .tfg-btn.primary{background:#0071e3;border-color:#0071e3;color:#fff;padding:11px 26px}
  .tfg-btn.primary:hover{background:#0062c4}
  .tfg-btn.green{background:#34c759;border-color:#34c759;color:#fff;padding:11px 26px}
  .tfg-btn.green:hover{background:#2bb14e}
  .tfg-btn:disabled{opacity:.4;cursor:default}
  .tfg-btn.ghost{color:#86868b}

  /* 提示条 */
  .tfg-toast{position:fixed;left:50%;top:26px;transform:translateX(-50%) translateY(-12px);
    pointer-events:none;opacity:0;transition:.2s;padding:10px 20px;border-radius:10px;
    background:rgba(29,29,31,.92);color:#fff;font-size:13px;z-index:2147483001;max-width:70vw}
  .tfg-toast.on{opacity:1;transform:translateX(-50%) translateY(0)}
  `;

  // ============ DOM ============
  let root, mask, listEl, sizerEl, viewEl, statsEl, chipsEl, footTxtEl, barEl, btnMain, btnSub, cfgBar;
  let catBarEl, cfEl, cfBodyEl, cfYes, cfNo;

  function h(html) {
    const d = document.createElement('div');
    d.innerHTML = html.trim();
    return d.firstElementChild;
  }

  function build() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    root = h('<div id="tfg-root"></div>');
    root.appendChild(h('<div class="tfg-fab" id="tfg-fab">🌱 流量增长批量报名 <b id="tfg-fab-n"></b></div>'));
    mask = h(`<div class="tfg-mask" id="tfg-mask"><div class="tfg-panel">
      <div class="tfg-head">
        <div class="tfg-logo">🌱</div>
        <div class="tfg-h1">流量增长 · 批量报名<i>SKU 规格底价 v${SCRIPT_VERSION}</i></div>
        <div class="tfg-shop" id="tfg-shop"></div>
        <button class="tfg-x" id="tfg-x" title="收起">×</button>
      </div>
      <div class="tfg-cfg" id="tfg-cfg">
        <button class="tfg-btn ghost" id="tfg-rule-toggle">SKU 规格底价</button>
        <span id="tfg-rule-count"></span>
        <button class="tfg-btn ghost" id="tfg-review">复查回执</button>
        <span style="font-size:12px;color:#6e6e73">非服饰：同 SPU 每天一个 SKU，每 SKU 最多 3 次</span>
        <span class="tfg-link" id="tfg-adv-toggle">高级 ▾</span>
        <div class="tfg-adv" id="tfg-adv">
          <label>最多报 <input id="tfg-maxsku" type="number" min="0" step="1"> 个 SKU（0=不限）</label>
          <span class="tfg-sep"></span>
          <label>每批 <input id="tfg-batch" type="number" min="1" step="1"> 个，间隔 <input id="tfg-delay" type="number" min="300" step="100"> ms</label>
        </div>
      </div>
      <div class="tfg-rules" id="tfg-rules" hidden>
        <p>降价后和活动价都须严格高于底价，等于不报名；未配规格不提交。非服饰同 SPU 默认只选第一个达标 SKU，提交前可手动改选。</p>
        <div class="tfg-rule-scroll"><table><thead><tr><th>商品限定（可空）</th><th>SKU 规格</th><th>底价（元）</th><th></th></tr></thead><tbody id="tfg-rule-rows"></tbody></table></div>
        <div class="tfg-rule-actions"><button id="tfg-rule-add">添加规则</button><button id="tfg-rule-extract">提取已扫描规格</button><button id="tfg-rule-save">保存本店规则</button><span id="tfg-rule-message"></span></div>
        <details><summary>批量文本导入 / 复制</summary><textarea id="tfg-rule-text" placeholder="16in/40cm|15&#10;18in/45cm|17&#10;20in/50cm|18"></textarea><button id="tfg-rule-import">导入到规则表</button><button id="tfg-rule-copy">从规则表生成文本</button></details>
        <details><summary>本店历史回执</summary><div id="tfg-receipts"></div></details>
      </div>
      <div class="tfg-stats" id="tfg-stats"></div>
      <div class="tfg-bar">
        <div id="tfg-chips" style="display:flex;gap:8px"></div>
        <div class="tfg-search">
          <svg viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="5" stroke="#1d1d1f" stroke-width="1.6"/><path d="M11 11l3.5 3.5" stroke="#1d1d1f" stroke-width="1.6" stroke-linecap="round"/></svg>
          <input id="tfg-q" placeholder="搜索商品名 / 商品ID / SKU ID">
        </div>
      </div>
      <div class="tfg-catbar" id="tfg-catbar" style="display:none"></div>
      <div class="tfg-thead">
        <div></div><div></div><div>商品</div><div>规格</div>
        <div style="text-align:right;padding-right:6px">现价</div>
        <div style="text-align:right;padding-right:6px">降价后</div>
        <div style="text-align:right;padding-right:6px">活动价</div>
        <div style="text-align:right">底价</div><div style="text-align:center">判定</div>
      </div>
      <div class="tfg-list" id="tfg-list"><div class="tfg-sizer" id="tfg-sizer"><div class="tfg-view" id="tfg-view"></div></div></div>
      <div class="tfg-foot">
        <div class="tfg-prog">
          <div class="txt" id="tfg-ftxt">点「开始获取数据」扫描全店商品，这一步只读取、不会提交任何东西。</div>
          <div class="bar"><i id="tfg-bar"></i></div>
        </div>
        <div class="tfg-act">
          <button class="tfg-btn ghost" id="tfg-sub" style="display:none">停止</button>
          <button class="tfg-btn primary" id="tfg-main">开始获取数据</button>
        </div>
      </div>
      <div class="tfg-cf" id="tfg-cf"><div class="tfg-cfbox">
        <h3>确认提交</h3>
        <div id="tfg-cfbody"></div>
        <div class="tfg-cfact">
          <button class="tfg-btn ghost" id="tfg-cfno">取消</button>
          <button class="tfg-btn green" id="tfg-cfyes">确认提交</button>
        </div>
      </div></div>
    </div></div>`);
    root.appendChild(mask);
    root.appendChild(h('<div class="tfg-toast" id="tfg-toast"></div>'));
    document.body.appendChild(root);

    listEl = root.querySelector('#tfg-list');
    sizerEl = root.querySelector('#tfg-sizer');
    viewEl = root.querySelector('#tfg-view');
    statsEl = root.querySelector('#tfg-stats');
    chipsEl = root.querySelector('#tfg-chips');
    footTxtEl = root.querySelector('#tfg-ftxt');
    barEl = root.querySelector('#tfg-bar');
    btnMain = root.querySelector('#tfg-main');
    btnSub = root.querySelector('#tfg-sub');
    cfgBar = root.querySelector('#tfg-cfg');
    catBarEl = root.querySelector('#tfg-catbar');
    cfEl = root.querySelector('#tfg-cf');
    cfBodyEl = root.querySelector('#tfg-cfbody');
    cfYes = root.querySelector('#tfg-cfyes');
    cfNo = root.querySelector('#tfg-cfno');

    renderRuleRows(cfg.rules);
    renderReceipts();
    root.querySelector('#tfg-maxsku').value = cfg.maxSku;
    root.querySelector('#tfg-batch').value = cfg.batch;
    root.querySelector('#tfg-delay').value = cfg.delay;

    root.querySelector('#tfg-x').addEventListener('click', close);
    root.querySelector('#tfg-fab').addEventListener('click', open);
    root.querySelector('#tfg-adv-toggle').addEventListener('click', (e) => {
      const adv = root.querySelector('#tfg-adv');
      adv.classList.toggle('on');
      e.target.textContent = adv.classList.contains('on') ? '高级 ▴' : '高级 ▾';
    });

    listEl.addEventListener('scroll', () => renderRows(true), { passive: true });
    window.addEventListener('resize', () => renderRows(true));

    listEl.addEventListener('change', (e) => {
      const cb = e.target.closest('input[data-chk]');
      if (!cb) return;
      const sku = cb.getAttribute('data-chk');
      const r = S.rows.find(x => String(x.skuId) === sku);
      if (S.phase === 'submitting' || S.phase === 'confirming') { cb.checked = !!r?.picked; return; }
      if (r) {
        if (cb.checked && r.isApparel === false) for (const peer of S.rows) if (String(peer.pid) === String(r.pid)) peer.picked = false;
        r.picked = cb.checked;
      }
      renderRows(); renderFoot();
    });

    ['maxsku', 'batch', 'delay'].forEach(id => {
      root.querySelector('#tfg-' + id).addEventListener('change', () => readCfg().catch(e => toast(e.message)));
    });

    root.querySelector('#tfg-q').addEventListener('input', (e) => {
      S.q = e.target.value; invalidate(); listEl.scrollTop = 0; renderRows();
    });

    statsEl.addEventListener('click', (e) => {
      const c = e.target.closest('.tfg-card');
      if (!c) return;
      S.filter = c.getAttribute('data-f');
      invalidate(); listEl.scrollTop = 0; renderStats(); renderRows();
    });
    chipsEl.addEventListener('click', (e) => {
      const c = e.target.closest('.tfg-chip');
      if (!c) return;
      S.filter = c.getAttribute('data-f');
      invalidate(); listEl.scrollTop = 0; renderStats(); renderRows();
    });

    catBarEl.addEventListener('click', (e) => {
      const c = e.target.closest('.tfg-cc');
      if (!c) return;
      if (S.phase === 'submitting' || S.phase === 'confirming') { toast('确认或提交中，先别切类目'); return; }
      S.cat = c.getAttribute('data-c');
      invalidate(); listEl.scrollTop = 0; renderStats(); renderRows(); renderFoot();
    });

    cfYes.addEventListener('click', () => {
      cfEl.classList.remove('on');
      const f = cfResolve; cfResolve = null;
      if (f) f(true);
    });
    cfNo.addEventListener('click', () => {
      cfEl.classList.remove('on');
      const f = cfResolve; cfResolve = null;
      if (f) f(false);
    });

    root.querySelector('#tfg-rule-toggle').addEventListener('click', () => { root.querySelector('#tfg-rules').hidden = !root.querySelector('#tfg-rules').hidden; });
    root.querySelector('#tfg-rule-add').addEventListener('click', () => { root.querySelector('#tfg-rule-rows').insertAdjacentHTML('beforeend', ruleRow({})); });
    root.querySelector('#tfg-rule-rows').addEventListener('click', e => { if(e.target.matches('[data-rule-remove]')) e.target.closest('tr').remove(); });
    root.querySelector('#tfg-rule-save').addEventListener('click', () => readCfg().catch(e => toast(e.message)));
    root.querySelector('#tfg-rule-import').addEventListener('click', () => {
      const parsed = parseRulesText(root.querySelector('#tfg-rule-text').value);
      if (parsed.errors.length) { toast(parsed.errors.join('；')); return; }
      renderRuleRows(parsed.rules); ruleMessage('已导入规则表，点击保存本店规则后生效');
    });
    root.querySelector('#tfg-rule-copy').addEventListener('click', () => { try { root.querySelector('#tfg-rule-text').value = rulesToText(readRuleRows()); } catch(e) { toast(e.message); } });
    root.querySelector('#tfg-rule-extract').addEventListener('click', () => {
      let rules; try { rules = readRuleRows(); } catch(e) { toast(e.message); return; }
      const seen = new Set(rules.filter(r => !r.scope).map(r => key(r.sku)));
      const extracted = [];
      for(const r of S.rows) if(r.spec && !seen.has(key(r.spec))) { seen.add(key(r.spec)); extracted.push({scope:'',sku:r.spec,floorPrice:''}); }
      root.querySelector('#tfg-rule-rows').insertAdjacentHTML('beforeend', extracted.map(ruleRow).join(''));
      ruleMessage(extracted.length ? '已提取 '+extracted.length+' 个规格；填写底价并保存' : '没有新规格；先开始获取数据');
    });
    root.querySelector('#tfg-review').addEventListener('click', () => reviewReceipts().catch(e => toast(e.message)));
    root.querySelector('#tfg-receipts').addEventListener('click', e => {
      const button=e.target.closest('[data-release]');
      if(button) releaseReceipt(button.dataset.release).catch(e=>toast(e.message));
    });
    btnMain.addEventListener('click', () => onMain().catch(e => { if(S.phase==='scanning') S.phase=S.rows.length?'ready':'idle';freezeConfig(false);renderFoot();toast(e.message);footText(esc(e.message),''); }));
    btnSub.addEventListener('click', () => {
      if (S.phase === 'scanning' || S.phase === 'submitting') {
        S.stop = true;
        footText('正在停止…', '');
      } else {
        scan().catch(e=>{S.phase='idle';renderFoot();toast(e.message);footText(esc(e.message),'');});
      }
    });

    renderStats();
    renderRows();
    renderFoot();
  }


  function ruleRow(rule) {
    return `<tr><td><input data-rule="scope" value="${esc(rule.scope || '')}"></td><td><input data-rule="sku" value="${esc(rule.sku || '')}" placeholder="16in/40cm"></td><td><input data-rule="floor" type="number" min="0.01" step="0.01" value="${esc(rule.floorPrice ?? '')}"></td><td><button data-rule-remove>删除</button></td></tr>`;
  }
  function ruleMessage(message) { root.querySelector('#tfg-rule-message').textContent = message; }
  function renderRuleRows(rules) {
    root.querySelector('#tfg-rule-rows').innerHTML = (rules.length ? rules : [{}]).map(ruleRow).join('');
    root.querySelector('#tfg-rule-text').value = rulesToText(rules);
    root.querySelector('#tfg-rule-count').textContent = rules.length + ' 条本店规则';
  }
  function readRuleRows() {
    const lines=[];
    for (const tr of root.querySelectorAll('#tfg-rule-rows tr')) {
      const scope=text(tr.querySelector('[data-rule="scope"]').value), sku=text(tr.querySelector('[data-rule="sku"]').value), floor=text(tr.querySelector('[data-rule="floor"]').value);
      if(!scope&&!sku&&!floor) continue;
      lines.push([scope,sku,floor].filter((value,index)=>index!==0||value).join('|'));
    }
    const parsed=parseRulesText(lines.join('\n'));
    if(parsed.errors.length) throw new Error(parsed.errors.join('；'));
    return parsed.rules;
  }
  function freezeConfig(disabled) {
    for(const element of root.querySelectorAll('#tfg-cfg input,#tfg-rules input,#tfg-rules textarea,#tfg-rules button,#tfg-review')) element.disabled=disabled;
  }
  async function readCfg() {
    sameShop();
    if(S.phase==='submitting'||S.phase==='confirming') throw new Error('确认或提交中不能修改规则');
    const val=id=>root.querySelector('#tfg-'+id).value;
    const next=sanitizeConfig({rules:readRuleRows(),maxSku:val('maxsku'),batch:val('batch'),delay:val('delay')});
    const changed=JSON.stringify(cfg)!==JSON.stringify(next);
    await persist(storageKey(),next); cfg=next;
    root.querySelector('#tfg-rule-count').textContent=cfg.rules.length+' 条本店规则';
    ruleMessage('已保存本店 '+cfg.rules.length+' 条规则');
    if(storageError) { refreshLedger(); storageError=''; }
    if(changed) rejudge();
  }
  function renderReceipts() {
    if(!root) return;
    const entries=Object.entries(ledger.entries).sort((a,b)=>b[1].time-a[1].time);
    const labels={pending:'待核对',submitted:'已核实增长记录',failed:'明确失败',released:'人工已核实未生效'};
    root.querySelector('#tfg-receipts').innerHTML=entries.length ? entries.map(([id,e])=>`<div class="tfg-receipt">SPU ${esc(e.pid)} / SKU ${esc(e.skuId)} · ${esc(e.record?.spec||'')} · ${esc(labels[e.status])}<br>${esc(e.reason||'')}${e.status==='pending'?` <button data-release="${esc(id)}">已在后台核实未生效，解除待核对</button>`:''}${e.history?.length?`<details><summary>此前 ${e.history.length} 次回执</summary>${e.history.map(old=>`<div>${esc(old.day)} · ${esc(labels[old.status])} · ${esc(old.reason)}</div>`).join('')}</details>`:''}</div>`).join(''):'暂无本店回执';
  }
  async function releaseReceipt(id) {
    if(S.phase==='submitting'||S.phase==='confirming') throw new Error('运行中不能解除回执');
    if(!confirm('确认已在 TEMU 后台逐站点核实这款未生效、没有待处理请求且允许重试？解除后仍保留今日 SKU 绑定和发送次数。')) return;
    await withShopLock(async()=>{
      const entry=ledger.entries[id]; if(entry?.status!=='pending') return;
      const next=JSON.parse(JSON.stringify(ledger)); Object.assign(next.entries[id],{status:'released',reason:'人工已核实未生效，解除待核对',releasedAt:Date.now()});
      await saveLedger(next); rejudge();
    });
  }

  function open() {
    mask.classList.add('on');
    root.querySelector('#tfg-fab').style.display = 'none';
    renderRows();
  }
  function close() {
    mask.classList.remove('on');
    const fab = root.querySelector('#tfg-fab');
    fab.style.display = 'flex';
    const n = S.rows.filter(r => r.status === 'ok' && r.picked).length;
    root.querySelector('#tfg-fab-n').textContent = n ? n + ' 个待提交' : '';
  }

  let toastTimer;
  function toast(msg) {
    const t = root.querySelector('#tfg-toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 3200);
  }

  // ============ 统计 / 列表 ============
  // 当前类目筛选范围内的行；提交也只看这个范围
  function catRows() {
    if (!S.cat || S.cat === 'all') return S.rows;
    const t = S.cat;
    return S.rows.filter(r => (r.cat || '未知') === t);
  }

  function overlayHistory(row) {
    const entry=ledger.entries[rowKey(row)];
    if(entry?.status==='pending') Object.assign(row,{status:'pending',picked:false,afterFen:entry.record?.afterFen,actFen:entry.record?.actFen,reason:entry.reason+'；先复查回执，不重发'});
    else if(row.status==='ok' && entry?.status==='submitted' && entry.fingerprint===fingerprint(row)) Object.assign(row,{status:'done',picked:false,reason:'本目标已有成功回执，不重复报名'});
    return row;
  }
  function rejudge() {
    if(!['ready','done'].includes(S.phase)) return;
    refreshLedger();
    for(const r of S.rows) {
      if(!r._p||!r._s) continue;
      const cat=r.cat,catPath=r.catPath;
      Object.assign(r,overlayHistory(judgeSku(r._p,r._s,cfg.rules)),{cat,catPath});
    }
    defaultSelection(S.rows,ledger,cfg.maxSku);
    invalidate();renderStats();renderRows();renderFoot();renderReceipts();
  }

  let catBarHtml = '';
  function renderCatBar() {
    if (!catBarEl) return;
    if (!S.catMap || !S.rows.length) { catBarEl.style.display = 'none'; return; }
    const cnt = {};
    for (const r of S.rows) {
      const k = r.cat || '未知';
      cnt[k] = (cnt[k] || 0) + 1;
    }
    const list = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
    if (list.length < 2) { catBarEl.style.display = 'none'; return; }
    catBarEl.style.display = 'flex';
    const cell = (k, label, n) =>
      `<div class="tfg-cc${S.cat === k ? ' on' : ''}" data-c="${esc(k)}">${esc(label)}<b>${n}</b></div>`;
    const html = '<span class="lb">类目</span>' +
      cell('all', '全部', S.rows.length) +
      list.map(([k, n]) => cell(k, k.length > 16 ? k.slice(0, 16) + '…' : k, n)).join('');
    if (html === catBarHtml) return;
    catBarHtml = html;
    const sl = catBarEl.scrollLeft;
    catBarEl.innerHTML = html;
    catBarEl.scrollLeft = sl;
  }

  function countBy() {
    const c = {};
    for (const r of catRows()) c[r.status] = (c[r.status] || 0) + 1;
    return c;
  }

  function renderStats() {
    const scoped = catRows();
    const c = countBy();
    const other = (c.none || 0) + (c.fail || 0) + (c.unmatched || 0) + (c.limit || 0);
    const card = (n, label, cls, f) =>
      `<div class="tfg-card ${cls}${S.filter === f ? ' on' : ''}" data-f="${f}">
         <div class="n">${n}</div><div class="l">${label}</div></div>`;
    statsEl.innerHTML =
      card(scoped.length, '扫到的 SKU', '', 'all') +
      card(c.ok || 0, '可以提交', 'ok', 'ok') +
      card(c.submitted || 0, '已报名成功', 'sub', 'submitted') +
      card(c.pending || 0, '待确认', 'pend', 'pending') +
      card(c.floor || 0, '价格太低', 'warn', 'floor') +
      card(c.done || 0, '已报过名', 'muted', 'done') +
      card(other, '其他不可报', 'muted', 'other');

    const chips = [
      ['all', '全部', scoped.length],
      ['ok', '可提交', c.ok || 0],
      ['submitted', '已报名', c.submitted || 0],
      ['pending', '待确认', c.pending || 0],
      ['floor', '价格太低', c.floor || 0],
      ['done', '已报过名', c.done || 0],
      ['other', '其他', other]
    ];
    chipsEl.innerHTML = chips.map(([f, t, n]) =>
      `<div class="tfg-chip${S.filter === f ? ' on' : ''}" data-f="${f}">${t}<b>${n}</b></div>`).join('');
    renderCatBar();
  }

  let cache = null;
  function invalidate() { cache = null; }

  function visibleRows() {
    if (cache) return cache;
    const q = S.q.trim().toLowerCase();
    cache = catRows().filter(r => {
      if (S.filter === 'ok' && r.status !== 'ok') return false;
      if (S.filter === 'submitted' && r.status !== 'submitted') return false;
      if (S.filter === 'pending' && r.status !== 'pending') return false;
      if (S.filter === 'floor' && r.status !== 'floor') return false;
      if (S.filter === 'done' && r.status !== 'done') return false;
      if (S.filter === 'other' && !['none','fail','unmatched','limit'].includes(r.status)) return false;
      if (q) {
        const hay = (r.name + ' ' + r.pid + ' ' + r.skuId + ' ' + r.spec).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    return cache;
  }

  const ROW_H = 64;

  function rowHtml(r) {
    const st = ST[r.status] || ST.none;
    const unpicked = r.status==='ok'&&!r.picked ? (r.isApparel===false&&S.rows.some(peer=>String(peer.pid)===String(r.pid)&&peer.picked)?'同款未选':'未勾选') : st.text;
    return `<div class="tfg-tr" data-sku="${r.skuId}">
      <div class="tfg-td tfg-chk"><input type="checkbox" data-chk="${r.skuId}"${r.picked ? ' checked' : ''}${r.status === 'ok' ? '' : ' disabled'}></div>
      <div class="tfg-td tfg-pic">${r.pic ? `<img src="${esc(r.pic)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : ''}</div>
      <div class="tfg-td tfg-name">${esc(r.name)}<i>${r.pid}</i></div>
      <div class="tfg-td tfg-spec" title="${esc(r.spec)}">${esc(r.spec) || '—'}</div>
      <div class="tfg-td tfg-num">${yuan(r.curFen)}</div>
      <div class="tfg-td tfg-num strong">${yuan(r.afterFen)}</div>
      <div class="tfg-td tfg-num">${yuan(r.actFen)}</div>
      <div class="tfg-td tfg-num" title="${esc(r.rule || '未匹配规则')}">${yuan(r.floorFen)}</div>
      <div class="tfg-td tfg-jd"><span class="tfg-tag ${st.cls}" title="${esc(r.reason || '')}">${unpicked}</span></div>
    </div>`;
  }

  function renderRows() {
    if (!listEl) return;
    const rows = visibleRows();
    sizerEl.style.height = (rows.length * ROW_H) + 'px';

    if (!rows.length) {
      viewEl.style.transform = 'translateY(0)';
      viewEl.innerHTML = `<div class="tfg-empty">${emptyText()}</div>`;
      return;
    }

    const top = listEl.scrollTop;
    const hgt = listEl.clientHeight || 500;
    let start = Math.floor(top / ROW_H) - 4;
    if (start < 0) start = 0;
    let end = Math.ceil((top + hgt) / ROW_H) + 4;
    if (end > rows.length) end = rows.length;

    viewEl.style.transform = 'translateY(' + (start * ROW_H) + 'px)';
    let html = '';
    for (let i = start; i < end; i++) html += rowHtml(rows[i]);
    viewEl.innerHTML = html;
  }

  function emptyText() {
    if (S.phase === 'scanning') return '正在获取数据，请稍候…';
    if (!S.rows.length) return '还没有数据<br>点底部「开始获取数据」，先把全店商品扫一遍';
    if (S.q) return '没有匹配「' + esc(S.q) + '」的商品';
    if (S.filter === 'ok') return '这一类里没有商品';
    return '这一类里没有商品';
  }

  function footText(main, sub) {
    footTxtEl.innerHTML = main + (sub ? ` <span style="color:#a1a1a6">${sub}</span>` : '');
  }
  function setBar(pct) {
    barEl.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }

  function renderFoot() {
    if (!btnMain) return;
    const scoped = catRows();
    const pick = scoped.filter(r => r.status === 'ok' && r.picked).length;
    const allOk = scoped.filter(r => r.status === 'ok').length;
    const outside = S.rows.filter(r => r.status === 'ok' && r.picked).length - pick;

    if (S.phase === 'scanning') {
      btnMain.textContent = '获取中…';
      btnMain.disabled = true;
      btnSub.style.display = '';
      btnSub.textContent = '停止';
      return;
    }
    if (S.phase === 'confirming') { btnMain.disabled=true;btnMain.textContent='等待确认';btnSub.style.display='none';return; }
    if (S.phase === 'submitting') {
      btnMain.textContent = '提交中…';
      btnMain.disabled = true;
      btnSub.style.display = '';
      btnSub.textContent = '停止';
      return;
    }
    btnSub.style.display = 'none';

    if (S.phase === 'ready' || S.phase === 'done') {
      btnSub.style.display = '';
      btnSub.textContent = '重新获取';
      btnMain.className = 'tfg-btn green';
      btnMain.disabled = pick === 0;
      const tag = S.cat === 'all' ? '' : ' · ' + (S.cat.length > 9 ? S.cat.slice(0, 9) + '…' : S.cat);
      btnMain.textContent = pick ? `确认提交 ${pick} 个${tag}` : '没有可提交的';
      const catName = S.cat === 'all' ? '全部' : esc(S.cat);
      footText(
        `已扫 <b>${S.rows.length}</b> 个 SKU，当前类目「<b>${catName}</b>」里 <b>${allOk}</b> 个符合底价、已选 <b>${pick}</b> 个。`,
        outside > 0
          ? `<span style="color:#c26a00;font-weight:500">另有 ${outside} 个勾选项不在当前类目，本次不会提交</span>`
          : '只提交当前类目里勾选的；非服饰同 SPU 只提交一个 SKU。'
      );
      return;
    }
    btnMain.className = 'tfg-btn primary';
    btnMain.disabled = false;
    btnMain.textContent = S.rows.length ? '重新获取数据' : '开始获取数据';
  }

  // ============ 扫描 ============
  async function scan() {
    sameShop(); if(storageError) throw new Error(storageError); refreshLedger();
    S.incomplete='';
    S.phase = 'scanning';
    S.stop = false;
    S.rows = [];
    S.q = '';
    root.querySelector('#tfg-q').value = '';
    S.filter = 'all';
    S.cat = 'all';
    S.catMap = null;
    catBarHtml = '';
    if (catBarEl) catBarEl.style.display = 'none';
    invalidate();
    renderStats(); renderRows(); renderFoot();
    setBar(2);
    footText('正在读取店铺概况…', '');

    try {
      const cnt = await api('count', {});
      S.shop = cnt;
      root.querySelector('#tfg-shop').innerHTML =
        `待增长 <b>${cnt.nonReviewedNum ?? '—'}</b> · 长期增长 <b>${cnt.foreverNum ?? '—'}</b> · 商品 <b>${cnt.total ?? '—'}</b>`;
    } catch (e) {
      toast('读取店铺概况失败：' + e.message);
    }

    const pageSize = 50;
    const CONC = 4;                    // 同时拉几页
    const seen = new Set();
    const rows = [];
    const buf = new Map();
    let totalPages = 0;
    let nextRender = 1;
    let nextFetch = 1;
    let failPages = 0;

    const parsePage = (products) => {
      for (const p of products) {
        const name = p.productName || ('商品 ' + p.productId);
        const pic = (p.pics && p.pics[0]) || '';
        for (const s of (p.skcOrSkus || [])) {
          const skuId = s.productSkcOrSkuId;
          if (seen.has(skuId)) continue;
          seen.add(skuId);
          rows.push(judge(p, s, name, pic));
        }
      }
    };

    const flush = () => {
      let moved = false;
      while (buf.has(nextRender)) {
        parsePage(buf.get(nextRender));
        buf.delete(nextRender);
        nextRender++;
        moved = true;
      }
      if (!moved) return;
      S.rows = rows;
      S.scanned = rows.length;
      invalidate();
      renderStats();
      renderRows();
      setBar(totalPages ? Math.min(99, ((nextRender - 1) / totalPages) * 100) : 10);
      footText(`正在获取数据：<b>${nextRender - 1}</b>/${totalPages || '?'} 页，已扫 <b>${rows.length}</b> 个 SKU`,
        `其中符合底价条件 ${rows.filter(r => r.status === 'ok').length} 个`);
    };

    let first = null;
    try {
      first = await api('pageQuery', { pageInfo: { pageNo: 1, pageSize } });
    } catch (e) {
      S.phase = 'idle';
      invalidate();
      renderStats(); renderRows(); renderFoot();
      setBar(0);
      footText('读取商品列表失败：' + esc(e.message), '请检查登录状态和页面状态后重试。');
      toast('读取第 1 页失败：' + e.message);
      return;
    }

    if (first) {
      const firstProducts = first.products || [];
      if(!Array.isArray(first.products)||cents(first.total)==null) throw new Error('商品列表格式不完整');
      totalPages = Math.min(200,Math.max(1, Math.ceil(first.total / pageSize)));
      if(first.total>10000) S.incomplete='仅扫描前 10000 款；另有 '+(first.total-10000)+' 款未覆盖';
      buf.set(1, firstProducts);
      nextFetch = 2;
      flush();

      const worker = async () => {
        while (!S.stop) {
          const pg = nextFetch++;
          if (pg > totalPages) return;
          try {
            const res = await api('pageQuery', { pageInfo: { pageNo: pg, pageSize } });
            buf.set(pg, res.products || []);
          } catch (e) {
            failPages++;
            buf.set(pg, []);
          }
          flush();
        }
      };

      await Promise.all(Array.from({ length: Math.min(CONC, totalPages) }, worker));

      for (let q = nextRender; q <= totalPages; q++) {
        if (buf.has(q)) parsePage(buf.get(q));
        buf.delete(q);
      }
      if (failPages) { S.incomplete+=(S.incomplete?'；':'')+failPages+' 页读取失败，未覆盖'; toast(S.incomplete); }
    }

    // 补类目：流量增长那套接口没有类目字段，去商品列表接口按 productId 反查
    if (!S.stop && rows.length) {
      const pids = [];
      const seenPid = new Set();
      for (const r of rows) {
        if (!seenPid.has(r.pid)) { seenPid.add(r.pid); pids.push(r.pid); }
      }
      footText(`正在读取类目：<b>${pids.length}</b> 个商品…`, '');
      try {
        const map = await loadCatMap(pids, (p) => {
          if (p.wait) {
            footText(`类目还差 <b>${p.miss}</b> 个商品，等平台限流恢复后自动补查（第 ${p.round} 轮）…`, '');
            return;
          }
          if (p.retry) {
            footText(`补查类目：第 <b>${p.done}</b>/${p.total} 批，本轮到目前补到 <b>${p.hit}</b> 个…`, '');
          } else {
            footText(`正在读取类目：第 <b>${p.done}</b>/${p.total} 批，已拿到 <b>${p.hit}</b>/${pids.length} 个商品…`, '');
            setBar(95 + (p.done / p.total) * 4);
          }
        });
        S.catMap = map;
        for (const r of rows) {
          const c = map.get(r.pid);
          r.cat = c ? c.leaf : '未知';
          r.catPath = c ? c.path : '';
        }
        if (map.size < pids.length) {
          toast((pids.length - map.size) + ' 个商品没拿到类目（平台限流或已下架），归到「未知」了');
        }
      } catch (e) {
        toast('读取类目失败：' + e.message);
      }
    }

    // 保留官方 SKU 顺序，每个非服饰 SPU 默认只选第一个达标 SKU。
    refreshLedger();
    for(const r of rows) {
      const cat=r.cat,catPath=r.catPath;
      Object.assign(r,overlayHistory(judgeSku(r._p,r._s,cfg.rules)),{cat,catPath});
    }
    defaultSelection(rows,ledger,cfg.maxSku);
    const ORDER={ok:0,pending:1,floor:2,unmatched:3,limit:4,done:5,fail:6,none:7};
    rows.sort((a,b)=>(ORDER[a.status]-ORDER[b.status])||(Number(a.pid)-Number(b.pid)));
    if(S.stop) S.incomplete+=(S.incomplete?'；':'')+'扫描已停止，未覆盖剩余数据';

    S.rows = rows;
    S.phase = 'ready';
    invalidate();
    renderStats(); renderRows(); renderFoot();

    const ok=rows.filter(r=>r.status==='ok').length, picked=rows.filter(r=>r.picked).length;
    setBar(100);renderReceipts();
    footText('扫描完成：共 <b>'+rows.length+'</b> 个 SKU，<b>'+ok+'</b> 个达标，默认勾选 <b>'+picked+'</b> 个。',
      S.incomplete ? esc(S.incomplete) : '非服饰同 SPU 只选一个 SKU；未配规则不提交。');
    toast('扫描完成，已选 '+picked+' 个；'+(S.incomplete||'点击确认提交前核对明细'));
  }
  function judge(p,s) { return overlayHistory(judgeSku(p,s,cfg.rules)); }

  // ============ 提交 ============
  const FAIL_TEXT = {
    4: '需先处理调价单',
    5: '需走调价流程',
    6: '已报过名（重复提交）'
  };
  const failText = (x) => x.errMessage || FAIL_TEXT[x.failType] || ('failType ' + x.failType);

  let cfResolve = null;

  // 提交前把「要提交什么」摆清楚，尤其是不在筛选范围内的绝不动
  function askConfirm(pick) {
    const catLabel = S.cat === 'all' ? '全部类目' : S.cat;
    const pids = new Set();
    const dist = {};
    let lo = Infinity, hi = -Infinity;
    for (const r of pick) {
      pids.add(r.pid);
      dist[r.cat || '未知'] = (dist[r.cat || '未知'] || 0) + 1;
      if (r.afterFen < lo) lo = r.afterFen;
      if (r.afterFen > hi) hi = r.afterFen;
    }
    const distTxt = Object.keys(dist)
      .sort((a, b) => dist[b] - dist[a])
      .map(k => k + ' ' + dist[k]).join('、');
    const outside = S.rows.filter(r => r.picked && r.status === 'ok' && pick.indexOf(r) < 0).length;

    cfBodyEl.innerHTML =
      `<div class="tfg-cfrow"><span>本次提交</span><b>${pick.length} 个 SKU · ${pids.size} 个商品</b></div>` +
      `<div class="tfg-cfrow"><span>筛选类目</span><b>${esc(catLabel)}</b></div>` +
      `<div class="tfg-cfrow"><span>涉及类目</span><b>${esc(distTxt)}</b></div>` +
      `<div class="tfg-cfrow"><span>降价后价格</span><b>¥${yuan(lo)} ~ ¥${yuan(hi)}</b></div>` +
      '<div class="tfg-cfwarn">降价后及活动价都严格高于各 SKU 底价。非服饰同 SPU 今日只操作一个 SKU，每 SKU 最多三次；不会自动连续操作三次。</div>' +
      (S.incomplete ? '<div class="tfg-cfwarn">'+esc(S.incomplete)+'</div>' : '') +
      (outside > 0
        ? `<div class="tfg-cfwarn">另外还有 <b>${outside}</b> 个勾选项不在「${esc(catLabel)}」里，<b>本次一个都不会提交</b>。要报它们，等这次结束后切到对应类目再提交一次。</div>`
        : `<div class="tfg-cfwarn">只提交上面这个范围里的商品，其他类目不会被动到。</div>`);

    return new Promise(res => {
      cfResolve = res;
      cfEl.classList.add('on');
    });
  }

  // 平台提交后写入有延迟（实测价格与增长记录要 1~2 分钟才出现），
  // 所以先把所有批次发完，再统一多轮回查，避免「提交完立刻查」全判失败。
  const VERIFY_ROUNDS = 8;
  const VERIFY_GAP = 15000;
  async function queryLive(pids) {
    const live=new Map();
    for(let i=0;i<pids.length;i+=100) {
      if(S.stop) break;
      sameShop();
      const result=await api('pageQuery',{pageInfo:{pageNo:1,pageSize:100},productIdList:pids.slice(i,i+100)});
      if(!Array.isArray(result.products)) throw new Error('复查商品数据格式不完整');
      for(const product of result.products) live.set(String(product.productId),product);
    }
    return live;
  }
  async function verifySent(sent, rounds=VERIFY_ROUNDS) {
    for(let round=0;round<rounds;round++) {
      if(S.stop) break;
      sameShop();
      const rest=sent.filter(r=>r.status==='pending'); if(!rest.length) break;
      let live;
      try { live=await queryLive([...new Set(rest.map(r=>r.pid))]); }
      catch(e) { sameShop(); footText('复查读取失败：'+esc(e.message),'保留待核对，不重发'); if(round+1<rounds) await sleep(VERIFY_GAP); continue; }
      const next=JSON.parse(JSON.stringify(ledger));
      for(const r of rest) {
        const entry=next.entries[rowKey(r)]; if(entry?.status!=='pending') continue;
        const product=live.get(String(r.pid)), sku=product?.skcOrSkus?.find(x=>String(x.productSkcOrSkuId)===String(r.skuId));
        if(sku?.increaseFlowRecordId && String(sku.increaseFlowRecordId)!==String(entry.beforeRecordId)
          && !product.asyncSubmitIsPending && !sku.asyncSubmitIsPending && cents(sku.currencySupplyPrice)===r.afterFen
          && ['CNY','RMB','人民币'].includes(text(sku.currencyType).toUpperCase())) {
          r.status='submitted'; r.reason='已核实新的流量增长记录；当前供价 ¥'+yuan(sku.currencySupplyPrice);
          Object.assign(entry,{status:'submitted',reason:r.reason,verifiedAt:Date.now(),verifiedRecordId:sku.increaseFlowRecordId});
        } else {
          r.reason=sku ? (sku.currencySupplyPrice===r.afterFen ? '供价已到目标，增长记录仍待核对；不重发' : '增长记录尚未确认；到后台核实，不重发') : '复查未见该 SKU，不能据此判断成功；到后台核实，不重发';
          if(r.retMsg) r.reason+='；接口回执：'+r.retMsg;
          entry.reason=r.reason;
        }
      }
      await saveLedger(next);
      invalidate();renderStats();renderRows();
      const left=sent.filter(r=>r.status==='pending').length;
      footText('复查第 '+(round+1)+'/'+rounds+' 轮 · 已核实 '+sent.filter(r=>r.status==='submitted').length+' 个 · 待核对 '+left+' 个','平台生效存在延迟；不自动重发');
      if(!left) break;
      if(round+1<rounds) await sleep(VERIFY_GAP);
    }
  }
  async function reviewReceipts() {
    if(['submitting','confirming','scanning'].includes(S.phase)) throw new Error('运行中不能另开复查');
    sameShop(); S.stop=false; S.phase='submitting';freezeConfig(true);renderFoot();
    try {
      await withShopLock(async()=>{
        const sent=Object.values(ledger.entries).filter(e=>e.status==='pending').map(e=>Object.assign({},e.record,{pid:e.pid,skuId:e.skuId,status:'pending',reason:e.reason,picked:false}));
        for(const row of sent) {
          const existing=S.rows.find(r=>rowKey(r)===rowKey(row));
          if(existing) Object.assign(existing,row); else S.rows.push(row);
        }
        const targets=S.rows.filter(r=>ledger.entries[rowKey(r)]?.status==='pending');
        await verifySent(targets);
      });
    } finally { S.phase='done';freezeConfig(false);invalidate();renderStats();renderRows();renderFoot();renderReceipts(); }
  }
  async function doSubmit() {
    if(!['ready','done'].includes(S.phase)) return;
    sameShop(); if(storageError) throw new Error(storageError); refreshLedger();
    if(Object.values(ledger.entries).some(e=>e.status==='pending')) throw new Error('存在待核对回执；先点复查回执，到后台核实，不重复提交');
    const selected=catRows().filter(r=>r.status==='ok'&&r.picked);
    const pick=uniqueSelection(selected).slice(0,cfg.maxSku>0?cfg.maxSku:undefined);
    if(!pick.length) throw new Error('当前类目里没有勾选可提交的 SKU');
    for(const row of selected) if(!pick.includes(row)) { row.picked=false;row.reason+='；本次因同 SPU 或最大数量限制未选'; }
    const day=dayKey(); S.phase='confirming';freezeConfig(true);renderRows();renderFoot();
    const yes=await askConfirm(pick);
    if(!yes) { S.phase='ready';freezeConfig(false);renderFoot();return; }
    S.phase='submitting';S.stop=false;renderFoot();setBar(0);
    const sent=[];let stoppedReason='',failed=0;
    try {
      await withShopLock(async()=>{
        if(Object.values(ledger.entries).some(e=>e.status==='pending')) throw new Error('其他标签页新增了待核对回执，先复查');
        for(let i=0;i<pick.length;i+=cfg.batch) {
          if(S.stop) break;
          sameShop(); if(dayKey()!==day) throw new Error('已跨日，请重新扫描确认后提交');
          const chosen=pick.slice(i,i+cfg.batch),live=await queryLive([...new Set(chosen.map(r=>r.pid))]);
          const liveRows=[];
          for(const product of live.values()) for(const sku of product.skcOrSkus||[]) liveRows.push(judgeSku(product,sku,cfg.rules));
          const server=serverDayMap(liveRows,day),chunk=[];
          for(const r of chosen) {
            const current=liveRows.find(row=>rowKey(row)===rowKey(r));
            let reason='';
            if(!current) reason='提交前复查未见该 SKU，请重新扫描';
            else if(current.status!=='ok') reason='提交前复查：'+current.reason;
            else if(fingerprint(current)!==fingerprint(r)||current.spec!==r.spec||current.curFen!==r.curFen) reason='报价或规格已变化，重新扫描确认后再提交';
            else reason=quotaReason(current,ledger,day,server);
            if(reason) { r.picked=false;r.status='limit';r.reason=reason;continue; }
            Object.assign(r,current,{cat:r.cat,catPath:r.catPath});chunk.push(r);
          }
          if(!chunk.length) { invalidate();renderStats();renderRows();continue; }
          let next=ledger;
          for(const r of chunk) next=reserveAttempt(next,r);
          await saveLedger(next); // 全部意图持久化后才发送，刷新、超时不重发。
          sameShop();
          const body={source:'userscript',productInfoList:chunk.map(productInfo)};
          let unknown=false;
          try {
            const response=await api('commit',body),detail=Array.isArray(response.productInfoList)?response.productInfoList:[];
            next=JSON.parse(JSON.stringify(ledger));
            for(const r of chunk) {
              const matches=detail.filter(d=>String(d.productSkcOrSkuId)===String(r.skuId)&&(d.productId==null||String(d.productId)===String(r.pid)));
              const d=matches.length===1?matches[0]:null,entry=next.entries[rowKey(r)];
              r.picked=false;entry.response={success:true,result:response};
              if(d?.isSuccess===false) {
                r.status='fail';r.reason=failText(d);failed++;
                Object.assign(entry,{status:'failed',reason:r.reason});
                if(r.isApparel===false&&/每日|每天|当日|今日|次数.*上限/.test(r.reason)) next.days[day].counts[rowKey(r)]=3;
              } else {
                r.status='pending';r.reason=d?.isSuccess===true?'接口已受理，等待增长记录；不重发':'回执不明，停止并复查；不重发';
                Object.assign(entry,{status:'pending',reason:r.reason});
                if(d?.isSuccess!==true) unknown=true;
              }
            }
            await saveLedger(next);
          } catch(e) {
            next=JSON.parse(JSON.stringify(ledger));
            for(const r of chunk) {
              r.picked=false;r.status=e.business?'fail':'pending';r.reason=e.business?'接口明确拒绝：'+e.message:'请求结果不明：'+e.message+'；先复查，不重发';
              const entry=next.entries[rowKey(r)]; Object.assign(entry,{status:e.business?'failed':'pending',reason:r.reason,response:e.response||null});
              if(e.business) failed++;
            }
            await saveLedger(next);unknown=!e.business;
          }
          sent.push(...chunk);
          invalidate();renderStats();renderRows();setBar(Math.min(85,(i+chosen.length)/pick.length*85));
          footText('本轮已发送 '+sent.length+' 个 SKU','同 SPU 每天只操作一个 SKU；串行发送批次');
          if(unknown) { stoppedReason='存在待核对回执，已停止后续提交';break; }
          if(failed>=3) { stoppedReason='累计三次明确失败，已停止后续提交';break; }
          if(i+cfg.batch<pick.length&&!S.stop) await sleep(cfg.delay);
        }
        await verifySent(sent);
      });
    } catch(e) { stoppedReason=e.message; }
    finally { try { refreshLedger(); } catch(e) { storageError=e.message;stoppedReason=e.message; } S.phase='done';freezeConfig(false);invalidate();renderStats();renderRows();renderFoot();renderReceipts();setBar(100); }
    const success=sent.filter(r=>r.status==='submitted').length,pending=Object.values(ledger.entries).filter(e=>e.status==='pending').length;
    footText('本轮结束：已核实 '+success+' 个，待核对 '+pending+' 个，明确失败 '+sent.filter(r=>r.status==='fail').length+' 个。',esc(stoppedReason||(S.stop?'已手动停止；待核对回执保留':'重新扫描不清除回执和今日额度')));
    toast(stoppedReason||'本轮结束，已核实 '+success+' 个；待核对 '+pending+' 个');
  }

  // ============ 主按钮 ============
  async function onMain() {
    await readCfg();
    if (S.phase === 'ready' || S.phase === 'done') return doSubmit();
    return scan();
  }

  // ============ 启动 ============
  let autoOpened = false;
  function boot() {
    if (!/\/main\/flow-grow/.test(location.pathname)) return;
    if (!document.getElementById('tfg-root')) {
      const had = root;
      build();
      if (!had) open();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  setInterval(boot, 2500);
})();
