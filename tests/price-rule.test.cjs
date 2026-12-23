const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  SCRIPT_VERSION,
  DEFAULT_RULES,
  rulesToText,
  textToRules,
  inspectRuleText,
  splitRuleTextForEditor,
  composeRuleTextFromEditor,
  collectNewSkuSpecs,
  isLegacyCompatibleRuleText,
  resolveStoredRuleText,
  buildLegacySafeConfigRecord,
  extractSkuCellInfo,
  extractOrderNoFromCell,
  matchPriceRule,
  resolvePriceRuleFinalAction,
  matchModalRuleForRow,
} = require('../TEMU单店巡查脚本.user.js');

test('默认规则为 SKU 底价格式且可往返序列化', () => {
  assert.equal(SCRIPT_VERSION, '1.9.31');
  assert.ok(DEFAULT_RULES.length >= 3);
  assert.ok(DEFAULT_RULES.every((rule) => rule.mode === 'sku_floor'));
  const text = rulesToText(DEFAULT_RULES);
  const parsed = textToRules(text);
  assert.deepEqual(parsed, DEFAULT_RULES);
});

test('解析 2 段 SKU 底价规则、全角竖线、注释行及 4 段旧版规则', () => {
  const raw = [
    '# 抱枕规则',
    '// 另一行注释',
    '16in/40cm|15',
    '18in/45cm｜18.5',
    '',
    'Cushion|14.1|99|调整',
    '帽||14|不调整',
  ].join('\n');

  const rules = textToRules(raw);
  assert.equal(rules.length, 4);
  assert.deepEqual(rules[0], { mode: 'sku_floor', sku: '16in/40cm', floorPrice: 15 });
  assert.deepEqual(rules[1], { mode: 'sku_floor', sku: '18in/45cm', floorPrice: 18.5 });
  assert.deepEqual(rules[2], { mode: 'legacy_kw', kw: 'Cushion', min: 14.1, max: 99, action: '调整' });
  assert.deepEqual(rules[3], {
    mode: 'legacy_kw',
    kw: '帽',
    min: Number.NEGATIVE_INFINITY,
    max: 14,
    action: '不调整',
  });

  const roundTrip = textToRules(rulesToText(rules));
  assert.deepEqual(roundTrip, rules);

  const status = inspectRuleText(raw);
  assert.equal(status.ok, true);
  assert.equal(status.skuCount, 2);
  assert.equal(status.legacyCount, 2);
  assert.match(status.text, /SKU 底价 2 条.*旧版关键词 2 条/);
});

test('非法规则文本给出明确报错', () => {
  assert.throws(() => textToRules(''), /请至少保留一条价格规则/);
  assert.throws(() => textToRules('# 只有注释'), /请至少保留一条价格规则/);
  assert.throws(() => textToRules('|15'), /缺少 SKU 规格/);
  assert.throws(() => textToRules('16in/40cm|'), /底价不能为空/);
  assert.throws(() => textToRules('16in/40cm|-1'), /底价格式不对/);
  assert.throws(() => textToRules('16in/40cm|abc'), /底价格式不对/);
  assert.throws(() => textToRules('16in/40cm|15|20'), /规则格式不对/);

  const badStatus = inspectRuleText('16in/40cm|abc');
  assert.equal(badStatus.ok, false);
  assert.equal(badStatus.count, 0);
});

test('格子编辑器拆分、合成与当前页 SKU 去重提取', () => {
  const raw = [
    '# 店铺规则',
    '16in/40cm|15',
    '18in/45cm|18',
    'Cushion|14.1|99|调整',
  ].join('\n');

  const split = splitRuleTextForEditor(raw);
  assert.deepEqual(split.skuRows, [
    { sku: '16in/40cm', floorPrice: '15' },
    { sku: '18in/45cm', floorPrice: '18' },
  ]);
  assert.deepEqual(split.legacyLines, ['Cushion|14.1|99|调整']);
  assert.deepEqual(split.commentLines, ['# 店铺规则']);

  // 纯空白占位行忽略，半填行保留以触发校验报错
  const composedValid = composeRuleTextFromEditor(
    [
      { sku: '16in/40cm', floorPrice: '15' },
      { sku: '  ', floorPrice: '' },
    ],
    split.legacyLines,
    split.commentLines,
  );
  assert.equal(composedValid, '# 店铺规则\n16in/40cm|15\nCushion|14.1|99|调整');
  assert.equal(inspectRuleText(composedValid).ok, true);

  const composedHalfFilled = composeRuleTextFromEditor(
    [
      { sku: '16in/40cm', floorPrice: '15' },
      { sku: '20in/50cm', floorPrice: '' },
    ],
    [],
    [],
  );
  assert.equal(composedHalfFilled, '16in/40cm|15\n20in/50cm|');
  assert.equal(inspectRuleText(composedHalfFilled).ok, false);

  // 提取当前页 SKU 时大小写不敏感去重，不重复添加已有项
  const added = collectNewSkuSpecs(
    ['16in/40cm', '16IN/40CM', '20in/50cm', '20in/50cm', '22in/55cm'],
    split.skuRows,
  );
  assert.deepEqual(added, ['20in/50cm', '22in/55cm']);
});

test('extractSkuCellInfo 只提取规格文本，排除 SKU ID 和货号', () => {
  const domCell = {
    querySelectorAll(selector) {
      assert.equal(selector, 'p');
      return [
        { innerText: '16in/40cm' },
        { innerText: 'SKU ID: 541485704108' },
        { innerText: '货号:2te02261214299' },
        { innerText: '' },
      ];
    },
  };
  const info = extractSkuCellInfo(domCell);
  assert.equal(info.skuSpec, '16in/40cm');
  assert.equal(info.skuId, '541485704108');
  assert.equal(info.extCode, '2te02261214299');

  const inlineInfo = extractSkuCellInfo('20in/50cm SKU ID：514113351431 货号：2te02261214202');
  assert.equal(inlineInfo.skuSpec, '20in/50cm');
  assert.equal(inlineInfo.skuId, '514113351431');
  assert.equal(inlineInfo.extCode, '2te02261214202');

  const orderNo = extractOrderNoFromCell('HJD261222647995500');
  assert.equal(orderNo, 'HJD261222647995500');
});

test('matchPriceRule 底价边界、精确优先、最长子串优先、未命中返回 null', () => {
  const rules = textToRules([
    '40cm|12',
    '16in/40cm|15',
    '18in/45cm|18',
    'Cushion|0|14|不调整',
  ].join('\n'));

  const atFloor = matchPriceRule(rules, { skuSpec: '16in/40cm', name: 'Cushion', price: 15 });
  assert.equal(atFloor.mode, 'sku_floor');
  assert.equal(atFloor.matchedBy, 'sku_exact');
  assert.equal(atFloor.action, '调整');

  const aboveFloor = matchPriceRule(rules, { skuSpec: '16IN/40CM', name: 'Cushion', price: 18.24 });
  assert.equal(aboveFloor.action, '调整');
  assert.equal(aboveFloor.matchedBy, 'sku_exact');

  const belowFloor = matchPriceRule(rules, { skuSpec: '16in/40cm', name: 'Cushion', price: 14.99 });
  assert.equal(belowFloor.rule.sku, '16in/40cm');
  assert.equal(belowFloor.action, '不调整');

  const subMatch = matchPriceRule(rules, { skuSpec: 'White 16in/40cm', name: 'Cushion', price: 14.5 });
  assert.equal(subMatch.matchedBy, 'sku_includes');
  assert.equal(subMatch.rule.sku, '16in/40cm');
  assert.equal(subMatch.action, '不调整');

  const legacyFallback = matchPriceRule(rules, { skuSpec: '24in/60cm', name: 'Shaped Cushion', price: 13.5 });
  assert.equal(legacyFallback.mode, 'legacy_kw');
  assert.equal(legacyFallback.action, '不调整');

  const unmatched = matchPriceRule(rules, { skuSpec: '24in/60cm', name: 'Unlisted Item', price: 25 });
  assert.equal(unmatched, null);

  const cellInfo = extractSkuCellInfo('24in/60cm\nSKU ID: 16in40cm\n货号:40cm-001');
  const noIdLeak = matchPriceRule(rules, { skuSpec: cellInfo.skuSpec, name: 'Unlisted Item', price: 10 });
  assert.equal(noIdLeak, null);
});

test('resolvePriceRuleFinalAction 保留价差保护并避免浮点误判', () => {
  const protectedRes = resolvePriceRuleFinalAction('调整', 21.30, 20.29, true, 1);
  assert.equal(protectedRes.finalAction, '不调整');
  assert.equal(protectedRes.protectedByDiff, true);

  const exactLimit = resolvePriceRuleFinalAction('调整', 19.30, 18.20, true, 1.1);
  assert.equal(exactLimit.finalAction, '调整');
  assert.equal(exactLimit.protectedByDiff, false);

  const disabledProtect = resolvePriceRuleFinalAction('调整', 30, 20, false, 1);
  assert.equal(disabledProtect.finalAction, '调整');
  assert.equal(disabledProtect.protectedByDiff, false);
});

test('matchModalRuleForRow 按单号/SKU ID 优先匹配，无 ID 时回退顺序', () => {
  const selected = [
    { orderNo: 'HJD000001', skuId: '111111', action: '调整' },
    { orderNo: 'HJD000002', skuId: '222222', action: '不调整' },
    { orderNo: '', skuId: '', action: '调整' },
  ];
  const used = new Set();

  const m1 = matchModalRuleForRow({ orderNo: 'HJD000002', skuId: '', rowText: '' }, selected, used, 0);
  assert.equal(m1.index, 1);
  assert.equal(m1.matchedBy, 'orderNo');
  used.add(m1.index);

  const m2 = matchModalRuleForRow({ orderNo: '', skuId: '111111', rowText: '' }, selected, used, 1);
  assert.equal(m2.index, 0);
  assert.equal(m2.matchedBy, 'skuId');
  used.add(m2.index);

  const m3 = matchModalRuleForRow({ orderNo: '', skuId: '', rowText: 'other text' }, selected, used, 2);
  assert.equal(m3.index, 2);
  assert.equal(m3.matchedBy, 'index');
  used.add(m3.index);

  const m4 = matchModalRuleForRow({ orderNo: 'HJD000001', skuId: '111111', rowText: '' }, selected, used, 0);
  assert.equal(m4.matched, null);
});

test('独立 V2 键隔离旧版 v1.9.28 覆写且优先读取 SKU 底价规则', () => {
  const legacyText = [
    'Cushion|14.1|99|调整',
    'Cushion|0|14|不调整',
  ].join('\n');
  const v2SkuText = [
    '16in/40cm|15',
    '18in/45cm|18',
    '20in/50cm|20',
    '22in/55cm|22',
  ].join('\n');

  assert.equal(isLegacyCompatibleRuleText(legacyText), true);
  assert.equal(isLegacyCompatibleRuleText(v2SkuText), false);
  assert.equal(isLegacyCompatibleRuleText('# 注释\nCushion|0|14|不调整'), false);
  assert.equal(isLegacyCompatibleRuleText('Cushion｜0｜14｜不调整'), false);
  assert.equal(isLegacyCompatibleRuleText(''), false);

  // 保存 SKU 新规则时，CONFIG_KEY 保留旧版可解析的 4 段规则，防止后台未刷新 v1.9.28 标签页触发 repaired 覆写
  const legacySafe = buildLegacySafeConfigRecord(
    { ruleText: v2SkuText, lastValidRuleText: v2SkuText, protectDiff: true },
    { ruleText: legacyText, lastValidRuleText: legacyText },
  );
  assert.equal(legacySafe.ruleText, legacyText);
  assert.equal(legacySafe.lastValidRuleText, legacyText);
  assert.equal(legacySafe.protectDiff, true);

  // 若用户保存的本身是旧版 4 段规则，直接写入 CONFIG_KEY
  const pureLegacySaved = buildLegacySafeConfigRecord(
    { ruleText: legacyText, lastValidRuleText: legacyText },
    { ruleText: '帽|0|10|不调整' },
  );
  assert.equal(pureLegacySaved.ruleText, legacyText);

  // 读取时优先使用 V2 键中的 SKU 规则，即使 CONFIG_KEY 被旧版保留/写回旧规则也不丢
  assert.equal(
    resolveStoredRuleText(
      { ruleText: legacyText, lastValidRuleText: legacyText },
      { ruleText: v2SkuText, lastValidRuleText: v2SkuText },
      '',
    ),
    v2SkuText,
  );

  // 首次升级尚无 V2 键时，平滑兼容旧版 CONFIG_KEY 规则
  assert.equal(
    resolveStoredRuleText(
      { ruleText: legacyText, lastValidRuleText: legacyText },
      null,
      '',
    ),
    legacyText,
  );

  // V2 键与 CONFIG_KEY 都为空时回退 jobRuleText，再回退默认规则
  assert.equal(
    resolveStoredRuleText(null, null, '16in/40cm|15'),
    '16in/40cm|15',
  );
  assert.equal(
    resolveStoredRuleText(null, { ruleText: 'invalid|' }, ''),
    rulesToText(DEFAULT_RULES),
  );
});
