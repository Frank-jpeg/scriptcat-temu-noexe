// ==UserScript==
// @name         TEMU 批量设置定制区域
// @namespace    https://github.com/Frank-jpeg/scriptcat-temu-noexe
// @version      1.2.3
// @description  商品列表逐款框选图片定制区域，默认第 2 张轮播图，横排框选三款，提交后原位补下一款，跨页扫描，后台同时处理两款，不修改库存。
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
  const version = typeof GM_info === 'undefined' ? '1.2.3' : GM_info.script.version;
  let mall, scanning=false, timer, completed=0;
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
    progress(item,'正在核对定制状态、图片和尺码…');
    const rows=(await list(1,productId)).pageItems;
    check(rows.length===1 && +rows[0].productId===productId,'未查到唯一商品');
    check(validId(item.row.productSkcId) && +rows[0].productSkcId===+item.row.productSkcId && !rows[0].productSemiManaged,'仅支持相同 SKC 的全托商品');
    const why=reason(rows[0]);
    check(!why,why+'，已停止保存');
    const fresh=await inspect(rows[0]);
    check(fresh.images[index]===images[index] && ids(fresh.skus)===ids(skus),'图片或尺码有变化，请刷新后重画');
    check(!fresh.skus.some(s=>attached(s).length),'已有尺码绑定，已停止保存');
    guard(); progress(item,'正在生成并上传区域图…');
    const mask=await uploadMask(img,boxes);
    const regions=boxes.map(({x,y,width,height})=>({position:{x,y},dimension:{width,height},elements:[{require:true,type:1,maxSize:15728640}]}));
    const surfaces=[{baseImage:{imageUrl:images[index]},maskImage:{imageUrl:mask},regions}];
    guard(); check(!pending(productId),'已有待核对记录');
    const entry={skc:+item.row.productSkcId,ids:ids(skus),phase:'创建模板'};
    progress(item,'正在创建模板…'); record(productId,entry);
    const created=await api('customization/template/add',{productId,surfaces,templateType:3},entry.phase);
    check(validId(created?.templateId),'未返回有效模板 ID');
    entry.templateId=created.templateId; entry.phase='绑定前复查'; record(productId,entry);
    const latest=await bindings(productId);
    check(ids(latest)===entry.ids && !latest.some(s=>attached(s).length),'尺码或已有绑定发生变化，未覆盖');
    guard(); progress(item,'正在绑定所有尺码…'); entry.phase='绑定尺码'; record(productId,entry);
    const editSkuCustomizationTmplList=skus.map(s=>({productSkuId:s.productSkuId,templateIds:[entry.templateId]}));
    await api(bindingPath+'edit',{productId,editSkuCustomizationTmplList},entry.phase);
    progress(item,'正在回读绑定结果…');
    await verify(productId,entry);
    localStorage.removeItem(key(productId));
  }
  ui.innerHTML = `
    <style>
    :host{all:initial;font:14px/1.5 system-ui,'PingFang SC',sans-serif;color:#17313b}*{box-sizing:border-box}[hidden]{display:none!important}
    button,input,select{font:inherit;color:inherit;padding:6px 10px;background:white;border:1px solid #cbd8dc;border-radius:7px;min-width:0}
    button,select,summary{cursor:pointer}button:disabled{opacity:.45;cursor:default}button:enabled:hover{border-color:#08766f;background:#eaf8f5}.primary{background:#08766f;color:white;border-color:#08766f;font-weight:600}
    #launch{position:fixed;z-index:2147483600;right:12px;bottom:22%;padding:10px 14px;box-shadow:0 3px 14px #10343636}
    dialog{font:inherit;color:inherit;border:0;border-radius:14px;padding:0;width:98vw;height:97vh;max-height:97vh;max-width:98vw;background:#f4f7f8;box-shadow:0 12px 60px #17243144}
    dialog[open]{display:flex;flex-direction:column}dialog::backdrop{background:#13263280}
    header,nav,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 14px;background:white;border-bottom:1px solid #e2eaed}header b{font-size:18px}.spacer{flex:1}
    small,.muted{font-size:12px;color:#667d87}#spu{width:140px}#range{font-size:12px;color:#667d87}#status{font-size:13px;color:#08766f}#stats{color:#08766f;font-weight:600}
    #grid{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:minmax(400px,1fr);gap:10px;padding:10px}
    .card{display:flex;flex-direction:column;background:white;border:1px solid #dce6e9;border-radius:10px;padding:10px;min-width:0;min-height:0}.card[data-stage=done]{border-color:#63b29f}.card[data-stage=error],.card[data-stage=check]{border-color:#d6907a}
    .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.title{font-weight:600}.name{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#647983;font-size:12px;margin:3px 0}.note{font-size:12px;min-height:20px;color:#08766f}.bad{color:#b43d22!important}
    .stage{flex:1;min-height:120px;display:grid;place-items:center;background:#edf3f4;position:relative;margin:6px 0;border-radius:7px;overflow:hidden}
    canvas{display:block;position:absolute;touch-action:none;cursor:crosshair;outline:none;background:white}.empty{text-align:center;font-size:13px;color:#687d86;padding:14px}
    .tools button,.tools select{font-size:12px;padding:5px 8px}.boxes{font-size:12px;color:#5c7380;margin-bottom:5px}.tools{min-height:30px}
    footer{border-top:1px solid #e2eaed;border-bottom:0;font-size:12px}#background{color:#08766f}#log{max-height:90px;overflow:auto}#problems{color:#a03d23}
    #zoom{width:98vw;height:97vh}.zoom-stage{flex:1;height:auto;margin:10px;min-height:180px}#zoom-tools{padding:10px 16px;background:white}.hint{font-size:12px;color:#607982}
    @media(max-width:600px){#grid{grid-template-columns:1fr;grid-template-rows:repeat(3,minmax(400px,1fr))}.card{grid-column:1!important;grid-row:auto!important}}
    </style>
    <button id="launch" class="primary" hidden>定制区域</button>
    <dialog id="panel" aria-label="批量设置定制区域">
      <header><b>批量设置定制区域</b><small id="shop"></small><span class="spacer"></span><span id="stats"></span><button id="close">收起</button></header>
      <nav><button id="all">扫描全部商品</button><button id="stop" hidden>停止扫描</button><button id="refresh">刷新最新 50 条</button><button id="next">下一组 3 款</button>
        <input id="spu" placeholder="输入 SPU ID" inputmode="numeric"><button id="find">查找</button><span id="range"></span>
      </nav>
      <nav><span class="hint">每款独立画框，双人画两个。按 Enter 提交当前款，后台同时处理 2 款。默认第 2 张图，不修改库存。</span></nav>
      <div id="grid"></div>
      <footer><span id="status">正在准备商品…</span><span class="spacer"></span><span id="background"></span><details id="problems" hidden><summary id="issues"></summary><div id="log"></div></details></footer>
    </dialog>
    <dialog id="zoom" aria-label="放大框选"><header><b id="zoom-title"></b><span class="spacer"></span><button id="zoom-close">返回多款</button></header><div id="zoom-stage" class="stage zoom-stage"></div><div id="zoom-tools"></div></dialog>
  `;
  document.body.appendChild(host);
  const panel=$('panel'), zoom=$('zoom');
  const cards=new Map(), jobs=new Map(), problems=new Map(), activeJobs=new Set();
  const maxActiveJobs=2, maxJobs=8;
  let latest='', stopped=false, zoomItem, readers=0;
  const prepQueue=[];
  const editable=item=>item.stage==='ready' && !item.drag;
  function status(msg,bad=false) { $('status').textContent=msg; $('status').classList.toggle('bad',bad); }
  function controls() {
    $('stats').textContent='待处理 '+(queue.size+Array.from(cards.values()).filter(i=>!['done','skipped'].includes(i.stage)).length)+'　后台 '+jobs.size+'　进行中 '+activeJobs.size+'　等待 '+(jobs.size-activeJobs.size)+'　已核实 '+completed;
    for(const id of ['all','refresh','find']) $(id).disabled=scanning || shop()!==mall;
    $('stop').hidden=!scanning; $('next').disabled=!queue.size || !!Array.from(cards.values()).find(i=>i.drag);
    for(const i of cards.values()) update(i);
  }
  function progress(item,msg) {
    if(item&&msg){item.message=msg;item.source.message=msg;update(item.source);}
    const stages=Array.from(activeJobs,id=>'SPU '+id+' · '+jobs.get(id).message);
    $('background').textContent=stages.length?stages.join('　|　')+'　后台完成前请勿刷新':latest;
    $('launch').textContent='定制区域'+(jobs.size?' · 后台 '+jobs.size:'')+(problems.size?' · 异常 '+problems.size:'');
    controls();
  }
  function report() {
    $('problems').hidden=!problems.size; $('issues').textContent='异常 '+problems.size+' 款';$('log').replaceChildren();
    for(const [id,msg] of problems) {const line=document.createElement('div');line.textContent='SPU '+id+' · '+msg+' ';const button=document.createElement('button');button.textContent='查看并处理';button.onclick=()=>{$('spu').value=id;void scan('find');};line.append(button);$('log').append(line);}
  }
  function paint(item,view) {
    const {canvas,container}=view, img=item.img;
    canvas.hidden=!img;
    if(!img) return;
    const w=img.naturalWidth,h=img.naturalHeight;
    if(canvas.width!==w) canvas.width=w;
    if(canvas.height!==h) canvas.height=h;
    const scale=Math.max(.02,Math.min((container.clientWidth-8)/w,(container.clientHeight-8)/h));
    canvas.style.width=w*scale+'px';canvas.style.height=h*scale+'px';
    const ctx=canvas.getContext('2d'),u=1/scale;
    ctx.clearRect(0,0,w,h);ctx.drawImage(img,0,0);
    const clash=overlaps(item.boxes);
    item.boxes.forEach((b,i)=>{
      const color=clash?'#bb371c':i===item.selected?'#0867cf':'#07806b';
      ctx.strokeStyle=color;ctx.fillStyle=color+'20';ctx.lineWidth=2*u;
      ctx.fillRect(b.x,b.y,b.width,b.height);ctx.strokeRect(b.x,b.y,b.width,b.height);
      ctx.fillStyle=color;ctx.fillRect(b.x,b.y,20*u,20*u);ctx.fillStyle='white';ctx.font='bold '+12*u+'px sans-serif';ctx.fillText(i+1,b.x+5*u,b.y+14*u);
      if(i===item.selected) for(const [x,y] of corners(b)) {ctx.fillStyle='white';ctx.fillRect(x-4*u,y-4*u,8*u,8*u);ctx.strokeRect(x-4*u,y-4*u,8*u,8*u);}
    });
  }
  const corners=b=>[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]];
  const clamp=(n,max)=>Math.max(0,Math.min(max,n));
  function remember(item,before) {item.undo.push(before);if(item.undo.length>50)item.undo.shift();}
  function refreshItem(item) {for(const view of item.views) paint(item,view);update(item);controls();}
  function editor(item,container) {
    const canvas=document.createElement('canvas');canvas.tabIndex=0;canvas.setAttribute('aria-label','SPU '+item.productId+' 框选');container.append(canvas);
    const view={canvas,container,observer:new ResizeObserver(()=>paint(item,view))};item.views.add(view);view.observer.observe(container);
    const point=e=>{const r=canvas.getBoundingClientRect();return [clamp(Math.round((e.clientX-r.left)*canvas.width/r.width),canvas.width),clamp(Math.round((e.clientY-r.top)*canvas.height/r.height),canvas.height)];};
    canvas.onpointerdown=e=>{
      if(!editable(item) || e.button!==0 || !item.img) return;
      const [x,y]=point(e),before=item.boxes.slice(),tol=9*canvas.width/canvas.getBoundingClientRect().width;
      let corner=-1;
      item.selected=item.boxes.findIndex(b=>{corner=corners(b).findIndex(([a,c])=>Math.hypot(a-x,c-y)<=tol);return corner>=0;});
      if(item.selected<0)item.selected=item.boxes.findIndex(b=>x>=b.x && x<=b.x+b.width && y>=b.y && y<=b.y+b.height);
      if(item.selected<0 && item.boxes.length>=10){item.message='最多 10 个区域';update(item);return;}
      const original=item.boxes[item.selected],anchor=corner>=0?corners(original)[3-corner]:[x,y];
      if(!original) item.selected=item.boxes.push({x,y,width:0,height:0})-1;
      item.drag={pointer:e.pointerId,canvas,before,anchor,move:corner<0 && original};
      canvas.setPointerCapture(e.pointerId);canvas.focus();refreshItem(item);
    };
    canvas.onpointermove=e=>{
      const d=item.drag;if(!d || d.canvas!==canvas || d.pointer!==e.pointerId)return;
      const [x,y]=point(e),[a,c]=d.anchor,b=d.move;
      item.boxes[item.selected]=b?{...b,x:clamp(b.x+x-a,canvas.width-b.width),y:clamp(b.y+y-c,canvas.height-b.height)}:
        {x:Math.min(a,x),y:Math.min(c,y),width:Math.abs(x-a),height:Math.abs(y-c)};
      for(const v of item.views)paint(item,v);
    };
    function end(e,cancel) {
      const d=item.drag;if(!d || d.canvas!==canvas || d.pointer!==e.pointerId)return;
      if(!cancel)canvas.onpointermove(e);
      const b=item.boxes[item.selected];
      if(cancel || !b.width || !b.height)item.boxes=d.before;
      else if(JSON.stringify(d.before)!==JSON.stringify(item.boxes))remember(item,d.before);
      item.selected=Math.min(item.selected,item.boxes.length-1);item.drag=null;item.message='';refreshItem(item);
    }
    canvas.onpointerup=e=>end(e,false);canvas.onpointercancel=canvas.onlostpointercapture=e=>end(e,true);
    canvas.onkeydown=e=>{
      e.stopPropagation();if(e.isComposing)return;
      if(e.key==='Enter'){e.preventDefault();if(!e.repeat)save(item);}
      if((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='z'){e.preventDefault();undo(item);}
      if(['Backspace','Delete'].includes(e.key)){e.preventDefault();remove(item);}
    };
    paint(item,view);return view;
  }
  function undo(item) {if(!editable(item)||!item.undo.length)return;item.boxes=item.undo.pop();item.selected=item.boxes.length-1;item.message='';refreshItem(item);}
  function remove(item) {if(!editable(item)||item.selected<0)return;remember(item,item.boxes.slice());item.boxes.splice(item.selected,1);item.selected=item.boxes.length-1;item.message='';refreshItem(item);}
  function tools(item,node) {
    node.innerHTML='<div class="boxes"></div><div class="row tools"><select aria-label="选择背景图"></select><button data-action="undo">撤销</button><button data-action="remove">删框</button><button data-action="zoom">放大</button><span class="spacer"></span><button data-action="save" class="primary">提交</button><button data-action="retry" hidden>重试读取</button><button data-action="verify" hidden>复查绑定</button></div>';
    const select=node.querySelector('select');
    if(node===$('zoom-tools'))node.querySelector('[data-action=zoom]').hidden=true;
    select.onchange=()=>changeImage(item,+select.value);
    node.querySelector('[data-action=undo]').onclick=()=>undo(item);node.querySelector('[data-action=remove]').onclick=()=>remove(item);
    node.querySelector('[data-action=zoom]').onclick=()=>enlarge(item);node.querySelector('[data-action=save]').onclick=()=>save(item);
    node.querySelector('[data-action=retry]').onclick=()=>{item.stage='loading';item.message='';prepare(item);update(item);};
    node.querySelector('[data-action=verify]').onclick=()=>recheck(item);
    item.toolsets.add(node);populateImages(item,node);
  }
  function populateImages(item,node) {
    const select=node.querySelector('select');select.replaceChildren();
    (item.images || []).forEach((_,i)=>{const option=document.createElement('option');option.value=i;option.textContent='图 '+(i+1);select.append(option);});select.value=item.index;
  }
  function update(item) {
    if(!item.card)return;
    item.card.dataset.stage=item.stage;
    const clash=overlaps(item.boxes);
    item.note.textContent=item.message || (item.stage==='ready'?(clash?'框重叠或相接，请调整':'可框选 · 全部 '+item.skus.length+' 个 SKU'):item.stage==='loading'?'正在读取背景图…':'');
    item.note.classList.toggle('bad',['error','check'].includes(item.stage)||clash);
    item.empty.hidden=!!item.img;item.empty.textContent=item.message || '正在准备白底图…';
    for(const node of item.toolsets) {
      node.querySelector('.boxes').textContent='区域 '+item.boxes.length+(item.img?' · '+item.img.naturalWidth+' × '+item.img.naturalHeight:'');
      node.querySelector('select').disabled=!editable(item);node.querySelector('select').value=item.index;
      node.querySelector('[data-action=undo]').disabled=!editable(item)||!item.undo.length;
      node.querySelector('[data-action=remove]').disabled=!editable(item)||item.selected<0;
      node.querySelector('[data-action=zoom]').disabled=!item.img || !!item.drag;
      const saveBtn=node.querySelector('[data-action=save]');saveBtn.disabled=!editable(item)||!item.boxes.length||clash||jobs.size>=maxJobs||shop()!==mall;
      saveBtn.textContent=item.stage==='queued'?'后台保存中':item.stage==='done'?'已核实':'提交';
      node.querySelector('[data-action=retry]').hidden=item.stage!=='error'||!!pending(item.productId);
      node.querySelector('[data-action=verify]').hidden=item.stage!=='check';
    }
  }
  function addCard(row) {
    const item={row,productId:+row.productId,boxes:[],undo:[],selected:-1,index:1,stage:'loading',message:'',views:new Set(),toolsets:new Set(),skus:[]};
    item.slot=[0,1,2].find(n=>!Array.from(cards.values()).some(i=>i.slot===n));
    cards.set(item.productId,item);
    const card=document.createElement('section');card.className='card';card.dataset.id=item.productId;card.style.gridColumn=item.slot+1;card.style.gridRow=1;
    card.innerHTML='<div class="title"></div><div class="name"></div><div class="note"></div><div class="stage"><div class="empty"></div></div><div class="card-tools"></div>';
    item.card=card;item.note=card.querySelector('.note');item.empty=card.querySelector('.empty');
    card.querySelector('.title').textContent='SPU '+item.productId;card.querySelector('.name').textContent=[row.extCode,row.productName].filter(Boolean).join(' · ');card.querySelector('.name').title=card.querySelector('.name').textContent;
    $('grid').append(card);editor(item,card.querySelector('.stage'));tools(item,card.querySelector('.card-tools'));update(item);prepare(item);return item;
  }
  function prepare(item) {if(!item.preparing){item.preparing=true;prepQueue.push(item);void pump();}}
  async function pump() {
    while(readers<3 && prepQueue.length) {
      const item=prepQueue.shift();readers++;
      void (async()=>{
        try {
          guard();const entry=pending(item.productId);
          if(entry){item.stage='check';item.message=entry.phase+'待核对，请点复查绑定';return;}
          const data=await inspect(item.row);guard();
          if(data.skus.some(s=>attached(s).length)){item.stage='skipped';item.message='已有区域绑定，已跳过';ignored.add(item.productId);return;}
          Object.assign(item,data);item.index=1;
          for(const node of item.toolsets)populateImages(item,node);
          check(item.images[1],'没有第 2 张图，请选择其他图片');
          item.img=await loadImage(item.images[1]);guard();item.stage='ready';item.message='';
        }catch(e){item.stage=item.images?'ready':'error';item.message=e.message;}
        finally {item.preparing=false;readers--;refreshItem(item);void pump();}
      })();
    }
  }
  async function changeImage(item,index) {
    if(!editable(item))return;
    if(item.boxes.length && !confirm('换图会清空这款的框选，继续吗？')){update(item);return;}
    item.stage='loading';item.message='正在读取图 '+(index+1);update(item);
    try {guard();const img=await loadImage(item.images[index]);guard();item.img=img;item.index=index;item.boxes=[];item.undo=[];item.selected=-1;item.stage='ready';item.message='';}
    catch(e){item.stage='ready';item.message=e.message;}
    refreshItem(item);
  }
  function closeZoom() {
    if(zoomItem){for(const v of zoomItem.views)if(v.container===$('zoom-stage')){v.observer.disconnect();zoomItem.views.delete(v);}zoomItem.toolsets.delete($('zoom-tools'));}
    zoomItem=null;$('zoom-stage').replaceChildren();$('zoom-tools').replaceChildren();
  }
  function enlarge(item) {if(!item.img||item.drag)return;if(zoom.open)zoom.close();closeZoom();zoomItem=item;$('zoom-title').textContent='SPU '+item.productId+' · 放大框选';zoom.showModal();editor(item,$('zoom-stage'));tools(item,$('zoom-tools'));update(item);}
  zoom.onclose=()=>{if(!zoom.open)closeZoom();};zoom.oncancel=e=>{if(zoomItem?.drag)e.preventDefault();};$('zoom-close').onclick=()=>zoom.close();
  function fill() {if(!panel.open)return;for(const [id,row] of queue){if(cards.size>=3)break;queue.delete(id);if(!jobs.has(id))addCard(row);}controls();}
  function discard(item) {for(const v of item.views)v.observer.disconnect();cards.delete(item.productId);item.card.remove();}
  function nextGroup() {
    if(Array.from(cards.values()).some(i=>i.drag))return;
    if(Array.from(cards.values()).some(i=>i.stage==='ready'&&i.boxes.length)&&!confirm('下一组会丢弃尚未提交的框选，继续吗？'))return;
    if(zoom.open)zoom.close();
    for(const item of Array.from(cards.values())){ignored.add(item.productId);discard(item);}
    fill();
  }
  async function scan(mode) {
    if(scanning)return;
    const exact=mode==='find',value=$('spu').value.trim();
    if(exact&&!validId(value)){status('请输入有效 SPU ID',true);return;}
    scanning=true;stopped=false;controls();let seen=0,total=0,pages=0;
    try {
      do {
        guard();const result=await list(pages+1,exact?+value:null);guard();pages++;seen+=result.pageItems.length;total=result.total;
        if(mode==='all')check(Number.isSafeInteger(total)&&total>=0,'商品总数不明，扫描已停止');
        if(exact) {
          const rows=result.pageItems.filter(r=>+r.productId===+value);
          check(rows.length===1,rows.length?'多个 SKC，请在平台核对':'暂未查到，请稍后重查');
          check(!jobs.has(+value),'该款正在后台保存');
          const existing=cards.get(+value);
          if(existing){existing.card.scrollIntoView({block:'nearest'});status('该款已在面板');return;}
          const why=reason(rows[0]);check(!why||pending(+value),why+'，已跳过');
          if(cards.size>=3){const free=Array.from(cards.values()).find(i=>!i.drag && (['done','skipped','error','check'].includes(i.stage)||(i.stage==='ready'&&!i.boxes.length)));check(free,'当前 3 款都有未保存内容，请先提交或切到下一组');discard(free);}
          ignored.delete(+value);queue.delete(+value);addCard(rows[0]);status('已定位 SPU '+value);return;
        }
        for(const row of result.pageItems) {const id=+row.productId;if(!validId(id)||cards.has(id)||jobs.has(id)||ignored.has(id)||queue.has(id))continue;if(reason(row)&&!pending(id))continue;queue.set(id,row);}
        $('range').textContent='已扫描 '+pages+' 页 · '+seen+' / '+(total??'未知')+' 条';fill();
        if(mode!=='all'||stopped||result.pageItems.length<50||seen>=total)break;
      }while(pages<200);
      const incomplete=Number.isFinite(total)&&seen<total;
      status(stopped?'已停止扫描，已加载的款仍可框选':mode==='all'&&incomplete?(pages>=200?'未扫描完，已到 200 页 / 10000 条上限，请按 SPU 查找':'未扫描完，平台提前返回空页或不足一页，请重新扫描'):mode==='all'?'跨页扫描完成':'最新商品已刷新',mode==='all'&&incomplete&&!stopped);
    }catch(e){status(e.message+'，扫描已停止',true);}
    finally{scanning=false;controls();}
  }
  function stopPolling(){clearInterval(timer);timer=null;}
  function poll(){stopPolling();timer=setInterval(()=>{if(panel.open&&!document.hidden&&!scanning&&shop()===mall)void scan('latest');},30000);}
  $('all').onclick=()=>scan('all');$('refresh').onclick=()=>scan('latest');$('find').onclick=()=>scan('find');$('stop').onclick=()=>{stopped=true;status('当前页返回后停止扫描');};$('next').onclick=nextGroup;
  async function lockedTask(id,work) {if(!navigator.locks)return work();return navigator.locks.request(key(id),{ifAvailable:true},lock=>{check(lock,'其他标签页正在保存本款，请稍后核对');return work();});}
  function drain() {
    for(const [id,item] of jobs){
      if(activeJobs.size>=maxActiveJobs)break;
      if(activeJobs.has(id))continue;
      activeJobs.add(id);progress(item,'正在开始…');void runJob(id,item);
    }
  }
  async function runJob(id,item) {
    try{await lockedTask(id,()=>submit(item));completed++;item.source.stage='done';item.source.message='全部尺码区域已核实';latest='SPU '+id+' · 已核实';}
    catch(e){const entry=pending(id),hint=entry?entry.phase+'待核对，点复查绑定':'未提交模板，可重试读取';item.source.stage=entry?'check':'error';item.source.message=hint+' · '+e.message;problems.set(id,item.source.message);report();latest='SPU '+id+' · '+hint;}
    finally{activeJobs.delete(id);jobs.delete(id);update(item.source);progress();drain();}
  }
  function save(item) {
    try{guard();check(editable(item)&&item.img&&item.boxes.length&&!overlaps(item.boxes),'请检查图片和框选区域');check(jobs.size<maxJobs,'后台已有 '+maxJobs+' 款（含正在处理），请等一款完成再提交');check(!jobs.has(item.productId)&&!pending(item.productId),'该款正在保存或待核对');
      jobs.set(item.productId,{...item,boxes:item.boxes.map(b=>({...b})),source:item,message:'等待处理'});item.stage='queued';item.message='已入队，可继续框选其他款';ignored.add(item.productId);problems.delete(item.productId);report();if(zoomItem===item){zoom.close();closeZoom();}discard(item);fill();drain();progress();
    }catch(e){item.message=e.message;update(item);}
  }
  async function recheck(item) {
    if(item.stage!=='check')return;item.stage='loading';item.message='正在复查绑定';update(item);
    try{const entry=pending(item.productId);check(entry,'没有待核对记录');await lockedTask(item.productId,()=>verify(item.productId,entry));guard();localStorage.removeItem(key(item.productId));completed++;item.stage='done';item.message='绑定复查通过';problems.delete(item.productId);report();}
    catch(e){item.stage='check';item.message=e.message;}
    controls();
  }
  window.addEventListener('beforeunload',e=>{if(jobs.size){e.preventDefault();e.returnValue='';}});
  panel.oncancel=e=>{if(Array.from(cards.values()).some(i=>i.drag))e.preventDefault();};
  panel.onclose=()=>{stopped=true;stopPolling();};$('close').onclick=()=>panel.close();
  $('launch').onclick=()=>{if(!validId(mall))mall=shop();$('shop').textContent='v'+version+'　店铺 '+(mall||'未识别');panel.showModal();fill();poll();void scan('all');};
  $('spu').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('find').click();}};
  function syncPage() {$('launch').hidden=!onList();if(panel.open&&(!onList()||shop()!==mall)){stopped=true;stopPolling();status('店铺或页面已变化，请刷新商品列表',true);controls();}}
  syncPage();setInterval(syncPage,1000);
})();
