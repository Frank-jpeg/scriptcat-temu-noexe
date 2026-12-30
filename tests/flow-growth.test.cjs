const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const api=require('../批量报名流量增长.user.js');
const {parseRulesText,matchSkuFloorRule,judgeSku,emptyLedger,normalizeLedger,dayKey,defaultSelection,uniqueSelection,reserveAttempt,quotaReason,serverDayMap,productInfo,rowKey}=api;
const rules=[{scope:'',sku:'16in/40cm',floorPrice:15},{scope:'',sku:'18in/45cm',floorPrice:17}];
const sku=(id=11,price=1611,spec='16in/40cm')=>({productSkcOrSkuId:id,specList:[spec],currencySupplyPrice:1696,currencyType:'CNY',suggestPricePartList:[{index:1,suggestSupplyPrice:price,upNum:0,upRate:null},{index:2,suggestSupplyPrice:price-100}]});
const product=(id=1,isApparel=false)=>({productId:id,productName:'测试抱枕',isApparel,skcOrSkus:[sku(id*10+1),sku(id*10+2)]});
const row=(id=1,skuId=11)=>judgeSku(product(id),sku(skuId),rules);
const now=Date.parse('2026-12-30T08:00:00Z');
test('版本、同源 XHR 与更新地址一致',()=>{
 const source=fs.readFileSync(require.resolve('../批量报名流量增长.user.js'),'utf8');
 assert.equal(api.SCRIPT_VERSION,'4.0.0');assert.match(source,/@version\s+4\.0\.0/);
 assert.doesNotMatch(source,/\bfetch\s*\(|isApparel:\s*false|cfg\.(floor|highFloor|highFrom)/);
 assert.match(source,/new XMLHttpRequest/);assert.match(source,/v\$\{SCRIPT_VERSION\}/);
});
test('规则文本支持规格、商品限定与重复校验',()=>{
 const parsed=parseRulesText('16in/40cm|15\n1|18in/45cm|17');assert.equal(parsed.errors.length,0);assert.equal(parsed.rules.length,2);
 assert.equal(parseRulesText('16in|15\n16IN|16').errors.length,1);
 for(const line of ['16in|','16in|0','16in|abc','16in|15.123']) assert.ok(parseRulesText(line).errors.length);
});
test('规格匹配不会把 SKU ID、货号当作规格；特定商品优先',()=>{
 const p=product(),s=sku();s.productSkcOrSkuCode='16in/40cm';s.specList=['18in/45cm'];
 assert.equal(matchSkuFloorRule(p,s,[rules[0]]),null);
 const hit=matchSkuFloorRule(p,sku(),[rules[0],{scope:'1',sku:'16in/40cm',floorPrice:16}]);assert.equal(hit.floor,1600);
 assert.equal(matchSkuFloorRule(product(123),sku(),[{scope:'12',sku:'16in',floorPrice:15}]),null);
});
test('逐 SKU 判断：降价后和活动价都严格高于底价，等于也跳过',()=>{
 for(const target of [1500,1501]) assert.equal(judgeSku(product(),sku(11,target),rules).status,'floor');
 const checked=judgeSku(product(),sku(11,1502),rules);assert.equal(checked.status,'ok');assert.equal(checked.actFen,1501);
 assert.equal(judgeSku(product(),sku(11,1502,'其他规格'),rules).status,'unmatched');
});
test('目标价同当前价仍按底价通过；选择原降幅最小档位，不改报价',()=>{
 const s=sku(11,1696);const checked=judgeSku(product(),s,rules);assert.equal(checked.status,'ok');
 assert.equal(productInfo(checked).adjustSupplyPrice,1696);assert.equal(productInfo(checked).index,1);
 s.suggestPricePartList.reverse();assert.equal(judgeSku(product(),s,rules).afterFen,1696);
});
test('数据、币种、服饰类型和档位不完整不提交',()=>{
 for(const changes of [{currencyType:null},{currencySupplyPrice:null},{suggestPricePartList:[{index:1,suggestSupplyPrice:'x'}]},{suggestPricePartList:[{index:0,suggestSupplyPrice:1600}]}]) assert.equal(judgeSku(product(),Object.assign(sku(),changes),rules).status,'none');
 const p=product();delete p.isApparel;assert.equal(judgeSku(p,sku(),rules).status,'none');
});
test('平台已报名或待处理不重复提交',()=>{
 assert.equal(judgeSku(product(),Object.assign(sku(),{increaseFlowRecordId:99}),rules).status,'done');
 assert.equal(judgeSku(product(),Object.assign(sku(),{hasPreSubmit:true}),rules).status,'done');
 assert.equal(judgeSku(product(),Object.assign(sku(),{asyncSubmitIsPending:true}),rules).status,'pending');
});
test('非服饰同 SPU 默认只选第一个达标 SKU；低价首 SKU 不挡后续达标 SKU',()=>{
 const rows=[row(1,11),row(1,12),row(2,21)];defaultSelection(rows,emptyLedger(),0,dayKey(now));
 assert.deepEqual(rows.map(r=>r.picked),[true,false,true]);assert.match(rows[1].reason,/同 SPU/);
 rows[0]=judgeSku(product(),sku(11,1500),rules);defaultSelection(rows,emptyLedger(),0,dayKey(now));assert.equal(rows[1].picked,true);
 assert.equal(uniqueSelection([row(1,11),row(1,12)]).length,1);
});
test('服饰保留 SKC 单元与 isApparel，不套非服饰单 SKU 限制',()=>{
 const p=product(1,true),rows=p.skcOrSkus.map(s=>judgeSku(p,s,rules));defaultSelection(rows,emptyLedger());
 assert.ok(rows.every(r=>r.picked));assert.equal(uniqueSelection(rows).length,2);assert.equal(productInfo(rows[0]).isApparel,true);
});
test('写前绑定今日 SKU、次数加一，其他 SKU 禁止，原账本不变',()=>{
 const old=emptyLedger(),r=row(),next=reserveAttempt(old,r,now);assert.deepEqual(old,emptyLedger());
 assert.equal(next.days[dayKey(now)].products['1'],'11');assert.equal(next.days[dayKey(now)].counts['1:11'],1);
 assert.equal(next.entries['1:11'].status,'pending');assert.equal(next.entries['1:11'].payload.adjustSupplyPrice,1611);
 assert.match(quotaReason(row(1,12),next,dayKey(now)),/待核对/);
 next.entries['1:11'].status='failed';assert.match(quotaReason(row(1,12),next,dayKey(now)),/今日已操作/);
});
test('每 SKU 最多三次已知请求，第四次禁止，次日恢复；不自动连报',()=>{
 let ledger=emptyLedger();const r=row();
 for(let i=0;i<3;i++) {ledger=reserveAttempt(ledger,r,now+i);ledger.entries[rowKey(r)].status='failed';}
 assert.equal(ledger.days[dayKey(now)].counts[rowKey(r)],3);
 assert.equal(ledger.entries[rowKey(r)].history.length,2);
 assert.ok(ledger.entries[rowKey(r)].history.every(e=>e.status==='failed'));
 assert.throws(()=>reserveAttempt(ledger,r,now+4),/3 次/);
 const next=reserveAttempt(ledger,row(1,12),now+86400000);assert.equal(next.days[dayKey(now+86400000)].products['1'],'12');
});
test('待核对即使跨天仍不重发；同目标成功保留',()=>{
 const r=row(),ledger=reserveAttempt(emptyLedger(),r,now);
 assert.throws(()=>reserveAttempt(ledger,r,now+86400000),/待核对/);
 ledger.entries[rowKey(r)].status='submitted';assert.match(quotaReason(r,ledger,dayKey(now)),/成功回执/);
});
test('后台同 SPU 今日已操作其他 SKU 禁止；昨日记录不占今日绑定',()=>{
 const first=row(),second=row(1,12);Object.assign(first._s,{increaseFlowRecordId:99,increaseFlowRecordCreatedAt:now});
 let server=serverDayMap([first,second],dayKey(now));assert.match(quotaReason(second,emptyLedger(),dayKey(now),server),/后台今日/);
 first._s.increaseFlowRecordCreatedAt=now-86400000;server=serverDayMap([first,second],dayKey(now));assert.equal(quotaReason(second,emptyLedger(),dayKey(now),server),'');
 first._s.increaseFlowRecordCreatedAt=null;assert.match(quotaReason(second,emptyLedger(),dayKey(now),serverDayMap([first],dayKey(now))),/日期不明/);
});
test('北京时间零点跨天，不依赖电脑时区',()=>{
 assert.equal(dayKey(Date.parse('2026-12-30T15:59:59Z')),'2026-12-30');assert.equal(dayKey(Date.parse('2026-12-30T16:00:00Z')),'2026-12-31');
});
test('损坏回执不能被当成空额度；正常账本可读',()=>{
 assert.deepEqual(normalizeLedger(emptyLedger()),emptyLedger());
 for(const value of [null,{},[],{days:{'2026-12-30':{products:{},counts:{'1:11':-1}}},entries:{}},{days:{},entries:{'1:11':{pid:1,skuId:11,status:'unknown'}}}]) assert.throws(()=>normalizeLedger(value));
});
