// 无登录浏览器，拦截全部请求；不能向真实 TEMU 店铺提交。
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const core=require('../批量报名流量增长.user.js');
const source=fs.readFileSync(path.join(__dirname,'../批量报名流量增长.user.js'),'utf8');
const CONFIG=core.CFG_KEY+':321',BOOK=CONFIG+':receipts';
const rules=[{scope:'',sku:'16in/40cm',floorPrice:15},{scope:'',sku:'18in/45cm',floorPrice:17}];
const sku=(id,spec='16in/40cm',target=1611)=>({productSkcOrSkuId:id,specList:[spec],currencySupplyPrice:target+100,currencyType:'CNY',suggestPricePartList:[{index:1,suggestSupplyPrice:target,upNum:0,upRate:null}]});
const fixture=id=>({productId:id,productName:'测试抱枕 '+id,isApparel:false,skcOrSkus:[sku(id*10+1),sku(id*10+2,'18in/45cm',1779)]});
async function scenario(browser,mode) {
 const context=await browser.newContext({viewport:{width:1280,height:768},serviceWorkers:'block'});
 const page=await context.newPage();page.setDefaultTimeout(6000);
 const errors=[],writes=[];let inflight=0,maxInflight=0,held=false,release;
 const gate=new Promise(resolve=>{release=resolve;});
 let products=[1,2,3].map(fixture),readCount=0;
 if(mode==='apparel') products.forEach(p=>p.isApparel=true);
 if(mode==='threshold') products[0].skcOrSkus[0].suggestPricePartList[0].suggestSupplyPrice=1501;
 if(mode==='scroll') products=Array.from({length:90},(_,i)=>fixture(i+1));
 if(mode==='serverDay') Object.assign(products[0].skcOrSkus[0],{increaseFlowRecordId:999,increaseFlowRecordCreatedAt:Date.now()});
 if(mode==='samePrice') products.forEach(p=>p.skcOrSkus.forEach(s=>s.currencySupplyPrice=s.suggestPricePartList[0].suggestSupplyPrice));
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await context.addInitScript(({CONFIG,BOOK,rules,mode,day})=>{
  if(!localStorage.getItem('agentseller-mall-info-id')) localStorage.setItem('agentseller-mall-info-id','321');
  if(!localStorage.getItem(CONFIG)) localStorage.setItem(CONFIG,JSON.stringify({rules:['extract','import'].includes(mode)?[]:rules,maxSku:0,batch:1,delay:300}));
  if(mode==='quota'&&!localStorage.getItem(BOOK)) localStorage.setItem(BOOK,JSON.stringify({days:{[day]:{products:{1:'11'},counts:{'1:11':3}}},entries:{}}));
  window.fetch=()=>{throw new TypeError('Illegal invocation');};
  const nativeTimer=window.setTimeout.bind(window);window.setTimeout=(fn,ms,...args)=>nativeTimer(fn,ms===15000||ms===12000?5:ms,...args);
 },{CONFIG,BOOK,rules,mode,day:core.dayKey()});
 await context.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(request.isNavigationRequest()) return route.fulfill({contentType:'text/html',body:'<!doctype html><html><meta charset="utf-8"><body>离线回归</body></html>'});
  assert.equal(request.headers().mallid,'321','错误店铺请求');
  const body=request.postDataJSON();
  if(url.pathname.endsWith('/count')) return route.fulfill({json:{success:true,result:{total:products.length,nonReviewedNum:products.length,foreverNum:0}}});
  if(url.pathname.endsWith('/pageQuery')&&url.pathname.includes('/increase/flow/')) {
   readCount++;
   if(mode==='changed'&&body.productIdList&&!writes.length) products[0].skcOrSkus[0].suggestPricePartList[0].suggestSupplyPrice=1490;
   const selected=body.productIdList?products.filter(p=>body.productIdList.includes(p.productId)):products;
   const start=(body.pageInfo.pageNo-1)*body.pageInfo.pageSize;
   return route.fulfill({json:{success:true,result:{total:selected.length,products:selected.slice(start,start+body.pageInfo.pageSize)}}});
  }
  if(url.pathname==='/visage-agent-seller/product/skc/pageQuery') return route.fulfill({json:{success:true,result:{pageItems:body.productIds.map(id=>({productId:id,leafCat:{catName:id===2?'抱枕套':'坐垫、靠垫'},categories:{cat1:{catName:'家居'}}}))}}});
  if(url.pathname.endsWith('/commit')) {
   writes.push(body);inflight++;maxInflight=Math.max(maxInflight,inflight);
   const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),BOOK);
   const seen=new Set();
   for(const row of body.productInfoList) {
    const id=row.productId+':'+row.productSkcOrSkuId;
    assert.equal(saved.entries[id].status,'pending','请求前必须保存意图');
    assert.equal(row.currencyType,'CNY');assert.equal(row.acceptAdjustActPrice,true);
    assert.deepEqual(saved.entries[id].payload,row);
    if(!row.isApparel) {assert.ok(!seen.has(row.productId));seen.add(row.productId);assert.equal(saved.days[core.dayKey()].products[row.productId],String(row.productSkcOrSkuId));assert.ok(saved.days[core.dayKey()].counts[id]<=3);}
   }
   if(mode==='stop'&&writes.length===1) {held=true;await gate;}
   inflight--;
   if(['lost','samePrice'].includes(mode)) return route.abort();
   if(mode==='missingReceipt') return route.fulfill({json:{success:true,result:{productInfoList:[]}}});
   if(mode!=='failed') for(const row of body.productInfoList) {const p=products.find(p=>p.productId===row.productId),s=p.skcOrSkus.find(s=>s.productSkcOrSkuId===row.productSkcOrSkuId);s.increaseFlowRecordId=900000+row.productSkcOrSkuId;s.currencySupplyPrice=row.adjustSupplyPrice;}
   return route.fulfill({json:{success:true,result:{productInfoList:body.productInfoList.map(r=>({productId:r.productId,productSkcOrSkuId:r.productSkcOrSkuId,isSuccess:mode!=='failed',errMessage:mode==='failed'?'模拟明确拒绝':null}))}}});
  }
  errors.push('unexpected request '+url.pathname);return route.abort();
 });
 const el=id=>page.locator('#tfg-'+id);
 const checked=()=>el('list').locator('input[data-chk]:checked').count();
 const scan=async()=>{await el('main').click();await el('ftxt').filter({hasText:'扫描完成'}).waitFor();};
 const submit=async()=>{await el('main').click();await el('cf').filter({has:el('cfyes')}).waitFor();await el('cfyes').click();};
 const finished=()=>el('ftxt').filter({hasText:'本轮结束'}).waitFor();
 try {
  await page.goto('https://agentseller.temu.com/main/flow-grow');await page.addScriptTag({content:source});await el('main').waitFor();
  assert.match(await page.locator('.tfg-h1').innerText(),/4\.0\.0/);
  await scan();assert.equal(writes.length,0,'扫描不得提交');
  if(['extract','import'].includes(mode)) {
   assert.equal(await checked(),0);await el('rule-toggle').click();
   if(mode==='extract') {await el('rule-extract').click();const rows=el('rule-rows').locator('tr');assert.equal(await rows.count(),3);await rows.nth(1).locator('[data-rule=floor]').fill('15');await rows.nth(2).locator('[data-rule=floor]').fill('17');}
   else {await page.locator('#tfg-rules details').first().locator('summary').click();await el('rule-text').fill('16in/40cm|15\n18in/45cm|17');await el('rule-import').click();}
   await el('rule-save').click();await el('rule-message').filter({hasText:'已保存本店 2 条规则'}).waitFor();
   assert.equal((await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),CONFIG)).rules.length,2);
   assert.equal(await checked(),3);assert.equal(writes.length,0);return console.log(mode+' PASS');
  }
  if(mode==='scroll') {await el('list').evaluate(node=>node.scrollTop=2400);await page.waitForTimeout(50);const top=await el('list').evaluate(node=>node.scrollTop);await el('list').locator('input[data-chk]').nth(6).click();assert.equal(await el('list').evaluate(node=>node.scrollTop),top);assert.equal(writes.length,0);return console.log(mode+' PASS');}
  if(mode==='shop') {await page.evaluate(()=>localStorage.setItem('agentseller-mall-info-id','999'));await el('main').click();await el('ftxt').filter({hasText:'店铺已切换'}).waitFor();assert.equal(writes.length,0);return console.log(mode+' PASS');}
  if(mode==='manual') {await page.locator('input[data-chk="12"]').check();assert.equal(await page.locator('input[data-chk="11"]').isChecked(),false);}
  if(mode==='category') await page.locator('[data-c="抱枕套"]').click();
  if(mode==='storage') await page.evaluate(key=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key) throw new Error('模拟回执存储失败');return set.call(this,k,v);};},BOOK);
  let lockPage;
  if(mode==='lock') {lockPage=await context.newPage();await lockPage.goto('https://agentseller.temu.com/main/flow-grow');await lockPage.evaluate(name=>{navigator.locks.request(name,()=>new Promise(resolve=>{window.releaseLock=resolve;}));},core.CFG_KEY+':321');await lockPage.waitForFunction(()=>typeof window.releaseLock==='function');}
  if(mode==='cancel') {await el('main').click();await el('cfno').click();assert.equal(writes.length,0);return console.log(mode+' PASS');}
  const expected=mode==='apparel'?6:['quota','serverDay'].includes(mode)?2:mode==='category'?1:3;
  if(mode!=='category') assert.equal(await checked(),expected);
  await submit();
  if(mode==='stop') {await page.waitForFunction(()=>document.querySelector('#tfg-sub').textContent==='停止');while(!held) await page.waitForTimeout(10);await el('sub').click();release();}
  await finished();
  if(mode==='lock'||mode==='storage') {assert.equal(writes.length,0);if(lockPage) {await lockPage.evaluate(()=>window.releaseLock());await lockPage.close();}return console.log(mode+' PASS');}
  const unknown=['lost','missingReceipt','samePrice','stop'].includes(mode);
  assert.equal(writes.length,unknown?1:mode==='changed'?2:expected);assert.equal(maxInflight,1);
  const all=writes.flatMap(x=>x.productInfoList);
  if(mode==='manual') assert.ok(all.some(r=>r.productSkcOrSkuId===12)&&!all.some(r=>r.productSkcOrSkuId===11));
  if(mode==='threshold') assert.ok(all.some(r=>r.productSkcOrSkuId===12)&&!all.some(r=>r.productSkcOrSkuId===11));
  if(mode==='category') assert.ok(all.every(r=>r.productId===2));
  if(['quota','serverDay','changed'].includes(mode)) assert.ok(all.every(r=>r.productId!==1));
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),BOOK);
  assert.equal(Object.values(saved.entries).filter(e=>e.status==='pending').length,unknown?1:0);
  if(unknown) {
   const before=writes.length;await page.reload();await page.addScriptTag({content:source});await scan();assert.equal(writes.length,before);
   await el('main').click();await el('ftxt').filter({hasText:'存在待核对回执'}).waitFor();assert.equal(writes.length,before);
   assert.ok(readCount>1);
  } else if(mode!=='failed') assert.equal(Object.values(saved.entries).filter(e=>e.status==='submitted').length,writes.length);
  assert.deepEqual(errors,[]);console.log(mode+' PASS');
 } finally {release();await context.close();}
}
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined)});try {for(const mode of process.argv.length>2?process.argv.slice(2):['default','manual','threshold','extract','import','category','apparel','lost','missingReceipt','samePrice','failed','changed','quota','serverDay','lock','shop','storage','cancel','stop','scroll']) await scenario(browser,mode);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
