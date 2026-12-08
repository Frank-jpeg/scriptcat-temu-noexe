// 从实际安装产物读取图片调度器，所有回执和时间差均由本地测试控制。
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const src=readFileSync(join(__dirname,'..','商品上架全托版自改版.user.js'),'utf8');
const a=src.indexOf('async function collectListingImages('), b=src.indexOf('async function mainFun(',a);assert.ok(a>0&&b>a);
const run=vm.runInNewContext(src.slice(a,b)+';collectListingImages',{URL});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const receipt=seq=>({seq,md5:'hash'+seq,url:'https://offline.invalid/'+seq});
test('并发上限为二；跳号、乱序和慢账本写入不会错图或漏回执',async()=>{
 let active=0,peak=0,writes=0;const seen=[],snapshots=[];
 const map=await run([1,3,6],async n=>{seen.push(n);peak=Math.max(peak,++active);await sleep(n===1?30:1);active--;return receipt(n);},async list=>{assert.equal(++writes,1);await sleep(2);snapshots.push([...list].map(r=>r.seq));writes--;},()=>false);
 assert.deepEqual(seen,[1,3,6]);assert.equal(peak,2);assert.deepEqual(snapshots.at(-1),[1,3,6]);assert.deepEqual([6,1,3].map(n=>map.get(n).url),[6,1,3].map(n=>receipt(n).url));
});
test('单图回执缺失时拒绝整款，等在途任务收尾后才返回，也不再发起后续图片',async()=>{
 const seen=[];let drained=false;
 await assert.rejects(run([1,2,3,4],async n=>{seen.push(n);if(n===1){await sleep(8);drained=true;return receipt(n);}return {...receipt(n),url:''};},async()=>{},()=>false),/第 2 张图/);
 assert.equal(drained,true);assert.deepEqual(seen,[1,2]);
});
test('点击停止或账本落盘失败均不能交出可提交的图片集合',async()=>{
 let stop=false;const seen=[];const result=await run([1,2,5],async n=>{seen.push(n);await sleep(1);stop=true;return receipt(n);},async()=>{},()=>stop);
 assert.equal(result,null);assert.deepEqual(seen,[1,2]);await assert.rejects(run([3,5],async n=>receipt(n),async()=>{throw Error('落盘失败')},()=>false),/落盘失败/);
});
