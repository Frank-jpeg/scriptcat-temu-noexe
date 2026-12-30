const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../temu-custom-region.user.js'),'utf8');
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const context=vm.createContext({URL,check});
vm.runInContext(source.slice(source.indexOf('  function imageURL('),source.indexOf('  async function loadImage('))+
 source.slice(source.indexOf('  function overlaps('),source.indexOf('  async function submit('))+
 source.slice(source.indexOf('  // TEXT_BATCH_CORE_START'),source.indexOf('  // TEXT_BATCH_CORE_END'))+'\nglobalThis.core=textBatch;',context);
const core=context.core;
const item=()=>({skcExtCode:'00123',baseImage:{width:1200,height:1000},regions:[{x:100,y:200,width:300,height:150,color:'#123abc'}]});
const parse=items=>core.parse({schemaVersion:1,items});
const plain=value=>JSON.parse(JSON.stringify(value));
test('本地 JSON 默认 15 字、DynaPuff、居中和必填，保留货号前导零',()=>{
 const got=parse([item()]).get('00123');assert.equal(got.code,'00123');assert.deepEqual(plain(got.base),{width:1200,height:1000,source:'carouselIndex',reference:2});
 assert.deepEqual(plain(got.regions[0]),{x:100,y:200,width:300,height:150,font:'DynaPuff',color:'#123ABC',align:'center',maxLength:15,required:true});
});
test('显式颜色、对齐、字数及非必填保留',()=>{const input=item();Object.assign(input.regions[0],{align:'left',maxLength:22,required:false});const got=parse([input]).get('00123').regions[0];assert.equal(got.align,'left');assert.equal(got.maxLength,22);assert.equal(got.required,false);});
for(const [name,mutate,error] of [
 ['重复货号',x=>[x,{...x,skcExtCode:' 00123 '}],/货号重复/],
 ['数字货号',x=>(x.skcExtCode=123,[x]),/货号须为非空字符串/],
 ['无宽高',x=>(delete x.baseImage.width,[x]),/原始宽高/],
 ['多底图来源',x=>(Object.assign(x.baseImage,{path:'a.png',url:'https://img.kwcdn.com/a.png'}),[x]),/一种/],
 ['非法 URL',x=>(x.baseImage.url='https://example.com/a.png',[x]),/非预期/],
 ['不允许本地文件 URL',x=>(x.baseImage.url='file:///tmp/a.png',[x]),/非预期/],
 ['路径上溯',x=>(x.baseImage.path='../a.png',[x]),/不能包含/],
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
test('未知导出协议不猜测字段映射',()=>assert.throws(()=>core.parse({products:[item()]}),/实际导出格式需单独核对/));
test('货号严格匹配，不按 SKU 或 SPU ID 猜测',()=>{
 const config=parse([item()]).get('00123');assert.equal(core.matches(config,[{extCode:' 00123 ',productId:1},{extCode:'123',productId:2},{productId:123,skuExtCode:'00123'}]).length,1);
 assert.equal(core.matches(config,[{extCode:'00123',productId:1},{extCode:'00123',productId:2}]).length,2);
});
test('底图按完整相对路径匹配，Windows 分隔符兼容',()=>{
 const file={name:'base.png',webkitRelativePath:'batch/images/base.png'};assert.equal(core.resolveFile('images\\base.png',[file]),file);
 assert.throws(()=>core.resolveFile('base.png',[file]),/未找到底图/);
 assert.throws(()=>core.resolveFile('images/base.png',[file,{...file}]),/多个文件/);
});
test('错误文字配置提交前被阻止，不进入透明蒙版路径',()=>{
 assert.match(source,/async function submit\(item\) \{\s*check\(item.mode==='image'/);
 assert.match(source,/function save\(item\) \{\s*try\{guard\(\);check\(item.mode==='image'/);
 assert.match(source,/saveBtn.disabled=item.mode==='text'/);
});
