const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { SCRIPT_VERSION, LIST_API, CONFIRM_API, parseRulesText, rulesToText, sanitizeConfig, extractSkuSpec,
  matchSkuFloorRule, evaluateProduct, buildConfirmPayload, getSiteIdList, receiptResult, normalizeJournalEntry, postTemuXhr } = require('../temu-longterm-price-threshold.user.js');

const rule = (sku = '24in/60cm', floorPrice = 25, scope = '') => ({ scope, sku, floorPrice });
const product = () => ({ productId: 101, productName: '抱枕 A', flowReduceTagType: 0, longTermIncreaseSiteList: [{ siteId: 1 }, { siteId: 2 }],
  productSkcList: [{ productSkuList: [{ productSkuId: 201, productSkuSpecList: [{ specName: '红色' }, { specName: '24in/60cm' }],
    currentSupplierPrice: 3000, currentSupplierPriceCurrency: 'CNY', targetSupplierPrice: 2501, targetSupplierPriceCurrency: 'CNY' }] }] });
const skuOf = p => p.productSkcList[0].productSkuList[0];

test('规则解析、空/无效底价、重复规则及版本同步', () => {
  assert.equal(SCRIPT_VERSION, '1.0.2');
  const parsed = parseRulesText('# 注释\n24in/60cm｜25\n101|18in/45cm|17.50\n// 注释');
  assert.deepEqual(parsed.errors, []);
  assert.deepEqual(parseRulesText(rulesToText(parsed.rules)).rules, parsed.rules);
  for (const raw of ['24in|', '24in|0', '24in|-1', '24in|1.001', '24in|Infinity', 'a|1|2|3', '|15', '24in|1e2']) {
    assert.equal(parseRulesText(raw).errors.length, 1, raw);
  }
  assert.equal(parseRulesText('24in|25\n24IN|26').errors.length, 1);
  const source = fs.readFileSync(require.resolve('../temu-longterm-price-threshold.user.js'), 'utf8');
  assert.match(source, /@version\s+1\.0\.2/);
  assert.doesNotMatch(source, /unsafeWindow|\bfetch\s*\(/);
  assert.ok(source.includes(LIST_API) && source.includes(CONFIRM_API));
  assert.deepEqual(sanitizeConfig({ rules: [rule(), rule('x', 0)], pageSize: 300, maxPages: 500, delayMs: 0 }).rules, [rule()]);
  assert.equal(sanitizeConfig({}).pageSize, 100);
});

test('规格仅取规格字段，支持属性/直接文本；不把 SKU ID、货号当规格', () => {
  assert.deepEqual(extractSkuSpec(skuOf(product())).candidates, ['红色-24in/60cm', '红色 24in/60cm', '红色', '24in/60cm']);
  assert.equal(extractSkuSpec({ properties: { color: '蓝色', size: '24in/60cm' } }).display, '蓝色 / 24in/60cm');
  assert.deepEqual(extractSkuSpec({ skuSpec: '24in/60cm\nSKU ID: 123\n货号：ABC' }).candidates, ['24in/60cm']);
  assert.equal(extractSkuSpec({ productSkuId: 123, extCode: '24in/60cm' }).display, '');
});

test('匹配优先级：商品限定 > 通用，精确 > 最长包含，同分取更高底价', () => {
  const p = product(), sku = skuOf(p);
  assert.equal(matchSkuFloorRule(p, sku, [rule('24in', 20), rule(), rule('24in/60cm', 27, '101')]).floor, 2700);
  assert.equal(matchSkuFloorRule(p, sku, [rule('24in', 20), rule()]).floor, 2500);
  assert.equal(matchSkuFloorRule(p, sku, [rule('24in', 20), rule('24in/60', 23)]).floor, 2300);
  assert.equal(matchSkuFloorRule(p, sku, [rule(), rule('24IN/60CM', 26)]).floor, 2600);
  assert.equal(matchSkuFloorRule(p, sku, [rule('24in/60cm', 25, '10')]), null, 'ID 不能按前缀命中');
});

test('严格大于：25.01 通过，25.00 与 24.99 不通过；比较目标价，不比较当前价', () => {
  for (const [target, ok] of [[2501, true], [2500, false], [2499, false]]) {
    const p = product(); skuOf(p).targetSupplierPrice = target;
    assert.equal(evaluateProduct(p, [rule()]).ok, ok);
  }
  const p = product(); skuOf(p).currentSupplierPrice = 9999; skuOf(p).targetSupplierPrice = 2400;
  assert.match(evaluateProduct(p, [rule()]).reason, /长期目标价.*≤.*底价/);
});

test('任意 SKU 未达标/未匹配整款跳过，跨 SKC 不丢 SKU', () => {
  const p = product();
  p.productSkcList.push({ productSkuList: [{ ...skuOf(p), productSkuId: 202, productSkuSpecList: [{ specName: '18in/45cm' }], targetSupplierPrice: 1700 }] });
  assert.equal(evaluateProduct(p, [rule()]).ok, false);
  const checked = evaluateProduct(p, [rule(), rule('18in/45cm', 17)]);
  assert.equal(checked.ok, false); assert.equal(checked.skuCount, 2); assert.ok(checked.reason.includes('18in/45cm'));
  p.productSkcList[1].productSkuList[0].targetSupplierPrice = 1701;
  assert.equal(evaluateProduct(p, [rule(), rule('18in/45cm', 17)]).ok, true);
});

test('目标价高于底价时允许提效，不根据当前价与目标价的关系跳过', () => {
  for (const current of [2501, 2400]) {
    const p = product(); skuOf(p).currentSupplierPrice = current;
    const checked = evaluateProduct(p, [rule()]);
    assert.equal(checked.ok, true); assert.equal(checked.skuDetails[0].passed, true);
  }
  const p = product(); skuOf(p).currentSupplierPrice = 2501;
  Object.assign(skuOf(p), { targetActivitySupplierPrice: 2501, targetActivitySupplierPriceCurrency: 'CNY' });
  assert.equal(evaluateProduct(p, [rule()]).ok, true);
  const multi = product(); skuOf(multi).currentSupplierPrice = 2501;
  multi.productSkcList[0].productSkuList.push({ ...skuOf(multi), productSkuId:202, currentSupplierPrice:3000 });
  assert.equal(evaluateProduct(multi, [rule()]).ok, true, '混合 SKU 仍按每个 SKU 的底价核对');
  assert.equal(buildConfirmPayload(multi).confirmationList.length, 2);
});

test('页面回归：16in/40cm 15.19/15.53 元高于底价 15 元，当前价相同仍达标', () => {
  for (const target of [1519,1553]) {
    const p=product(); Object.assign(skuOf(p),{skuSpec:'16in/40cm',productSkuSpecList:undefined,currentSupplierPrice:target,targetSupplierPrice:target});
    const checked=evaluateProduct(p,[rule('16in/40cm',15)]);
    assert.equal(checked.ok,true); assert.equal(checked.skuDetails[0].floor,1500);
    assert.equal(buildConfirmPayload(p).confirmationList[0].targetSupplierPrice,target);
  }
  const p=product(); Object.assign(skuOf(p),{skuSpec:'16in/40cm',productSkuSpecList:undefined,currentSupplierPrice:1500,targetSupplierPrice:1500});
  assert.equal(evaluateProduct(p,[rule('16in/40cm',15)]).ok,false,'等于底价仍不能提效');
});

test('活动目标价逐项核对；缺失与 0/空字符串不同', () => {
  for (const field of ['targetActivitySupplierPrice', 'targetActivitySupplierPriceForAllSite']) {
    for (const [value, ok] of [[undefined, true], [null, true], [2501, true], [2500, false], [2400, false], [0, false], ['', false]]) {
      const p = product(); Object.assign(skuOf(p), { [field]: value, targetActivitySupplierPriceCurrency: 'CNY' });
      assert.equal(evaluateProduct(p, [rule()]).ok, ok, field + ' ' + value);
    }
  }
});

test('币种、价格格式、ID/空 SKU/站点不完整均跳过，不静默丢字段', () => {
  const mutations = [
    p => { skuOf(p).targetSupplierPriceCurrency = 'USD'; },
    p => { delete skuOf(p).currentSupplierPriceCurrency; },
    p => { skuOf(p).currentSupplierPrice = null; },
    p => { skuOf(p).targetSupplierPrice = '25.01'; },
    p => { skuOf(p).targetSupplierPrice = true; },
    p => { skuOf(p).productSkuId = Number.MAX_SAFE_INTEGER + 1; },
    p => { p.productSkcList[0].productSkuList.push(null); },
    p => { p.productSkcList[0].productSkuList.push({ ...skuOf(p) }); },
    p => { p.productSkcList.push({ productSkuList: [] }); },
    p => { p.longTermIncreaseSiteList.push({ siteId: null }); },
    p => { delete p.flowReduceTagType; },
    p => { p.flowReduceTagType = true; },
    p => { p.flowReduceTagType = ''; },
    p => { skuOf(p).targetActivitySupplierPrice = 2600; },
  ];
  for (const mutate of mutations) { const p = product(); mutate(p); assert.equal(evaluateProduct(p, [rule()]).ok, false); }
  const p = product(); skuOf(p).targetSupplierPrice = '2501'; assert.equal(evaluateProduct(p, [rule()]).ok, true);
});

test('提交协议沿用旧接口，保留所有 SKU、站点、零值及可选字段，不把底价作为报价', () => {
  const p = product(); const sku = skuOf(p);
  Object.assign(sku, { competitor: { competitorPlatform: 0, competitorId: 0 }, suggestActivitySupplierPrice: 0,
    suggestActivitySupplierPriceCurrency: 'CNY', targetActivitySupplierPrice: 2601, targetActivitySupplierPriceCurrency: 'CNY' });
  const original = JSON.stringify(p), payload = buildConfirmPayload(p);
  assert.deepEqual(payload, { confirmationList: [{ productId: 101, productSkuId: 201, flowReduceTagType: 0, confirmResult: 0,
    currentSupplierPrice: 3000, currentSupplierPriceCurrency: 'CNY', targetSupplierPrice: 2501, targetSupplierPriceCurrency: 'CNY',
    competitorPlatform: 0, competitorId: 0, suggestActivitySupplierPrice: 0, suggestActivitySupplierPriceCurrency: 'CNY',
    siteIdList: [1, 2], targetActivitySupplierPrice: 2601, targetActivitySupplierPriceCurrency: 'CNY' }], pageSource: 4, bizType: 0 });
  assert.equal(JSON.stringify(p), original);
  p.longTermIncreaseSiteList = []; p.siteList = [{ siteId: '1' }, { siteId: 1 }]; assert.deepEqual(getSiteIdList(p), [1]);
});

test('成功必须有明确计数；站点错误/缺失回执/异常格式标待核对', () => {
  assert.equal(receiptResult({ success: true, result: { confirmSuccessProductCount: 1, priceConfirmProductErrors: [] } }).status, 'success');
  assert.equal(receiptResult({ success: true, result: { confirmSuccessProductCount: 0 } }).status, 'failed');
  assert.equal(receiptResult({ success: false, errorMsg: '业务失败' }).status, 'failed');
  for (const response of [null, {}, { success: true }, { success: true, result: { batchId: 1 } },
    { success: true, result: { confirmSuccessProductCount: 1, priceConfirmProductErrors: [{}] } },
    { success: true, result: { confirmSuccessProductCount: true } }]) assert.equal(receiptResult(response).status, 'pending');
});

const noAdjustment = () => ({ success: true, result: { confirmSuccessProductCount: 0, batchId: 123, priceConfirmProductRetryList: null,
  priceConfirmProductErrors: [{ productId:101, errorMessages:[], errorCodeSiteIds:{8:[100,101]}, productSkcIdErrorMap:{301:{
    productSkuError:[{ productSkuId:201, errorMessages:['当前供价已无需调整'], originalErrorMessages:['Current price lower than target price'], errorCodeSiteIds:{8:[100,101]}, needFilter:true }]
  }} }] } });

test('真实回执形态：零成功且所有错误明确无需调价应跳过；混合/部分/未知仍待核对', () => {
  const response = noAdjustment();
  assert.equal(receiptResult(response).status, 'skipped');
  assert.match(receiptResult(response).reason, /当前供价已无需调整/);
  const mutations = [
    r=>{r.result.confirmSuccessProductCount=1;},
    r=>{delete r.result.confirmSuccessProductCount;},
    r=>{r.result.priceConfirmProductErrors[0].errorCodeSiteIds[9]=[102];},
    r=>{r.result.priceConfirmProductErrors.push({errorCodeSiteIds:{8:[102]}});},
    r=>{r.result.priceConfirmProductErrors[0].productSkcIdErrorMap[301].productSkuError[0].errorMessages.push('其他站点提交失败');},
    r=>{r.result.priceConfirmProductRetryList=[{}];},
    r=>{r.result.summaryErrorMsg='另有错误';},
  ];
  for(const mutate of mutations) {const r=noAdjustment();mutate(r);assert.equal(receiptResult(r).status,'pending');}
  const other=noAdjustment();other.result.priceConfirmProductErrors[0].productSkcIdErrorMap[301].productSkuError[0].errorMessages=['库存不足'];
  assert.match(receiptResult(other).reason,/库存不足/);
});

test('修正旧版误判的待核对记录，保留原始回执与目标；不改未知/成功回执', () => {
  const entry={status:'pending', productId:101, fingerprint:'original', response:noAdjustment(), time:'original',reason:'存在产品/站点错误'};
  const before=JSON.stringify(entry),fixed=normalizeJournalEntry(entry);
  assert.equal(fixed.status,'skipped');assert.equal(fixed.response,entry.response);assert.equal(fixed.fingerprint,'original');assert.equal(fixed.time,'original');
  assert.equal(JSON.stringify(entry),before);
  for(const original of [{status:'pending',response:{success:true,result:{}}},{status:'success',response:noAdjustment()}]) assert.equal(normalizeJournalEntry(original),original);
});

for (const [event, status, body, error] of [
  ['onload', 200, '{"success":true}', null], ['onload', 503, '{}', /HTTP 503/],
  ['onload', 200, '<html>', /非 JSON/], ['onerror', 0, '', /网络/], ['ontimeout', 0, '', /超时/], ['onabort', 0, '', /中断/]
]) test('同源 XHR ' + event + ' ' + status, async () => {
  const previous = global.XMLHttpRequest; let sends = 0;
  global.XMLHttpRequest = class {
    headers = {};
    open(...args) { assert.deepEqual(args, ['POST', CONFIRM_API, true]); }
    setRequestHeader(k, v) { this.headers[k] = v; }
    send(value) { sends++; assert.equal(value, '{"test":1}'); assert.equal(this.withCredentials, true);
      assert.deepEqual(this.headers, { 'content-type': 'application/json', accept: '*/*', mallid: '321' });
      this.status = status; this.responseText = body; queueMicrotask(() => this[event]()); }
  };
  try { if (error) await assert.rejects(postTemuXhr(CONFIRM_API, { test: 1 }, '321'), error);
    else assert.deepEqual(await postTemuXhr(CONFIRM_API, { test: 1 }, '321'), { success: true }); assert.equal(sends, 1);
  } finally { global.XMLHttpRequest = previous; }
});
