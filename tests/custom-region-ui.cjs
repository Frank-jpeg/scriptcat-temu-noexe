// 独立无登录浏览器，所有网络请求均被拦截。
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const file = path.resolve(__dirname,'../temu-custom-region.user.js');
const cdn = 'https://img.kwcdn.com/';
const skuIds = [71,72,73];
const product = (productId, enabled=1, assigned=false)=>({productId,productSkcId:800+productId,productSemiManaged:null,productName:'双人抱枕 '+productId,
  productPersonalization:{personalizationSwitch:enabled},removeStatus:0,
  productSkuSummaries:skuIds.map(productSkuId=>({productSkuId,productSkuSaleExtAttr:{productSkuCustomizationTmpl:assigned?{templateIds:[5]}:null}}))});
async function scenario(browser,mode) {
  const page = await browser.newPage({serviceWorkers:'block',viewport:{width:1150,height:800}});
  page.setDefaultTimeout(4200);
  const errors=[],added=[],edits=[],lookups=[],mask=[],assigned=new Map();
  const writes=[],stocks=new Map();
  let changed=false,more=false,release;
  const gate=new Promise(resolve=>release=resolve);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('dialog',dialog=>dialog.accept());
  const image=Buffer.from(await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=1200;c.height=1000;
    const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1200,1000);
    return c.toDataURL().split(',')[1];
  }),'base64');
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url()),p=url.pathname;
    if(url.origin===cdn.slice(0,-1)) return route.fulfill({contentType:'image/png',body:image,headers:{'Access-Control-Allow-Origin':'*'}});
    if(p==='/goods/list')return route.fulfill({contentType:'text/html',body:'<html><body></body></html>'});
    const ok=result=>route.fulfill({json:{success:true,result}});
    if(req.headers().mallid!=='321') errors.push('wrong shop');
    if(p.endsWith('/store_image')) {
      const body=req.postDataBuffer();
      mask.push(body.subarray(body.indexOf(Buffer.from([137,80,78,71])),body.lastIndexOf(Buffer.from('IEND'))+8));
      if(mode==='pipeline' && mask.length===1) await gate;
      return route.fulfill({json:{url:cdn+'mask.png'}});
    }
    const data=req.postDataJSON(); const id=data.productId;
    if(p.endsWith('/skc/pageQuery')) {
      let rows=[product(1,0),product(2,1,true),product(3),product(4),product(5)];
      if(more) rows.unshift(product(6));
      if(mode==='slowFind' && data.productIds?.[0]===5) await gate;
      if(data.productIds) rows=rows.filter(r=>data.productIds.includes(r.productId));
      for(const row of rows) {
        const amounts=stocks.get(row.productId) || (mode==='enough'?[6000,7000,6000]:[0,5000,6000]);
        row.productSkuSummaries.forEach((s,i)=>{
          s.virtualStock=mode==='unknown' && i===0?null:amounts[i];
          if(mode==='locked' && i===1) s.stockLockDetailList=[{lockType:1}];
        });
      }
      return ok({pageItems:rows,total:rows.length});
    }
    if(p.endsWith('/product/query')) {
      lookups.push(id);
      const images=[cdn+id+'-1.png',cdn+id+'-2.png'];
      if(mode==='missing') images.pop();
      if(mode==='changed' && changed) images[1]=cdn+'changed.png';
      return ok({productId:id,productWhExtAttr:{personalizationSwitch:1},carouselImageUrls:images});
    }
    if(p.endsWith('/product/customization/template/query')) {
      const skuCustomizationTmplList=skuIds.map((productSkuId,i)=>({productSkuId,
        productSkuSpecList:[{specName:(16+2*i)+'in'}],
        productSkuCustomizationTmpl:(id===3 || (mode==='bound' && changed)) && !i?{templateIds:[7]}:
          assigned.has(id) ? {templateIds:[assigned.get(id)]}:null}));
      return ok({skcCustomizationTmplList:[{skuCustomizationTmplList}]});
    }
    if(p.endsWith('get_signature')) return route.fulfill({json:{signature:'offline'}});
    if(p.endsWith('/customization/template/add')) {
      added.push(data); if(mode==='lostAdd') return route.abort();
      return ok({templateId:100+id});
    }
    if(p.endsWith('/customization/template/edit')) {
      edits.push(data); assigned.set(id,100+id);
      if(mode==='lostEdit')return route.abort();
      return ok({});
    }
    if(p==='/darwin-mms/api/kiana/foredawn/sales/stock/updateMmsProductSalesStock') {
      writes.push(data);
      if(!assigned.has(id)) errors.push('未绑定就写库存');
      if(mode==='denied') return route.fulfill({json:{success:false,errorMsg:'库存受限'}});
      if(mode!=='stale') stocks.set(id,[6000,6000,6000]);
      if(mode==='lostStock') return route.abort();
      return ok({});
    }
    errors.push('unexpected '+p);return route.abort();
  });
  const el=id=>page.locator('#temu-custom-region #'+id);
  const done=n=>el('stats').filter({hasText:'后台 0　已核实 '+n}).waitFor({timeout:6500});
  const issue=()=>el('issues').filter({hasText:'异常 1 款'}).waitFor({timeout:6500});
  async function open() {
    await page.goto('https://agentseller.temu.com/goods/list');
    await page.evaluate(()=>localStorage.setItem('agentseller-mall-info-id','321'));
    await page.addScriptTag({path:file});await el('launch').click();
  }
  async function draw(x,y,x2,y2) {
    const r=await el('canvas').boundingBox();
    await page.mouse.move(r.x+r.width*x,r.y+r.height*y); await page.mouse.down();
    await page.mouse.move(r.x+r.width*x2,r.y+r.height*y2,{steps:4});await page.mouse.up();
  }
  try {
    await open();
    if(mode==='missing') {
      await el('status').filter({hasText:'没有第 2 张图'}).waitFor();
      assert(await el('save').isDisabled());await el('images button').first().click();
    }
    await el('canvas').waitFor();
    assert.deepEqual(lookups.slice(0,2),[3,4]);assert.match(await el('identity').innerText(),/SPU 4/);
    assert(await el('save').isDisabled());await draw(.1,.2,.3,.4);
    if(mode==='slowFind') {
      await el('spu').fill('5');await el('find').click();
      assert(await el('save').isDisabled());assert(await el('skip').isDisabled());
      await el('canvas').focus();await page.keyboard.press('Enter');
      release();await el('identity').filter({hasText:'SPU 5'}).waitFor();await el('canvas').waitFor();
      assert.equal(mask.length+added.length+edits.length,0);assert(await el('save').isDisabled());
    } else if(mode==='normal') {
      await draw(.2,.3,.25,.35);await el('undo').click();
      await draw(.3,.4,.35,.48);await el('undo').click();
      await draw(.5,.5,.2,.3);assert(await el('save').isDisabled());await el('remove').click();
      await draw(.9,.4,.7,.2);
      more=true;await el('refresh').click();await el('range').filter({hasText:'新增 1 款'}).waitFor();
      assert.equal(await el('regions button').count(),2);
      await el('canvas').focus();await page.keyboard.press('Enter');
      await el('identity').filter({hasText:'SPU 5'}).waitFor();await el('canvas').waitFor();
      assert.equal(await el('regions button').count(),0);
      await done(1);
      assert.deepEqual(writes,[{productId:4,skcVirtualStockChangeDTOList:[{productSkcId:804,stockUpdateSource:1,
        skuVirtualStockChangeList:[{productSkuId:71,currentStockAvailable:0,virtualStockDiff:6000},
          {productSkuId:72,currentStockAvailable:5000,virtualStockDiff:1000}]}]}]);
      assert.equal(added.length,1);assert.equal(added[0].templateType,3);
      const surface=added[0].surfaces[0];assert.equal(surface.baseImage.imageUrl,cdn+'4-2.png');
      assert.equal(surface.maskImage.imageUrl,cdn+'mask.png');assert.equal(surface.regions.length,2);
      for(const [i,{position:{x,y},dimension:{width,height},elements}] of surface.regions.entries()) {
        assert(Math.abs(x-(i===0?120:840))<3 && Math.abs(y-200)<3 && Math.abs(width-240)<4 && Math.abs(height-200)<4);
        assert.deepEqual(elements,[{require:true,type:1,maxSize:15728640}]);
      }
      assert.deepEqual(edits,[{productId:4,editSkuCustomizationTmplList:skuIds.map(productSkuId=>({productSkuId,templateIds:[104]}))}]);
      const alpha=await page.evaluate(async data=>{
        const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
        const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
        const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
        return [img.width,img.height,...[200,550,900].map(x=>ctx.getImageData(x,300,1,1).data[3])];
      },mask[0].toString('base64'));
      assert.deepEqual(alpha,[1200,1000,0,255,0]);
      await el('spu').fill('6'); await el('find').click();await el('identity').filter({hasText:'SPU 6'}).waitFor();
      await el('canvas').waitFor();await draw(.1,.1,.5,.5);await el('save').click();
      await el('identity').filter({hasText:'SPU 5'}).waitFor();await done(2);assert.equal(added[1].surfaces[0].regions.length,1);
    } else if(mode==='pipeline') {
      await el('save').click();
      await el('identity').filter({hasText:'SPU 5'}).waitFor();await el('canvas').waitFor();
      await draw(.55,.35,.7,.65);
      await el('spu').fill('4');await el('find').click();await el('range').filter({hasText:'正在后台'}).waitFor();
      await el('save').click();await el('stats').filter({hasText:'后台 2'}).waitFor();
      assert.equal(added.length,0);assert.equal(writes.length,0);
      release();await done(2);
      assert.deepEqual(writes.map(w=>w.productId),[4,5]);
      assert.deepEqual(added.map(a=>a.surfaces[0].baseImage.imageUrl),[cdn+'4-2.png',cdn+'5-2.png']);
      assert(Math.abs(added[0].surfaces[0].regions[0].position.x-120)<3);
      assert(Math.abs(added[1].surfaces[0].regions[0].position.x-660)<3);
    } else if(mode==='enough') {
      await el('save').click();await done(1);assert.equal(writes.length,0);
    } else if(['unknown','locked','denied','stale'].includes(mode)) {
      await el('save').click();await issue();assert.equal(writes.length,['unknown','locked'].includes(mode)?0:1);
      assert.match(await el('log').textContent(),/库存/);
      assert.match(await el('stats').innerText(),/已核实 0/);
    } else if(['lostEdit','lostAdd','lostStock'].includes(mode)) {
      await el('save').click();await issue();assert(await el('save').isDisabled());
      await open();await el('verify').waitFor();await el('verify').click();
      if(mode==='lostStock') { await done(1);assert.equal(writes.length,1); }
      else if(mode==='lostEdit') {await el('status').filter({hasText:'未确认全部尺码达到'}).waitFor();assert.equal(writes.length,0);}
      else {await el('status').filter({hasText:'尚未确认'}).waitFor();assert(await el('save').isDisabled())}
      assert.equal(added.length,1);assert.equal(edits.length,mode==='lostAdd'?0:1);
    } else if(mode==='missing') {
      await el('save').click();await el('identity').filter({hasText:'SPU 5'}).waitFor();
      await done(1);assert.equal(added[0].surfaces[0].baseImage.imageUrl,cdn+'4-1.png');
    } else {
      changed=true;
      if(mode==='shop') await page.evaluate(()=>localStorage.setItem('agentseller-mall-info-id','999'));
      await el('save').click();if(mode==='shop') await el('status.bad').waitFor();else await issue();assert.equal(mask.length+added.length+edits.length,0);
    }
    assert.deepEqual(errors,[]); console.log('通过',mode);
  } catch(e) { console.error(mode,errors,await el('panel').innerText());throw e; }
  finally { await page.close(); }
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {for(const mode of ['normal','pipeline','enough','unknown','locked','denied','stale','lostStock','slowFind','missing','bound','changed','shop','lostAdd','lostEdit']) await scenario(browser,mode);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
