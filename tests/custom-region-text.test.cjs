const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../temu-custom-region.user.js'),'utf8');
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const validId=n=>/^\d+$/.test(n)&&Number.isSafeInteger(+n)&&+n>0;
const context=vm.createContext({URL,check,validId});
vm.runInContext(source.slice(source.indexOf('  function imageURL('),source.indexOf('  async function loadImage('))+
 source.slice(source.indexOf('  function overlaps('),source.indexOf('  async function submit('))+
 source.slice(source.indexOf('  // TEXT_BATCH_CORE_START'),source.indexOf('  // TEXT_BATCH_CORE_END'))+
 source.slice(source.indexOf('  // TEXT_PLATFORM_CORE_START'),source.indexOf('  // TEXT_PLATFORM_CORE_END'))+'\nglobalThis.core=textBatch;globalThis.platform=textPlatform;',context);
const core=context.core;
const item=()=>({skcExtCode:'00123',baseImage:{width:1200,height:1000},regions:[{x:100,y:200,width:300,height:150,color:'#123abc'}]});
const parse=items=>core.parse({schemaVersion:1,items});
const plain=value=>JSON.parse(JSON.stringify(value));
test('导入 JSON 默认 15 字、DynaPuff、居中和必填，保留货号前导零',()=>{
 const got=parse([item()]).get('00123');assert.equal(got.code,'00123');assert.deepEqual(plain(got.base),{width:1200,height:1000,source:'carouselIndex',reference:2});
 assert.deepEqual(plain(got.regions[0]),{x:100,y:200,width:300,height:150,font:'DynaPuff',color:'#123ABC',align:'center',maxLength:15,required:true});
});
test('显式颜色、对齐、字数及非必填保留',()=>{const input=item();Object.assign(input.regions[0],{align:'left',maxLength:22,required:false});const got=parse([input]).get('00123').regions[0];assert.equal(got.align,'left');assert.equal(got.maxLength,22);assert.equal(got.required,false);});
for(const [name,mutate,error] of [
 ['重复货号',x=>[x,{...x,skcExtCode:' 00123 '}],/货号重复/],
 ['数字货号',x=>(x.skcExtCode=123,[x]),/货号须为非空字符串/],
 ['无宽高',x=>(delete x.baseImage.width,[x]),/原始宽高/],
 ['本地底图',x=>(x.baseImage.path='images/a.png',[x]),/不读取/],
 ['URL 底图',x=>(x.baseImage.url='https://img.kwcdn.com/a.png',[x]),/不读取/],
 ['其他轮播图',x=>(x.baseImage.carouselIndex=1,[x]),/固定为 2/],
 ['空区域',x=>(x.regions=[],[x]),/1–10/],
 ['负坐标',x=>(x.regions[0].x=-1,[x]),/越界/],
 ['分数坐标',x=>(x.regions[0].x=.5,[x]),/整数/],
 ['区域越界',x=>(x.regions[0].width=1200,[x]),/越界/],
 ['零尺寸',x=>(x.regions[0].height=0,[x]),/越界/],
 ['颜色名',x=>(x.regions[0].color='red',[x]),/#RRGGBB/],
 ['透明颜色',x=>(x.regions[0].color='#12345678',[x]),/#RRGGBB/],
 ['错误字体',x=>(x.regions[0].font='Arial',[x]),/DynaPuff/],
 ['空字体不默认',x=>(x.regions[0].font=null,[x]),/DynaPuff/],
 ['空字数不默认',x=>(x.regions[0].maxLength=null,[x]),/正整数/],
 ['零字数',x=>(x.regions[0].maxLength=0,[x]),/正整数/],
 ['空必填不默认',x=>(x.regions[0].required=null,[x]),/true \/ false/],
 ['文字必填不是布尔值',x=>(x.regions[0].required='false',[x]),/true \/ false/],
 ['未知对齐',x=>(x.regions[0].align='middle',[x]),/对齐须为/],
 ['空轮播序号不默认',x=>(x.baseImage.carouselIndex=null,[x]),/轮播序号/],
 ['重叠',x=>(x.regions.push({...x.regions[0],x:200}),[x]),/重叠或相接/],
 ['相接',x=>(x.regions.push({...x.regions[0],x:400}),[x]),/重叠或相接/],
 ['每款两种颜色',x=>(x.regions.push({...x.regions[0],x:500,color:'#FFFFFF'}),[x]),/一种纯色/],
])test('拒绝 '+name,()=>assert.throws(()=>parse(mutate(item())),error));
test('未知导出协议不猜测字段映射',()=>assert.throws(()=>core.parse({products:[item()]}),/version:1/));
test('货号严格匹配，不按 SKU 或 SPU ID 猜测',()=>{
 const config=parse([item()]).get('00123');assert.equal(core.matches(config,[{extCode:' 00123 ',productId:1},{extCode:'123',productId:2},{productId:123,skuExtCode:'00123'}]).length,1);
 assert.equal(core.matches(config,[{extCode:'00123',productId:1},{extCode:'00123',productId:2}]).length,2);
});
const product=()=>({skc:'0001',type:'text',region:{x:419,y:356,width:196,height:88},color:'#E2C6FF',font:'DynaPuff',alignment:'center',required:true,image_width:1024,image_height:1024,transform:{x:92,y:239,width:839,height:545},base_image:'001/02_白底图.png',carousel_index:2});
const generator=products=>core.parse({version:1,coordinate_unit:'pixel',products});
test('真实生图格式直接读取最终 region，不再套 transform，不读取本地 base_image',()=>{
 const got=generator([product()]).get('0001');assert.deepEqual(plain(got.regions[0]),{x:419,y:356,width:196,height:88,font:'DynaPuff',color:'#E2C6FF',align:'center',maxLength:15,required:true});assert.equal(got.base.reference,2);assert.equal(got.base.width,1024);
});
test('生图批次 30 款逐货号匹配，各款颜色独立',()=>{const products=Array.from({length:30},(_,i)=>({...product(),skc:'000'+i,color:i%2?'#FFFFFF':'#A62B63'}));const got=generator(products);assert.equal(got.size,30);assert.equal(got.get('0000').regions[0].color,'#A62B63');assert.equal(got.get('0001').regions[0].color,'#FFFFFF');});
test('生图批次缺失设置默认，明确 false 保留',()=>{const p=product();delete p.font;delete p.alignment;p.required=false;const got=generator([p]).get('0001').regions[0];assert.equal(got.font,'DynaPuff');assert.equal(got.maxLength,15);assert.equal(got.required,false);});
for(const [label,patch] of [['未知类型',{type:'image'}],['空区域',{region:null}],['未知字体',{font:'Arial'}],['非第二图',{carousel_index:3}],['明确空必填',{required:null}]])test('生图批次拒绝 '+label,()=>assert.throws(()=>generator([{...product(),...patch}])));
test('线上图 1024 到 1200 等比例换算，按两个端点取整',()=>{
 const config=generator([product()]).get('0001'),got=core.resize(config,1200,1200);assert.equal(got.base.width,1200);assert.deepEqual(plain(got.regions[0]),{...plain(config.regions[0]),x:491,y:417,width:230,height:103});assert.equal(config.regions[0].x,419);assert.throws(()=>core.resize(config,1200,1000),/比例不一致/);
});
const platform=context.platform;
const boxes=[{x:419,y:356,width:196,height:88}];
const settings=[{font:'DynaPuff',color:'#E2C6FF',align:'center',maxLength:15,required:true}];
const regions=()=>platform.regions(boxes,settings,8873213465);
const expected=()=>({templateType:3,surfaces:[{baseImage:{imageUrl:'https://img.kwcdn.com/base.png'},maskImage:{imageUrl:'https://img.kwcdn.com/mask.png'},regions:plain(regions())}]});
function actual(){const got=expected();const r=got.surfaces[0].regions[0];delete r.fontIdList;r.fontList=[{fontId:8873213465,fontName:'DynaPuff'}];return got;}
test('文字模型按官方 type:2、RGB、fontIdList、对齐:2 显式转换',()=>assert.deepEqual(plain(regions()[0]),{position:{x:419,y:356},dimension:{width:196,height:88},elements:[{lengthLimit:15,textAlign:2,require:true,type:2}],textColorList:[{red:226,green:198,blue:255}],fontIdList:[8873213465]}));
test('左中右编号与非必填保留，不混用图片 maxSize',()=>{for(const [align,value] of [['left',1],['center',2],['right',3]]){const r=platform.regions(boxes,[{...settings[0],align,required:false}],8873213465)[0];assert.equal(r.elements[0].textAlign,value);assert.equal(r.elements[0].require,false);assert.equal(r.elements[0].maxSize,undefined);}});
test('文字模型拒绝未知 ID、设置和框数量不匹配',()=>{assert.throws(()=>platform.regions(boxes,settings,null),/字体 ID/);assert.throws(()=>platform.regions(boxes,[],8873213465),/数量/);assert.throws(()=>platform.regions(boxes,[{...settings[0],maxLength:0}],8873213465),/字数/);});
test('文字模板完整回读通过',()=>platform.verify(actual(),expected()));
for(const [label,mutate] of [
 ['模板类型',x=>x.templateType=2],['底图',x=>x.surfaces[0].baseImage.imageUrl+='x'],['蒙版',x=>delete x.surfaces[0].maskImage],['坐标',x=>x.surfaces[0].regions[0].position.x++],['文字类型',x=>x.surfaces[0].regions[0].elements[0].type=1],['字数',x=>x.surfaces[0].regions[0].elements[0].lengthLimit=14],['对齐',x=>x.surfaces[0].regions[0].elements[0].textAlign=1],['必填',x=>x.surfaces[0].regions[0].elements[0].require=false],['颜色',x=>x.surfaces[0].regions[0].textColorList[0].red++],['字体',x=>x.surfaces[0].regions[0].fontList[0].fontId++],['字体名',x=>x.surfaces[0].regions[0].fontList[0].fontName='Other']
])test('回读拒绝不一致的 '+label,()=>{const got=actual();mutate(got);assert.throws(()=>platform.verify(got,expected()));});
test('文字背景固定线上第二张，已移除文件夹读取入口，后台快照含独立文字设置',()=>{
 assert(!source.includes('text-folder'));assert(!source.includes('resolveFile'));assert.match(source,/textSettings:item.textSettings.map/);assert.match(source,/entry.mode==='text'/);assert.match(source,/await verifyTextTemplate\(entry\)/);
});
