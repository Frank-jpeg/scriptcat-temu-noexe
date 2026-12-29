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
test('提交副本保留旧模板已有条码与重量，缺失字段留给原商品回查', () => {
 const model=legacyFixture(), skus=model.productSkcReqs[0].productSkuReqs;
 skus[1].productSkuWhExtAttrReq={productSkuWeightReq:{value:260000},productSkuBarCodeReqs:[{code:'original-item-only',codeType:1}]};
 const before=structuredClone(model), body=plain(ctx.buildListingSubmitModel(model));
 const attrs=body.productSkcReqs[0].productSkuReqs.map(s=>s.productSkuWhExtAttrReq);
 assert.deepEqual(attrs,[undefined,skus[1].productSkuWhExtAttrReq]);assert.deepEqual(model,before);
});
test('尺码表为空或缺失时提交两个空列表，已有的尺码表和展示顺序逐项保留', () => {
 for (const fields of [{},{sizeTemplateIds:null,showSizeTemplateIds:null},{sizeTemplateIds:[36,12],showSizeTemplateIds:[12]}]) {
   const model=Object.assign(legacyFixture(),fields), before=structuredClone(model);
   const body=plain(ctx.buildListingSubmitModel(model));
   assert.deepEqual(body.sizeTemplateIds,fields.sizeTemplateIds ?? []);
   assert.deepEqual(body.showSizeTemplateIds,fields.showSizeTemplateIds ?? []);
   assert.deepEqual(model,before);
 }
 assert.throws(()=>ctx.buildListingSubmitModel({...legacyFixture(),sizeTemplateIds:'36'}),/尺码表/);
});
test('正确的提交字段优先，不被旧查询字段覆盖', () => {
 const model=legacyFixture(); model.productSkcReqs[0].mainProductSkuSpecReqs=structuredClone(mainSpecs); model.productSkcReqs[0].productSkuReqs[0].productSkuSpecReqs=structuredClone(skuSpecs); model.productSkcReqs[0].productSkuReqs[0].productSkuSpecList=[{specId:999,specName:'旧值'}];
 const body=ctx.buildListingSubmitModel(model); assert.deepEqual(plain(body.productSkcReqs[0].mainProductSkuSpecReqs),mainSpecs); assert.deepEqual(plain(body.productSkcReqs[0].productSkuReqs[0].productSkuSpecReqs),skuSpecs);
});
test('主销售规格缺失或格式错误时提前拒绝', () => { for(const v of [undefined,null,[],'invalid']) {const model=legacyFixture();model.productSkcReqs[0].mainProductSkuSpecReqs=v;delete model.productSkcReqs[0].productSkcSpecList;assert.throws(()=>ctx.buildListingSubmitModel(model),/主销售规格/);} });
test('SKU 规格缺失或格式错误时提前拒绝', () => { for(const sku of [{},{productSkuSpecList:[]},{productSkuSpecReqs:[]},{productSkuSpecList:'invalid'}]) assert.throws(()=>ctx.buildListingSubmitModel({cat1Id:1001,productSkcReqs:[{mainProductSkuSpecReqs:mainSpecs,productSkuReqs:[sku]}]}),/第 1 个规格/); });
test('没有主规格的单 SKU 产品能使用零 ID 默认值与有效尺码提交', () => {const query=queryFixture();query.productSkcList[0].productSkuList.length=1;const body=ctx.buildListingSubmitModel(ctx.buildTemplateModel(query).model);assert.deepEqual(plain(body.productSkcReqs[0].mainProductSkuSpecReqs),mainSpecs);assert.deepEqual(plain(body.productSkcReqs[0].productSkuReqs[0].productSkuSpecReqs),skuSpecs);});

// 脱敏的靠垫字段形状；回读只含查询字段，与真实服务一样不回显发送的请求体。
test('模板原始属性、包装和每行 SKU 按平台字段提交，回读缺项不能算成功', () => {
 const q=queryFixture();
 const props=Array.from({length:19},(_,i)=>({pid:i+1,templatePid:i+2,refPid:i+3,vid:i,propValue:i<16?'示例':'涤纶',numberInputValue:i<16?'':'100.00'}));
 q.productPropertyList=props; q.productSpecPropertyVOS=[{parentSpecId:3001,specId:31973125}];
 q.productWhExtAttr={productOrigin:{countryShortName:'CN',region2Id:43000000000004},productOuterPackage:{packageShape:1,packageType:2}};
 q.outerPackageImages=[{imageUrl:'pack.png',signedImageUrl:'temporary'}]; q.carouselImageUrls=['original.png']; q.productI18nList=[{language:'en',productName:'Old name'}];
 const skus=q.productSkcList[0].productSkuList;
 skus.forEach((s,i)=>{s.productSkuWhExtAttr={productSkuVolume:{len:360+i,width:190,height:30,inputLen:36+i,inputUnit:1},productSkuWeight:{value:260000+i},productSkuNetWeight:{value:240000+i},productSkuSensitiveAttr:{isSensitive:0,sensitiveList:[]},productSkuBarCodeList:[{code:'only-original'}]};s.productSkuMultiPack={skuClassification:1,numberOfPieces:i+1,pieceUnitCode:1,numberOfPiecesNew:i+1,pieceNewUnitCode:1};});
 const body=plain(ctx.buildListingSubmitModel(ctx.buildTemplateModel(q).model));
 assert.deepEqual(body.productPropertyReqs,props); assert.deepEqual(body.productWhExtAttrReq.productOrigin,q.productWhExtAttr.productOrigin);assert.deepEqual(body.productOuterPackageReq,q.productWhExtAttr.productOuterPackage);assert.deepEqual(body.productOuterPackageImageReqs,[{imageUrl:'pack.png'}]);
 assert.deepEqual(body.productSpecPropertyReqs,q.productSpecPropertyVOS);assert.doesNotMatch(JSON.stringify(body),/original\.png|Old name|temporary/);
 body.productSkcReqs[0].productSkuReqs.forEach((s,i)=>{const w=s.productSkuWhExtAttrReq;assert.deepEqual(w.productSkuVolumeReq,skus[i].productSkuWhExtAttr.productSkuVolume);assert.equal(w.productSkuWeightReq.value,260000+i);assert.equal(w.productSkuNetWeightReq.value,240000+i);assert.equal(w.productSkuSensitiveAttrReq.isSensitive,0);assert.deepEqual(s.productSkuMultiPackReq,skus[i].productSkuMultiPack);s.supplierPrice=skus[i].supplierPrice;});
 const read=structuredClone(q);read.productPropertyList.reverse();read.productSkcList[0].productSkuList.reverse();assert.deepEqual(plain(ctx.listingDraftDifferences(body,read)),[]);
 read.productPropertyList=[];read.productWhExtAttr.productOrigin=null;read.productSkcList[0].productSkuList[0].productSkuWhExtAttr=null;
 assert.deepEqual(plain(ctx.listingDraftDifferences(body,read)),['商品属性','产地','SKU 2 条码','SKU 2 体积、重量或敏感属性']);
});

test('平台即使成功返回，回读轮播换序、详情漏图或 SKU 主图串款仍会提示待核对',()=>{
 const draft=queryFixture(),body=plain(ctx.buildListingSubmitModel(ctx.buildTemplateModel(draft).model));
 body.carouselImageUrls=['01','03'];draft.carouselImageUrls=['03','01'];
 const layer=imgUrl=>({contentList:[{imgUrl}]});body.goodsLayerDecorationReqs=['01','06'].map(layer);draft.goodsLayerDecorationVOList=[layer('01')];
 body.materialImgUrl=draft.materialImgUrl='03';body.productSkcReqs[0].productSkuReqs.forEach((sku,i)=>{const read=draft.productSkcList[0].productSkuList[i];sku.supplierPrice=read.supplierPrice;sku.thumbUrl=['03','06'][i];read.thumbUrl='03';});
 assert.deepEqual(plain(ctx.listingDraftDifferences(body,draft)),['轮播图或顺序','详情图或顺序','SKU 2 主图']);
});

test('新模板按 SKU 保留条码顺序、类型和前导零，空规格也不串用其他规格的码', async () => {
 const query = queryFixture(), skus = query.productSkcList[0].productSkuList;
 const codes = [{code:'00123',codeType:1},{code:'00009',codeType:2}];
 skus[0].productSkuWhExtAttr = {productSkuBarCodes:codes};
 const body = ctx.buildListingSubmitModel(ctx.buildTemplateModel(query).model);
 await ctx.restoreListingBarcodes(body,'123',()=>assert.fail('已保存条码的模板无需回查'));
 const attrs = body.productSkcReqs[0].productSkuReqs.map(s=>s.productSkuWhExtAttrReq);
 assert.deepEqual(plain(attrs[0].productSkuBarCodeReqs),codes);
 assert.deepEqual(plain(attrs[1].productSkuBarCodeReqs),[]);
});
test('旧模板仅补缺失条码，按规格匹配乱序原商品；歧义、查询失败时拦截', async () => {
 const old = legacyFixture(), body = () => ctx.buildListingSubmitModel(old);
 old.productSkcReqs[0].productSkuReqs[0].productSkuWhExtAttrReq={productSkuBarCodeReqs:[]};
 const query = queryFixture(), rows = query.productSkcList[0].productSkuList;
 rows.forEach((s,i)=>{s.productSkuWhExtAttr={productSkuBarCodes:[{code:'00'+i,codeType:1}]};});
 rows.reverse(); const submit = body(); let calls=0;
 await ctx.restoreListingBarcodes(submit,'123',async (url,data)=>{calls++;assert.equal(data.productId,123);return {success:true,result:query};});
 assert.equal(calls,1);
 assert.deepEqual(plain(submit.productSkcReqs[0].productSkuReqs.map(s=>s.productSkuWhExtAttrReq.productSkuBarCodeReqs)),[[],[{code:'001',codeType:1}]]);
 rows.push(rows[0]);await assert.rejects(ctx.restoreListingBarcodes(body(),'123',()=>({success:true,result:query})),/无法一一对应/);
 await assert.rejects(ctx.restoreListingBarcodes(body(),'123',()=>({success:false,errorMsg:'登录过期'})),/登录过期/);
 assert.equal(old.productSkcReqs[0].productSkuReqs[1].productSkuWhExtAttrReq,undefined);
});

// 与编辑页的组合工艺字段结构一致，所有请求均使用离线数据。
const craft = {technologyType:2,firstType:10004,twiceType:[20007,20008]};
const customized = () => ({...queryFixture(),productId:123,productWhExtAttr:{personalizationSwitch:1},
 productSaleExtAttr:{productCustomizationTechnology:{...craft,displayOnly:'discard'}}});
test('定制开关放在顶层，销售属性仅转换提交允许的工艺字段，原图和规格照旧', async()=>{
 const source=customized();const model=ctx.buildTemplateModel(source).model;
 const body=await ctx.prepareListingTemplate({model},()=>assert.fail('新模板无需补查'));
 assert.equal(body.personalizationSwitch,1);assert.deepEqual(plain(body.productSaleExtAttrReq),{customizedTechnologyReq:craft});
 assert.equal(body.productSaleExtAttr?.productCustomizationTechnology,undefined);
 assert.equal(body.productWhExtAttrReq.personalizationSwitch,undefined);
 assert.equal(body.productSkcReqs[0].productSkuReqs.length,2);
 source.productSaleExtAttr.productCustomizationTechnology.twiceType=[20008,20007];
 assert.deepEqual(plain(ctx.customizationDifferences(body,source)),[]);
 source.productSaleExtAttr.productCustomizationTechnology.twiceType=[20007];
 assert.ok(ctx.listingDraftDifferences(body,source).includes('定制工艺'));
 source.productWhExtAttr.personalizationSwitch=null;
 assert.ok(ctx.listingDraftDifferences(body,source).includes('定制商品开关'));
});
test('旧版工艺回查原商品开关，保留价格和其他设置，回查失败或原商品已改变不得降级',async()=>{
 const template={sourceProductId:'123',model:{...legacyFixture(),productSaleExtAttr:{productCustomizationTechnology:craft},productSaleExtAttrReq:{discreetShipping:false}}};
 const before=structuredClone(template);
 const body=await ctx.prepareListingTemplate(template,async(url,req)=>{assert.equal(req.productId,123);return {success:true,result:customized()}});
 assert.deepEqual(plain(body.productSaleExtAttrReq),{discreetShipping:false,customizedTechnologyReq:craft});assert.equal(body.personalizationSwitch,1);
 assert.deepEqual(template,before);
 for(const q of [{...customized(),productId:456},{...customized(),productWhExtAttr:{personalizationSwitch:0}},{...customized(),productWhExtAttr:{}},{...customized(),productSaleExtAttr:null}]){
   await assert.rejects(ctx.prepareListingTemplate(template,()=>({success:true,result:q})),/定制/);
 }
 await assert.rejects(ctx.prepareListingTemplate(template,()=>({success:false})),/无法核对/);
});
test('普通商品不会按名称推断定制，显式关闭不带旧工艺，单一工艺保留空子项',()=>{
 for(const flag of [0,null,undefined]){
   const q=queryFixture();q.productWhExtAttr={personalizationSwitch:flag};q.productName='定制抱枕';
   const body=ctx.buildListingSubmitModel(ctx.buildTemplateModel(q).model);
   assert.equal(body.personalizationSwitch,flag===0?0:undefined);assert.equal(body.productSaleExtAttrReq,undefined);
 }
 const q=customized();q.productWhExtAttr.personalizationSwitch=0;
 assert.equal(ctx.buildListingSubmitModel(ctx.buildTemplateModel(q).model).productSaleExtAttrReq,undefined);
 q.productWhExtAttr.personalizationSwitch=1;
 for(const bad of [null,{}, {...craft,twiceType:[20007]},{...craft,twiceType:[20007,20007]}]){
   q.productSaleExtAttr.productCustomizationTechnology=bad;assert.throws(()=>ctx.buildTemplateModel(q),/定制工艺/);
 }
 const single={technologyType:1,firstType:10001,twiceType:null};q.productSaleExtAttr.productCustomizationTechnology=single;
 assert.deepEqual(plain(ctx.buildTemplateModel(q).model.productSaleExtAttrReq.customizedTechnologyReq),single);
});
test('定制商品正式回读须匹配新商品，开关、工艺、商品 ID 缺失均不放行',async()=>{
 const body=ctx.buildListingSubmitModel(ctx.buildTemplateModel(customized()).model);
 await ctx.verifyPublishedCustomization(body,'123',()=>({success:true,result:customized()}));
 await assert.rejects(ctx.verifyPublishedCustomization(body,undefined,()=>assert.fail()),/商品 ID/);
 await assert.rejects(ctx.verifyPublishedCustomization(body,124,()=>({success:true,result:customized()})),/读回/);
 await assert.rejects(ctx.verifyPublishedCustomization(body,123,()=>({success:true,result:{productId:123}})),/定制商品开关、定制工艺/);
});
