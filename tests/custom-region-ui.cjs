// 无登录浏览器。所有请求拦截，禁止写真实店铺。
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const file=path.resolve(__dirname,'../temu-custom-region.user.js');
const cdn='https://img.kwcdn.com/';
const skuIds=[71,72,73];
const row=id=>({productId:id,productSkcId:800+id,productName:'定制双人抱枕 '+id,extCode:'HH-'+id,
  removeStatus:0,productPersonalization:{personalizationSwitch:1},productSemiManaged:null,
  productSkuSummaries:skuIds.map((productSkuId,i)=>({productSkuId,virtualStock:[0,5000,6000][i],productSkuSaleExtAttr:{productSkuCustomizationTmpl:null}}))});
async function scenario(browser,mode) {
 const page=await browser.newPage({serviceWorkers:'block',viewport:mode==='compact'?{width:1499,height:670}:{width:1450,height:950}});
 page.setDefaultTimeout(5500);
 let release,holdNext,releaseFirst,releaseSecond,releaseThird,paused=false,more=false,changed=false,full=false,readers=0,maxReaders=0,signatures=0;
 const firstGate=new Promise(r=>releaseFirst=r),secondGate=new Promise(r=>releaseSecond=r),thirdGate=new Promise(r=>releaseThird=r);
 const bulkMode=mode.startsWith('bulk');
 const concurrent=['concurrent','concurrentFailure','concurrentShop','textConcurrent'].includes(mode)||bulkMode;
 const started=[],finished=[],inflight=new Set();let maxInflight=0;
 const gate=new Promise(r=>release=r),nextGate=new Promise(r=>holdNext=r);
 const errors=[],writes=[],created=[],edited=[],queried=[],masks=[],assignments=new Map();
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 const image=Buffer.from(await page.evaluate(mode=>{const c=document.createElement('canvas');c.width=1200;c.height=mode==='textScale'?1200:1000;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,1200,1000);return c.toDataURL().split(',')[1];},mode),'base64');
 const squareImage=bulkMode?Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=1200;return c.toDataURL().split(',')[1];}),'base64'):image;
 await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url()),p=url.pathname;
  if(url.origin===cdn.slice(0,-1))return route.fulfill({contentType:'image/png',body:mode==='bulkDimensions'&&p==='/40-2.png'?squareImage:image,headers:{'Access-Control-Allow-Origin':'*'}});
  if(p==='/goods/list')return route.fulfill({contentType:'text/html',body:'<html><body></body></html>'});
  if(p.endsWith('store_image')){
   const data=req.postDataBuffer();masks.push(data.subarray(data.indexOf(Buffer.from([137,80,78,71])),data.lastIndexOf(Buffer.from('IEND'))+8));
   return route.fulfill({json:{url:cdn+'mask-'+masks.length+'.png'}});
  }
  const body=req.postDataJSON(),id=body?.productId;
  const ok=result=>route.fulfill({json:{success:true,result}});
  if(req.headers().mallid!=='321')errors.push('wrong shop');
  if(p.endsWith('/skc/pageQuery')) {
   let rows;
   if(body.productIds){
    if(concurrent||mode==='queueLimit'){const jobId=body.productIds[0];started.push(jobId);inflight.add(jobId);maxInflight=Math.max(maxInflight,inflight.size);}
    rows=body.productIds.map(row);if(mode==='textChangedCode')rows=rows.map(r=>({...r,extCode:'CHANGED'}));
   }
   else {
    queried.push(body.page);
    if(mode==='pages'||mode==='textPages'||mode==='stop'||mode==='limit'||bulkMode) {
     if(mode==='stop'&&body.page===2){paused=true;await gate;}
     const total=mode==='limit'?10001:bulkMode?65:53;
     const start=(body.page-1)*50+1;
     rows=Array.from({length:Math.max(0,Math.min(50,total-start+1))},(_,i)=>row(start+i));if(mode==='bulkDuplicate')rows=rows.map(r=>r.productId===65?{...r,extCode:'HH-1'}:r);
     return ok({pageItems:rows,total});
    }
    rows=(mode==='textBatchFlow'?Array.from({length:33},(_,i)=>i+1):mode==='queueLimit'?Array.from({length:11},(_,i)=>i+1):[1,2,3,4,5,6]).map(row);if(more)rows.push(row(7));
   }
   if(mode==='textDuplicate')rows=rows.map(r=>r.productId===2?{...r,extCode:'HH-1'}:r);
   return ok({pageItems:rows,total:rows.length});
  }
  if(p.endsWith('/customization/template/font/batchQuery'))return ok({list:mode==='textFontMissing'?[]:[{fontId:8873213465,fontName:'DynaPuff',fontUrl:cdn+'font.ttf'}]});
  if(p.endsWith('/customization/template/query')&&!p.endsWith('/product/customization/template/query')){
   const item=created.find(x=>100+x.productId===body.templateId);if(!item)return route.abort();
   const actual=JSON.parse(JSON.stringify(item));delete actual.productId;
   for(const region of actual.surfaces[0].regions){region.fontList=region.fontIdList.map(fontId=>({fontId,fontName:'DynaPuff'}));delete region.fontIdList;}
   if(mode==='textMismatch')actual.surfaces[0].regions[0].textColorList[0].red++;
   return ok(actual);
  }
  if(p.endsWith('/product/query')){
   readers++;maxReaders=Math.max(maxReaders,readers);
   if(mode==='readDelay'&&id===2){paused=true;await nextGate;}
   const images=[cdn+id+'-1.png',cdn+id+'-2.png'];
   if(mode==='missing'&&id===1)images.pop();
   if(mode==='changed'&&changed&&id===1)images[1]=cdn+'changed.png';
   readers--;return ok({productId:id,productWhExtAttr:{personalizationSwitch:1},carouselImageUrls:images});
  }
  if(p.endsWith('/product/customization/template/query')) {
   if(assignments.has(id)&&inflight.has(id)){inflight.delete(id);finished.push(id);}
   const skuCustomizationTmplList=skuIds.map((productSkuId,i)=>({productSkuId,productSkuSpecList:[{specName:(16+i*2)+'in'}],
    productSkuCustomizationTmpl:(mode==='bound'&&id===1&&i===0)?{templateIds:[8]}:assignments.has(id)?{templateIds:[assignments.get(id)]}:null}));
   return ok({skcCustomizationTmplList:[{skuCustomizationTmplList}]});
  }
  if(p.endsWith('get_signature')){signatures++;if(mode==='pipeline'||mode==='queueLimit'){paused=true;await gate;}return route.fulfill({json:{signature:'offline'}});}
  if(p.endsWith('store_image'))return route.fulfill({json:{url:cdn+'mask.png'}});
  if(p.endsWith('/customization/template/add')){
   created.push(body);
   if(mode==='receiptFailure')return route.fulfill({json:{success:false,errorCode:400120,errorMsg:'颜色格式校验失败（测试）'}});
   if(mode==='receiptUnknown'||mode==='receiptLegacy')return route.abort();
   if(mode==='bulkLimit'&&id===1)return route.fulfill({status:429,json:{success:false,errorMsg:'操作太频繁'}});
   if(concurrent){await (id===1?firstGate:id===2?secondGate:thirdGate);if(mode==='concurrentFailure'&&id===1){inflight.delete(id);return route.abort();}}
   if(mode==='lostAdd')return route.abort();return ok({templateId:100+id});
  }
  if(p.endsWith('/customization/template/edit')){edited.push(body);assignments.set(id,100+id);if(mode==='lostEdit'||mode==='textLostEdit'||mode==='bulkLostEdit'&&id===1){inflight.delete(id);return route.abort();}return ok({});}
  if(p.includes('/sales/stock/'))writes.push(p);
  else errors.push('unexpected '+p);
  return route.abort();
 });
 const el=id=>page.locator('#temu-custom-region #'+id);
 const card=id=>page.locator('#temu-custom-region .card[data-id="'+id+'"]');
 const action=(id,name)=>card(id).locator('[data-action="'+name+'"]');
 const ready=id=>card(id).locator('canvas').waitFor();
 const done=n=>el('stats').filter({hasText:'后台 0　进行中 0　等待 0　已核实 '+n}).waitFor();
 async function open(){const previousQueries=queried.length;await page.goto('https://agentseller.temu.com/goods/list');await page.evaluate(()=>localStorage.setItem('agentseller-mall-info-id','321'));await page.addScriptTag({path:file});await el('launch').click();assert.equal(queried.length,previousQueries);assert.equal(await page.locator('.card').count(),0);assert(await el('all').isDisabled());await el(bulkMode||['textStart','textBatchFlow'].includes(mode)?'mode-text':'mode-image').click();assert.equal(queried.length,previousQueries);if(mode!=='textBatchFlow'&&!bulkMode)await el('all').click();}
 async function draw(id,x=.1,y=.2,x2=.3,y2=.4,canvas=card(id).locator('canvas')) {
  await canvas.scrollIntoViewIfNeeded();
  const r=await canvas.boundingBox();await page.mouse.move(r.x+r.width*x,r.y+r.height*y);await page.mouse.down();await page.mouse.move(r.x+r.width*x2,r.y+r.height*y2,{steps:4});await page.mouse.up();
 }
 try {
  await open();
  if(bulkMode){
   const products=Array.from({length:65},(_,i)=>({skc:'HH-'+(i+1),type:'text',image_width:1200,image_height:1000,region:{x:100+i,y:200,width:400,height:200},font:'DynaPuff',color:i%2?'#FFFFFF':'#A62B63',alignment:'center',required:true,carousel_index:2}));
   await el('text-json').setInputFiles({name:'bulk65.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,coordinate_unit:'pixel',products}))});
   await el('status').filter({hasText:'文字批次已导入 65 款'}).waitFor();assert.equal(queried.length,0);await el('all').click();
   await el('submit-page').filter({hasText:'提交本页 '+(mode==='bulkDuplicate'?29:30)+' 款'}).waitFor();await el('submit-all').filter({hasText:'全部提交 '+(mode==='bulkDuplicate'?63:65)+' 款'}).waitFor();await page.waitForFunction(()=>!document.querySelector('#temu-custom-region').shadowRoot.querySelector('#submit-page').disabled);
   assert.equal(await page.locator('#temu-custom-region .card').count(),30);assert.deepEqual(queried,[1,2]);assert.equal(created.length,0);assert.equal(await el('text-concurrency').inputValue(),'3');
   await card(2).locator('[data-field=x]').fill('222');await card(2).locator('[data-field=x]').blur();
   if(mode==='bulkFour')await el('text-concurrency').selectOption('4');
   await el(mode==='bulkPage'?'submit-page':'submit-all').click();
   const cap=mode==='bulkFour'?4:3;
   if(mode==='bulkLimit'){
    await el('status').filter({hasText:'平台限流'}).waitFor();releaseFirst();releaseSecond();releaseThird();await page.waitForFunction(()=>!document.querySelector('#temu-custom-region').shadowRoot.querySelector('#stats').textContent.includes('进行中 1')&&document.querySelector('#temu-custom-region').shadowRoot.querySelector('#stats').textContent.includes('后台 0'));
    assert(created.every(x=>x.productId<=3));assert.equal(edited.length,0);assert(await page.evaluate(()=>!!localStorage.getItem('temu_custom_region_v1:321:1')));assert.match(await el('bulk-status').innerText(),/未执行/);
   }else {
    await el('background').filter({hasText:'SPU '+cap+' · 正在创建模板'}).waitFor();assert.equal(maxInflight,cap);assert(await el('import-text').isDisabled());assert(await el('mode-image').isDisabled());
    if(mode==='bulkStop'){await el('stop-bulk').click();}
    releaseFirst();releaseSecond();releaseThird();
    const count=mode==='bulkPage'?30:mode==='bulkStop'?cap:mode==='bulkDuplicate'?63:['bulkDimensions','bulkLostEdit'].includes(mode)?64:65;await done(count);assert.equal(created.length,mode==='bulkLostEdit'?65:count);assert.equal(edited.length,mode==='bulkLostEdit'?65:count);assert.equal(maxInflight,cap);assert.equal(new Set(created.map(x=>x.productId)).size,created.length);
    assert.equal(created.find(x=>x.productId===2).surfaces[0].regions[0].position.x,222);
    assert.equal(await page.locator('#temu-custom-region .card').count(),30);assert.match(await el('bulk-status').innerText(),new RegExp('已核实 '+count));
    if(mode==='bulkPage'){assert(created.every(x=>x.productId<=30));await el('next').click();await el('submit-page').filter({hasText:'提交本页 30 款'}).waitFor();await page.waitForFunction(()=>!document.querySelector('#temu-custom-region').shadowRoot.querySelector('#submit-all').disabled);assert.match(await el('submit-all').innerText(),/35 款/);await el('submit-all').click();await done(65);assert.equal(created.length,65);assert.equal(new Set(created.map(x=>x.productId)).size,65);}
    if(mode==='bulkStop'){assert.match(await el('bulk-status').innerText(),/未执行 62/);assert.equal(await el('import-text').isEnabled(),true);}
    if(mode==='bulkDuplicate'){assert(created.every(x=>x.productId!==1&&x.productId!==65));assert.match(await el('import-summary').innerText(),/重复 1/);}
    if(mode==='bulkDimensions'){assert(created.every(x=>x.productId!==40));assert.match(await el('bulk-status').innerText(),/异常 1/);await el('problems').locator('summary').click();assert.match(await el('log').innerText(),/SPU 40/);}
    if(mode==='bulkLostEdit'){assert(await page.evaluate(()=>!!localStorage.getItem('temu_custom_region_v1:321:1')));await action(1,'verify').click();await done(65);assert.equal(created.length,65);assert.equal(edited.length,65);}
    await page.screenshot({path:'/tmp/temu-'+mode+'-150.png'});
   }
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);console.log('通过',mode);return;
  }
  if(mode==='textBatchFlow'){
   const products=Array.from({length:30},(_,i)=>({skc:'HH-'+(i+4),type:'text',image_width:1200,image_height:1000,region:{x:100+i,y:200,width:400,height:200},font:'DynaPuff',color:i%2?'#FFFFFF':'#A62B63',alignment:'center',required:true,base_image:'reference/02_白底图.png',carousel_index:2}));
   await el('text-json').setInputFiles({name:'batch30.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,coordinate_unit:'pixel',products}))});
   await el('status').filter({hasText:'文字批次已导入 30 款'}).waitFor();assert.equal(queried.length,0);assert.equal(await page.locator('#temu-custom-region .card').count(),0);
   await el('all').click();await ready(4);await ready(5);await ready(6);await el('import-summary').filter({hasText:'已匹配 30'}).waitFor();
   assert.deepEqual(await page.locator('#temu-custom-region .card').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.id))),Array.from({length:30},(_,i)=>i+4));
   assert.equal(await card(4).locator('[data-field=x]').inputValue(),'100');assert.equal(await card(5).locator('[data-field=x]').inputValue(),'101');assert.equal(await card(4).locator('[data-field=color]').inputValue(),'#a62b63');assert.equal(await card(5).locator('[data-field=color]').inputValue(),'#ffffff');
   const retained=await card(5).boundingBox();assert.equal(created.length+edited.length+signatures,0);await action(4,'save').click();await ready(7);await done(1);
   assert.equal(await card(7).locator('[data-field=x]').inputValue(),'103');assert.equal(await card(5).locator('[data-field=x]').inputValue(),'101');const after=await card(5).boundingBox();assert(Math.abs(retained.x-after.x)<2);assert.deepEqual(created.map(x=>x.productId),[4]);assert.equal(edited.length,1);
   const downloaded=page.waitForEvent('download');await el('export-text').click();const saved=JSON.parse(fs.readFileSync(await (await downloaded).path(),'utf8'));assert.equal(saved.items.length,30);assert.equal(saved.items[0].baseImage.carouselIndex,2);assert.equal(saved.items[0].regions[0].color,'#A62B63');
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);console.log('通过',mode);return;
  }
  await page.waitForFunction(n=>document.querySelector('#temu-custom-region').shadowRoot.querySelectorAll('.card').length===n,mode==='textStart'?6:3);
  if(mode==='textStart'){
   await ready(1);await ready(2);assert.equal(await card(1).locator('[data-role=mode]').inputValue(),'text');await draw(1);assert(await action(1,'save').isEnabled());
   await el('mode-image').click();assert.match(await card(1).locator('.boxes').innerText(),/区域 0/);await draw(1);await el('mode-text').click();assert.match(await card(1).locator('.boxes').innerText(),/区域 1/);await el('mode-image').click();assert.match(await card(1).locator('.boxes').innerText(),/区域 1/);
   await action(1,'save').click();await done(1);await el('close').click();const n=queried.length;await el('launch').click();assert.equal(queried.length,n);assert.equal(created.length,1);
  }else if(['receiptFailure','receiptUnknown','receiptLegacy','textSubmit','textScale','textMismatch','textLostEdit','textChangedCode','textFontMissing','textConcurrent'].includes(mode)){
   await ready(1);await ready(2);await ready(3);await el('mode-text').click();
   const size=mode==='textScale'?1024:1200,height=mode==='textScale'?1024:1000;
   const data={version:1,coordinate_unit:'pixel',products:[{skc:'HH-1',type:'text',image_width:size,image_height:height,region:{x:100,y:200,width:400,height:200},color:'#E2C6FF',font:'DynaPuff',alignment:'center',required:false,base_image:'never/read/from/disk.png',carousel_index:2,transform:{x:99,y:99,width:10,height:10}}]};
   if(mode==='textConcurrent')data.products=[1,2,3,4,5,6].map(id=>({...data.products[0],skc:'HH-'+id,color:['#E2C6FF','#A62B63','#FFFFFF'][id%3],region:{x:100*id,y:100,width:50,height:60}}));
   await el('text-json').setInputFiles({name:'real.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
   if(mode==='textFontMissing'){await card(1).locator('.note').filter({hasText:'未返回唯一 DynaPuff'}).waitFor();assert(await action(1,'save').isDisabled());assert.equal(created.length+edited.length+signatures,0);assert.deepEqual(errors,[]);console.log('通过',mode);return;}
   await card(1).locator('.note').filter({hasText:'文字区域已导入'}).waitFor();assert(await action(1,'save').isEnabled());assert(await card(1).locator('[data-role=background]').isDisabled());
   if(mode==='textScale'){assert.equal(await card(1).locator('[data-field=x]').inputValue(),'117');assert.equal(await card(1).locator('[data-field=y]').inputValue(),'234');assert.match(await card(1).locator('.note').innerText(),/等比例换算/);}
   if(mode==='textConcurrent'){
    await el('text-concurrency').selectOption('2');
    await card(2).locator('.note').filter({hasText:'文字区域已导入'}).waitFor();await card(3).locator('.note').filter({hasText:'文字区域已导入'}).waitFor();
    await action(1,'save').click();await action(2,'save').click();await action(3,'save').click();await el('stats').filter({hasText:'后台 3　进行中 2　等待 1'}).waitFor();await el('background').filter({hasText:'SPU 1 · 正在创建模板'}).filter({hasText:'SPU 2 · 正在创建模板'}).waitFor();assert.equal(maxInflight,2);assert.equal(created.length,2);await el('mode-image').click();
    releaseSecond();await el('background').filter({hasText:'SPU 3 · 正在创建模板'}).waitFor();releaseFirst();releaseThird();await done(3);
    assert.equal(created.length,3);for(const item of created){const r=item.surfaces[0].regions[0];assert.equal(r.elements[0].type,2);assert.equal(r.position.x,100*item.productId);assert.equal(r.fontIdList[0],8873213465);assert.equal(r.textColorList[0].red,[226,166,255][item.productId%3]);}assert.equal(maxInflight,2);assert.equal(edited.length,3);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);console.log('通过',mode);return;
   }
   await action(1,'save').click();
   if(mode.startsWith('receipt')){
    await el('issues').filter({hasText:'异常 1 款'}).waitFor();const entry=await page.evaluate(()=>JSON.parse(localStorage.getItem('temu_custom_region_v1:321:1')));assert.equal(entry.phase,'创建模板');assert.equal(entry.templateId,undefined);assert(entry.time<=entry.failure.time);
    assert.equal(entry.failure.request.path,'/visage-agent-seller/customization/template/add');assert.equal(entry.failure.request.kind,mode==='receiptFailure'?'response':'network');
    if(mode==='receiptFailure'){assert.equal(entry.failure.request.errorCode,400120);assert.equal(entry.failure.request.success,false);assert.equal(entry.failure.request.httpStatus,200);}
    assert.equal(created.length,1);assert.equal(edited.length,0);if(mode==='receiptLegacy'){delete entry.failure;await page.evaluate(entry=>localStorage.setItem('temu_custom_region_v1:321:1',JSON.stringify(entry)),entry);}await open();await card(1).locator('.note').filter({hasText:'未拿到模板 ID'}).waitFor();await ready(1);assert.equal(await card(1).locator('[data-role=mode]').inputValue(),'text');assert.match(await card(1).locator('.boxes').innerText(),/区域 1/);assert(await action(1,'save').isDisabled());
    assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('temu_custom_region_v1:321:1')))).time,entry.time);assert.match(await card(1).locator('.note').innerText(),new RegExp(mode==='receiptFailure'?'颜色格式校验失败':mode==='receiptLegacy'?'旧记录未保存原错误':'连接中断'));
    const downloaded=page.waitForEvent('download');await action(1,'receipt').click();const saved=JSON.parse(fs.readFileSync(await (await downloaded).path(),'utf8'));assert.equal(saved.productId,1);assert.deepEqual(saved.receipt.failure,entry.failure);
    await action(1,'verify').click();await card(1).locator('.note').filter({hasText:'0/3 个尺码有绑定'}).waitFor();assert.equal(created.length,1);assert.equal(edited.length,0);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);console.log('通过',mode);return;
   }
   if(mode==='textLostEdit'){
    await el('issues').filter({hasText:'异常 1 款'}).waitFor();assert(await page.evaluate(()=>!!localStorage.getItem('temu_custom_region_v1:321:1')));await el('problems').locator('summary').click();await el('log').locator('button').click();await action(1,'verify').waitFor();await action(1,'verify').click();await done(1);assert.equal(created.length,1);assert.equal(edited.length,1);assert.equal(await page.evaluate(()=>localStorage.getItem('temu_custom_region_v1:321:1')),null);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);console.log('通过',mode);return;
   }
   if(mode==='textChangedCode'){await el('issues').filter({hasText:'异常 1 款'}).waitFor();assert.equal(created.length+edited.length+signatures,0);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);console.log('通过',mode);return;}
   if(mode==='textMismatch'){await done(0);assert.equal(edited.length,0);assert(await page.evaluate(()=>!!localStorage.getItem('temu_custom_region_v1:321:1')));await el('issues').filter({hasText:'异常 1 款'}).waitFor();}
   else {await done(1);assert.equal(edited.length,1);assert.equal(created[0].surfaces[0].regions[0].elements[0].type,2);assert.deepEqual(created[0].surfaces[0].regions[0].fontIdList,[8873213465]);assert.deepEqual(created[0].surfaces[0].regions[0].textColorList,[{red:226,green:198,blue:255}]);assert.equal(created[0].surfaces[0].regions[0].elements[0].lengthLimit,15);assert.equal(created[0].surfaces[0].regions[0].elements[0].require,false);assert.equal(created[0].surfaces[0].baseImage.imageUrl,cdn+'1-2.png');}
   assert.equal(created.length,1);assert.equal(masks.length,1);
  }else if(mode.startsWith('text')) {
   await ready(1);await ready(2);await draw(1);await el('mode-text').click();
   const entry={skcExtCode:'HH-1',baseImage:{width:1200,height:1000,carouselIndex:2},regions:[{x:100,y:200,width:400,height:200,color:'#123abc'}]};
   const batch={schemaVersion:1,items:[entry]};
   if(mode==='textDimensions')entry.baseImage.width=1600;
   if(mode==='textLocal'){delete entry.baseImage.carouselIndex;entry.baseImage.path='images/base.png';}
   if(mode==='textPages')entry.skcExtCode='HH-53';
   const importJSON=async data=>el('text-json').setInputFiles({name:'batch.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
   await importJSON(batch);
   if(mode==='textLocal'){await el('status').filter({hasText:'JSON 导入失败'}).waitFor();assert.equal(await el('text-folder').count(),0);assert.equal(created.length,0);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);console.log('通过',mode);return;}
   await el('status').filter({hasText:'文字批次已导入'}).waitFor();if(mode!=='textPages')await action(1,'apply-text').click();
   if(mode==='textDuplicate'){
    await el('import-summary').filter({hasText:'重复 1'}).waitFor();await card(1).locator('.note').filter({hasText:'未唯一匹配'}).waitFor();assert.equal(await card(1).locator('[data-role=mode]').inputValue(),'text');assert.match(await card(1).locator('.boxes').innerText(),/区域 1/);assert.equal(created.length+edited.length,0);
   }else if(mode==='textPages'){
    await el('import-summary').filter({hasText:'已匹配 1'}).waitFor();await el('spu').fill('53');await el('find').click();await ready(53);await card(53).locator('.note').filter({hasText:'文字区域已导入'}).waitFor();assert.equal(await card(53).locator('[data-role=mode]').inputValue(),'text');assert.equal(await card(53).locator('[data-field=x]').inputValue(),'100');assert.deepEqual(queried,[1,2]);assert(await action(53,'save').isEnabled());
   }else if(mode==='textDimensions'){
    await card(1).locator('.note').filter({hasText:'实际尺寸与 JSON'}).waitFor();assert.equal(await card(1).locator('[data-role=mode]').inputValue(),'text');assert(await action(1,'save').isDisabled());assert.match(await card(1).locator('.boxes').innerText(),/区域 1/);await el('mode-image').click();assert.match(await card(1).locator('.boxes').innerText(),/区域 1/);
   }else{
    await card(1).locator('.note').filter({hasText:'文字区域已导入'}).waitFor();await ready(1);
    assert.equal(await card(1).locator('[data-role=mode]').inputValue(),'text');assert.equal(await card(1).locator('[data-field=x]').inputValue(),'100');assert.equal(await card(1).locator('[data-field=maxLength]').inputValue(),'15');assert.equal(await card(1).locator('[data-field=align]').inputValue(),'center');assert(await card(1).locator('[data-field=required]').isChecked());assert.equal(await card(1).locator('[data-field=color]').inputValue(),'#123abc');assert(await action(1,'save').isEnabled());
    await card(1).locator('[data-field=x]').fill('150');await card(1).locator('[data-field=x]').blur();assert.equal(await card(1).locator('[data-field=x]').inputValue(),'150');
    await card(1).locator('[data-field=maxLength]').fill('22');await card(1).locator('[data-field=maxLength]').blur();await card(1).locator('[data-field=align]').selectOption('right');await card(1).locator('[data-field=required]').uncheck();
    await action(1,'zoom').click();assert.equal(await el('zoom').locator('[data-field=x]').inputValue(),'150');assert.equal(await el('zoom').locator('[data-field=maxLength]').inputValue(),'22');assert.equal(await el('zoom').locator('[data-field=align]').inputValue(),'right');assert.equal(await el('zoom').locator('[data-field=required]').isChecked(),false);await el('zoom-close').click();
    const downloaded=page.waitForEvent('download');await el('export-text').click();const saved=JSON.parse(fs.readFileSync(await (await downloaded).path(),'utf8'));
    assert.equal(saved.items[0].regions[0].x,150);assert.equal(saved.items[0].regions[0].maxLength,22);assert.equal(saved.items[0].regions[0].required,false);assert.equal(saved.items[0].regions[0].align,'right');
    assert.equal(created.length+edited.length+signatures,0);assert.equal(masks.length,0);
    await el('mode-image').click();assert.match(await card(1).locator('.boxes').innerText(),/区域 1/);await el('mode-text').click();assert.equal(await card(1).locator('[data-field=x]').inputValue(),'150');
    await importJSON(batch);await card(1).locator('.note').filter({hasText:'当前微调保留'}).waitFor();assert.equal(await card(1).locator('[data-field=x]').inputValue(),'150');await action(1,'apply-text').click();await card(1).locator('.note').filter({hasText:'文字区域已导入'}).waitFor();assert.equal(await card(1).locator('[data-field=x]').inputValue(),'100');
    await draw(1,.6,.5,.8,.7);assert.match(await card(1).locator('.boxes').innerText(),/区域 2/);await card(1).locator('[data-field=color]').fill('#778899');await card(1).locator('[data-field=color]').blur();await card(1).locator('[data-role=region]').selectOption('0');assert.equal(await card(1).locator('[data-field=color]').inputValue(),'#778899');
    await action(1,'remove').click();assert.match(await card(1).locator('.boxes').innerText(),/区域 1/);await action(1,'undo').click();assert.match(await card(1).locator('.boxes').innerText(),/区域 2/);await card(1).locator('[data-role=region]').selectOption('0');assert.equal(await card(1).locator('[data-field=x]').inputValue(),'100');
    await importJSON({schemaVersion:1,items:[{...entry,regions:[{...entry.regions[0],color:'red'}]}]});await el('status').filter({hasText:'JSON 导入失败'}).waitFor();assert.equal(await card(1).locator('[data-field=x]').inputValue(),'100');assert.match(await el('import-summary').innerText(),/文字批次 1 款/);
    await page.screenshot({path:'/tmp/temu-'+mode+'.png'});
    if(mode==='textDraft'){
     await el('mode-image').click();await el('next').click();await ready(4);await el('mode-text').click();const exported=page.waitForEvent('download');await el('export-text').click();const kept=JSON.parse(fs.readFileSync(await (await exported).path(),'utf8'));assert.equal(kept.items[0].regions.length,2);assert.equal(kept.items[0].regions[0].color,'#778899');
     await el('spu').fill('1');await el('find').click();await ready(1);await card(1).locator('.note').filter({hasText:'文字区域已导入'}).waitFor();assert.match(await card(1).locator('.boxes').innerText(),/区域 2/);assert.equal(await card(1).locator('[data-field=color]').inputValue(),'#778899');
    }
    await el('mode-image').click();if(mode==='textDraft')await draw(1);await action(1,'save').click();await done(1);assert.equal(created.length,1);assert.equal(edited.length,1);
   }
  } else if(concurrent) {
   await ready(1);await ready(2);await ready(3);
   await draw(1);await draw(2,.5,.2,.7,.4);await draw(3,.6,.5,.8,.7);
   await action(1,'save').click();await action(2,'save').click();
   await el('background').filter({hasText:'SPU 1 · 正在创建模板'}).filter({hasText:'SPU 2 · 正在创建模板'}).waitFor();
   assert.deepEqual(created.map(x=>x.productId).sort(),[1,2]);assert.equal(maxInflight,2);
   await action(3,'save').click();await ready(6);
   await el('stats').filter({hasText:'后台 3　进行中 2　等待 1'}).waitFor();assert.equal(started.length,2);
   const records=await page.evaluate(()=>[1,2,3].map(id=>JSON.parse(localStorage.getItem('temu_custom_region_v1:321:'+id))));
   assert.equal(records[0].phase,'创建模板');assert.equal(records[1].phase,'创建模板');assert.equal(records[2],null);
   if(mode==='concurrentShop') {
    await page.evaluate(()=>localStorage.setItem('agentseller-mall-info-id','999'));releaseFirst();releaseSecond();releaseThird();
    await done(0);assert.equal(edited.length,0);assert.equal(created.length,2);assert.equal(started.length,2);await el('issues').filter({hasText:'异常 3 款'}).waitFor();
   } else {
    releaseSecond();
    await el('background').filter({hasText:'SPU 1 · 正在创建模板'}).filter({hasText:'SPU 3 · 正在创建模板'}).waitFor();
    assert.deepEqual(finished,[2]);assert.deepEqual(started,[1,2,3]);assert.equal(maxInflight,2);assert(!/SPU 2/.test(await el('background').innerText()));
    assert.equal(await page.evaluate(()=>localStorage.getItem('temu_custom_region_v1:321:2')),null);
    releaseFirst();await el('stats').filter({hasText:'后台 1　进行中 1　等待 0　已核实 '+(mode==='concurrentFailure'?1:2)}).waitFor();
    releaseThird();await done(mode==='concurrentFailure'?2:3);
    assert.deepEqual(edited.map(x=>x.productId),mode==='concurrentFailure'?[2,3]:[2,1,3]);
    for(const item of edited)assert.deepEqual(item.editSkuCustomizationTmplList,skuIds.map(productSkuId=>({productSkuId,templateIds:[100+item.productId]})));
    for(const item of created)assert.equal(item.surfaces[0].baseImage.imageUrl,cdn+item.productId+'-2.png');
    const pixels=await page.evaluate(async ({items,pngs})=>{
     const result=[];for(const item of items){const n=+item.surfaces[0].maskImage.imageUrl.match(/mask-(\d+)/)[1]-1;const img=new Image();img.src='data:image/png;base64,'+pngs[n];await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);result.push([item.productId,...[[200,300],[650,300],[850,600]].map(([x,y])=>ctx.getImageData(x,y,1,1).data[3])]);}return result;
    },{items:created,pngs:masks.map(x=>x.toString('base64'))});
    assert.deepEqual(pixels.sort((a,b)=>a[0]-b[0]),[[1,0,255,255],[2,255,0,255],[3,255,255,0]]);
    assert.equal(created.length,3);assert.equal(new Set(created.map(x=>x.productId)).size,3);
    if(mode==='concurrentFailure'){await el('issues').filter({hasText:'异常 1 款'}).waitFor();assert(await page.evaluate(()=>!!localStorage.getItem('temu_custom_region_v1:321:1')));}
   }
  } else if(mode==='sameProductLock') {
   await ready(1);await ready(2);await draw(1);await draw(2);
   await page.evaluate(async()=>{let acquired;const ready=new Promise(r=>acquired=r);window.heldRegionLock=navigator.locks.request('temu_custom_region_v1:321:1',async()=>{acquired();await new Promise(r=>window.releaseRegionLock=r);});await ready;});
   await action(1,'save').click();await action(2,'save').click();await done(1);await el('issues').filter({hasText:'异常 1 款'}).waitFor();
   await el('problems').locator('summary').click();assert.match(await el('log').innerText(),/其他标签页正在保存本款/);assert.deepEqual(created.map(x=>x.productId),[2]);assert.deepEqual(edited.map(x=>x.productId),[2]);
   assert.equal(await page.evaluate(()=>localStorage.getItem('temu_custom_region_v1:321:1')),null);await page.evaluate(async()=>{window.releaseRegionLock();await window.heldRegionLock;});
  } else if(mode==='queueLimit') {
   for(let id=1;id<=8;id++){await ready(id);await draw(id);await action(id,'save').click();}
   await el('stats').filter({hasText:'后台 8　进行中 2　等待 6'}).waitFor();assert.equal(signatures,2);assert.equal(started.length,2);assert.equal(maxInflight,2);
   await ready(9);await draw(9);assert(await action(9,'save').isDisabled());await card(9).locator('canvas').focus();await page.keyboard.press('Enter');
   await card(9).locator('.note').filter({hasText:'后台已有 8 款'}).waitFor();assert.match(await card(9).locator('.boxes').innerText(),/区域 1/);
   release();await done(8);assert(await action(9,'save').isEnabled());await action(9,'save').click();await done(9);assert.equal(created.length,9);assert.equal(maxInflight,2);
  } else if(mode==='bound') {await card(1).locator('.note').filter({hasText:'已有区域绑定'}).waitFor();assert(await action(1,'save').isDisabled());}
  else if(mode==='pages'||mode==='limit') {
   await el('status').filter({hasText:mode==='pages'?'跨页扫描完成':'上限'}).waitFor({timeout:20000});
   assert.equal(queried.length,mode==='pages'?2:200);
   assert.deepEqual(queried.slice(0,2),[1,2]);
   if(mode==='pages') {
    await ready(1);await draw(1);await el('refresh').click();await el('status').filter({hasText:'已刷新'}).waitFor();assert.match(await card(1).locator('.boxes').innerText(),/区域 1/);
    await el('spu').fill('53');await el('find').click();await ready(53);assert.equal(await page.locator('.card').count(),3);
   }
  } else if(mode==='stop') {
   await el('range').filter({hasText:'1 页'}).waitFor();await el('stop').click();release();await el('status').filter({hasText:'已停止扫描'}).waitFor();assert(queried.length<=2);await ready(1);await draw(1);
  } else if(mode==='readDelay') {
   await ready(1);await draw(1);assert.equal(await card(2).locator('canvas').isVisible(),false);
   await action(1,'save').click();await done(1);holdNext();await ready(2);
  } else if(mode==='legacy') {
   assignments.set(1,101);await page.evaluate(()=>localStorage.setItem('temu_custom_region_v1:321:1',JSON.stringify({ids:'71,72,73',skc:801,templateId:101,phase:'区域已绑定，库存提交'})));
   await open();await action(1,'verify').click();await done(1);assert.equal(created.length+edited.length,0);
  } else {
   if(mode==='missing'){await card(1).locator('.note').filter({hasText:'没有第 2 张图'}).waitFor();await card(1).locator('[data-role=background]').selectOption('0');}
   await ready(1);await ready(2);await draw(1);
   if(mode==='pipeline'||mode==='normal'||mode==='compact') {
    await draw(2,.5,.2,.7,.4);const original=await card(2).boundingBox();await action(1,'save').click();await ready(4);const unchanged=await card(2).boundingBox();assert(Math.abs(original.x-unchanged.x)<2&&Math.abs(original.y-unchanged.y)<2);assert.match(await card(2).locator('.boxes').innerText(),/区域 1/);
    assert(await action(2,'save').isEnabled());
    const third=await card(3).boundingBox();await action(2,'save').click();await ready(5);
    const stillThird=await card(3).boundingBox();assert(Math.abs(third.x-stillThird.x)<2&&Math.abs(third.y-stillThird.y)<2);
    if(mode==='pipeline') {await el('stats').filter({hasText:'后台 2'}).waitFor();await ready(4);await draw(4);await ready(3);await draw(3);assert.equal(signatures,2);assert.equal(created.length,0);assert(await action(4,'save').isEnabled());assert(await action(3,'save').isEnabled());release();}
    await done(2);assert.deepEqual(edited.map(x=>x.productId).sort(),[1,2]);
    assert.deepEqual(created.map(x=>x.surfaces[0].baseImage.imageUrl).sort(),[cdn+'1-2.png',cdn+'2-2.png']);
    assert(Math.abs(created.find(x=>x.productId===1).surfaces[0].regions[0].position.x-120)<4);assert(Math.abs(created.find(x=>x.productId===2).surfaces[0].regions[0].position.x-600)<4);
    assert.deepEqual(edited.find(x=>x.productId===1).editSkuCustomizationTmplList,skuIds.map(productSkuId=>({productSkuId,templateIds:[101]})));
    if(mode==='normal'||mode==='compact') {
     await ready(3);await ready(4);
     await draw(3,.8,.5,.6,.3);await action(3,'zoom').click();const big=el('zoom').locator('canvas');await draw(3,.1,.1,.25,.25,big);await el('zoom-close').click();
     assert.match(await card(3).locator('.boxes').innerText(),/区域 2/);await action(3,'undo').click();assert.match(await card(3).locator('.boxes').innerText(),/区域 1/);
     await action(3,'zoom').click();await el('zoom').locator('[data-action=save]').click();await ready(6);assert.equal(await el('zoom').isVisible(),false);await done(3);assert.equal(created[2].surfaces[0].regions.length,1);
     await draw(4);await draw(4,.6,.2,.8,.4);await action(4,'save').click();await done(4);assert.equal(created[3].surfaces[0].regions.length,2);
     const alpha=await page.evaluate(async data=>{const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d');x.drawImage(img,0,0);return [img.width,img.height,...[200,550,900].map(a=>x.getImageData(a,300,1,1).data[3])];},masks[3].toString('base64'));
     assert.deepEqual(alpha,[1200,1000,0,255,0]);
     await ready(5);await ready(6);const foot=await el('panel').locator('footer').boundingBox(),tools=await card(6).locator('.card-tools').boundingBox(),left=await card(5).locator('canvas').boundingBox(),right=await card(6).locator('canvas').boundingBox();assert(tools.y+tools.height<=foot.y,'按钮应同屏可见');assert(left.width>=330&&right.width>=330,'三款图片必须足够大');assert(Math.abs(left.y-right.y)<2&&right.x>left.x,'补上的款应保持原来的横排位置');
     await draw(5);const fifth=await card(5).boundingBox();more=true;await el('refresh').click();await ready(7);
     const retained=await card(5).boundingBox(),first=await card(7).boundingBox();assert(Math.abs(fifth.x-retained.x)<2&&Math.abs(fifth.y-retained.y)<2);assert(first.x<retained.x,'新扫描的款应补入空位置');assert.match(await card(5).locator('.boxes').innerText(),/区域 1/);
     await page.screenshot({path:'/tmp/temu-custom-multi-'+mode+'.png'});
    }
   } else if(mode==='lostAdd'||mode==='lostEdit') {
    await draw(2);await action(1,'save').click();await el('issues').filter({hasText:'异常 1 款'}).waitFor();await el('problems').locator('summary').click();await el('log').locator('button').click();await action(1,'verify').waitFor();assert(await action(2,'save').isEnabled());assert.match(await card(2).locator('.boxes').innerText(),/区域 1/);
    await action(1,'verify').click();if(mode==='lostEdit')await done(1);else await card(1).locator('.note').filter({hasText:'未拿到创建返回的模板 ID'}).waitFor();
    assert.equal(created.length,1);assert.equal(edited.length,mode==='lostEdit'?1:0);
   } else if(mode==='changed'||mode==='shop') {
    changed=true;if(mode==='shop')await page.evaluate(()=>localStorage.setItem('agentseller-mall-info-id','999'));
    await card(1).locator('canvas').focus();await page.keyboard.press('Enter');if(mode==='shop')await card(1).locator('.note').filter({hasText:'店铺或页面'}).waitFor();else {await el('issues').filter({hasText:'异常 1 款'}).waitFor();await el('problems').locator('summary').click();await el('log').filter({hasText:'图片或尺码'}).waitFor();}assert.equal(created.length+edited.length,0);
   } else if(mode==='missing') {await action(1,'save').click();await done(1);assert.equal(created[0].surfaces[0].baseImage.imageUrl,cdn+'1-1.png');}
  }
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);assert(maxReaders<=4);console.log('通过',mode);
 }catch(e){await page.screenshot({path:'/tmp/temu-fail-'+mode+'.png'});console.error(mode,errors,await el('panel').innerText());console.error(await page.locator('canvas').evaluateAll(nodes=>nodes.map(n=>({rect:n.getBoundingClientRect().toJSON(),parent:n.parentElement.getBoundingClientRect().toJSON()}))));throw e;}
 finally{release();holdNext();releaseFirst();releaseSecond();releaseThird();await page.close();}
}
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{for(const mode of (process.env.TEMU_REGION_CASES?.split(',')||['receiptLegacy','receiptFailure','receiptUnknown','bulkPage','bulkAll','bulkFour','bulkStop','bulkLimit','bulkDimensions','bulkDuplicate','bulkLostEdit','textBatchFlow','textConcurrent','textLostEdit','textChangedCode','textFontMissing','textDraft','textSubmit','textScale','textMismatch','textStart','textNormal','textLocal','textDimensions','textDuplicate','textPages','concurrent','concurrentFailure','concurrentShop','sameProductLock','queueLimit','normal','compact','pipeline','pages','stop','limit','readDelay','bound','legacy','lostAdd','lostEdit','changed','shop','missing']))await scenario(browser,mode);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
