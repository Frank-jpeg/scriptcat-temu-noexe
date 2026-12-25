const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  SCRIPT_VERSION,
  DEFAULT_CONFIG,
  parseRulesText,
  rulesToText,
  matchSkuFloorRule,
  isClearanceActivity,
  shouldScanActivity,
  evaluateProductForActivity,
  buildSubmitRequestBody,
  normalizeActivityQueue,
  collectNewSkuSpecsFromProducts,
  isRateLimitError,
  sanitizeConfig,
} = require('../temu-auto-activity-enroll.user.js');

test('版本与规则解析（2段/3段/全角竖线/注释）及往返序列化', () => {
  assert.equal(SCRIPT_VERSION, '1.0.0');
  const { rules, errors } = parseRulesText([
    '# 抱枕底价',
    '16in/40cm|16',
    '18in/45cm｜17.5',
    '抱枕A|16in/40cm|18',
    '// 注释',
  ].join('\n'));
  assert.equal(errors.length, 0);
  assert.equal(rules.length, 3);
  assert.deepEqual(rules[0], { scope: '', sku: '16in/40cm', floorPrice: 16 });
  assert.deepEqual(rules[2], { scope: '抱枕A', sku: '16in/40cm', floorPrice: 18 });
  assert.equal(rulesToText(rules), '16in/40cm|16\n18in/45cm|17.5\n抱枕A|16in/40cm|18');
});

test('SKU 底价匹配优先级：商品限定 > 全店，精确 > 最长子串', () => {
  const rules = [
    { scope: '', sku: '16in', floorPrice: 14 },
    { scope: '', sku: '16in/40cm', floorPrice: 16 },
    { scope: '59999516048', sku: '16in/40cm', floorPrice: 18.5 },
  ];
  const sku = { skuId: 1, properties: { 颜色: '米白', 尺码: '16in/40cm' }, extCode: 'EXT-1' };

  const hitScoped = matchSkuFloorRule({ productId: 59999516048, productName: '抱枕' }, sku, rules);
  assert.equal(hitScoped.rule.floorPrice, 18.5);

  const hitGlobal = matchSkuFloorRule({ productId: 10001, productName: '普通款' }, sku, rules);
  assert.equal(hitGlobal.rule.floorPrice, 16);

  const miss = matchSkuFloorRule({ productId: 10001 }, { skuId: 2, properties: { 尺码: '30in/75cm' } }, rules);
  assert.equal(miss, null);
});

test('清仓活动默认双重拦截，显式开启后才放行', () => {
  const cfg = sanitizeConfig(DEFAULT_CONFIG);
  assert.equal(cfg.allowClearance, false);

  const act27 = { activityType: 27, activityName: '清仓甩卖' };
  const act127 = { activityType: 127, activityThematicName: '商品6折破冰激活清仓专属通道' };
  const actSneaky = { activityType: 13, activityThematicName: '大促清仓特卖' };

  assert.equal(isClearanceActivity(act27), true);
  assert.equal(shouldScanActivity(act27, cfg).ok, false);
  assert.equal(shouldScanActivity(act127, cfg).ok, false);
  assert.equal(shouldScanActivity(actSneaky, cfg).ok, false);

  const cfgAllow = sanitizeConfig({ ...DEFAULT_CONFIG, allowClearance: true, enabledTypes: [13, 27, 127] });
  assert.equal(shouldScanActivity(act27, cfgAllow).ok, true);
  assert.equal(shouldScanActivity(act127, cfgAllow).ok, true);
  assert.equal(shouldScanActivity(actSneaky, cfgAllow).ok, true);
});

test('价格型活动（分转元）与 >= / > 边界校验', () => {
  const product = {
    productId: 59999516048,
    productName: '北欧抱枕',
    targetActivityStock: 10,
    skcList: [{
      skcId: 9001,
      skuList: [{
        skuId: 502127291295,
        currency: 'CNY',
        dailyPrice: 2000,
        suggestActivityPrice: 1600,
        suggestActivityDiscount: null,
        properties: { 尺码: '16in/40cm' },
      }],
    }],
  };

  const cfgGte = sanitizeConfig({ ...DEFAULT_CONFIG, compareMode: 'gte', rules: [{ scope: '', sku: '16in/40cm', floorPrice: 16 }] });
  const resGte = evaluateProductForActivity(product, { activityType: 13, activityThematicId: 123 }, cfgGte);
  assert.equal(resGte.eligible, true);
  assert.equal(resGte.payload.skcList[0].skuList[0].activityPrice, 1600);
  assert.equal(resGte.payload.skcList[0].skuList[0].activityDiscount, undefined);

  const cfgGt = sanitizeConfig({ ...DEFAULT_CONFIG, compareMode: 'gt', rules: [{ scope: '', sku: '16in/40cm', floorPrice: 16 }] });
  const resGt = evaluateProductForActivity(product, { activityType: 13, activityThematicId: 123 }, cfgGt);
  assert.equal(resGt.eligible, false);
});

test('折扣型活动（51/52/53）按折后价核底价且提交 activityDiscount', () => {
  const product = {
    productId: 59999516048,
    productName: '抱枕',
    targetActivityStock: 5,
    skcList: [{
      skcId: 9001,
      skuList: [{
        skuId: 502127291295,
        currency: 'CNY',
        dailyPrice: 2200, // ¥22.00 * 80% = ¥17.60 >= ¥16
        suggestActivityPrice: null,
        suggestActivityDiscount: 80,
        properties: { 尺码: '16in/40cm' },
      }],
    }],
  };
  const cfg = sanitizeConfig({ ...DEFAULT_CONFIG, rules: [{ scope: '', sku: '16in/40cm', floorPrice: 16 }] });
  const resOk = evaluateProductForActivity(product, { activityType: 51, activityThematicId: 888 }, cfg);
  assert.equal(resOk.eligible, true);
  assert.equal(resOk.payload.skcList[0].skuList[0].activityDiscount, 80);
  assert.equal(resOk.payload.skcList[0].skuList[0].activityPrice, undefined);

  const body = buildSubmitRequestBody({ activityType: 51, activityThematicId: 888 }, [resOk.payload]);
  assert.equal(body.activityType, 51);
  assert.equal(body.activityThematicId, 888);

  // 折后 15.40 < 16 -> 必须跳过
  product.skcList[0].skuList[0].suggestActivityDiscount = 70;
  const resSkip = evaluateProductForActivity(product, { activityType: 53, activityThematicId: 889 }, cfg);
  assert.equal(resSkip.eligible, false);
});

test('阶梯折上折活动按三档最低价校验底价，防止隐性亏钱', () => {
  const product = {
    productId: 777,
    targetActivityStock: 5,
    skcList: [{
      skcId: 11,
      skuList: [{
        skuId: 22,
        currency: 'CNY',
        dailyPrice: 2500,
        suggestActivityPrice: 1650, // 表面 16.50 >= 16，但三档 96% = 15.84 < 16！
        properties: { 尺码: '16in/40cm' },
      }],
    }],
  };
  const tiered = { openTier: true, secondTierDiscount: 98, thirdTierDiscount: 96 };
  const cfg = sanitizeConfig({ ...DEFAULT_CONFIG, rules: [{ scope: '', sku: '16in/40cm', floorPrice: 16 }] });

  const res = evaluateProductForActivity(product, { activityType: 127, tieredThreshold: tiered }, cfg);
  assert.equal(res.eligible, false);

  // 调高参考价到 1700 -> 三档 1632 (16.32) >= 16 -> 通过并附带 tieredActivityPrice
  product.skcList[0].skuList[0].suggestActivityPrice = 1700;
  const resPass = evaluateProductForActivity(product, { activityType: 127, tieredThreshold: tiered }, cfg);
  assert.equal(resPass.eligible, true);
  assert.deepEqual(resPass.payload.skcList[0].skuList[0].tieredActivityPrice, { secondTier: 1666, thirdTier: 1632 });
});

test('多 SKU 整单防亏钱：任意 1 个 SKU 低于底价或未配规则则整单跳过', () => {
  const product = {
    productId: 888,
    targetActivityStock: 10,
    skcList: [{
      skcId: 100,
      skuList: [
        { skuId: 1, currency: 'CNY', dailyPrice: 2200, suggestActivityPrice: 1700, properties: { 尺码: '16in/40cm' } },
        { skuId: 2, currency: 'CNY', dailyPrice: 2300, suggestActivityPrice: 1650, properties: { 尺码: '18in/45cm' } }, // 低于 17
      ],
    }],
  };
  const cfg = sanitizeConfig(DEFAULT_CONFIG);
  const res = evaluateProductForActivity(product, { activityType: 13 }, cfg);
  assert.equal(res.eligible, false);
  assert.match(res.reason, /18in\/45cm/);
});

test('官方大促(5)自动附带 sessionIds，无场次时拒绝提交', () => {
  const baseProduct = {
    productId: 999,
    targetActivityStock: 30,
    suggestEnrollSessionIdList: [1740563, 1749818],
    skcList: [{
      skcId: 1,
      skuList: [{ skuId: 2, currency: 'CNY', dailyPrice: 2200, suggestActivityPrice: 1800, properties: { 尺码: '16in/40cm' } }],
    }],
  };
  const cfg = sanitizeConfig(DEFAULT_CONFIG);
  const ok = evaluateProductForActivity(baseProduct, { activityType: 5 }, cfg);
  assert.equal(ok.eligible, true);
  assert.deepEqual(ok.payload.sessionIds, [1740563, 1749818]);

  const noSession = { ...baseProduct, suggestEnrollSessionIdList: [] };
  const fail = evaluateProductForActivity(noSession, { activityType: 5 }, cfg);
  assert.equal(fail.eligible, false);
});

test('非 CNY 币种跳过、库存上限拦截、队列去重、提取新 SKU 及限流识别', () => {
  const usdProduct = {
    productId: 1001,
    targetActivityStock: 10,
    skcList: [{
      skcId: 1,
      skuList: [{ skuId: 2, currency: 'USD', dailyPrice: 2000, suggestActivityPrice: 1800, properties: { 尺码: '16in/40cm' } }],
    }],
  };
  assert.equal(evaluateProductForActivity(usdProduct, { activityType: 13 }, sanitizeConfig(DEFAULT_CONFIG)).eligible, false);

  const highStockProduct = {
    productId: 1002,
    targetActivityStock: 500,
    skcList: [{
      skcId: 1,
      skuList: [{ skuId: 2, currency: 'CNY', dailyPrice: 2200, suggestActivityPrice: 1800, properties: { 尺码: '16in/40cm' } }],
    }],
  };
  assert.equal(
    evaluateProductForActivity(highStockProduct, { activityType: 13 }, sanitizeConfig({ ...DEFAULT_CONFIG, maxActivityStock: 100 })).eligible,
    false
  );

  const q = normalizeActivityQueue(
    { result: { activityList: [{ activityType: 5, activityName: '官方大促', thematicList: [] }, { activityType: 13, activityName: '大促进阶', thematicList: [{ activityType: 13, activityThematicId: 111, activityThematicName: '热点A' }] }] } },
    { result: { activityThematicList: [{ activityType: 13, activityThematicId: 111, activityThematicName: '热点A' }, { activityType: 51, activityThematicId: 222, activityThematicName: '满减B' }] } }
  );
  assert.equal(q.length, 3);

  const extracted = collectNewSkuSpecsFromProducts([highStockProduct, {
    skcList: [{ skuList: [{ skuId: 3, dailyPrice: 3000, properties: { 尺码: '28in/70cm' } }] }],
  }], DEFAULT_CONFIG.rules);
  assert.equal(extracted.length, 1);
  assert.equal(extracted[0].spec, '28in/70cm');
  assert.equal(extracted[0].sampleDailyYuan, 30);

  assert.equal(isRateLimitError({ errorCode: 2000000, errorMsg: '操作太快了，请稍后再试' }, 200), true);
  assert.equal(isRateLimitError({}, 429), true);
});
