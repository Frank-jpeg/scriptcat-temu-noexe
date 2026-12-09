// 从实际安装产物读取图片调度器，所有回执和时间差均由本地测试控制。
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const src=readFileSync(join(__dirname,'..','商品上架全托版自改版.user.js'),'utf8');
const a=src.indexOf('async function collectListingImages('), b=src.indexOf('async function mainFun(',a);assert.ok(a>0&&b>a);
const run=vm.runInNewContext(src.slice(a,b)+';collectListingImages',{URL});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const receipt=seq=>({seq,md5:'hash'+seq,url:'https://offline.invalid/'+seq});
test('并发上限为六；跳号、乱序和慢账本写入不会错图或漏回执',async()=>{
 let active=0,peak=0,writes=0;const seen=[],snapshots=[];
 const seqs=[1,3,6,8,9,10,11,15];
 const map=await run(seqs,async n=>{seen.push(n);peak=Math.max(peak,++active);await sleep(n===1?30:1);active--;return receipt(n);},async list=>{assert.equal(++writes,1);await sleep(2);snapshots.push([...list].map(r=>r.seq));writes--;},()=>false);
 assert.deepEqual(seen,seqs);assert.equal(peak,6);assert.deepEqual(snapshots.at(-1),seqs);assert.deepEqual([6,1,3].map(n=>map.get(n).url),[6,1,3].map(n=>receipt(n).url));
});
test('单图回执缺失时拒绝整款，等在途任务收尾后才返回，也不再发起后续图片',async()=>{
 const seen=[];let drained=false;
 await assert.rejects(run([1,2,3,4,5,6,7,8],async n=>{seen.push(n);if(n===1){await sleep(8);drained=true;return receipt(n);}if(n===2)return {...receipt(n),url:''};await sleep(5);return receipt(n);},async()=>{},()=>false),/第 2 张图/);
 assert.equal(drained,true);assert.deepEqual(seen,[1,2,3,4,5,6]);
});
test('点击停止或账本落盘失败均不能交出可提交的图片集合',async()=>{
 let stop=false;const seen=[];const result=await run([1,2,5],async n=>{seen.push(n);await sleep(1);stop=true;return receipt(n);},async()=>{},()=>stop);
 assert.equal(result,null);assert.deepEqual(seen,[1,2,5]);await assert.rejects(run([3,5],async n=>receipt(n),async()=>{throw Error('落盘失败')},()=>false),/落盘失败/);
});

const verify=vm.runInNewContext(src.slice(a,b)+';verifyListingImages',{URL});
test('提交前检查图片用途、顺序和包装图，不接受另款 URL、临时地址或漏图',()=>{
 const receipts=new Map([1,2,3].map(n=>[n,receipt(n)])), u=n=>receipt(n).url;
 const template={productOuterPackageImageReqs:[{imageUrl:u(9)}]}, rules={carousel:[2,1],detail:[3],material:1,sku:[2,3]};
 const good={carouselImageUrls:[u(2),u(1)],materialImgUrl:u(1),goodsLayerDecorationReqs:[{contentList:[{imgUrl:u(3)}]}],productSkcReqs:[{previewImgUrls:[u(2),u(1)],productSkuReqs:[{thumbUrl:u(2)},{thumbUrl:u(3)}]}],...structuredClone(template)};
 verify(good,receipts,rules,template);
 for(const change of [b=>b.carouselImageUrls.reverse(),b=>b.goodsLayerDecorationReqs=[],b=>b.materialImgUrl='blob:test',b=>b.productSkcReqs[0].previewImgUrls.pop(),b=>b.productSkcReqs[0].productSkuReqs[1].thumbUrl=u(8),b=>b.productOuterPackageImageReqs=[]]){
   const corrupt=structuredClone(good);change(corrupt);assert.throws(()=>verify(corrupt,receipts,rules,template),/核验失败/);
 }
 const bad=structuredClone(good), url='https://offline.invalid/product-material-private-tag/abc';bad.goodsLayerDecorationReqs[0].contentList[0].imgUrl=url;bad.productSkcReqs[0].productSkuReqs[1].thumbUrl=url;assert.throws(()=>verify(bad,new Map([...receipts,[3,{...receipt(3),url}]]),rules,template),/详情图/);
});
test('结果 CSV 导出全批、保留待核对状态和缺失 ID，正确转义用户字段',()=>{
 const x=src.indexOf('function listingResultsCsv('), y=src.indexOf('function batchKeyOf(',x);
 const r=src.indexOf('const ROW_STATE ='), t=src.indexOf('function decideRun(',r);
 const csv=vm.runInNewContext(src.slice(r,t)+src.slice(x,y)+';listingResultsCsv')([{huohao:'old',huohaoNew:'new',state:'submitting',action:'submit',draftId:'123'},{huohao:'=1+2',state:'failed',reason:'缺图,"03"'}]);
 assert.match(csv,/"正式上架","待核对","123",""/);assert.match(csv,/'=1\+2/);assert.match(csv,/"缺图,""03"""/);assert.equal(csv.split('\r\n').length,3);
});

test('同批再点存草稿：本次跳过，历史仍是成功，跳过时间不是上架时间',()=>{
 const x=src.indexOf('function listingResultsCsv('), y=src.indexOf('function batchKeyOf(',x),r=src.indexOf('const ROW_STATE ='),t=src.indexOf('function decideRun(',r);
 const emit=vm.runInNewContext(src.slice(r,t)+src.slice(x,y)+';listingResultsCsv');
 const prev=Date.UTC(2026,11,8,2),now=prev+3600000;
 const row={huohao:'A',action:'save',state:'done',reason:'草稿已保存',updatedAt:prev,draftId:'12'};
 const csv=emit([row],new Map([['A',{action:'save',status:'跳过',reason:'此前已完成',at:now}]]));
 assert.match(csv,/"跳过","此前已完成","2026-12-08 11:00:00","只存草稿","成功"/);assert.match(csv,/"2026-12-08 10:00:00",""$/);
 assert.match(emit([{...row,reason:'人工确认已完成'}]),/"人工确认已完成","",""$/);
 assert.match(emit([{...row,action:'submit',reason:'上架成功',draftSavedAt:prev,publishedAt:now}]),/"2026-12-08 10:00:00","2026-12-08 11:00:00"$/);
});

const runProducts=vm.runInNewContext(src.slice(a,b)+';runListingProducts',{URL});
test('整批每款只领取一次，同时处理两款但两份写请求不重叠',async()=>{
 const items=[1,2,3,4,5,6],starts=[],writes=[];let active=0,peak=0,writing=0;
 await runProducts(items,()=>false,async(item,index,submit)=>{
    starts.push(item);peak=Math.max(peak,++active);await sleep(index%2?1:4);
    await submit(async()=>{assert.equal(++writing,1);writes.push(item);await sleep(4);writing--;});active--;
 });assert.equal(peak,2);assert.deepEqual(starts,items);assert.deepEqual(writes.sort(),items);
});
test('停止或平台限流后，在途提交收尾，等待队列和余下商品不再提交',async()=>{
 let halt=false, release;const gate=new Promise(r=>release=r),claimed=[],commits=[];
 await runProducts([1,2,3],()=>halt,async(item,index,submit)=>{
    claimed.push(item);const pending=submit(async()=>{commits.push(item);await gate;halt=true;});
    if(item===2)release();await pending;
 });assert.deepEqual(claimed,[1,2]);assert.deepEqual(commits,[1]);
});

// 商品列表的 fetch 在扩展改写后可能抛 pageItems 异常；查重须走 XHR。
test('查重即使页面 fetch 不可用，也能用当前店铺和货号查询', async () => {
 const start=src.indexOf('function queryListingCode('), end=src.indexOf('// ---- 配置',start);
 let request;
 class Xhr {
   constructor(){ this.headers={}; request=this; }
   open(method,url){ this.method=method; this.url=url; }
   setRequestHeader(k,v){ this.headers[k]=v; }
   send(body){ this.body=JSON.parse(body); this.status=200; this.response={success:true,result:{total:0,pageItems:[]}}; this.onload(); }
 }
 const query=vm.runInNewContext(src.slice(start,end)+';queryListingCode',{
   XMLHttpRequest:Xhr, mallId:'123', fetch(){ throw Error("Cannot read properties of undefined (reading 'pageItems')"); }
 });
 assert.equal((await query('样品A')).success,true);
 assert.equal(request.method,'POST'); assert.match(request.url,/\/product\/skc\/pageQuery$/);
 assert.equal(request.headers.mallid,'123'); assert.deepEqual(request.body,{page:1,pageSize:20,skuExtCodes:['样品A']});
});

test('查重区分空列表、有效商品、已删除商品和不完整的查询回执', () => {
 const exists=vm.runInNewContext(src.slice(a,b)+';listingCodeExists');
 const result=(total,pageItems)=>({success:true,result:{total,pageItems}});
 assert.equal(exists(result(0,[])),false);
 assert.equal(exists(result(2,[{removeStatus:1},{removeStatus:0}])),true);
 assert.equal(exists(result('1',[{removeStatus:'1'}])),false);
 for(const reply of [null,{success:true},result(null,[]),result(0,null),result(1,[]),result(1,[null]),result(21,Array(20).fill({removeStatus:1}))]) {
   assert.throws(()=>exists(reply));
 }
 assert.throws(()=>exists({success:false,errorMsg:'请重新登录'}),/请重新登录/);
});
