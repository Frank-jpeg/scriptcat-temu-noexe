// 仅模拟店铺。隔离浏览器拦截所有请求，不登录任何账号。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const script=process.env.LISTING_SCRIPT || path.resolve(__dirname,'../商品上架全托版自改版.user.js');
const template={modelId:'demo',templateFormat:2,text:'模拟抱枕',fixedImageRules:true,inputLBTImages:'1',inputXQTImages:'1',inputMaterialImage:'1',inputSKUIndex:'1',inputSKUPrice:'12.34',model:{cat1Id:123,productSkcReqs:[{mainProductSkuSpecReqs:[{specId:0,parentSpecId:0}],productSkuReqs:[{productSkuSpecReqs:[{specId:2,parentSpecId:1}],productSkuWhExtAttrReq:{productSkuBarCodeReqs:[]}}]}]}};
async function scenario(browser,mode){
 const page=await browser.newPage({serviceWorkers:'block'});page.setDefaultTimeout(5000);
 let release;const gate=new Promise(resolve=>release=resolve);let waiting=false,cancel=false,queries=0;
 const dialogs=[],writes=[],errors=[],queriedFolders=[];
 const custom=mode.startsWith('custom');
 const technology={technologyType:2, firstType:10004, twiceType:[20007,20008]};
 const chosen=structuredClone(template);
 if(custom){chosen.sourceProductId='12345';chosen.model.productSaleExtAttr={productCustomizationTechnology:technology}}
 const customRead={productWhExtAttr:{personalizationSwitch:1},productSaleExtAttr:{productCustomizationTechnology:technology}};
 page.on('dialog',d=>{dialogs.push(d.message());return cancel?d.dismiss():d.accept()});
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await page.route('**/*',async route=>{
   const req=route.request(),p=new URL(req.url()).pathname;
   if(p==='/goods/list')return route.fulfill({contentType:'text/html',body:'<html><head></head><body></body></html>'});
   const reply=result=>route.fulfill({json:{success:true,result}});
   if(p.endsWith('/userInfo'))return reply({mallList:[{mallId:123,mallName:'模拟店铺'}]});
   if(p.endsWith('/product/query')){
      const {productId}=req.postDataJSON();
      if(productId===12345)return reply({productId,...customRead});
      assert.equal(productId,200+writes.length);
      return reply(mode==='customLost'?{productId,productWhExtAttr:{personalizationSwitch:null}}:{productId,...customRead});
   }
   if(p.endsWith('/skc/pageQuery')){queries++;queriedFolders.push(await page.locator('.wz-batch-folder').innerText());if(queries===1){waiting=true;await gate;}if(mode==='rateTwice' || (queries===1 && mode==='rate'))return route.fulfill({status:429,body:'{}'});return reply({total:0,pageItems:[]})}
   if(p.endsWith('/material/create'))return reply({responseDetailList:[{alreadyExists:true,imgUrl:'https://img.kwcdn.com/test.jpg'}]});
   if(p.endsWith('/product/draft/add'))return reply({productDraftId:100+writes.length});
   if(p.endsWith('/product/add') || p.endsWith('/product/draft/save')){const body=req.postDataJSON();writes.push(body);if(mode==='uncertain')return route.abort();return reply({productId:200+writes.length})}
   if(p.endsWith('/draft/query')){
      const b=writes.at(-1),k=b.productSkcReqs[0];
      return reply({...b,...(custom?customRead:{}),productI18nList:b.productI18nReqs,productSkcList:[{...k,productSkuList:k.productSkuReqs.map(s=>({...s,productSkuSpecList:s.productSkuSpecReqs,productSkuWhExtAttr:s.productSkuWhExtAttrReq}))}]});
   }
   errors.push(p);return route.abort();
 });
 try{
 await page.goto('https://listing.invalid/goods/list');
 await page.evaluate(({template,mode})=>{
    localStorage.setItem('agentseller-mall-info-id','123');for(const [name,v] of Object.entries({productModelList:[template],confirmedFullManaged:1,'listing:actionMode':mode==='draft'?'save':'submit'}))localStorage.setItem('yangLocal:123:'+name,JSON.stringify(v));localStorage.setItem('yangLocal:123:imageMode','subdir');
    const real=setTimeout;window.setTimeout=(fn,ms,...args)=>ms===3000000?(window.autoRefresh=fn,1):real(fn,ms,...args);
    if(mode==='rate' || mode==='rateTwice'){const timer=window.setTimeout,now=Date.now;let extra=0;Date.now=()=>now()+extra;window.setTimeout=(fn,ms,...args)=>{if(ms===500){extra+=60001;ms=1}return timer(fn,ms,...args)}}
 },{template:chosen,mode:mode==='customDraft'?'draft':mode});
 await page.addScriptTag({path:script});const view=page.locator('#temuListingWizard');await view.locator('.wz-hide').click();await view.locator('#selectedModel').selectOption('demo');
 const click=name=>view.getByRole('button',{name,exact:true}).click();
 async function files(id,queued=false){await page.evaluate(({id,queued,mode})=>{
    const root=document.querySelector(queued?'.wz-queue':'.wz-files');const [sheet,pictures]=root.querySelectorAll('input[type=file]');
    function choose(input,file){const dt=new DataTransfer();dt.items.add(file);input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}))}
    choose(sheet,new File(['目录,标题,,,货号\n'+id+',Test cushion for bedroom and living room with a soft washable fabric cover '+id+',,,'+id],id+'.csv',{lastModified:1000}));
    const img=new File([Uint8Array.from(atob(document.createElement('canvas').toDataURL().split(',')[1]),c=>c.charCodeAt(0))],(mode==='missing' && !queued)?'02.png':'01.png',{type:'image/png'});
    const folder=id==='A'?'批次_20261228_164957_941569（已完整）（已查图）':'folder-'+id;
    Object.defineProperty(img,'webkitRelativePath',{value:folder+'/'+id+((mode==='missing' && !queued)?'/02.png':'/01.png')});choose(pictures,img);
 },{id,queued,mode})}
 await files('A');await click((mode==='draft'||mode==='customDraft')?'开始存草稿':'确认上架');
 for(let i=0;!waiting && i<60;i++)await page.waitForTimeout(30);assert(waiting,'当前任务未进入查重');
 async function add(id){await click('添加任务');await files(id,true);await click('加入队列')}
 await add('B');await page.evaluate(()=>window.autoRefresh());
 const batch=view.locator('.wz-batch');
 assert.equal(await batch.locator('.wz-batch-folder').innerText(),'图片文件夹：批次_20261228_164957_941569（已完整）（已查图）');
 assert.match(await batch.innerText(),/表格：A.csv/);
 assert.match(await batch.innerText(),/运行中/);
 assert.equal(await batch.locator('[data-status=未完成]').innerText(),'未完成 1 款');
 const fixedTop=await batch.evaluate(e=>e.getBoundingClientRect().top);
 await view.locator('.wz-body').evaluate(e=>e.scrollTop=e.scrollHeight);
 assert.equal(await batch.evaluate(e=>e.getBoundingClientRect().top),fixedTop,'滚动时当前批次必须固定在顶部');
 await view.locator('.wz-body').evaluate(e=>e.scrollTop=0);
 if(mode==='normal'){
    await add('B');assert.match(await view.locator('.wz-queue').innerText(),/请勿重复/);await click('取消');
    cancel=true;await add('C');cancel=false;await click('取消');
    await add('C');await click('上移');await add('D');await view.locator('.wz-queue').getByText(/D.csv/).locator('..').getByText('移除').click();
 }
 if(mode==='drift')await page.evaluate(()=>localStorage.setItem('yangLocal:123:config:阶梯核价设置',JSON.stringify({priceMultiple:{123:2}})));
 if(mode==='stop')await click('停止');
 if(mode==='switch')await page.evaluate(()=>localStorage.setItem('agentseller-mall-info-id','222'));
 release();await page.waitForFunction(()=>!document.querySelector('#temuListingWizard').__rundata.isUploading);await page.waitForTimeout(100);
 const codes=writes.map(x=>x.productSkcReqs[0].extCode);
 const expected={normal:['A','C','B'],stop:[],switch:[],uncertain:['A'],rate:['A','B'],draft:['A','B'],rateTwice:[],drift:['A'],missing:['B'],customLost:['A'],customDraft:['A','B'],customSubmit:['A','B']}[mode];
 assert.deepEqual(codes,expected);assert.deepEqual(errors,[]);
 assert.match(await batch.innerText(),/已结束/);
 if(mode==='normal'){
   assert.deepEqual(queriedFolders,['图片文件夹：批次_20261228_164957_941569（已完整）（已查图）','图片文件夹：folder-C','图片文件夹：folder-B']);
   assert.match(await batch.innerText(),/表格：B.csv/);
   assert.equal(await batch.locator('[data-status=成功]').innerText(),'成功 1 款');
 }
 if(mode==='uncertain')assert.equal(await batch.locator('[data-status=待核对]').innerText(),'待核对 1 款');
 if(mode==='customLost')assert.equal(await batch.locator('[data-status=待核对]').innerText(),'待核对 1 款');
 if(mode==='rateTwice')assert.equal(await batch.locator('[data-status=失败]').innerText(),'失败 1 款');
 const colors=await batch.locator('.wz-batch-result[data-status]').evaluateAll(items=>items.map(e=>[e.dataset.status,getComputedStyle(e).color]));
 assert.equal(new Set(colors.filter(([status])=>['成功','失败','待核对','跳过'].includes(status)).map(([,color])=>color)).size,4,'结果状态必须有不同颜色');
 for(const item of writes){assert.equal(item.productSkcReqs[0].productSkuReqs[0].supplierPrice,1234);assert.equal(!!item.productComplianceStatementReq,mode!=='draft' && mode!=='customDraft');
   if(custom){assert.equal(item.personalizationSwitch,1);assert.deepEqual(item.productSaleExtAttrReq.customizedTechnologyReq,technology)}
   else assert.equal(item.personalizationSwitch,undefined);
 }
 if(mode==='customLost')assert.match(await view.innerText(),/定制核对未通过/);
 if(mode==='rate')assert.equal(queries,3);
 if(mode==='draft'||mode==='customDraft')assert.equal(dialogs.length,0);else assert.equal(dialogs.length,mode==='normal'?5:2);
 if(expected.length<2 && mode!=='missing'){assert.equal(queries,mode==='rateTwice'?2:1);assert.match(await view.locator('.wz-queue').innerText(),/等待 1 个/)}
 else {assert.equal(await view.locator('.wz-queue').isVisible(),false);assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('yangLocal:123:listing:uploadLog')).map(r=>r.excelName)),(mode==='missing'?['A','B']:[...codes]).reverse().map(x=>x+'.csv'))}
 if(mode==='missing')assert.match(await page.evaluate(()=>JSON.parse(localStorage.getItem('yangLocal:123:listing:uploadLog'))[1].result),/失败 1 款/);
 if(mode==='stop'){
   await click('继续队列');await page.waitForFunction(()=>!document.querySelector('#temuListingWizard').__rundata.queueBusy);
   assert.deepEqual(writes.map(x=>x.productSkcReqs[0].extCode),['B']);
 }
 if(mode==='normal'){
   await view.locator('.wz-hide').click();assert.equal(await batch.isVisible(),false);
   await view.locator('.wz-hide').click();assert.equal(await batch.isVisible(),true);
   const record=await page.evaluate(()=>JSON.parse(localStorage.getItem('yangLocal:123:listing:uploadLog'))[0]);
   await page.reload();await page.addScriptTag({path:script});await view.locator('.wz-hide').click();
   assert.match(await batch.innerText(),/最近批次（历史记录）/);
   assert.match(await batch.innerText(),/图片文件夹：folder-B/);
   assert.equal(writes.length,3,'刷新恢复历史不自动运行');
   await view.locator('.wz-upload-history').evaluate(e=>e.open=true);
   assert.match(await view.locator('.wz-upload-history-text').innerText(),/图片文件夹：批次_20261228_164957_941569（已完整）（已查图）/);
   await page.evaluate(record=>{record.folderName='批次_20261228_164957_941569（已完整）（已查图）';record.excelName='上架表格.xlsx';record.result='成功 233 款；失败 5 款；跳过 0 款；待核对 0 款；未完成 0 款';record.note='跑完了，有 5 款失败。点「只重跑失败项」就行，成功的不会重来';localStorage.setItem('yangLocal:123:listing:uploadLog',JSON.stringify([record]));},record);
   await page.reload();await page.addScriptTag({path:script});await view.locator('.wz-hide').click();
   assert.equal(await batch.locator('[data-status=成功]').innerText(),'成功 233 款');
   assert.equal(await batch.locator('[data-status=失败]').innerText(),'失败 5 款');
   if(process.env.LISTING_UI_SCREENSHOT){await page.screenshot({path:process.env.LISTING_UI_SCREENSHOT});}
   await page.setViewportSize({width:390,height:700});
   assert.equal(await batch.evaluate(e=>e.scrollWidth<=e.clientWidth),true,'窄屏长目录名不能横向溢出');
   await view.locator('.wz-body').evaluate(e=>e.scrollTop=e.scrollHeight);
   assert.equal(await batch.isVisible(),true);
   await page.evaluate(()=>{const records=JSON.parse(localStorage.getItem('yangLocal:123:listing:uploadLog'));delete records[0].finishedAt;records[0].result='运行中';localStorage.setItem('yangLocal:123:listing:uploadLog',JSON.stringify(records));});
   await page.reload();await page.addScriptTag({path:script});await view.locator('.wz-hide').click();
   assert.match(await batch.innerText(),/历史记录未记结束；刷新后不会自动运行/);
   assert.doesNotMatch(await batch.locator('.wz-batch-status').innerText(),/运行中/);
   assert.equal(writes.length,3);
 }
 console.log('通过',mode,codes);
 }catch(err){console.error((await page.locator('body').innerText()).slice(0,680),dialogs);throw err}finally{release();await page.close()}
}
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || (process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined)});try{for(const m of ['normal','stop','switch','uncertain','rate','rateTwice','draft','drift','missing','customDraft','customSubmit','customLost'])await scenario(browser,m)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
