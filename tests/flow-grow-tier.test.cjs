const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('temu-longterm-price-threshold.user.js', 'utf8');
const match = source.match(/function selectEligibleTier\(tiers, floorFen\) \{[\s\S]*?\n  \}/);
assert.ok(match, '增长档位选择函数存在');
const selectEligibleTier = vm.runInNewContext(`(${match[0]})`);

test('从所有达标档位中选择最高价', () => {
  const tiers = [
    { index: 2, suggestSupplyPrice: 1600 },
    { index: 0, suggestSupplyPrice: 1700 },
    { index: 1, suggestSupplyPrice: 1650 },
  ];

  assert.equal(selectEligibleTier(tiers, 1600).index, 0);
});

test('日常价高一分且活动价刚好等于最低价时接受边界', () => {
  const tiers = [
    { index: 0, suggestSupplyPrice: 1599 },
    { index: 1, suggestSupplyPrice: 1601 },
  ];

  assert.equal(selectEligibleTier(tiers, 1600).index, 1);
});

test('最高价档活动价低于最低价且没有更高候选时跳过', () => {
  assert.equal(selectEligibleTier([{ suggestSupplyPrice: 1600 }], 1600), null);
});

test('最低价设为零时，按价格排序选择最高档', () => {
  const tiers = [
    { index: 0, suggestSupplyPrice: 1600 },
    { index: 1, suggestSupplyPrice: 1900 },
  ];

  assert.equal(selectEligibleTier(tiers, 0).index, 1);
});
