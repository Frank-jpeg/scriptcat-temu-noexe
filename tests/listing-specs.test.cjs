// 读取安装产物的模板转换模块，完全离线，不连接真实店铺。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const script = fs.readFileSync(path.join(__dirname, '..', '商品上架全托版自改版.user.js'), 'utf8');
const start = script.indexOf('const ID_FIELDS =');
const end = script.indexOf('// ===== 表格读取', start);
assert.ok(start > 0 && end > start);
const ctx = vm.createContext({});
vm.runInContext(script.slice(start, end), ctx);
const mainSpecs = [{ parentSpecId: 0, parentSpecName: '', specId: 0, specName: '', unitSpecName: null }];
const skuSpecs = [{ parentSpecId: 3001, parentSpecName: '尺码', specId: 31973125, specName: '16in/40cm', unitSpecName: null }];
const secondSkuSpecs = [{ parentSpecId: 3001, parentSpecName: '尺码', specId: 31973126, specName: '20in/50cm', unitSpecName: null }];
const queryFixture = () => ({ categories: { cat1: { catId: 1001 } }, mainParentSpecIds: [], productSkcList: [{ productSkcSpecList: structuredClone(mainSpecs), productSkuList: [{ supplierPrice: 1785, productSkuSpecList: structuredClone(skuSpecs) }, { supplierPrice: 2500, productSkuSpecList: structuredClone(secondSkuSpecs) }] }] });
const legacyFixture = () => ({ cat1Id: 1001, productSkcReqs: [{ productSkcSpecList: structuredClone(mainSpecs), productSkuReqs: [{ productSkuSpecList: structuredClone(skuSpecs), supplierPrice: 1785 }, { productSkuSpecList: structuredClone(secondSkuSpecs), supplierPrice: 2500 }] }] });
const plain = value => JSON.parse(JSON.stringify(value));
test('真实查询字段转成官方提交模型的主销售规格和 SKU 规格字段', () => {
 const q=queryFixture(), before=JSON.stringify(q), skc=ctx.buildTemplateModel(q).model.productSkcReqs[0];
 assert.deepEqual(plain(skc.mainProductSkuSpecReqs),mainSpecs); assert.equal('productSkcSpecList' in skc,false); assert.equal(skc.mainProductSkuSpecReqs[0].specId,0);
 assert.deepEqual(plain(skc.productSkuReqs[0].productSkuSpecReqs),skuSpecs); assert.deepEqual(plain(skc.productSkuReqs[1].productSkuSpecReqs),secondSkuSpecs); assert.equal('productSkuSpecList' in skc.productSkuReqs[0],false); assert.equal(JSON.stringify(q),before);
});
test('旧模板提交副本迁移主规格和每个 SKU，原模板保持不变', () => {
 const model=legacyFixture(), before=JSON.stringify(model), skc=ctx.buildListingSubmitModel(model).productSkcReqs[0];
 assert.deepEqual(plain(skc.mainProductSkuSpecReqs),mainSpecs); assert.equal('productSkcSpecList' in skc,false); assert.deepEqual(plain(skc.productSkuReqs[0].productSkuSpecReqs),skuSpecs); assert.deepEqual(plain(skc.productSkuReqs[1].productSkuSpecReqs),secondSkuSpecs); assert.equal('productSkuSpecList' in skc.productSkuReqs[0],false); assert.equal(skc.productSkuReqs[0].supplierPrice,1785); assert.equal(JSON.stringify(model),before);
});
test('正确的提交字段优先，不被旧查询字段覆盖', () => {
 const model=legacyFixture(); model.productSkcReqs[0].mainProductSkuSpecReqs=structuredClone(mainSpecs); model.productSkcReqs[0].productSkuReqs[0].productSkuSpecReqs=structuredClone(skuSpecs); model.productSkcReqs[0].productSkuReqs[0].productSkuSpecList=[{specId:999,specName:'旧值'}];
 const body=ctx.buildListingSubmitModel(model); assert.deepEqual(plain(body.productSkcReqs[0].mainProductSkuSpecReqs),mainSpecs); assert.deepEqual(plain(body.productSkcReqs[0].productSkuReqs[0].productSkuSpecReqs),skuSpecs);
});
test('主销售规格缺失或格式错误时提前拒绝', () => { for(const v of [undefined,null,[],'invalid']) {const model=legacyFixture();model.productSkcReqs[0].mainProductSkuSpecReqs=v;delete model.productSkcReqs[0].productSkcSpecList;assert.throws(()=>ctx.buildListingSubmitModel(model),/主销售规格/);} });
test('SKU 规格缺失或格式错误时提前拒绝', () => { for(const sku of [{},{productSkuSpecList:[]},{productSkuSpecReqs:[]},{productSkuSpecList:'invalid'}]) assert.throws(()=>ctx.buildListingSubmitModel({cat1Id:1001,productSkcReqs:[{mainProductSkuSpecReqs:mainSpecs,productSkuReqs:[sku]}]}),/第 1 个规格/); });
test('没有主规格的单 SKU 产品能使用零 ID 默认值与有效尺码提交', () => {const query=queryFixture();query.productSkcList[0].productSkuList.length=1;const body=ctx.buildListingSubmitModel(ctx.buildTemplateModel(query).model);assert.deepEqual(plain(body.productSkcReqs[0].mainProductSkuSpecReqs),mainSpecs);assert.deepEqual(plain(body.productSkcReqs[0].productSkuReqs[0].productSkuSpecReqs),skuSpecs);});
