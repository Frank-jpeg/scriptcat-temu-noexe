// 无登录浏览器；拦截全部请求，禁止访问真实店铺。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const file = path.resolve(__dirname, '../temu-longterm-price-threshold.user.js');
const CONFIG_KEY = require('../temu-longterm-price-threshold.user.js').STORAGE_PREFIX + '321';
const JOURNAL_KEY = CONFIG_KEY + ':receipts';
const fixtureRow = (id, target = 2501, spec = '24in/60cm') => ({ productId: id, productName: '测试抱枕 ' + id,
  flowReduceTagType: 0, longTermIncreaseSiteList: [{ siteId: 1 }, { siteId: 2 }], productSkcList: [{ productSkuList: [{
    productSkuId: id * 10, skuSpec: spec, currentSupplierPrice: 3000, currentSupplierPriceCurrency: 'CNY',
    targetSupplierPrice: target, targetSupplierPriceCurrency: 'CNY' }] }] });
const rules = [{ scope: '', sku: '24in/60cm', floorPrice: 25 }, { scope: '', sku: '18in/45cm', floorPrice: 17 }];
const noAdjustmentReceipt = { success:true, result:{confirmSuccessProductCount:0,batchId:123,priceConfirmProductRetryList:null,priceConfirmProductErrors:[{
  productId:101,errorCodeSiteIds:{8:[1,2]},productSkcIdErrorMap:{301:{productSkuError:[{
    productSkuId:1010,errorMessages:['当前供价已无需调整'],originalErrorMessages:['Current price lower than target price'],errorCodeSiteIds:{8:[1,2]}
  }]}}
}]} };
async function scenario(browser, mode) {
  const viewport = mode === 'compact' ? { width: 375, height: 400 } : { width: 1280, height: 768 };
  const context = await browser.newContext({ viewport, serviceWorkers: 'block', acceptDownloads: true });
  const page = await context.newPage(); page.setDefaultTimeout(6000);
  let release; const gate = new Promise(resolve => { release = resolve; });
  let writeHeld = false, readHeld = false, phase = 0, inflight = 0, maxInflight = 0;
  const reads = [], writes = [], errors = [], dialogs = [];
  let products = [fixtureRow(101), fixtureRow(102, 2500), fixtureRow(103, 4000, '40in/100cm'), fixtureRow(104), fixtureRow(105)];
  Object.assign(products[3].productSkcList[0].productSkuList[0], { targetActivitySupplierPrice: 2400, targetActivitySupplierPriceCurrency: 'CNY' });
  delete products[4].productSkcList[0].productSkuList[0].currentSupplierPriceCurrency;
  if (['serial','stop','lost','partial','failed','shop','lock','quota','reload','reloadPending','receipts','unchangedPrice','noAdjustReply','oldNoAdjust'].includes(mode)) products = [101,102,103].map(id => fixtureRow(id));
  if(mode==='unchangedPrice') products[0].productSkcList[0].productSkuList[0].currentSupplierPrice=2501;
  if(mode==='equalPage') {
    products=[fixtureRow(101,1519,'16in/40cm'),fixtureRow(102,1553,'16in/40cm'),fixtureRow(103,1500,'16in/40cm')];
    products.forEach(product=>{const sku=product.productSkcList[0].productSkuList[0];sku.currentSupplierPrice=sku.targetSupplierPrice;});
  }
  if (mode === 'extract') products = [fixtureRow(101), fixtureRow(102, 1800, '18in/45cm')];
  if (mode === 'pages' || mode === 'scroll') products = Array.from({ length: 85 }, (_, i) => fixtureRow(100+i));
  if (mode === 'logScroll') products = Array.from({ length: 40 }, (_, i) => fixtureRow(100+i));
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', async dialog => { dialogs.push(dialog.message()); if(mode==='cancel') await dialog.dismiss(); else await dialog.accept(); });
  await context.addInitScript(({ configKey, config }) => {
    if (!localStorage.getItem('agentseller-mall-info-id')) localStorage.setItem('agentseller-mall-info-id', '321');
    if (!localStorage.getItem(configKey)) localStorage.setItem(configKey, JSON.stringify(config));
    window.fetch = () => { throw new TypeError('Illegal invocation'); };
  }, { configKey: CONFIG_KEY, config: { rules: ['extract','import','compact'].includes(mode) ? [] : mode==='equalPage'?[{scope:'',sku:'16in/40cm',floorPrice:15}]:rules, pageSize: mode==='logScroll'?1:mode==='scroll'?40:mode==='pages'?100:2, maxPages: mode==='limit'?1:200, delayMs:300, stopOnFailure:false } });
  await page.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (request.isNavigationRequest()) return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><meta charset="utf-8"><body>离线测试</body></html>' });
    if (request.headers().mallid !== '321') errors.push('错误店铺请求');
    const body = request.postDataJSON();
    if (url.pathname.endsWith('/queryFullHighPriceFlowReduceList')) {
      reads.push(body);
      assert.deepEqual(Object.keys(body).sort(), ['flowReduceStatus','isMatchIncTag','page','pageSize','pageSource']);
      assert.equal(body.flowReduceStatus,1); assert.equal(body.pageSource,4); assert.equal(body.isMatchIncTag,false);
      if (['readStop','scroll'].includes(mode) && body.page===2) { readHeld=true; await gate; }
      if (mode==='readFail' && body.page===2) return route.fulfill({ status:503, json:{} });
      if (mode==='changed' && phase===1) products[0].productSkcList[0].productSkuList[0].targetSupplierPrice=2400;
      const list=products.slice((body.page-1)*body.pageSize,body.page*body.pageSize);
      return route.fulfill({ json:{success:true,result:{productList:list,total:products.length}} });
    }
    if (url.pathname.endsWith('/confirmFullProductSkuAdjust')) {
      writes.push(body); inflight++; maxInflight=Math.max(maxInflight,inflight);
      assert.equal(body.pageSource,4); assert.equal(body.bizType,0);
      assert.ok(body.confirmationList.every(item=>item.productId===body.confirmationList[0].productId));
      if (['serial','stop','shop','reload','reloadPending'].includes(mode) && writes.length===1) { writeHeld=true; await gate; }
      inflight--;
      if (mode==='lost') return route.abort();
      if (mode==='partial') return route.fulfill({json:{success:true,result:{confirmSuccessProductCount:1,priceConfirmProductErrors:[{productId:101,errorCodeSiteIds:{42:[1]}}]}}});
      if (mode==='failed') return route.fulfill({json:{success:false,errorMsg:'模拟业务失败'}});
      if(mode==='noAdjustReply' && body.confirmationList[0].productId===101) return route.fulfill({json:noAdjustmentReceipt});
      try { return await route.fulfill({json:{success:true,result:{confirmSuccessProductCount:1,priceConfirmProductErrors:[],batchId:123}}}); } catch(error) { if(mode!=='reloadPending') throw error; }
    }
    errors.push('unexpected request '+url.pathname); return route.abort();
  });
  const host=page.locator('#temu-api-longterm-price-bot');
  const el=id=>host.locator('#'+id);
  const action=name=>host.locator('[data-action="'+name+'"]').first();
  const tab=name=>host.locator('[data-tab="'+name+'"]');
  const finished=async()=>{ await action('preview').waitFor({state:'visible'}); await page.waitForFunction(()=>{const root=document.querySelector('#temu-api-longterm-price-bot').shadowRoot;return !root.querySelector('[data-action=preview]').disabled || (root.querySelector('[data-action=stop]').disabled && /已停止：.*店铺/.test(root.querySelector('#stage').textContent));},null,{timeout:30000}); };
  async function open() { await page.goto('https://agentseller.temu.com/main/adjust-price-manage/high-price'); await page.addScriptTag({path:file}); await action('open').click(); try { await finished(); } catch(error) { console.log({stage:await el('stage').innerText(),errors,shop:await page.evaluate(()=>localStorage.getItem('agentseller-mall-info-id'))}); throw error; } }
  try {
    await open();
    if(mode==='compact') {
      const rect=await host.locator('.panel').boundingBox();
      assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=viewport.width&&rect.y+rect.height<=viewport.height);
      await page.screenshot({path:'/tmp/temu-longterm-compact.png'});
      assert.ok(await host.locator('.body').evaluate(body=>body.clientHeight)>30,'小窗口仍可滚动操作');
      await tab('rules').click(); await action('add-rule').click(); await host.locator('[data-rule-field=sku]').fill('24in/60cm'); await host.locator('[data-rule-field=floorPrice]').fill('25');
      await action('save').click(); await finished(); await action('preview').click(); await finished();
      assert.equal(writes.length,0); await page.screenshot({path:'/tmp/temu-longterm-compact.png'});
    } else if(mode==='import') {
      await tab('rules').click(); await host.locator('[data-view=rules] details summary').click();
      await el('import-text').fill('24in/60cm|25\n18in/45cm|17'); await action('import').click();
      await el('stage').filter({hasText:'已导入 2 条'}).waitFor(); await action('save').click(); await finished();
      assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).rules.length,CONFIG_KEY),2);
      await action('preview').click(); await finished(); assert.equal(await el('count-ready').innerText(),'1'); assert.equal(await el('count-skipped').innerText(),'4');
    } else if(mode==='extract') {
      await tab('rules').click(); await action('extract').click(); await finished();
      assert.equal(await host.locator('[data-rule-field=sku]').count(),2);
      assert.deepEqual(await host.locator('[data-rule-field=floorPrice]').evaluateAll(inputs=>inputs.map(input=>input.value)),['','']);
      assert.equal(writes.length,0); await action('save').click(); await el('stage').filter({hasText:'底价须大于 0'}).waitFor();
    } else if(mode==='lock') {
      await page.evaluate(async()=>{ let ready;const acquired=new Promise(resolve=>ready=resolve);window.heldLock=navigator.locks.request('temu_longterm_sku_floor_v1:321:submit',async()=>{ready();await new Promise(resolve=>window.releaseLock=resolve);});await acquired; });
      await action('submit').click(); await finished(); assert.equal(writes.length,0); assert.match(await el('stage').innerText(),/其他标签页/);
      await page.evaluate(async()=>{releaseLock();await heldLock;});
    } else if(mode==='quota') {
      await page.evaluate(()=>{const native=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key.endsWith(':receipts'))throw new DOMException('quota','QuotaExceededError');return native.call(this,key,value);};});
      await action('submit').click(); await finished(); assert.equal(writes.length,0);
    } else if(mode==='receipts') {
      await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({101:{status:'pending',productId:101,productName:'测试抱枕 101',time:'2026-12-30',reason:'上次超时'}})),JOURNAL_KEY);
      await action('review').click(); await finished(); assert.equal(writes.length,0); assert.match(await el('receipts').innerText(),/仍在待提效列表/);
      products=[]; await action('review').click(); await finished(); assert.match(await el('receipts').innerText(),/未见该款/);
      assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[101].status,JOURNAL_KEY),'pending');
      await action('release').click(); await el('stage').filter({hasText:'已解除待核对'}).waitFor(); assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[101]??null,JOURNAL_KEY),null);
    } else if(mode==='equalPage'||mode==='unchangedPrice') {
      await action('preview').click(); await finished();
      assert.equal(writes.length,0);
      assert.equal(await el('count-ready').innerText(),mode==='equalPage'?'2':'3');
      if(mode==='equalPage') {
        await el('records').locator('.record').first().locator('summary').click();
        assert.match(await el('records').locator('.record').first().innerText(),/¥15.19/);
      }
      await action('submit').click(); await finished();
      assert.equal(await el('count-success').innerText(),mode==='equalPage'?'2':'3');
      assert.equal(await el('count-skipped').innerText(),mode==='equalPage'?'1':'0');
      assert.equal(writes.length,mode==='equalPage'?2:3); assert.equal(maxInflight,1);
      if(mode==='equalPage') assert.deepEqual(writes.map(body=>body.confirmationList[0].targetSupplierPrice),[1519,1553]);
      assert.match(await el('stage').innerText(),/本轮提交完成/);
    } else if(['noAdjustReply','oldNoAdjust'].includes(mode)) {
      if(mode==='oldNoAdjust') {
        const fingerprint=JSON.stringify(require('../temu-longterm-price-threshold.user.js').buildConfirmPayload(products[0]));
        await page.evaluate(({journalKey,response,fingerprint})=>localStorage.setItem(journalKey,JSON.stringify({101:{status:'pending',productId:101,productName:'测试抱枕 101',response,fingerprint,reason:'旧版误判',time:'2026-12-30'}})),{journalKey:JOURNAL_KEY,response:noAdjustmentReceipt,fingerprint});
        await open(); await tab('receipts').click(); assert.match(await el('receipts').innerText(),/无需调整/); assert.equal(await el('receipts').locator('[data-action=release]').count(),0);
      }
      await action('submit').click(); await finished();
      assert.equal(await el('count-pending').innerText(),'0'); assert.equal(await el('count-skipped').innerText(),'1'); assert.equal(await el('count-success').innerText(),'2');
      assert.equal(writes.length,mode==='noAdjustReply'?3:2); assert.equal(maxInflight,1); assert.match(await el('stage').innerText(),/本轮提交完成/);
      if(mode==='noAdjustReply'||mode==='oldNoAdjust') {
        assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[101].status,JOURNAL_KEY),'skipped');
        await action('submit').click(); await finished(); assert.equal(writes.length,mode==='noAdjustReply'?3:2,'已明确跳过的目标不重发');
      }
    } else if(mode==='isolation') {
      await page.evaluate(()=>localStorage.setItem('agentseller-mall-info-id','999')); await open();
      assert.equal(await host.locator('[data-rule-field=sku]').count(),0,'新店不继承其他店规则');
      await tab('rules').click(); await action('add-rule').click(); await host.locator('[data-rule-field=sku]').fill('24in/60cm'); await host.locator('[data-rule-field=floorPrice]').fill('30');
      await action('save').click(); await el('stage').filter({hasText:'已保存'}).waitFor();
      assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).rules[0].floorPrice,CONFIG_KEY),25);
      assert.equal(writes.length,0);
    } else if(mode==='readStop') {
      await action('preview').click(); while(!readHeld) await new Promise(resolve=>setTimeout(resolve,20)); await action('stop').click(); release(); await finished(); assert.equal(writes.length,0); assert.match(await el('stage').innerText(),/已停止/);
    } else if(mode==='scroll') {
      await action('preview').click(); while(!readHeld) await new Promise(resolve=>setTimeout(resolve,20));
      await host.locator('.body').evaluate(body=>{body.scrollTop=900;});
      const snapshot=()=>host.locator('.body').evaluate(body=>{const top=body.getBoundingClientRect().top;const row=[...body.querySelectorAll('.record')].find(row=>row.getBoundingClientRect().bottom>top);return {id:row.dataset.rowKey,offset:row.getBoundingClientRect().top-top,scroll:body.scrollTop};});
      const before=await snapshot(); release(); await finished(); const after=await snapshot();
      assert.equal(after.id,before.id); assert.ok(Math.abs(after.offset-before.offset)<2,JSON.stringify({before,after})); assert.ok(after.scroll>0); assert.equal(writes.length,0);
    } else if(mode==='logScroll') {
      await action('preview').click(); while(reads.length<20) await new Promise(resolve=>setTimeout(resolve,30));
      await tab('logs').click(); await host.locator('.body').evaluate(body=>{body.scrollTop=150;});
      const snapshot=()=>host.locator('.body').evaluate(body=>{const top=body.getBoundingClientRect().top;const row=[...body.querySelectorAll('.log')].find(row=>row.getBoundingClientRect().bottom>top);return {id:row.dataset.rowKey,offset:row.getBoundingClientRect().top-top,scroll:body.scrollTop};});
      const before=await snapshot(); await finished(); const after=await snapshot();
      assert.equal(after.id,before.id); assert.ok(Math.abs(after.offset-before.offset)<2,JSON.stringify({before,after})); assert.ok(after.scroll>0); assert.equal(writes.length,0);
    } else {
      await action('preview').click(); await finished(); assert.equal(writes.length,0);
      if(mode==='readFail') { assert.match(await el('stage').innerText(),/HTTP 503/); }
      else if(mode==='limit') { assert.match(await el('coverage').innerText(),/未覆盖全部数据/); }
      else if(mode==='pages'||mode==='scroll') {
        assert.equal(await el('count-scanned').innerText(),'85'); assert.equal(await el('records').locator('.record').count(),40);
        await action('next').click(); assert.match(await el('record-note').innerText(),/第 2\/3 页/);
        await el('search').fill('测试抱枕 184'); await el('record-note').filter({hasText:'匹配 1 款'}).waitFor();
        await el('search').fill(''); await el('record-note').filter({hasText:'匹配 85 款'}).waitFor();
        if(mode==='scroll') {
          await host.locator('.body').evaluate(body=>{body.scrollTop=900;});
          const before=await host.locator('.body').evaluate(body=>body.scrollTop);
          await action('export').click(); await page.waitForTimeout(200); assert.equal(await host.locator('.body').evaluate(body=>body.scrollTop),before);
        }
      } else {
        phase=1; await action('submit').click();
        if(['serial','stop','shop','reload','reloadPending'].includes(mode)) {
          while(!writeHeld) await new Promise(resolve=>setTimeout(resolve,20));
          assert.equal(writes.length,1); assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[101].status,JOURNAL_KEY),'pending');
          assert.equal(await host.locator('[data-rule-field=sku]').count(),2);
          if(mode==='stop') await action('stop').click();
          if(mode==='shop') await page.evaluate(()=>localStorage.setItem('agentseller-mall-info-id','999'));
          if(mode==='reloadPending') {
            await page.reload(); release(); await page.addScriptTag({path:file}); await action('open').click(); await finished();
            assert.equal(writes.length,1,'刷新不自动运行'); assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[101].status,JOURNAL_KEY),'pending');
            await action('preview').click(); await finished(); assert.equal(await el('count-pending').innerText(),'1');
            await action('submit').click(); await finished(); assert.equal(writes.filter(body=>body.confirmationList[0].productId===101).length,1);
          } else if(mode==='reload') {
            release(); await finished(); await open(); assert.equal(writes.length,3,'刷新不自动运行');
            await action('preview').click(); await finished(); assert.equal(await el('count-ready').innerText(),'0');
          } else { release(); await finished(); assert.equal(writes.length,mode==='serial'?3:1); }
          assert.equal(maxInflight,1);
        } else {
          await finished();
          if(mode==='changed'||mode==='cancel') assert.equal(writes.length,0);
          else if(mode==='lost'||mode==='partial') {
            assert.equal(writes.length,1); assert.equal(await el('count-pending').innerText(),'1');
            await action('submit').click(); await finished(); assert.ok(writes.every(body=>body.confirmationList[0].productId!==101)||writes.filter(body=>body.confirmationList[0].productId===101).length===1,'待核对商品不重发');
            await action('review').click(); await finished(); assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[101].status,JOURNAL_KEY),'pending');
          } else if(mode==='failed') { assert.equal(writes.length,3); assert.equal(await el('count-failed').innerText(),'3'); }
          else {
            assert.equal(writes.length,1); assert.equal(writes[0].confirmationList[0].targetSupplierPrice,2501); assert.equal(await el('count-success').innerText(),'1');
            const [download]=await Promise.all([page.waitForEvent('download'),action('export').click()]);
            const csv=fs.readFileSync(await download.path(),'utf8'); assert.ok(csv.includes('¥25.01')&&csv.includes('本次结果'));
            await page.screenshot({path:'/tmp/temu-longterm-preview.png'});
            await action('submit').click(); await finished(); assert.equal(writes.length,1,'成功目标不重复提交');
          }
        }
      }
    }
    assert.deepEqual(errors,[]); console.log(mode+' PASS');
  } finally { release(); await context.close(); }
}
(async()=>{ const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined)});
  try { for(const mode of process.argv.length>2?process.argv.slice(2):['mixed','import','extract','changed','cancel','serial','stop','lost','partial','failed','unchangedPrice','equalPage','noAdjustReply','oldNoAdjust','shop','lock','quota','reload','reloadPending','receipts','isolation','readStop','readFail','limit','pages','scroll','logScroll','compact']) await scenario(browser,mode); }
  finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

