// ==UserScript==
// @name         TEMU 批量设置定制区域
// @namespace    https://github.com/Frank-jpeg/scriptcat-temu-noexe
// @version      1.1.0
// @description  商品列表逐款框选图片定制区域，默认第 2 张轮播图，后台保存并将每个尺码库存补到 6000。
// @match        https://agentseller.temu.com/goods/*
// @updateURL    https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-custom-region.user.js
// @downloadURL  https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-custom-region.user.js
// @grant        GM_info
// @noframes
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';
  const host = document.createElement('div');
  host.id = 'temu-custom-region';
  if (document.getElementById(host.id)) return;
  const ui = host.attachShadow({mode:'open'});
  const $ = id => ui.getElementById(id);
  const shop = () => localStorage.getItem('agentseller-mall-info-id');
  const onList = () => /^\/goods\/list\/?$/.test(location.pathname);
  const bindingPath = 'product/customization/template/';
  const version = typeof GM_info === 'undefined' ? '1.1.0' : GM_info.script.version;
  let mall, current, busy = false, scanning = false, finding = false, pageNo = 0, timer, completed = 0;
  const queue = new Map(), ignored = new Set();
  const check = (ok, msg) => { if (!ok) throw new Error(msg); };
  const validId = n => /^\d+$/.test(n) && Number.isSafeInteger(+n) && +n > 0;
  function guard() {
    check(onList() && validId(mall) && mall === shop(), '店铺或页面已变化，请回到商品列表刷新后再操作');
  }
  function post(path, body, label) {
    guard();
    return new Promise((resolve,reject) => {
      const x = new XMLHttpRequest();
      const fail = msg => reject(new Error(label + ' · ' + String(msg).slice(0,180)));
      x.open('POST',path);
      x.setRequestHeader('mallid',mall);
      const form = body instanceof FormData;
      if (!form) x.setRequestHeader('Content-Type','application/json');
      x.responseType = 'json';
      x.timeout = form ? 60000 : 20000;
      x.ontimeout = () => fail('超时');
      x.onerror = x.onabort = () => fail('连接中断');
      x.onload = () => {
        const data = x.response;
        if (x.status < 200 || x.status >= 300 || !data || data.success === false ||
            (path.startsWith('/visage-agent-seller/') && data.success !== true)) {
          fail(data?.errorMsg || data?.error_msg || 'HTTP ' + x.status + '，回执异常');
        } else resolve(data);
      };
      x.send(form ? body : JSON.stringify(body));
    });
  }
  const api = async (path,body,label) => (await post('/visage-agent-seller/'+path,body,label)).result;
  async function list(page,id) {
    const result = await api('product/skc/pageQuery',{page,pageSize:50,...(id ? {productIds:[id]} : {})},'查询商品');
    check(Array.isArray(result?.pageItems),'商品列表格式异常');
    return result;
  }
  function reason(row) {
    if (+row.removeStatus === 1) return '已删除';
    const p = row.productPersonalization;
    if (+p?.personalizationSwitch !== 1) return '未开启定制';
    if (p.personalizationTmp?.previewImages?.length || p.personalizationTmp?.maxWordCount ||
        row.productSkuSummaries?.some(s=>s.productSkuSaleExtAttr?.productSkuCustomizationTmpl?.templateIds?.length)) return '已有定制配置';
    return '';
  }
  async function bindings(productId) {
    const res = await api(bindingPath+'query',{productId},'核对尺码模板');
    const groups = res?.skcCustomizationTmplList;
    check(groups?.length===1,'仅支持单 SKC，请在平台核对');
    const skus = groups[0].skuCustomizationTmplList;
    check(Array.isArray(skus) && skus.length && skus.every(s=> validId(s?.productSkuId) &&
      Object.hasOwn(s,'productSkuCustomizationTmpl') && (s.productSkuCustomizationTmpl === null || Array.isArray(s.productSkuCustomizationTmpl?.templateIds))), '尺码或绑定状态不完整');
    check(new Set(skus.map(s=>+s.productSkuId)).size === skus.length,'尺码 ID 重复');
    return skus;
  }
  const ids = skus => skus.map(s=>String(s.productSkuId)).sort().join(',');
  const attached = s => s.productSkuCustomizationTmpl?.templateIds || [];
  async function inspect(row) {
    const productId = +row.productId;
    const data = await api('product/query',{productId,productEditTaskUid:''},'读取轮播图');
    check(+data?.productId===productId && +data.productWhExtAttr?.personalizationSwitch===1,'详情未确认定制开关，请核对商品');
    const images = data.carouselImageUrls;
    check(Array.isArray(images) && images.length,'无轮播图');
    const skus = await bindings(productId);
    check(ids(row.productSkuSummaries || [])===ids(skus),'列表与定制页尺码不一致，请重新查询');
    return {row,productId,images,skus};
  }
  const key = id => 'temu_custom_region_v1:'+mall+':'+id;
  const pending = id => JSON.parse(localStorage.getItem(key(id)) || 'null');
  function record(id,entry) {
    localStorage.setItem(key(id),JSON.stringify({...entry,time:Date.now()}));
  }
  async function verify(id,entry) {
    const skus = await bindings(id);
    guard();
    check(validId(entry.templateId) && entry.ids===ids(skus) && skus.every(s=>attached(s).length===1 && String(attached(s)[0])===String(entry.templateId)), '尚未确认全部尺码绑定，请到平台核对，勿重复保存');
  }
  const target=6000;
  const stockPath='/darwin-mms/api/kiana/foredawn/sales/stock/updateMmsProductSalesStock';
  async function stockPlan(id,entry) {
    const rows=(await list(1,id)).pageItems;
    guard();
    const row=rows[0];
    check(rows.length===1 && +row.productId===id && +row.productSkcId===entry.skc &&
      +row.removeStatus!==1 && +row.productPersonalization?.personalizationSwitch===1 && !row.productSemiManaged,
      '全托商品或 SKC 状态变化，请核对库存');
    const skus=row.productSkuSummaries;
    check(Array.isArray(skus) && ids(skus)===entry.ids,'尺码有变化，请核对库存');
    const changes=[];
    for(const sku of skus) {
      const n=sku.virtualStock;
      check(Number.isSafeInteger(n) && n>=0,'库存不明，请在平台核对');
      if(n>=target) continue;
      check(+sku.virtualStockLimitType!==1 && !sku.stockLockDetailList?.some(x=>+x.lockType===1),
        'SKU '+sku.productSkuId+' 限制增加库存，请在平台核对');
      changes.push({productSkuId:sku.productSkuId,currentStockAvailable:n,virtualStockDiff:target-n});
    }
    return changes;
  }
  async function confirmStock(id,entry) {
    for(const wait of [0,800,1800]) {
      if(wait) await new Promise(resolve=>setTimeout(resolve,wait));
      if(!(await stockPlan(id,entry)).length) return;
    }
    throw new Error('未确认全部尺码达到 6000，请到平台核对库存，勿重复增加');
  }
  async function fillStock(id,entry) {
    entry.phase='区域已绑定，查询库存';record(id,entry); progress(entry.phase);
    const changes=await stockPlan(id,entry);
    if(changes.length) {
      entry.phase='区域已绑定，库存提交';record(id,entry); progress(entry.phase);
      const reply=await post(stockPath,{productId:id,skcVirtualStockChangeDTOList:[{
        productSkcId:entry.skc,stockUpdateSource:1,skuVirtualStockChangeList:changes
      }]},'补库存');
      check(reply.success===true,'库存回执异常');
      progress('回读库存');await confirmStock(id,entry);
    }
    guard();localStorage.removeItem(key(id));
  }

  function imageURL(value) {
    const url = new URL(value);
    check(url.protocol==='https:' && /(^|\.)kwcdn\.com$/.test(url.hostname),'非预期商品图片地址');
    return url.href;
  }
  async function loadImage(url) {
    const blob = await new Promise((resolve,reject)=>{
      const x = new XMLHttpRequest();
      x.open('GET',imageURL(url));
      x.responseType='blob'; x.timeout=18000;
      const fail=()=>reject(new Error('图片读取失败，请换图或重试'));
      x.onload=()=>x.status===200 && x.response?.size ? resolve(x.response) : fail();
      x.onerror=x.ontimeout=x.onabort=fail;
      x.send();
    });
    check(blob.size<3*1024*1024,'背景图须小于 3 MB，请换图');
    const img = new Image();
    img.src=URL.createObjectURL(blob);
    try { await img.decode(); } finally { URL.revokeObjectURL(img.src); }
    check([img.naturalWidth,img.naturalHeight].every(n=>n>=800 && n<=2000),'背景图宽高须在 800–2000 像素之间，请换图');
    return img;
  }
  async function uploadMask(img,boxes) {
    const layer=document.createElement('canvas');
    layer.width=img.naturalWidth; layer.height=img.naturalHeight;
    const ctx=layer.getContext('2d');
    ctx.drawImage(img,0,0);
    // 平台按闭区间判断像素，右、下边界也透明。
    for(const b of boxes) ctx.clearRect(b.x,b.y,b.width+1,b.height+1);
    const blob=await new Promise(resolve=>layer.toBlob(resolve,'image/png'));
    check(blob?.size && blob.size<5*1024*1024,'生成 PNG 失败或超过 5 MB，请换图');
    const params='?sdk_version=js-0.0.40&tag_name=product-material-tag';
    const sig=await post('/general_auth/get_signature'+params+'&scene_id=agent-seller',{bucket_tag:'product-material-tag'},'获取图片上传许可');
    check(sig?.signature,'未获得上传许可');
    const form=new FormData();
    form.append('url_width_height','true'); form.append('image',blob,'mask.png'); form.append('upload_sign',sig.signature);
    const uploaded=await post('/api/galerie/v3/store_image'+params,form,'上传区域图');
    return imageURL(uploaded.url);
  }
  function overlaps(boxes) {
    return boxes.some((b,i)=>boxes.slice(0,i).some(a=>a.x<=b.x+b.width && b.x<=a.x+a.width && a.y<=b.y+b.height && b.y<=a.y+a.height));
  }
  async function submit(item) {
    const {productId,images,index,skus,img,boxes}=item;
    guard();
    check(!pending(productId),'已有待核对记录');
    check(img && boxes.length && !overlaps(boxes),'请检查框选区域');
    progress('正在核对定制状态、图片和尺码…');
    const rows=(await list(1,productId)).pageItems;
    check(rows.length===1 && +rows[0].productId===productId,'未查到唯一商品');
    check(validId(item.row.productSkcId) && +rows[0].productSkcId===+item.row.productSkcId && !rows[0].productSemiManaged,'仅支持相同 SKC 的全托商品');
    const why=reason(rows[0]);
    check(!why,why+'，已停止保存');
    const fresh=await inspect(rows[0]);
    check(fresh.images[index]===images[index] && ids(fresh.skus)===ids(skus),'图片或尺码有变化，请刷新后重画');
    check(!fresh.skus.some(s=>attached(s).length),'已有尺码绑定，已停止保存');
    guard(); progress('正在生成并上传区域图…');
    const mask=await uploadMask(img,boxes);
    const regions=boxes.map(({x,y,width,height})=>({position:{x,y},dimension:{width,height},elements:[{require:true,type:1,maxSize:15728640}]}));
    const surfaces=[{baseImage:{imageUrl:images[index]},maskImage:{imageUrl:mask},regions}];
    guard(); check(!pending(productId),'已有待核对记录');
    const entry={skc:+item.row.productSkcId,ids:ids(skus),phase:'创建模板'};
    progress('正在创建模板…'); record(productId,entry);
    const created=await api('customization/template/add',{productId,surfaces,templateType:3},entry.phase);
    check(validId(created?.templateId),'未返回有效模板 ID');
    entry.templateId=created.templateId; entry.phase='绑定前复查'; record(productId,entry);
    const latest=await bindings(productId);
    check(ids(latest)===entry.ids && !latest.some(s=>attached(s).length),'尺码或已有绑定发生变化，未覆盖');
    guard(); progress('正在绑定所有尺码…'); entry.phase='绑定尺码'; record(productId,entry);
    const editSkuCustomizationTmplList=skus.map(s=>({productSkuId:s.productSkuId,templateIds:[entry.templateId]}));
    await api(bindingPath+'edit',{productId,editSkuCustomizationTmplList},entry.phase);
    progress('正在回读绑定结果…');
    await verify(productId,entry);
    await fillStock(productId,entry);
  }
  ui.innerHTML = `
    <style>
    :host{all:initial;font:14px/1.55 system-ui,'PingFang SC',sans-serif;color:#172d39}
    *{box-sizing:border-box} [hidden]{display:none!important}
    button,input{font:inherit;color:inherit;background:white;padding:6px 11px;border:1px solid #ccd8da;border-radius:7px;min-width:0}
    button{cursor:pointer}button:enabled:hover{border-color:#08766f;background:#effaf8}button:disabled{opacity:.45;cursor:default}
    button.primary{background:#08766f;color:white;border-color:#08766f;font-weight:600}button.primary:enabled:hover{background:#065d59}
    #launch{position:fixed;z-index:2147483600;right:12px;bottom:22%;padding:10px 14px;box-shadow:0 3px 14px #10343636}
    dialog{color:inherit;background:#fff;border:0;border-radius:15px;width:min(1100px,97vw);height:min(865px,96vh);max-height:96vh;max-width:97vw;padding:0;box-shadow:0 12px 60px #17243144}
    dialog::backdrop{background:#13263280}dialog[open]{display:flex;flex-direction:column;overflow:auto}
    header,nav,footer,.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    header,nav,footer{padding:12px 18px;border-bottom:1px solid #e4ebee}header b{font-size:18px}
    .muted,small,#range{color:#60727e;font-size:13px}.spacer{flex:1}#spu{width:150px}
    main{flex:1;display:grid;grid-template-columns:minmax(300px,1fr) 300px;min-height:345px}
    #stage{background:#eaf0f2;display:grid;place-items:center;position:relative;min-width:0;overflow:hidden}
    canvas{position:absolute;touch-action:none;cursor:crosshair;box-shadow:0 3px 12px #14324516;outline:none}
    aside{padding:18px;overflow:auto}#name{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
    #identity{font-size:16px;font-weight:650}#specs,#name{margin-top:5px}hr{border:none;border-top:1px solid #e4ebee;margin:16px 0}
    #images{display:flex;gap:5px;flex-wrap:wrap;margin:8px 0}#images button{padding:1px;position:relative;overflow:hidden}#images img{display:block;width:45px;height:45px;object-fit:contain}
    #images span{position:absolute;bottom:0;right:0;padding:0 4px;background:#123c47bc;color:#fff;font-size:11px}
    #images [aria-pressed=true],#regions [aria-pressed=true]{border-color:#08766f;box-shadow:0 0 0 1px #08766f}
    #regions{display:grid;gap:6px;margin:12px 0}#regions button{text-align:left;font-variant-numeric:tabular-nums;font-size:13px}
    footer{border-top:1px solid #e4ebee;min-height:66px}#status{flex:1;min-width:160px;color:#06645e;overflow-wrap:anywhere}#status.bad,#range.bad{color:#af361a}
    #save{padding:10px 16px}#empty{padding:24px;color:#556a74;text-align:center}#stats{font-weight:600;color:#08766f}
    @media(max-width:780px){main{grid-template-columns:minmax(230px,1fr) 240px}aside{padding:10px}}
    #tasks{padding:6px 18px;color:#075e57;background:#eff9f7;font-size:13px}
    #problems{color:#a53d16}summary{cursor:pointer}#log{max-height:88px;overflow:auto}
    </style>
    <button id="launch" class="primary" hidden>定制区域</button>
    <dialog id="panel" aria-label="批量设置定制区域">
      <header><b>批量设置定制区域</b><small id="shop"></small><span class="spacer"></span><span id="stats"></span><button id="close">收起</button></header>
      <nav><button id="refresh">刷新最新 50 款</button><button id="older">再查 50 款</button><input id="spu" placeholder="输入 SPU ID" inputmode="numeric"><button id="find">查找</button><span id="range"></span></nav>
      <div id="tasks"><b>每个尺码补至 6000　</b><span id="background">保存后可继续框选下一款</span>
        <details id="problems" hidden><summary id="issues"></summary><div id="log"></div></details></div>
      <main><div id="stage"><div id="empty">暂无待处理商品</div><canvas id="canvas" tabindex="0" hidden></canvas></div>
      <aside><div id="identity"></div><div id="name" class="muted"></div><div id="specs"></div>
        <hr><b>背景图</b>　<small id="size">默认第 2 张</small><div id="images"></div>
        <hr><div class="row"><b>定制区域</b><span class="spacer"></span><small>买家必须上传图片</small></div>
        <div class="muted">拖动框选头部，双人画两个框。拖框移动，拖角缩放，两个框之间留空隙。</div>
        <div id="regions"></div><div class="row"><button id="undo">撤销</button><button id="remove">删除选中</button><button id="clear">清空</button></div>
      </aside></main>
      <footer><div role="status" id="status"></div><button id="verify" hidden>复查结果</button><button id="skip">跳过</button><button id="save" class="primary">保存并下一款　Enter</button></footer>
    </dialog>`;
  document.body.appendChild(host);
  const panel=$('panel'), canvas=$('canvas'), ctx=canvas.getContext('2d');
  let selected=-1, drag=null, undo=[], lastResult='';
  function status(msg, bad=false) {
    $('status').textContent=msg; $('status').classList.toggle('bad',bad);
  }
  function range(msg,bad=false) {
    $('range').textContent=msg; $('range').classList.toggle('bad',bad);
  }
  function controls() {
    const locked=busy || finding || !!drag;
    const count=current?.boxes.length || 0;
    $('stats').textContent='待处理 '+(queue.size+Number(!!current))+'　后台 '+jobs.size+'　已核实 '+completed;
    for(const id of ['refresh','find','older']) $(id).disabled=locked || scanning;
    $('skip').disabled=locked || !current;
    $('verify').hidden=!current?.pending;
    $('verify').disabled=locked;
    $('close').disabled=locked;
    $('undo').disabled=locked || !undo.length;
    $('remove').disabled=locked || selected<0;
    $('clear').disabled=locked || !count;
    $('save').textContent=jobs.size>=8?'后台已满，请稍候':'保存并下一款　Enter';
    $('save').disabled=locked || jobs.size>=8 ||  !current?.img || !count || !!current.pending || overlaps(current.boxes);
    if(current?.pending) {
      for(const id of ['undo','remove','clear']) $(id).disabled=true;
    }
    for(const b of ui.querySelectorAll('#images button,#regions button')) b.disabled=locked || !!current?.pending;
  }
  function resize() {
    if (!current?.img || !panel.open) return;
    const stage=$('stage');
    const scale=Math.min((stage.clientWidth-24)/canvas.width,(stage.clientHeight-24)/canvas.height);
    canvas.style.width=canvas.width*scale+'px'; canvas.style.height=canvas.height*scale+'px';
    paint();
  }
  new ResizeObserver(resize).observe($('stage'));
  const corners=b=>[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]];
  function paint() {
    if(!current?.img) return;
    const unit=canvas.width/(canvas.getBoundingClientRect().width || canvas.width);
    ctx.clearRect(0,0,canvas.width,canvas.height); ctx.drawImage(current.img,0,0);
    current.boxes.forEach((b,i)=>{
      const color=overlaps(current.boxes)?'#cc3115':i===selected?'#0066db':'#00856f';
      ctx.strokeStyle=color; ctx.fillStyle=color+'20'; ctx.lineWidth=2*unit;
      ctx.fillRect(b.x,b.y,b.width,b.height); ctx.strokeRect(b.x,b.y,b.width,b.height);
      ctx.fillStyle=color; ctx.fillRect(b.x,b.y,22*unit,21*unit);
      ctx.font='bold '+13*unit+'px sans-serif';ctx.fillStyle='white';ctx.fillText(i+1,b.x+6*unit,b.y+15*unit);
      if(i===selected) for(const [x,y] of corners(b)) {
        ctx.fillRect(x-4*unit,y-4*unit,8*unit,8*unit);ctx.strokeRect(x-4*unit,y-4*unit,8*unit,8*unit);
      }
    });
  }
  function redraw() {
    paint(); $('regions').replaceChildren();
    current?.boxes.forEach((b,i)=>{
      const btn=document.createElement('button'); btn.setAttribute('aria-pressed',i===selected);
      btn.textContent=(i+1)+'　起点 '+b.x+', '+b.y+'　'+b.width+' × '+b.height;
      btn.onclick=()=>{selected=i;redraw();canvas.focus()}; $('regions').append(btn);
    });
    if(current?.img && !busy && !current.pending) {
      const clash=overlaps(current.boxes);
      status(clash?'框重叠或相接，请挪开后再保存':(lastResult || '请确认白底图和框选位置')+'　将应用到全部 '+current.skus.length+' 个 SKU',clash);
    }
    controls();
  }
  const clamp=(v,max)=>Math.max(0,Math.min(max,v));
  function point(e) {
    const r=canvas.getBoundingClientRect();
    return [clamp(Math.round((e.clientX-r.left)*canvas.width/r.width),canvas.width),clamp(Math.round((e.clientY-r.top)*canvas.height/r.height),canvas.height)];
  }
  function remember(boxes) { undo.push(boxes); if(undo.length>50) undo.shift(); }
  canvas.onpointerdown=e=>{
    if(busy || finding || drag || e.button!==0 || !current?.img || current.pending) return;
    const [x,y]=point(e), boxes=current.boxes, before=boxes.slice();
    const tolerance=9*canvas.width/canvas.getBoundingClientRect().width;
    let corner=-1;
    selected=boxes.findIndex(b=>{
      corner=corners(b).findIndex(([a,c])=>Math.hypot(a-x,c-y)<=tolerance);
      return corner>=0;
    });
    if(selected<0) selected=boxes.findIndex(b=>x>=b.x && x<=b.x+b.width && y>=b.y && y<=b.y+b.height);
    if(selected<0 && boxes.length>=10) {redraw();status('最多添加 10 个区域',true);return;}
    const original=boxes[selected];
    const anchor=corner>=0?corners(original)[3-corner]:[x,y];
    if(!original) selected=boxes.push({x,y,width:0,height:0})-1;
    drag={id:e.pointerId,before,anchor,move:corner<0 && original};
    canvas.setPointerCapture(e.pointerId); canvas.focus(); controls(); paint();
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId) return;
    const [x,y]=point(e), {move:b,anchor:[a,c]}=drag;
    current.boxes[selected]=b ? {...b,x:clamp(b.x+x-a,canvas.width-b.width),y:clamp(b.y+y-c,canvas.height-b.height)} :
      {x:Math.min(a,x),y:Math.min(c,y),width:Math.abs(x-a),height:Math.abs(y-c)};
    paint();
  };
  function endDrag(cancel) {
    if(!drag) return;
    const b=current.boxes[selected];
    if(cancel || !b.width || !b.height) current.boxes=drag.before;
    else if(JSON.stringify(drag.before)!==JSON.stringify(current.boxes)) remember(drag.before);
    selected=Math.min(selected,current.boxes.length-1); drag=null; redraw();
  }
  canvas.onpointerup=e=>{if(drag?.id===e.pointerId){canvas.onpointermove(e);endDrag(false)}};
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(drag?.id===e.pointerId) endDrag(true)};
  $('undo').onclick=()=>{current.boxes=undo.pop();selected=current.boxes.length-1;redraw()};
  $('remove').onclick=()=>{remember(current.boxes.slice());current.boxes.splice(selected,1);selected=current.boxes.length-1;redraw()};
  $('clear').onclick=()=>{remember(current.boxes);current.boxes=[];selected=-1;redraw()};
  function resetCanvas() {
    selected=-1; undo=[]; canvas.hidden=true; $('empty').hidden=false;
    $('regions').replaceChildren(); $('size').textContent='默认第 2 张';
    if(current) { current.boxes=[]; current.img=null; }
  }
  async function choose(index,cached) {
    guard();
    if(current.img && current.index===index) return;
    if(current.boxes.length && !confirm('换图会清空当前框选，继续吗？')) return;
    resetCanvas(); current.index=index;
    Array.from($('images').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
    check(current.images[index],'没有第 2 张图，请从右侧选择白底图');
    $('empty').textContent='正在读取原图…';
    status('正在读取第 '+(index+1)+' 张轮播图…');
    const img=cached || await loadImage(current.images[index]);
    guard(); current.img=img;
    canvas.width=img.naturalWidth; canvas.height=img.naturalHeight;
    $('size').textContent='图 '+(index+1)+' · '+canvas.width+' × '+canvas.height;
    $('empty').hidden=true; canvas.hidden=false; resize(); canvas.focus();
    status((lastResult || '请确认白底图，拖动鼠标画框')+'　将应用到全部 '+current.skus.length+' 个 SKU');
  }
  function showProduct(row) {
    $('identity').textContent=row?'SPU '+row.productId:'';
    $('name').textContent=row?[row.extCode,row.productName].filter(Boolean).join(' · '):'';
    $('specs').textContent=''; $('images').replaceChildren(); resetCanvas();
  }
  function waitForCheck(entry,msg='') {
    current.pending=entry;
    const note=entry.templateId?'模板 '+entry.templateId+'，点复查结果':'请在平台核对，勿重复提交';
    status([msg,entry.phase+'待核对',note].filter(Boolean).join(' · '),true);
    if(canvas.hidden) $('empty').textContent='此款有待核对记录，已拦截重复提交';
  }
  function preload() {
    if(!panel.open || !current?.img || current.pending || busy || finding || shop()!==mall) return;
    const row=queue.values().next().value;
    if(!row || preview?.row===row || pending(+row.productId)) return;
    const task={row};
    preview=task;
    task.ready=(async()=>{
      const item=await inspect(row);
      if(!item.skus.some(s=>attached(s).length) && item.images[1]) {
        task.img=await loadImage(item.images[1]);
      }
      return item;
    })().catch(()=>null);
  }
  async function next() {
    current=null; showProduct(null);
    while(queue.size) {
      guard();
      const [id,row]=queue.entries().next().value;
      queue.delete(id); current={row,productId:id,boxes:[]}; showProduct(row);
      $('empty').textContent='正在核对 SPU '+id+'…'; controls();
      const entry=pending(id);
      if(entry) {waitForCheck(entry);return;}
      const cached=preview?.row===row?preview:null;
      preview=null;
      const item=(await cached?.ready) || await inspect(row);
      guard();
      if(item.skus.some(s=>attached(s).length)) {
        ignored.add(id);lastResult='SPU '+id+' 已有绑定，已跳过'; current=null;showProduct(null);continue;
      }
      Object.assign(current,item);
      $('specs').textContent=item.skus.map(s=>s.productSkuSpecList?.map(p=>p.specName).join('/') || s.productSkuId).join(' · ');
      item.images.forEach((url,i)=>{
        const btn=document.createElement('button'),img=new Image(),num=document.createElement('span');
        btn.title='轮播图 '+(i+1);num.textContent=i+1; img.alt='图 '+(i+1);
        try { img.crossOrigin='anonymous';img.src=imageURL(url); } catch { img.alt='无效'; }
        btn.append(img,num); btn.onclick=()=>run(()=>choose(i)); $('images').append(btn);
      });
      controls(); await choose(1,cached?.img); return;
    }
    $('empty').textContent='当前队列已空，可按 SPU 查找或继续查询历史商品';
    status(lastResult || '未找到待处理款，面板打开期间每 30 秒检查最新 50 款');
  }
  async function run(action) {
    if(busy || finding || drag) return;
    busy=true; controls();
    try { guard(); await action(); }
    catch(e) {
      const entry=current && pending(current.productId);
      if(entry) waitForCheck(entry,e.message);
      else {
        status(e.message,true);
        if(canvas.hidden) $('empty').textContent=e.message;
      }
    } finally { busy=false; controls(); preload(); }
  }
  function stopPolling() { clearInterval(timer); timer=null; }
  function poll() {
    stopPolling();
    timer=setInterval(()=>{
      if(panel.open && !document.hidden && !busy && !scanning && !drag) scan('auto');
    },30000);
  }
  async function scan(mode) {
    if(scanning || busy || drag) return;
    const exact=mode==='find', page=mode==='older'?pageNo+1:1;
    const value=$('spu').value.trim();
    if(exact && !validId(value)) {range('请输入有效 SPU ID',true);return;}
    if(page>200) {range('已到查询上限，请按 SPU 查找',true);return;}
    scanning=true; finding=exact; controls();range('正在查询…');
    try {
      const {pageItems,total}=await list(page,exact?+value:null);
      guard();
      const rows=pageItems.filter(r=>validId(r.productId) && (!exact || +r.productId===+value));
      if(exact) {
        if(jobs.has(+value)) {range('该款正在后台保存');return;}
        if(rows.length!==1) {range(rows.length?'多个 SKC，请在平台核对':'暂未查到，请稍后重查',true);return;}
        if(current?.productId===+value && current.img) {range('已在当前画布');return;}
        const why=reason(rows[0]);
        if(why && !pending(+value)) {range(why+'，已跳过');return;}
        if(current?.boxes.length && !confirm('查找其他商品会清空本款框选，继续吗？')) {range('保留当前商品');return;}
        if(current && current.productId!==+value) queue.set(current.productId,current.row);
        ignored.delete(+value);queue.delete(+value);
        const rest=Array.from(queue);queue.clear();queue.set(+value,rows[0]);
        for(const [id,row] of rest) queue.set(id,row);
        current=null;lastResult='';range('已定位 SPU '+value);
      } else {
        pageNo=Math.max(page,pageNo);
        let added=0;
        for(const row of rows) {
          const id=+row.productId;
          if(current?.productId===id || ignored.has(id) || queue.has(id)) continue;
          if(reason(row) && !pending(id)) continue;
          queue.set(id,row);added++;
        }
        range('第 '+page+' 页 · '+rows.length+' 条 / 共 '+(total ?? '未知')+' 条 · 新增 '+added+' 款');
      }
      if(!timer && panel.open) poll();
      finding=false;
      if(!current && !busy && panel.open) await run(next);
    } catch(e) {stopPolling(); range(e.message+'，已暂停自动查询',true);}
    finally {finding=false;scanning=false;controls();preload();}
  }
  $('refresh').onclick=()=>scan('refresh'); $('older').onclick=()=>scan('older'); $('find').onclick=()=>scan('find');
  $('skip').onclick=()=>run(async()=>{
    if(current.boxes.length && !current.pending && !confirm('跳过会丢弃当前框选，继续吗？')) return;
    ignored.add(current.productId);lastResult='已跳过 SPU '+current.productId+'，可按 SPU 重新查找';await next();
  });
  // 后台只消费点击保存时的快照，不引用下一款的画布。
  const jobs=new Map(), problems=new Map();
  let working=false, stage='', latest='', preview;
  function progress(msg) {
    stage=msg;
    const active=jobs.keys().next().value;
    $('background').textContent=active?'SPU '+active+' · '+stage+'　请勿刷新或关闭此页':latest;
    $('problems').hidden=!problems.size;
    $('issues').textContent='异常 '+problems.size+' 款';
    $('launch').textContent='定制区域'+(jobs.size?' · 后台 '+jobs.size:'')+(problems.size?' · 异常 '+problems.size:'');
    controls();
  }
  function report() {
    $('log').replaceChildren();
    for(const [id,why] of problems) {
      const line=document.createElement('div');
      line.textContent='SPU '+id+' · '+why;
      $('log').append(line);
    }
  }
  async function lockedTask(id,work) {
    if(!navigator.locks) return work();
    return navigator.locks.request(key(id),{ifAvailable:true},lock=>{
      check(lock,'其他标签页正在保存本款，请稍后核对'); return work();
    });
  }
  async function drain() {
    if(working) return;
    working=true;
    try {
      while(jobs.size) {
        const [id,item]=jobs.entries().next().value;
        try {
          await lockedTask(id,()=>submit(item));
          completed++; latest='SPU '+id+' · 区域已绑定，全部尺码库存已达 6000';
        } catch(e) {
          const entry=pending(id);
          const hint=entry?entry.phase+'待核对，输入 SPU 查找复查':'未提交模板，输入 SPU 重新查找';
          problems.set(id,hint+' · '+e.message);report();
          latest='SPU '+id+' · '+hint;
        } finally {
          jobs.delete(id);progress('排队中');
        }
      }
    } finally { working=false; }
  }
  window.addEventListener('beforeunload',e=>{
    if(jobs.size) {e.preventDefault(); e.returnValue='';}
  });
  function enqueue() {
    const id=current.productId;
    check(!jobs.has(id) && !pending(id),'该款正在处理或待核对');
    check(jobs.size<8,'后台已有 8 款，请稍后再保存');
    jobs.set(id,{...current,boxes:current.boxes.map(b=>({...b}))});
    ignored.add(id);problems.delete(id);report();lastResult='';
    progress(stage || '排队中');
    const moving=next();
    void drain();
    return moving;
  }
  async function recheck() {
    const {productId:id,pending:entry}=current;
    await lockedTask(id,async()=>{
      check(!jobs.has(id),'仍在后台处理');
      await verify(id,entry);
      if(entry.skc) await confirmStock(id,entry);
      guard();localStorage.removeItem(key(id));
    });
    completed++; ignored.add(id);problems.delete(id); report();progress(stage);
    lastResult='SPU '+id+' 复查通过'; await next();
  }
  $('save').onclick=()=>run(enqueue); $('verify').onclick=()=>run(recheck);
  panel.onkeydown=e=>{
    e.stopPropagation();
    if(e.isComposing) return;
    if(e.key==='Enter') {
      if(e.repeat) {e.preventDefault();return;}
      if(e.target===$('spu')) {e.preventDefault();$('find').click();}
      else if(e.target===canvas) {e.preventDefault();$('save').click();}
    } else if(e.target===canvas) {
      if((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='z') {e.preventDefault();$('undo').click();}
      if(['Delete','Backspace'].includes(e.key)) {e.preventDefault();$('remove').click();}
    }
  };
  panel.oncancel=e=>{if(busy || finding || drag) e.preventDefault()};
  panel.onclose=stopPolling; $('close').onclick=()=>panel.close();
  $('launch').onclick=()=>{
    if(!validId(mall)) mall=shop();
    $('shop').textContent='v'+version+'　店铺 '+(mall || '未识别');
    panel.showModal();resize();
    scan('refresh');
  };
  function syncPage() {
    $('launch').hidden=!onList();
    if(panel.open && (!onList() || shop()!==mall)) {
      stopPolling(); status('店铺或页面已变化，请刷新商品列表',true);
      if(!onList() && !busy) panel.close();
    }
  }
  syncPage(); setInterval(syncPage,1000);
})();
