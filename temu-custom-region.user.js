// ==UserScript==
// @name         TEMU 批量设置定制区域
// @namespace    https://github.com/Frank-jpeg/scriptcat-temu-noexe
// @version      1.5.1
// @description  图片三款框选，文字 JSON 每页三十款预览、本页或全部提交，文字后台可选二至四款并发，线上第 2 张图，不修改库存。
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
  const version = typeof GM_info === 'undefined' ? '1.5.1' : GM_info.script.version;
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
      const fail = (msg,limited=false,kind='response') => {
        const error=new Error(label + ' · ' + String(msg).slice(0,180));error.rateLimited=limited||/太频繁|过于频繁|操作频繁|请求频繁|频率限制|限流/.test(String(msg));
        const data=x.response;error.diagnostic={path,label,kind,httpStatus:x.status||0,errorCode:data?.errorCode??data?.error_code??null,errorMsg:String(msg).slice(0,2000),success:typeof data?.success==='boolean'?data.success:null,templateId:data?.result?.templateId??null,time:Date.now()};reject(error);
      };
      x.open('POST',path);
      x.setRequestHeader('mallid',mall);
      const form = body instanceof FormData;
      if (!form) x.setRequestHeader('Content-Type','application/json');
      x.responseType = 'json';
      x.timeout = form ? 60000 : 20000;
      x.ontimeout = () => fail('超时',false,'timeout');
      x.onerror = () => fail('连接中断',false,'network');x.onabort = () => fail('请求中断',false,'abort');
      x.onload = () => {
        const data = x.response;
        if (x.status < 200 || x.status >= 300 || !data || data.success === false ||
            (path.startsWith('/visage-agent-seller/') && data.success !== true)) {
          fail(data?.errorMsg || data?.error_msg || 'HTTP ' + x.status + '，回执异常',x.status===429);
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
    entry.time??=Date.now();localStorage.setItem(key(id),JSON.stringify(entry));
  }
  function pendingMessage(entry){
    return entry.phase+'待核对'+(!validId(entry.templateId)?' · 未拿到模板 ID，不能自动恢复':'，请点复查绑定')+(entry.failure?' · 原错误 '+entry.failure.message:' · 旧记录未保存原错误');
  }
  function saveFailure(id,entry,error){
    entry.failure={message:String(error.message).slice(0,2200),phase:entry.phase,time:Date.now(),...(error.diagnostic?{request:error.diagnostic}:{})};record(id,entry);
  }
  async function verify(id,entry) {
    const skus = await bindings(id);
    guard();
    check(validId(entry.templateId),'未拿到创建返回的模板 ID，当前 '+skus.filter(s=>attached(s).length).length+'/'+skus.length+' 个尺码有绑定，无法确认原创建结果；保留回执，勿重复提交');
    check(validId(entry.templateId) && entry.ids===ids(skus) && skus.every(s=>attached(s).length===1 && String(attached(s)[0])===String(entry.templateId)), '尚未确认全部尺码绑定，请到平台核对，勿重复保存');
    if(entry.mode==='text')await verifyTextTemplate(entry);
  }
  async function verifyTextTemplate(entry){
    check(entry.textTemplate,'缺少文字模板回读信息，请在平台核对');
    const actual=await api('customization/template/query',{templateId:entry.templateId},'回读文字模板');guard();
    textPlatform.verify(actual,entry.textTemplate);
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
    return decodeImage(blob);
  }
  async function decodeImage(blob) {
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
    check(['image','text'].includes(item.mode),'未知定制模式');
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
    let textRegions;
    if(item.mode==='text'){
      check(index===1,'文字底图固定使用商品第 2 张轮播图');
      const code=String(item.row.extCode||'').trim();
      check(String(rows[0].extCode||'').trim()===code,'SKC 货号已变化，请重新扫描和导入');
      check(!code||textBatch.matches({code},Array.from(scannedRows.values())).length===1,'SKC 货号不唯一，请核对后重新扫描');
      const font=await ensureTextFont();textRegions=textPlatform.regions(boxes,item.textSettings,font.fontId);
    }
    guard(); progress(item,'正在生成并上传区域图…');
    // 已核对官方 90545.Kh，文字区域也使用相同闭区间透明蒙版。文字字段独立转换。
    const mask=await uploadMask(img,boxes);
    const regions=textRegions||boxes.map(({x,y,width,height})=>({position:{x,y},dimension:{width,height},elements:[{require:true,type:1,maxSize:15728640}]}));
    const surfaces=[{baseImage:{imageUrl:images[index]},maskImage:{imageUrl:mask},regions}];
    guard();check(item.mode!=='text'||!dispatchPaused,'平台限流，尚未创建模板');check(!pending(productId),'已有待核对记录');
    const entry={skc:+item.row.productSkcId,ids:ids(skus),phase:'创建模板',mode:item.mode,...(item.mode==='text'?{textTemplate:{templateType:3,surfaces}}:{})};
    progress(item,'正在创建模板…'); record(productId,entry);
    const created=await api('customization/template/add',{productId,surfaces,templateType:3},entry.phase);
    if(!validId(created?.templateId)){const error=new Error('未返回有效模板 ID');error.diagnostic={path:'/visage-agent-seller/customization/template/add',kind:'response-model',success:true,templateId:created?.templateId??null,time:Date.now()};throw error;}
    entry.templateId=created.templateId; entry.phase='绑定前复查'; record(productId,entry);
    if(item.mode==='text'){progress(item,'正在核对文字模板内容…');await verifyTextTemplate(entry);}
    const latest=await bindings(productId);
    check(ids(latest)===entry.ids && !latest.some(s=>attached(s).length),'尺码或已有绑定发生变化，未覆盖');
    guard();check(item.mode!=='text'||!dispatchPaused,'平台限流，模板已创建，请复查绑定');progress(item,'正在绑定所有尺码…'); entry.phase='绑定尺码'; record(productId,entry);
    const editSkuCustomizationTmplList=skus.map(s=>({productSkuId:s.productSkuId,templateIds:[entry.templateId]}));
    await api(bindingPath+'edit',{productId,editSkuCustomizationTmplList},entry.phase);
    progress(item,'正在回读绑定结果…');
    await verify(productId,entry);
    localStorage.removeItem(key(productId));
  }
  // TEXT_BATCH_CORE_START
  // 生图批次与导出协议，独立于 TEMU 请求模型。
  const textBatch = (() => {
    const object = v => v && typeof v==='object' && !Array.isArray(v);
    const color = v => {check(typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v),'颜色须为 #RRGGBB 纯色');return v.toUpperCase();};
    function parse(value) {
      check(object(value),'批次 JSON 格式异常');
      if(Object.hasOwn(value,'products')){
        check(value.version===1 && value.coordinate_unit==='pixel' && Array.isArray(value.products),'生图批次须为 version:1、coordinate_unit:pixel 和 products 数组');
        value={schemaVersion:1,items:value.products.map(p=>{
          check(object(p)&&p.type==='text'&&object(p.region),'生图产品须为文字类型并包含 region');
          check(!Object.hasOwn(p,'carousel_index')||p.carousel_index===2,'文字底图固定使用商品第 2 张轮播图');
          const settings={};
          for(const [from,to] of [['font','font'],['color','color'],['alignment','align'],['maxLength','maxLength'],['required','required']])if(Object.hasOwn(p,from))settings[to]=p[from];
          // region 已在最终白底图坐标系。transform、base_image 和 folder 仅供生图参考，不读取本地图片。
          return {skcExtCode:p.skc,baseImage:{width:p.image_width,height:p.image_height,carouselIndex:2},regions:[{...p.region,...settings}]};
        })};
      }
      check(value.schemaVersion===1 && Array.isArray(value.items),'批次 JSON 须为生图 products 或 schemaVersion:1 和 items 数组');
      check(value.items.length>0 && value.items.length<=10000,'批次数量须在 1–10000 之间');
      const result=new Map();
      for(const entry of value.items) {
        check(object(entry) && typeof entry.skcExtCode==='string' && entry.skcExtCode.trim(),'SKC 货号须为非空字符串，保留前导零');
        const code=entry.skcExtCode.trim();check(!result.has(code),'JSON 中 SKC 货号重复 · '+code);
        const base=entry.baseImage;check(object(base),'缺少 baseImage · '+code);
        check([base.width,base.height].every(n=>Number.isSafeInteger(n)&&n>=800&&n<=2000),'底图原始宽高须为 800–2000 整数 · '+code);
        check(!Object.hasOwn(base,'url')&&!Object.hasOwn(base,'path'),'文字底图只取商品第 2 张轮播图，不读取 URL 或本地路径 · '+code);
        check(!Object.hasOwn(base,'carouselIndex')||base.carouselIndex===2,'文字轮播序号固定为 2 · '+code);
        const source='carouselIndex',reference=2;
        check(Array.isArray(entry.regions)&&entry.regions.length>=1&&entry.regions.length<=10,'文字区域须为 1–10 个 · '+code);
        const regions=entry.regions.map((r,i)=>{
          check(object(r),'文字区域格式异常 · '+code);
          check(['x','y','width','height'].every(k=>Number.isSafeInteger(r[k]))&&r.x>=0&&r.y>=0&&r.width>0&&r.height>0&&r.x+r.width<=base.width&&r.y+r.height<=base.height,'区域坐标越界或不是原始像素整数 · '+code+' · '+(i+1));
          const font=Object.hasOwn(r,'font')?r.font:'DynaPuff',align=Object.hasOwn(r,'align')?r.align:'center',maxLength=Object.hasOwn(r,'maxLength')?r.maxLength:15,required=Object.hasOwn(r,'required')?r.required:true;
          check(font==='DynaPuff','仅支持平台官方 DynaPuff · '+code);
          check(['left','center','right'].includes(align),'对齐须为 left / center / right · '+code);
          check(Number.isSafeInteger(maxLength)&&maxLength>0,'字数上限须为正整数 · '+code);
          check(typeof required==='boolean','必填设置须为 true / false · '+code);
          return {x:r.x,y:r.y,width:r.width,height:r.height,font,color:color(r.color),align,maxLength,required};
        });
        check(!overlaps(regions),'文字区域不能重叠或相接 · '+code);
        check(new Set(regions.map(r=>r.color)).size===1,'每款只支持一种纯色 · '+code);
        result.set(code,{code,base:{width:base.width,height:base.height,source,reference},regions});
      }
      return result;
    }
    function matches(config,rows) {return rows.filter(r=>typeof r.extCode==='string'&&r.extCode.trim()===config.code);}
    function resize(config,width,height){
      const base=config.base;
      check(base.width*height===base.height*width,'底图实际尺寸与 JSON 原始宽高比例不一致，未应用坐标');
      const sx=width/base.width,sy=height/base.height;
      const regions=config.regions.map(r=>{const x=Math.round(r.x*sx),y=Math.round(r.y*sy);return {...r,x,y,width:Math.round((r.x+r.width)*sx)-x,height:Math.round((r.y+r.height)*sy)-y};});
      check(regions.every(r=>r.width>0&&r.height>0)&&!overlaps(regions),'换算后的文字区域无效或相接，请核对');
      return {...config,base:{...base,width,height},regions};
    }
    return {parse,matches,color,resize};
  })();
  // TEXT_BATCH_CORE_END
  // TEXT_PLATFORM_CORE_START
  // 官方 31855 枚举和 30227 转换模型。来源及拦截请求见 docs/custom-region.md。
  const textPlatform = (() => {
    const alignment={left:1,center:2,right:3};
    function regions(boxes,settings,fontId){
      check(validId(fontId),'未确认 DynaPuff 官方字体 ID');
      check(boxes.length===settings.length && boxes.length>0,'文字框与设置数量不一致');
      check(new Set(settings.map(s=>textBatch.color(s.color))).size===1,'每款只支持一种纯色');
      return boxes.map((b,i)=>{
        const s=settings[i],color=textBatch.color(s.color);
        check(s.font==='DynaPuff'&&Object.hasOwn(alignment,s.align)&&Number.isSafeInteger(s.maxLength)&&s.maxLength>0&&typeof s.required==='boolean','文字字体、对齐、字数或必填配置异常');
        return {position:{x:b.x,y:b.y},dimension:{width:b.width,height:b.height},
          elements:[{lengthLimit:s.maxLength,textAlign:alignment[s.align],require:s.required,type:2}],
          textColorList:[{red:parseInt(color.slice(1,3),16),green:parseInt(color.slice(3,5),16),blue:parseInt(color.slice(5,7),16)}],fontIdList:[Number(fontId)]};
      });
    }
    function verify(actual,expected){
      check(actual?.templateType===3&&actual.surfaces?.length===1,'文字模板类型或底图数量不一致');
      const got=actual.surfaces[0],want=expected.surfaces[0];
      check(got.baseImage?.imageUrl===want.baseImage.imageUrl&&got.maskImage?.imageUrl===want.maskImage.imageUrl&&got.regions?.length===want.regions.length,'文字底图、蒙版或区域数量不一致');
      for(let i=0;i<want.regions.length;i++){
        const a=got.regions[i],b=want.regions[i],element=a?.elements?.[0];
        check(a?.position?.x===b.position.x&&a.position.y===b.position.y&&a.dimension?.width===b.dimension.width&&a.dimension.height===b.dimension.height,'文字区域坐标回读不一致');
        check(a.elements?.length===1&&['type','lengthLimit','textAlign','require'].every(k=>element?.[k]===b.elements[0][k]),'文字类型、字数、对齐或必填回读不一致');
        check(a.textColorList?.length===1&&['red','green','blue'].every(k=>a.textColorList[0][k]===b.textColorList[0][k]),'文字颜色回读不一致');
        check(a.fontList?.length===1&&String(a.fontList[0].fontId)===String(b.fontIdList[0])&&a.fontList[0].fontName==='DynaPuff','DynaPuff 官方字体回读不一致');
      }
    }
    return {regions,verify};
  })();
  // TEXT_PLATFORM_CORE_END
  let officialFont, fontPromise, fontFaceReady=false;
  async function ensureTextFont(){
    guard();if(officialFont)return officialFont;
    if(!fontPromise)fontPromise=(async()=>{
      const data=await api('customization/template/font/batchQuery',{type:1},'读取官方字体');guard();
      check(Array.isArray(data?.list),'官方字体列表格式异常');
      const found=data.list.filter(f=>f.fontName==='DynaPuff');
      check(found.length===1&&validId(found[0].fontId),'平台未返回唯一 DynaPuff 字体，请重试');
      officialFont={fontId:found[0].fontId,fontUrl:imageURL(found[0].fontUrl)};
      void loadTextFontFace(officialFont);return officialFont;
    })().finally(()=>{fontPromise=null;});
    return fontPromise;
  }
  async function loadTextFontFace(font){
    try{
      const data=await new Promise((resolve,reject)=>{
        const x=new XMLHttpRequest();x.open('GET',font.fontUrl);x.responseType='arraybuffer';x.timeout=20000;
        x.onload=()=>x.status===200&&x.response?.byteLength>0&&x.response.byteLength<=5*1024*1024?resolve(x.response):reject(Error('字体预览读取失败'));
        x.onerror=x.onabort=x.ontimeout=()=>reject(Error('字体预览读取失败'));x.send();
      });
      const face=await new FontFace('TemuOfficialDynaPuff',data).load();document.fonts.add(face);fontFaceReady=true;
    }catch(e){fontFaceReady=false;}
    for(const item of cards.values())if(item.mode==='text')refreshItem(item);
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
    #grid.text-grid{grid-template-columns:repeat(5,minmax(0,1fr));grid-template-rows:none;grid-auto-rows:510px;align-content:start}
    .text-grid .card{grid-column:auto!important;grid-row:auto!important;padding:8px}.text-grid .stage{min-height:150px}.text-grid .text-options small{display:none}.text-grid .text-options input[type=number]{width:45px}.text-grid .note{height:36px;overflow:auto}
    @media(max-width:1200px){#grid.text-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
    @media(max-width:900px){#grid.text-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
    .card{display:flex;flex-direction:column;background:white;border:1px solid #dce6e9;border-radius:10px;padding:10px;min-width:0;min-height:0}.card[data-stage=done]{border-color:#63b29f}.card[data-stage=error],.card[data-stage=check]{border-color:#d6907a}
    .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.title{font-weight:600}.name{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#647983;font-size:12px;margin:3px 0}.note{font-size:12px;min-height:20px;color:#08766f}.bad{color:#b43d22!important}
    .stage{flex:1;min-height:120px;display:grid;place-items:center;background:#edf3f4;position:relative;margin:6px 0;border-radius:7px;overflow:hidden}
    canvas{display:block;position:absolute;touch-action:none;cursor:crosshair;outline:none;background:white}.empty{text-align:center;font-size:13px;color:#687d86;padding:14px}
    .tools button,.tools select{font-size:12px;padding:5px 8px}.boxes{font-size:12px;color:#5c7380;margin-bottom:5px}.tools{min-height:30px}
    .mode-button{font-size:16px;font-weight:600;padding:9px 18px}
    .import-nav{padding:6px 14px}.import-nav button{font-size:12px;padding:4px 8px}
    .card{position:relative}.mode-tools{min-height:0}
    .text-options{font-size:12px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-top:5px}.text-options label{display:flex;gap:3px;align-items:center}.text-options input[type=number]{width:64px;padding:3px}.text-options input[type=color]{width:38px;height:28px;padding:2px}.text-options select{font-size:12px;padding:3px}.text-options small{width:100%}#import-summary{font-size:12px}#import-lines{max-height:150px;overflow:auto}
    footer{border-top:1px solid #e2eaed;border-bottom:0;font-size:12px}#background{color:#08766f}#log{max-height:90px;overflow:auto}#problems{color:#a03d23}
    #zoom{width:98vw;height:97vh}.zoom-stage{flex:1;height:auto;margin:10px;min-height:180px}#zoom-tools{padding:10px 16px;background:white}.hint{font-size:12px;color:#607982}
    @media(max-height:720px){header,nav,footer{padding:6px 14px}.import-nav{padding:4px 14px}}
    @media(max-width:600px){#grid,#grid.text-grid{grid-template-columns:1fr;grid-template-rows:none;grid-auto-rows:minmax(400px,1fr)}.card{grid-column:1!important;grid-row:auto!important}}
    </style>
    <button id="launch" class="primary" hidden>定制区域</button>
    <dialog id="panel" aria-label="批量设置定制区域">
      <header><b>批量设置定制区域</b><small id="shop"></small><span class="spacer"></span><span id="stats"></span><button id="close">收起</button></header>
      <nav><button id="mode-image" class="mode-button">图片定制</button><button id="mode-text" class="mode-button">文字定制</button><button id="all">开始扫描全部商品</button><button id="stop" hidden>停止扫描</button><button id="refresh">刷新最新 50 条</button><button id="next">下一组 3 款</button>
        <input id="spu" placeholder="输入 SPU ID" inputmode="numeric"><button id="find">查找</button><span id="range"></span>
      </nav>
      <nav class="import-nav"><button id="import-text">导入文字 JSON</button><input id="text-json" type="file" accept=".json,application/json" hidden><button id="export-text" hidden>导出文字 JSON</button><button id="clear-text" hidden>清除文字批次</button><span id="mode-hint" class="hint">默认第 2 张图 · 不改库存</span><details id="import-report" hidden><summary id="import-summary"></summary><div id="import-lines"></div></details></nav>
      <nav id="text-bulk" hidden><button id="submit-page" class="primary">提交本页 0 款</button><button id="submit-all" class="primary">全部提交 0 款</button><label>同时处理 <select id="text-concurrency"><option value="2">2 款</option><option value="3" selected>3 款</option><option value="4">4 款</option></select></label><button id="stop-bulk" hidden>停止后续提交</button><span id="bulk-status" class="hint">文字每页最多 30 款 · 全部提交仅包含当前 JSON 已扫描匹配的商品</span></nav>

      <div id="grid"></div>
      <footer><span id="status">正在准备商品…</span><span class="spacer"></span><span id="background"></span><details id="problems" hidden><summary id="issues"></summary><div id="log"></div></details></footer>
    </dialog>
    <dialog id="zoom" aria-label="放大框选"><header><b id="zoom-title"></b><span class="spacer"></span><button id="zoom-close">返回多款</button></header><div id="zoom-stage" class="stage zoom-stage"></div><div id="zoom-tools"></div></dialog>
  `;
  document.body.appendChild(host);
  const panel=$('panel'), zoom=$('zoom');
  const cards=new Map(), jobs=new Map(), problems=new Map(), activeJobs=new Set();
  const maxJobs=8, pageSize=()=>selectedMode==='text'?30:3;
  let textConcurrency=3, bulk=null, bulkLoading=0, dispatchPaused=false;
  const textOutcomes=new Map();
  let selectedMode=null, scanStarted=false, selectingMode=false;
  let importedText=new Map(), batchSerial=0, textReportStamp='';
  const scannedRows=new Map(), textDrafts=new Map();
  let latest='', stopped=false, zoomItem, readers=0;
  const prepQueue=[];
  const editable=item=>item.stage==='ready' && !item.drag;
  function status(msg,bad=false) { $('status').textContent=msg; $('status').classList.toggle('bad',bad); }
  function textReady(item){
    if(!item||item.mode!=='text'||!editable(item)||!item.img||!item.boxes.length||overlaps(item.boxes)||item.textError||!officialFont||pending(item.productId))return false;
    const config=importedText.get(String(item.row.extCode||'').trim());
    if(!config||item.importSerial!==batchSerial||textBatch.matches(config,Array.from(scannedRows.values())).length!==1)return false;
    try{textPlatform.regions(item.boxes,item.textSettings,officialFont.fontId);return true;}catch(e){return false;}
  }
  function bulkCandidates(all){
    if(selectedMode!=='text'||!importedText.size)return [];
    if(!all)return Array.from(cards.values()).filter(textReady).map(i=>i.row);
    const byCode=new Map(),result=[];for(const row of scannedRows.values()){const code=String(row.extCode||'').trim();if(!byCode.has(code))byCode.set(code,[]);byCode.get(code).push(row);}
    for(const config of importedText.values()){
      const found=byCode.get(config.code)||[];if(found.length!==1)continue;
      const row=found[0],id=+row.productId,item=cards.get(id);
      if(!validId(id)||reason(row)||row.productSemiManaged||pending(id)||jobs.has(id)||textOutcomes.has(id)||problems.has(id)||(item&&!textReady(item)))continue;
      result.push(row);
    }return result;
  }
  function snapshot(item){return {...item,boxes:item.boxes.map(b=>({...b})),textSettings:item.textSettings.map(t=>({...t})),source:item,message:'等待处理'};}
  function startBulk(all){
    try{
      guard();check(!bulk&&!scanning&&!selectingMode&&!Array.from(cards.values()).some(i=>i.drag||i.stage==='loading'),'请等待扫描或读图完成');
      const rows=bulkCandidates(all);check(rows.length,'没有可提交的文字商品');check(!dispatchPaused||!jobs.size,'限流后请等后台结束再重新提交');
      dispatchPaused=false;bulk={total:rows.length,remaining:new Map(),success:0,failed:0,stopped:false};
      for(const row of rows){
        const id=+row.productId,item=cards.get(id),code=String(row.extCode).trim(),config=importedText.get(code),draft=textDrafts.get(code);
        bulk.remaining.set(id,{row:{...row},config:JSON.parse(JSON.stringify(draft?.serial===batchSerial?{...config,base:draft.base,regions:draft.regions}:config)),item:item?snapshot(item):null});
        if(item){item.stage='batch';item.message='已加入本次批量提交';update(item);}
      }
      status((all?'全部':'本页')+'文字提交已开始，共 '+rows.length+' 款');void feedBulk();controls();
    }catch(e){status(e.message,true);}
  }
  function stopBulk(message='已停止后续提交，正在处理的商品继续完成'){
    if(!bulk)return;bulk.stopped=true;bulk.stopReason=message;
    for(const [id,item] of jobs)if(item.bulk===bulk&&!activeJobs.has(id)){jobs.delete(id);ignored.delete(id);queue.set(id,item.row);item.source.stage='ready';item.source.message='未开始提交';update(item.source);}
    for(const [id] of bulk.remaining){const item=cards.get(id);if(item?.stage==='batch'){item.stage='ready';item.message='未开始提交';update(item);}}
    bulk.remaining.clear();status(message,true);finishBulk();controls();
  }
  function finishBulk(){
    if(!bulk||bulk.remaining.size||bulkLoading||Array.from(jobs.values()).some(i=>i.bulk===bulk))return;
    $('bulk-status').textContent='本次 '+bulk.total+' 款 · 已核实 '+bulk.success+' · 异常 '+bulk.failed+' · 未执行 '+(bulk.total-bulk.success-bulk.failed)+(bulk.stopped?' · '+bulk.stopReason:'');
    status($('bulk-status').textContent,bulk.failed>0||bulk.stopped);bulk=null;controls();
  }
  async function loadBulkItem(task){
    const data=await inspect(task.row);guard();check(!data.skus.some(s=>attached(s).length),'已有区域绑定，未覆盖');
    check(data.images[1],'没有第 2 张图');const img=await loadImage(data.images[1]);await ensureTextFont();guard();
    const config=textBatch.resize(task.config,img.naturalWidth,img.naturalHeight);
    return {...data,img,index:1,mode:'text',boxes:config.regions.map(({x,y,width,height})=>({x,y,width,height})),textSettings:config.regions.map(({font,color,align,maxLength,required})=>({font,color,align,maxLength,required})),source:{stage:'queued',message:''},message:'等待处理'};
  }
  async function feedBulk(){
    const current=bulk;if(!current)return;
    while(!current.stopped&&current.remaining.size&&jobs.size+bulkLoading<maxJobs&&bulkLoading<3){
      const [id,task]=current.remaining.entries().next().value;current.remaining.delete(id);bulkLoading++;
      void (async()=>{
        try{
          const item=task.item||await loadBulkItem(task);guard();check(!current.stopped,'本款尚未开始，批量任务已停止');check(!jobs.has(id)&&!pending(id),'正在保存或待核对，未重发');
          item.bulk=current;jobs.set(id,item);queue.delete(id);ignored.add(id);problems.delete(id);item.source.stage='queued';item.source.message='后台保存中';update(item.source);drain();
        }catch(e){
          const source=cards.get(id);if(current.stopped){if(source?.stage==='batch'){source.stage='ready';source.message='未开始提交';update(source);}}
          else {current.failed++;problems.set(id,'未提交模板 · '+e.message);if(source){source.stage='error';source.message=e.message;update(source);}report();if(e.rateLimited){dispatchPaused=true;stopBulk('平台限流，已停止后续提交，待核对商品请复查');}}
        }finally{bulkLoading--;progress();void feedBulk();finishBulk();}
      })();
    }finishBulk();
  }
  $('submit-page').onclick=()=>startBulk(false);$('submit-all').onclick=()=>startBulk(true);$('stop-bulk').onclick=()=>stopBulk();
  $('text-concurrency').onchange=()=>{if(!jobs.size&&!bulk){textConcurrency=+[2,3,4].find(n=>n===+$('text-concurrency').value)||3;controls();}};
  function controls() {
    $('stats').textContent='待处理 '+(queue.size+Array.from(cards.values()).filter(i=>!['done','skipped'].includes(i.stage)).length)+'　后台 '+jobs.size+'　进行中 '+activeJobs.size+'　等待 '+(jobs.size-activeJobs.size)+'　已核实 '+completed;
    for(const id of ['all','refresh','find']) $(id).disabled=!!bulk||selectingMode||!selectedMode || (id==='refresh'&&!scanStarted) || scanning || shop()!==mall;
    for(const mode of ['image','text']){$('mode-'+mode).classList.toggle('primary',selectedMode===mode);$('mode-'+mode).setAttribute('aria-pressed',String(selectedMode===mode));$('mode-'+mode).disabled=!!bulk||scanning||selectingMode||Array.from(cards.values()).some(i=>i.stage==='loading');}
    $('stop').hidden=!scanning; $('next').textContent=selectedMode==='text'?'下一页 30 款':'下一组 3 款';$('next').disabled=!!bulk||!queue.size || !!Array.from(cards.values()).find(i=>i.drag||i.stage==='loading');
    $('grid').classList.toggle('text-grid',selectedMode==='text');$('text-bulk').hidden=selectedMode!=='text';
    $('mode-hint').textContent=selectedMode==='text'?'文字取线上第 2 张图 · 每页 30 款 · 同时处理 '+textConcurrency+' 款 · 不改库存':'默认第 2 张图 · 后台同时处理 2 款 · 不改库存';
    const pageCount=bulkCandidates(false).length,allCount=bulkCandidates(true).length;
    $('submit-page').textContent='提交本页 '+pageCount+' 款';$('submit-all').textContent='全部提交 '+allCount+' 款';
    const busy=!!bulk||scanning||selectingMode||shop()!==mall||!!Array.from(cards.values()).find(i=>i.drag||i.stage==='loading');
    $('submit-page').disabled=busy||!pageCount;$('submit-all').disabled=busy||!allCount;
    $('stop-bulk').hidden=!bulk;$('text-concurrency').disabled=!!bulk||!!jobs.size;
    $('import-text').disabled=!!bulk;$('clear-text').disabled=!!bulk;
    if(bulk)$('bulk-status').textContent='本次 '+bulk.total+' 款 · 已核实 '+bulk.success+' · 异常 '+bulk.failed+' · 未开始 '+bulk.remaining.size+(bulk.stopped?' · 已停止后续提交':'');
    for(const i of cards.values()) update(i);
    reportText();
  }
  function progress(item,msg) {
    if(item&&msg){item.message=msg;item.source.message=msg;update(item.source);}
    const stages=Array.from(activeJobs,id=>'SPU '+id+' · '+jobs.get(id).message);
    $('background').textContent=stages.length?stages.join('　|　')+'　后台完成前请勿刷新':latest;
    $('launch').textContent='定制区域'+(jobs.size?' · 后台 '+jobs.size:'')+(problems.size?' · 异常 '+problems.size:'');
    controls();
  }
  function defaultText(){return {font:'DynaPuff',color:'#000000',align:'center',maxLength:15,required:true};}
  function modeState(item){return {boxes:item.boxes,undo:item.undo,selected:item.selected,index:item.index,img:item.img,textSettings:item.textSettings,importSerial:item.importSerial,textBase:item.textBase,textError:item.textError};}
  function reportText() {
    $('clear-text').hidden=!importedText.size;$('export-text').hidden=!importedText.size;$('import-report').hidden=!importedText.size;
    if(!importedText.size)return;
    const stamp=batchSerial+':'+scannedRows.size;if(textReportStamp===stamp)return;textReportStamp=stamp;
    const byCode=new Map();for(const row of scannedRows.values())if(typeof row.extCode==='string'){const code=row.extCode.trim();if(!byCode.has(code))byCode.set(code,[]);byCode.get(code).push(row);}
    let matched=0,missing=0,duplicate=0,blocked=0;const lines=[];
    for(const config of importedText.values()){
      const found=byCode.get(config.code)||[];let note;
      if(found.length===0){missing++;note='未匹配，等待扫描或核对货号';}
      else if(found.length>1){duplicate++;note='匹配多个商品 / SKC，禁止自动应用';}
      else if(reason(found[0])||found[0].productSemiManaged){blocked++;note=reason(found[0])||'半托商品，不处理';}
      else {matched++;note='匹配 SPU '+found[0].productId;}
      if(lines.length<100){const div=document.createElement('div');div.textContent=config.code+' · '+note;lines.push(div);}
    }
    $('import-summary').textContent='文字批次 '+importedText.size+' 款 · 已匹配 '+matched+' · 未匹配 '+missing+' · 重复 '+duplicate+' · 跳过 '+blocked;
    if(importedText.size>100){const div=document.createElement('div');div.textContent='明细仅展示前 100 款，统计包含全部导入款';lines.push(div);}
    $('import-lines').replaceChildren(...lines);
  }
  function updateTextTools(item,node) {
    const panel=node.querySelector('.text-options');panel.hidden=item.mode!=='text';
    panel.querySelector('small').textContent=fontFaceReady?'DynaPuff 官方字体预览，实际买家排版以平台为准':'DynaPuff 字体预览尚未加载，画布暂用系统字体示意';
    if(item.mode!=='text')return;
    const select=node.querySelector('[data-role=region]'),signature=String(item.boxes.length);
    if(select.dataset.count!==signature){select.replaceChildren();item.boxes.forEach((_,i)=>{const option=document.createElement('option');option.value=i;option.textContent='区域 '+(i+1);select.append(option);});select.dataset.count=signature;}
    select.value=item.selected;select.disabled=!editable(item)||!item.boxes.length;
    const settings=item.textSettings[item.selected]||defaultText(),box=item.boxes[item.selected];
    for(const input of node.querySelectorAll('[data-field]')){
      const name=input.dataset.field;input.disabled=!editable(item)||!box;
      if(input!==ui.activeElement){if(name==='required')input.checked=settings.required;else input.value=Object.hasOwn(settings,name)?settings[name]:box?.[name]??'';}
    }
  }
  function editText(item,input) {
    if(!editable(item)||item.mode!=='text'||!item.boxes[item.selected])return;
    try{
      const name=input.dataset.field,before=item.boxes.slice(),settings=item.textSettings[item.selected];
      if(['x','y','width','height'].includes(name)){
        const changed={...item.boxes[item.selected],[name]:Number(input.value)};
        check(input.value.trim()&&Object.values(changed).every(Number.isSafeInteger)&&changed.x>=0&&changed.y>=0&&changed.width>0&&changed.height>0&&changed.x+changed.width<=item.img.naturalWidth&&changed.y+changed.height<=item.img.naturalHeight,'区域坐标越界或不是整数');
        remember(item,before);item.boxes[item.selected]=changed;
      }else{
        const value=name==='required'?input.checked:name==='maxLength'?Number(input.value):name==='color'?textBatch.color(input.value):input.value;
        check(name!=='maxLength'||(input.value.trim()&&Number.isSafeInteger(value)&&value>0),'字数上限须为正整数');
        check(name!=='align'||['left','center','right'].includes(value),'对齐格式异常');
        remember(item,before);if(name==='color')item.textSettings=item.textSettings.map(r=>({...r,color:value}));else item.textSettings[item.selected]={...settings,[name]:value};
      }
      item.message='';
    }catch(e){item.message=e.message;}
    // 校验失败时也回显已保留的有效值。
    input.blur();refreshItem(item);
  }
  async function switchMode(item,mode) {
    if(!editable(item)||item.mode===mode)return;
    try{
      guard();check(['image','text'].includes(mode),'未知定制类型');
      const previous=item.mode;item.modeStates[previous]=modeState(item);
      if(mode==='text'&&!item.modeStates.text&&importedText.has(String(item.row.extCode||'').trim())){await applyImported(item,false);return;}
      const saved=item.modeStates[mode];item.mode=mode;
      if(saved)Object.assign(item,saved);
      else if(mode==='text'){
        if(item.index!==1){check(item.images[1],'没有第 2 张图，不能设置文字区域');item.stage='loading';update(item);item.img=await loadImage(item.images[1]);guard();item.index=1;item.boxes=[];}
        await ensureTextFont();item.boxes=item.boxes.map(b=>({...b}));item.undo=[];item.textSettings=item.boxes.map(()=>defaultText());item.importSerial=null;
      }
      else {item.boxes=[];item.undo=[];item.selected=-1;item.textSettings=[];item.index=1;item.img=null;item.stage='loading';update(item);check(item.images[1],'没有第 2 张图，请选择其他图片');item.img=await loadImage(item.images[1]);guard();}
      if(!item.img){item.stage='loading';update(item);check(item.images[item.index],'背景图不存在');item.img=await loadImage(item.images[item.index]);guard();}
      item.stage='ready';item.message='';refreshItem(item);
    }catch(e){item.stage='ready';item.message=e.message;refreshItem(item);}
  }
  async function applyImported(item,ask) {
    if(!editable(item)||selectedMode!=='text')return;
    try{
      guard();let config=importedText.get(String(item.row.extCode||'').trim());check(config,'该款没有匹配的文字批次');
      const matches=textBatch.matches(config,Array.from(scannedRows.values()));
      check(matches.length===1&&+matches[0].productId===item.productId&&+matches[0].productSkcId===+item.row.productSkcId,'SKC 货号未唯一匹配，不能应用');
      check(!reason(matches[0])&&!matches[0].productSemiManaged,'仅处理未配置的全托定制商品');check(!pending(item.productId),'该款有待核对记录，不能应用文字配置');
      if(ask&&item.mode==='text'&&item.boxes.length&&!confirm('重新应用会替换这款文字框及设置，继续吗？'))return;
      if(item.mode==='image'){item.modeStates.image=modeState(item);item.mode='text';item.boxes=[];item.undo=[];item.selected=-1;item.textSettings=[];item.img=null;}
      const draft=textDrafts.get(config.code);if(!ask&&draft?.serial===batchSerial)config={...config,base:draft.base,regions:draft.regions};
      const serial=batchSerial;item.stage='loading';item.message='正在读取文字底图…';update(item);
      const {source,reference,width,height}=config.base;
      check(source==='carouselIndex'&&reference===2,'文字底图固定使用商品第 2 张轮播图');
      check(item.images[1],'没有第 2 张图，不能应用文字配置');
      const img=await loadImage(item.images[1]),index=1;
      await ensureTextFont();
      guard();check(serial===batchSerial&&selectedMode==='text','批次或模式已变化，请重新应用');
      const resized=img.naturalWidth!==width||img.naturalHeight!==height;
      if(resized)config=textBatch.resize(config,img.naturalWidth,img.naturalHeight);
      item.mode='text';item.img=img;item.index=index;item.boxes=config.regions.map(({x,y,width,height})=>({x,y,width,height}));
      item.textBase={...config.base};item.textSettings=config.regions.map(({font,color,align,maxLength,required})=>({font,color,align,maxLength,required}));
      item.undo=[];item.selected=0;item.importSerial=serial;item.textError=false;item.stage='ready';item.message='文字区域已导入，可微调后提交'+(resized?' · 坐标已从 '+width+'×'+height+' 等比例换算为 '+img.naturalWidth+'×'+img.naturalHeight:'');
    }catch(e){item.textError=true;item.stage='ready';item.message=e.message;}
    refreshItem(item);
  }
  async function importTextFile(file) {
    try{
      guard();check(!bulk,'批量提交中，请等本次结束再导入');check(file&&file.size<=5*1024*1024,'请选择小于等于 5 MB 的批次 JSON');
      const parsed=textBatch.parse(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));guard();
      check(!Array.from(cards.values()).some(i=>i.drag),'请先完成当前拖动');
      importedText=parsed;batchSerial++;
      for(const item of cards.values())if(selectedMode==='text'&&editable(item)&&parsed.has(String(item.row.extCode||'').trim())){
        if(item.mode==='text'&&item.boxes.length){item.message='新批次已导入，点重新应用替换文字框；当前微调保留';update(item);}
        else await applyImported(item,false);
      }
      rebuildQueue();reportText();status('文字批次已导入 '+parsed.size+' 款 · 文字模式只加载匹配货号，底图取线上第 2 张图');
    }catch(e){status('文字 JSON 导入失败 · '+e.message,true);}
  }
  $('import-text').onclick=()=>$('text-json').click();
  $('text-json').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)void importTextFile(file);};
  $('export-text').onclick=()=>{
    try{
      guard();const entries=[];
      for(const config of importedText.values()){
        const matching=Array.from(cards.values()).filter(i=>typeof i.row.extCode==='string'&&i.row.extCode.trim()===config.code);
        check(matching.length<=1,'当前卡片货号重复，不能导出');
        const item=matching[0],state=item?.mode==='text'?modeState(item):item?.modeStates.text;
        const stored=textDrafts.get(config.code),effective=stored?.serial===batchSerial?{...config,base:stored.base,regions:stored.regions}:config;
        let baseImage={width:effective.base.width,height:effective.base.height,[effective.base.source]:effective.base.reference},regions=effective.regions.map(r=>({...r}));
        if(state?.img&&state.importSerial===batchSerial){
          baseImage={width:state.img.naturalWidth,height:state.img.naturalHeight};
          if(state.index>=0)baseImage.carouselIndex=state.index+1;else {check(state.textBase,'缺少底图来源，不能导出');baseImage[state.textBase.source]=state.textBase.reference;}
          regions=state.boxes.map((box,i)=>({...box,...state.textSettings[i]}));
        }
        entries.push({skcExtCode:config.code,baseImage,regions});
      }
      const batch={schemaVersion:1,items:entries};textBatch.parse(batch);
      const url=URL.createObjectURL(new Blob([JSON.stringify(batch,null,2)],{type:'application/json'})),link=document.createElement('a');
      link.href=url;link.download='文字定制批次-调整后.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('文字 JSON 已导出，包含当前已应用批次的微调');
    }catch(e){status('文字 JSON 导出失败 · '+e.message,true);}
  };
  $('clear-text').onclick=()=>{if(bulk||!confirm('清除导入批次？现有框选保留。'))return;importedText=new Map();textDrafts.clear();batchSerial++;rebuildQueue();controls();status('文字批次已清除，当前框选保留');};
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
      if(item.mode==='text'){
        const settings=item.textSettings[i]||defaultText();ctx.fillStyle=settings.color;ctx.textAlign=settings.align;ctx.textBaseline='middle';ctx.font=Math.max(12,Math.min(b.height*.45,32*u))+'px '+(fontFaceReady?'TemuOfficialDynaPuff':'sans-serif');
        ctx.fillText('Your Name',settings.align==='center'?b.x+b.width/2:settings.align==='right'?b.x+b.width-4*u:b.x+4*u,b.y+b.height/2,Math.max(1,b.width-8*u));ctx.textAlign='start';ctx.textBaseline='alphabetic';
      }
      const color=clash?'#bb371c':i===item.selected?'#0867cf':'#07806b';
      ctx.strokeStyle=color;ctx.fillStyle=color+'20';ctx.lineWidth=2*u;
      ctx.fillRect(b.x,b.y,b.width,b.height);ctx.strokeRect(b.x,b.y,b.width,b.height);
      ctx.fillStyle=color;ctx.fillRect(b.x,b.y,20*u,20*u);ctx.fillStyle='white';ctx.font='bold '+12*u+'px sans-serif';ctx.fillText(i+1,b.x+5*u,b.y+14*u);
      if(i===item.selected) for(const [x,y] of corners(b)) {ctx.fillStyle='white';ctx.fillRect(x-4*u,y-4*u,8*u,8*u);ctx.strokeRect(x-4*u,y-4*u,8*u,8*u);}
    });
  }
  const corners=b=>[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]];
  const clamp=(n,max)=>Math.max(0,Math.min(max,n));
  function remember(item,before) {if(item.mode==='text'){item.undo.push({boxes:before,settings:item.textSettings.slice(0,before.length).map(r=>({...r}))});}else item.undo.push(before);if(item.undo.length>50)item.undo.shift();}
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
      if(!original){item.selected=item.boxes.push({x,y,width:0,height:0})-1;if(item.mode==='text')item.textSettings.push({...defaultText(),color:item.textSettings[0]?.color||'#000000'});}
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
      if(cancel || !b.width || !b.height){item.boxes=d.before;if(item.mode==='text')item.textSettings.length=d.before.length;}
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
  function undo(item) {if(!editable(item)||!item.undo.length)return;const old=item.undo.pop();if(item.mode==='text'){item.boxes=old.boxes;item.textSettings=old.settings;}else item.boxes=old;item.selected=item.boxes.length-1;item.message='';refreshItem(item);}
  function remove(item) {if(!editable(item)||item.selected<0)return;remember(item,item.boxes.slice());item.boxes.splice(item.selected,1);if(item.mode==='text')item.textSettings.splice(item.selected,1);item.selected=item.boxes.length-1;item.message='';refreshItem(item);}
  function tools(item,node) {
    node.innerHTML='<div class="row tools mode-tools"><select data-role="mode" aria-label="定制类型" hidden><option value="image">图片定制</option><option value="text">文字定制</option></select><button data-action="apply-text" hidden>重新应用导入</button></div><div class="boxes"></div><div class="row tools"><select data-role="background" aria-label="选择背景图"></select><button data-action="undo">撤销</button><button data-action="remove">删框</button><button data-action="zoom">放大</button><span class="spacer"></span><button data-action="save" class="primary">提交</button><button data-action="retry" hidden>重试读取</button><button data-action="verify" hidden>复查绑定</button><button data-action="receipt" hidden>导出回执</button></div><div class="text-options" hidden><select data-role="region" aria-label="文字区域"></select><span>DynaPuff</span><label>颜色<input type="color" data-field="color"></label><label>对齐<select data-field="align"><option value="center">居中</option><option value="left">左对齐</option><option value="right">右对齐</option></select></label><label>字数<input type="number" min="1" step="1" data-field="maxLength"></label><label><input type="checkbox" data-field="required">必填</label><div class="row"><label>X<input type="number" data-field="x" min="0" step="1"></label><label>Y<input type="number" data-field="y" min="0" step="1"></label><label>宽<input type="number" data-field="width" min="1" step="1"></label><label>高<input type="number" data-field="height" min="1" step="1"></label></div><small></small></div>';
    const select=node.querySelector('[data-role=background]');
    if(node===$('zoom-tools'))node.querySelector('[data-action=zoom]').hidden=true;
    select.onchange=()=>changeImage(item,+select.value);
    node.querySelector('[data-role=mode]').onchange=e=>void switchMode(item,e.target.value);
    node.querySelector('[data-action=apply-text]').onclick=()=>void applyImported(item,true);
    node.querySelector('[data-role=region]').onchange=e=>{item.selected=+e.target.value;refreshItem(item);};
    for(const field of node.querySelectorAll('[data-field]'))field.onchange=()=>editText(item,field);
    node.querySelector('[data-action=undo]').onclick=()=>undo(item);node.querySelector('[data-action=remove]').onclick=()=>remove(item);
    node.querySelector('[data-action=zoom]').onclick=()=>enlarge(item);node.querySelector('[data-action=save]').onclick=()=>save(item);
    node.querySelector('[data-action=retry]').onclick=()=>{item.stage='loading';item.message='';prepare(item);update(item);};
    node.querySelector('[data-action=verify]').onclick=()=>recheck(item);
    node.querySelector('[data-action=receipt]').onclick=()=>exportReceipt(item);
    item.toolsets.add(node);populateImages(item,node);
  }
  function populateImages(item,node) {
    const select=node.querySelector('[data-role=background]');select.replaceChildren();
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
      const background=node.querySelector('[data-role=background]');
      if(item.mode==='text'&&item.index===-1&&!background.querySelector('option[value="-1"]')){const option=document.createElement('option');option.value=-1;option.textContent='JSON 底图';background.append(option);}
      node.querySelector('[data-role=background]').disabled=item.mode==='text'||!editable(item);node.querySelector('[data-role=background]').value=item.index;
      node.querySelector('[data-role=mode]').disabled=!editable(item);node.querySelector('[data-role=mode]').value=item.mode;
      node.querySelector('[data-action=apply-text]').hidden=selectedMode!=='text'||!importedText.has(String(item.row.extCode||'').trim());node.querySelector('[data-action=apply-text]').disabled=!editable(item);
      updateTextTools(item,node);
      node.querySelector('[data-action=undo]').disabled=!editable(item)||!item.undo.length;
      node.querySelector('[data-action=remove]').disabled=!editable(item)||item.selected<0;
      node.querySelector('[data-action=zoom]').disabled=!item.img || !!item.drag;
      const textConfig=importedText.get(String(item.row.extCode||'').trim());
      const saveBtn=node.querySelector('[data-action=save]');saveBtn.disabled=!!bulk||(item.mode==='text'&&(dispatchPaused||item.textError||!officialFont||(textConfig&&item.importSerial!==batchSerial)))||!editable(item)||!item.boxes.length||clash||jobs.size>=maxJobs||shop()!==mall;
      saveBtn.textContent=item.stage==='queued'?'后台保存中':item.stage==='done'?'已核实':'提交';
      node.querySelector('[data-action=retry]').hidden=item.stage!=='error'||!!pending(item.productId);
      node.querySelector('[data-action=verify]').hidden=item.stage!=='check';
      node.querySelector('[data-action=receipt]').hidden=!pending(item.productId);
    }
  }
  function addCard(row) {
    const item={row,productId:+row.productId,boxes:[],undo:[],selected:-1,index:1,stage:'loading',message:'',mode:'image',modeStates:{},textSettings:[],views:new Set(),toolsets:new Set(),skus:[]};
    item.slot=Array.from({length:pageSize()},(_,n)=>n).find(n=>!Array.from(cards.values()).some(i=>i.slot===n));
    cards.set(item.productId,item);
    const card=document.createElement('section');card.className='card';card.dataset.id=item.productId;card.style.gridColumn=item.slot%3+1;card.style.gridRow=1;
    card.innerHTML='<div class="title"></div><div class="name"></div><div class="note"></div><div class="stage"><div class="empty"></div></div><div class="card-tools"></div>';
    item.card=card;item.note=card.querySelector('.note');item.empty=card.querySelector('.empty');
    card.querySelector('.title').textContent='SPU '+item.productId;card.querySelector('.name').textContent=[row.extCode,row.productName].filter(Boolean).join(' · ');card.querySelector('.name').title=card.querySelector('.name').textContent;
    $('grid').append(card);editor(item,card.querySelector('.stage'));tools(item,card.querySelector('.card-tools'));update(item);prepare(item);return item;
  }
  function prepare(item) {if(!item.preparing){item.preparing=true;prepQueue.push(item);void pump();}}
  async function restorePending(item,entry){
    item.stage='check';item.message=pendingMessage(entry);
    const surface=entry.mode==='text'?entry.textTemplate?.surfaces?.[0]:null;if(!surface)return;
    try{
      item.mode='text';item.images=[null,surface.baseImage.imageUrl];item.index=1;item.skus=item.row.productSkuSummaries||[];item.img=await loadImage(surface.baseImage.imageUrl);guard();
      item.boxes=surface.regions.map(r=>({x:r.position.x,y:r.position.y,width:r.dimension.width,height:r.dimension.height}));
      item.textSettings=surface.regions.map(r=>{const e=r.elements[0],c=r.textColorList[0];return {font:'DynaPuff',color:'#'+[c.red,c.green,c.blue].map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase(),align:{1:'left',2:'center',3:'right'}[e.textAlign],maxLength:e.lengthLimit,required:e.require};});
      item.selected=0;for(const node of item.toolsets)populateImages(item,node);
    }catch(e){item.message=pendingMessage(entry)+' · 预览读取失败 '+e.message;}
  }
  async function pump() {
    while(readers<3 && prepQueue.length) {
      const item=prepQueue.shift();readers++;
      void (async()=>{
        try {
          guard();const entry=pending(item.productId);
          if(entry){await restorePending(item,entry);return;}
          const data=await inspect(item.row);guard();
          if(data.skus.some(s=>attached(s).length)){item.stage='skipped';item.message='已有区域绑定，已跳过';ignored.add(item.productId);return;}
          Object.assign(item,data);item.index=1;
          for(const node of item.toolsets)populateImages(item,node);
          check(item.images[1],'没有第 2 张图，请选择其他图片');
          const config=importedText.get(String(item.row.extCode||'').trim());
          if(config&&selectedMode==='text'){item.stage='ready';await applyImported(item,false);}
          else {item.img=await loadImage(item.images[1]);guard();item.stage='ready';item.message='';if(selectedMode==='text')await switchMode(item,'text');}
        }catch(e){item.stage=item.images?'ready':'error';item.message=e.message;}
        finally {item.preparing=false;readers--;refreshItem(item);void pump();}
      })();
    }
  }
  async function changeImage(item,index) {
    if(!editable(item)||index===-1||item.mode==='text')return;
    if(item.boxes.length && !confirm('换图会清空这款的框选，继续吗？')){update(item);return;}
    item.stage='loading';item.message='正在读取图 '+(index+1);update(item);
    try {guard();const img=await loadImage(item.images[index]);guard();item.img=img;item.index=index;item.boxes=[];item.textSettings=[];item.textBase=null;item.importSerial=null;item.undo=[];item.selected=-1;item.stage='ready';item.message='';}
    catch(e){item.stage='ready';item.message=e.message;}
    refreshItem(item);
  }
  function closeZoom() {
    if(zoomItem){for(const v of zoomItem.views)if(v.container===$('zoom-stage')){v.observer.disconnect();zoomItem.views.delete(v);}zoomItem.toolsets.delete($('zoom-tools'));}
    zoomItem=null;$('zoom-stage').replaceChildren();$('zoom-tools').replaceChildren();
  }
  function enlarge(item) {if(!item.img||item.drag)return;if(zoom.open)zoom.close();closeZoom();zoomItem=item;$('zoom-title').textContent='SPU '+item.productId+' · 放大框选';zoom.showModal();editor(item,$('zoom-stage'));tools(item,$('zoom-tools'));update(item);}
  zoom.onclose=()=>{if(!zoom.open)closeZoom();};zoom.oncancel=e=>{if(zoomItem?.drag)e.preventDefault();};$('zoom-close').onclick=()=>zoom.close();
  function modeMatches(row){return selectedMode!=='text'||!importedText.size||importedText.has(String(row.extCode||'').trim());}
  function rebuildQueue(){
    queue.clear();for(const row of scannedRows.values()){const id=+row.productId;
      if(validId(id)&&!cards.has(id)&&!jobs.has(id)&&!ignored.has(id)&&modeMatches(row)&&(!reason(row)||pending(id)))queue.set(id,row);
    }controls();
  }
  function fill() {if(!panel.open||bulk)return;for(const [id,row] of queue){if(cards.size>=pageSize())break;queue.delete(id);if(!jobs.has(id)&&!ignored.has(id)&&modeMatches(row))addCard(row);}controls();}
  function discard(item) {
    const state=item.mode==='text'?modeState(item):item.modeStates.text;
    if(state?.img&&state.importSerial===batchSerial){
      const base=state.index>=0?{source:'carouselIndex',reference:state.index+1,width:state.img.naturalWidth,height:state.img.naturalHeight}:state.textBase;
      if(base)textDrafts.set(String(item.row.extCode||'').trim(),{serial:batchSerial,base:{...base},regions:state.boxes.map((b,i)=>({...b,...state.textSettings[i]}))});
    }
    for(const v of item.views)v.observer.disconnect();cards.delete(item.productId);item.card.remove();}
  function nextGroup() {
    if(bulk)return;
    if(Array.from(cards.values()).some(i=>i.drag))return;
    if(Array.from(cards.values()).some(i=>i.stage==='ready'&&i.boxes.length)&&!confirm('下一组会丢弃尚未提交的框选，继续吗？'))return;
    if(zoom.open)zoom.close();
    for(const item of Array.from(cards.values())){ignored.add(item.productId);discard(item);}
    fill();
  }
  async function scan(mode) {
    if(scanning)return;
    if(!selectedMode){status('请先选择图片定制或文字定制',true);return;}
    scanStarted=true;
    const exact=mode==='find',value=$('spu').value.trim();
    if(exact&&!validId(value)){status('请输入有效 SPU ID',true);return;}
    scanning=true;stopped=false;controls();let seen=0,total=0,pages=0;
    try {
      do {
        guard();const result=await list(pages+1,exact?+value:null);guard();pages++;seen+=result.pageItems.length;total=result.total;
        textReportStamp='';for(const row of result.pageItems)scannedRows.set(String(row.productId)+':'+String(row.productSkcId),row);
        if(mode==='all')check(Number.isSafeInteger(total)&&total>=0,'商品总数不明，扫描已停止');
        if(exact) {
          const rows=result.pageItems.filter(r=>+r.productId===+value);
          check(rows.length===1,rows.length?'多个 SKC，请在平台核对':'暂未查到，请稍后重查');
          check(!jobs.has(+value),'该款正在后台保存');
          const existing=cards.get(+value);
          if(existing){existing.card.scrollIntoView({block:'nearest'});status('该款已在面板');return;}
          const why=reason(rows[0]);check(!why||pending(+value),why+'，已跳过');
          if(cards.size>=pageSize()){const free=Array.from(cards.values()).find(i=>!i.drag && (['done','skipped','error','check'].includes(i.stage)||(i.stage==='ready'&&!i.boxes.length)));check(free,'当前 '+pageSize()+' 款都有未保存内容，请先提交或切到下一页');discard(free);}
          ignored.delete(+value);queue.delete(+value);addCard(rows[0]);status('已定位 SPU '+value);return;
        }
        for(const row of result.pageItems) {const id=+row.productId;if(!validId(id)||cards.has(id)||jobs.has(id)||ignored.has(id)||queue.has(id))continue;if((reason(row)&&!pending(id))||!modeMatches(row))continue;queue.set(id,row);}
        $('range').textContent='已扫描 '+pages+' 页 · '+seen+' / '+(total??'未知')+' 条';fill();
        if(mode!=='all'||stopped||result.pageItems.length<50||seen>=total)break;
      }while(pages<200);
      const incomplete=Number.isFinite(total)&&seen<total;
      status(stopped?'已停止扫描，已加载的款仍可框选':mode==='all'&&incomplete?(pages>=200?'未扫描完，已到 200 页 / 10000 条上限，请按 SPU 查找':'未扫描完，平台提前返回空页或不足一页，请重新扫描'):mode==='all'?'跨页扫描完成':'最新商品已刷新',mode==='all'&&incomplete&&!stopped);
    }catch(e){status(e.message+'，扫描已停止',true);}
    finally{scanning=false;controls();}
  }
  function stopPolling(){clearInterval(timer);timer=null;}
  function poll(){stopPolling();timer=setInterval(()=>{if(!bulk&&scanStarted&&selectedMode&&panel.open&&!document.hidden&&!scanning&&shop()===mall)void scan('latest');},30000);}
  async function selectMode(mode){
    if(bulk||scanning||selectingMode)return;selectingMode=true;selectedMode=mode;
    if(mode==='image'&&cards.size>3){
      if(zoom.open)zoom.close();const items=Array.from(cards.values()),priority=i=>(i.modeStates.image?.boxes.length?2:0)+(String(i.productId)===$('spu').value.trim()?1:0);
      const keep=new Set(items.slice().sort((a,b)=>priority(b)-priority(a)).slice(0,3));for(const item of items)if(!keep.has(item))discard(item);
      Array.from(cards.values()).forEach((item,n)=>{item.slot=n;item.card.style.gridColumn=n+1;});
    }
    controls();
    try{for(const item of cards.values())if(editable(item))await switchMode(item,mode);
      rebuildQueue();fill();status((mode==='image'?'图片定制':'文字定制')+'已选择'+(scanStarted?'，当前框选分别保留':'，点开始扫描加载商品'));
    }finally{selectingMode=false;controls();}
  }
  $('mode-image').onclick=()=>void selectMode('image');$('mode-text').onclick=()=>void selectMode('text');
  $('all').onclick=()=>scan('all');$('refresh').onclick=()=>scan('latest');$('find').onclick=()=>scan('find');$('stop').onclick=()=>{stopped=true;status('当前页返回后停止扫描');};$('next').onclick=nextGroup;
  async function lockedTask(id,work) {if(!navigator.locks)return work();return navigator.locks.request(key(id),{ifAvailable:true},lock=>{check(lock,'其他标签页正在保存本款，请稍后核对');return work();});}
  function drain() {
    const maxActiveJobs=Array.from(jobs.values()).some(i=>i.mode==='text')?textConcurrency:2;
    for(const [id,item] of jobs){
      if(activeJobs.size>=maxActiveJobs)break;
      if(activeJobs.has(id))continue;
      if(dispatchPaused&&item.mode==='text')continue;
      if(item.mode==='image'&&Array.from(activeJobs,id=>jobs.get(id)).filter(i=>i.mode==='image').length>=2)continue;
      activeJobs.add(id);progress(item,'正在开始…');void runJob(id,item);
    }
  }
  async function runJob(id,item) {
    try{await lockedTask(id,()=>submit(item));completed++;if(item.bulk)item.bulk.success++;textOutcomes.set(id,'done');item.source.stage='done';item.source.message='全部尺码区域已核实';latest='SPU '+id+' · 已核实';}
    catch(e){const entry=pending(id),hint=entry?entry.phase+'待核对，点复查绑定':'未提交模板，可重试读取';let storageError='';if(entry)try{saveFailure(id,entry,e);}catch(error){storageError=' · 原错误留存失败 '+error.message;}if(item.bulk)item.bulk.failed++;item.source.stage=entry?'check':'error';item.source.message=hint+' · '+e.message+storageError;problems.set(id,item.source.message);report();latest='SPU '+id+' · '+hint;
      if(e.rateLimited&&item.mode==='text'){dispatchPaused=true;stopBulk('平台限流，已停止后续提交，待核对商品请复查');for(const [waitingId,waiting] of jobs)if(waiting.mode==='text'&&!activeJobs.has(waitingId)){jobs.delete(waitingId);ignored.delete(waitingId);waiting.source.stage='ready';waiting.source.message='限流暂停，本款未开始';update(waiting.source);}}
    }
    finally{activeJobs.delete(id);jobs.delete(id);update(item.source);progress();drain();void feedBulk();finishBulk();}
  }
  function save(item) {
    try{guard();check(!bulk&&(item.mode!=='text'||!dispatchPaused),'批量任务进行中或限流已暂停');check(['image','text'].includes(item.mode),'未知定制模式');check(editable(item)&&item.img&&item.boxes.length&&!overlaps(item.boxes),'请检查图片和框选区域');check(jobs.size<maxJobs,'后台已有 '+maxJobs+' 款（含正在处理），请等一款完成再提交');check(!jobs.has(item.productId)&&!pending(item.productId),'该款正在保存或待核对');
      if(item.mode==='text'){
        check(!item.textError,'文字配置读取失败，请重新应用导入');check(item.index===1&&officialFont,'文字底图或官方字体尚未准备好');
        const config=importedText.get(String(item.row.extCode||'').trim());
        if(config)check(item.importSerial===batchSerial&&textBatch.matches(config,Array.from(scannedRows.values())).length===1,'请重新应用当前批次并核对唯一 SKC 货号');
        textPlatform.regions(item.boxes,item.textSettings,officialFont.fontId);
      }
      jobs.set(item.productId,snapshot(item));item.stage='queued';item.message='已入队，可继续框选其他款';ignored.add(item.productId);problems.delete(item.productId);report();if(zoomItem===item){zoom.close();closeZoom();}if(item.mode==='image'){discard(item);fill();}drain();progress();
    }catch(e){item.message=e.message;update(item);}
  }
  function exportReceipt(item){
    try{const entry=pending(item.productId);check(entry,'没有待核对记录');const data={version,mallId:mall,productId:item.productId,receipt:entry},url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='定制回执-'+item.productId+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){item.message=e.message;update(item);}
  }
  async function recheck(item) {
    if(item.stage!=='check')return;item.stage='loading';item.message='正在复查绑定';update(item);
    try{const entry=pending(item.productId);check(entry,'没有待核对记录');await lockedTask(item.productId,()=>verify(item.productId,entry));guard();localStorage.removeItem(key(item.productId));completed++;textOutcomes.set(item.productId,'done');item.stage='done';item.message='绑定复查通过';problems.delete(item.productId);report();}
    catch(e){item.stage='check';item.message=e.message;}
    controls();
  }
  window.addEventListener('beforeunload',e=>{if(jobs.size||bulk){e.preventDefault();e.returnValue='';}});
  panel.oncancel=e=>{if(Array.from(cards.values()).some(i=>i.drag))e.preventDefault();};
  panel.onclose=()=>{stopped=true;stopPolling();};$('close').onclick=()=>panel.close();
  $('launch').onclick=()=>{if(!validId(mall))mall=shop();$('shop').textContent='v'+version+'　店铺 '+(mall||'未识别');panel.showModal();fill();poll();controls();if(!scanStarted)status('先选择图片定制或文字定制，再点开始扫描');};
  $('spu').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('find').click();}};
  function syncPage() {$('launch').hidden=!onList();if(panel.open&&(!onList()||shop()!==mall)){stopped=true;stopPolling();status('店铺或页面已变化，请刷新商品列表',true);controls();}}
  syncPage();setInterval(syncPage,1000);
})();
