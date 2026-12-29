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
 let release,holdNext,paused=false,more=false,changed=false,full=false,readers=0,maxReaders=0;
 const gate=new Promise(r=>release=r),nextGate=new Promise(r=>holdNext=r);
 const errors=[],writes=[],created=[],edited=[],queried=[],masks=[],assignments=new Map();
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 const image=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=1200;c.height=1000;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,1200,1000);return c.toDataURL().split(',')[1];}),'base64');
 await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url()),p=url.pathname;
  if(url.origin===cdn.slice(0,-1))return route.fulfill({contentType:'image/png',body:image,headers:{'Access-Control-Allow-Origin':'*'}});
  if(p==='/goods/list')return route.fulfill({contentType:'text/html',body:'<html><body></body></html>'});
  if(p.endsWith('store_image')){
   const data=req.postDataBuffer();masks.push(data.subarray(data.indexOf(Buffer.from([137,80,78,71])),data.lastIndexOf(Buffer.from('IEND'))+8));
   return route.fulfill({json:{url:cdn+'mask.png'}});
  }
  const body=req.postDataJSON(),id=body?.productId;
  const ok=result=>route.fulfill({json:{success:true,result}});
  if(req.headers().mallid!=='321')errors.push('wrong shop');
  if(p.endsWith('/skc/pageQuery')) {
   let rows;
   if(body.productIds)rows=body.productIds.map(row);
   else {
    queried.push(body.page);
    if(mode==='pages'||mode==='stop'||mode==='limit') {
     if(mode==='stop'&&body.page===2){paused=true;await gate;}
     const total=mode==='limit'?10001:53;
     const start=(body.page-1)*50+1;
     rows=Array.from({length:Math.max(0,Math.min(50,total-start+1))},(_,i)=>row(start+i));
     return ok({pageItems:rows,total});
    }
    rows=[1,2,3,4,5,6].map(row);if(more)rows.push(row(7));
   }
   return ok({pageItems:rows,total:rows.length});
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
   const skuCustomizationTmplList=skuIds.map((productSkuId,i)=>({productSkuId,productSkuSpecList:[{specName:(16+i*2)+'in'}],
    productSkuCustomizationTmpl:(mode==='bound'&&id===1&&i===0)?{templateIds:[8]}:assignments.has(id)?{templateIds:[assignments.get(id)]}:null}));
   return ok({skcCustomizationTmplList:[{skuCustomizationTmplList}]});
  }
  if(p.endsWith('get_signature')){if(mode==='pipeline'){paused=true;await gate;}return route.fulfill({json:{signature:'offline'}});}
  if(p.endsWith('store_image'))return route.fulfill({json:{url:cdn+'mask.png'}});
  if(p.endsWith('/customization/template/add')){created.push(body);if(mode==='lostAdd')return route.abort();return ok({templateId:100+id});}
  if(p.endsWith('/customization/template/edit')){edited.push(body);assignments.set(id,100+id);if(mode==='lostEdit')return route.abort();return ok({});}
  if(p.includes('/sales/stock/'))writes.push(p);
  else errors.push('unexpected '+p);
  return route.abort();
 });
 const el=id=>page.locator('#temu-custom-region #'+id);
 const card=id=>page.locator('#temu-custom-region .card[data-id="'+id+'"]');
 const action=(id,name)=>card(id).locator('[data-action="'+name+'"]');
 const ready=id=>card(id).locator('canvas').waitFor();
 const done=n=>el('stats').filter({hasText:'后台 0　已核实 '+n}).waitFor();
 async function open(){await page.goto('https://agentseller.temu.com/goods/list');await page.evaluate(()=>localStorage.setItem('agentseller-mall-info-id','321'));await page.addScriptTag({path:file});await el('launch').click();}
 async function draw(id,x=.1,y=.2,x2=.3,y2=.4,canvas=card(id).locator('canvas')) {
  const r=await canvas.boundingBox();await page.mouse.move(r.x+r.width*x,r.y+r.height*y);await page.mouse.down();await page.mouse.move(r.x+r.width*x2,r.y+r.height*y2,{steps:4});await page.mouse.up();
 }
 try {
  await open();await page.waitForFunction(()=>document.querySelector('#temu-custom-region').shadowRoot.querySelectorAll('.card').length===3);
  if(mode==='bound') {await card(1).locator('.note').filter({hasText:'已有区域绑定'}).waitFor();assert(await action(1,'save').isDisabled());}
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
   if(mode==='missing'){await card(1).locator('.note').filter({hasText:'没有第 2 张图'}).waitFor();await card(1).locator('select').selectOption('0');}
   await ready(1);await ready(2);await draw(1);
   if(mode==='pipeline'||mode==='normal'||mode==='compact') {
    await draw(2,.5,.2,.7,.4);const original=await card(2).boundingBox();await action(1,'save').click();await ready(4);const unchanged=await card(2).boundingBox();assert(Math.abs(original.x-unchanged.x)<2&&Math.abs(original.y-unchanged.y)<2);assert.match(await card(2).locator('.boxes').innerText(),/区域 1/);
    assert(await action(2,'save').isEnabled());
    const third=await card(3).boundingBox();await action(2,'save').click();await ready(5);
    const stillThird=await card(3).boundingBox();assert(Math.abs(third.x-stillThird.x)<2&&Math.abs(third.y-stillThird.y)<2);
    if(mode==='pipeline') {await el('stats').filter({hasText:'后台 2'}).waitFor();await ready(4);await draw(4);await ready(3);await draw(3);assert.equal(created.length,0);assert(await action(4,'save').isEnabled());assert(await action(3,'save').isEnabled());release();}
    await done(2);assert.deepEqual(edited.map(x=>x.productId),[1,2]);
    assert.deepEqual(created.map(x=>x.surfaces[0].baseImage.imageUrl),[cdn+'1-2.png',cdn+'2-2.png']);
    assert(Math.abs(created[0].surfaces[0].regions[0].position.x-120)<4);assert(Math.abs(created[1].surfaces[0].regions[0].position.x-600)<4);
    assert.deepEqual(edited[0].editSkuCustomizationTmplList,skuIds.map(productSkuId=>({productSkuId,templateIds:[101]})));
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
    await action(1,'verify').click();if(mode==='lostEdit')await done(1);else await card(1).locator('.note').filter({hasText:'尚未确认'}).waitFor();
    assert.equal(created.length,1);assert.equal(edited.length,mode==='lostEdit'?1:0);
   } else if(mode==='changed'||mode==='shop') {
    changed=true;if(mode==='shop')await page.evaluate(()=>localStorage.setItem('agentseller-mall-info-id','999'));
    await card(1).locator('canvas').focus();await page.keyboard.press('Enter');if(mode==='shop')await card(1).locator('.note').filter({hasText:'店铺或页面'}).waitFor();else {await el('issues').filter({hasText:'异常 1 款'}).waitFor();await el('problems').locator('summary').click();await el('log').filter({hasText:'图片或尺码'}).waitFor();}assert.equal(created.length+edited.length,0);
   } else if(mode==='missing') {await action(1,'save').click();await done(1);assert.equal(created[0].surfaces[0].baseImage.imageUrl,cdn+'1-1.png');}
  }
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);assert(maxReaders<=4);console.log('通过',mode);
 }catch(e){console.error(mode,errors,await el('panel').innerText());throw e;}
 finally{release();holdNext();await page.close();}
}
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{for(const mode of ['normal','compact','pipeline','pages','stop','limit','readDelay','bound','legacy','lostAdd','lostEdit','changed','shop','missing'])await scenario(browser,mode);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
