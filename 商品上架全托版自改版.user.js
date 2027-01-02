// ==UserScript==
// @name         商品上架全托版自改版 v1.7.25
// @namespace    https://github.com/Frank-jpeg/scriptcat-temu-noexe
// @description  上架商品（全托管）；断点续传、可续跑失败项；表格/图片/模板在浏览器内处理，不依赖杨总下载器
// @author       TonyTonyYang（改造：去除下载器依赖 + 续传）
// @match        https://agentseller.temu.com/goods/list*
// @match        https://agentseller.temu.com/goods/edit*
// @grant        none
// @version      1.7.25
// @downloadURL  https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/%E5%95%86%E5%93%81%E4%B8%8A%E6%9E%B6%E5%85%A8%E6%89%98%E7%89%88%E8%87%AA%E6%94%B9%E7%89%88.user.js
// @updateURL    https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/%E5%95%86%E5%93%81%E4%B8%8A%E6%9E%B6%E5%85%A8%E6%89%98%E7%89%88%E8%87%AA%E6%94%B9%E7%89%88.user.js
// ==/UserScript==

(async function () {
    'use strict';

/* read-excel-file 5.8.8
MIT License

Copyright (c) 2018 gitlab.com/catamphetamine

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
const parseExcel=(()=>{const module={exports:{}},exports=module.exports;
!function(r,e){"object"==typeof exports&&"undefined"!=typeof module?module.exports=e():"function"==typeof define&&define.amd?define(e):(r="undefined"!=typeof globalThis?globalThis:r||self).readXlsxFile=e()}(this,(function(){"use strict";var r={createDocument:function(r){
      const doc=(new DOMParser).parseFromString(r.trim(),"text/xml");
      for(const cell of doc.getElementsByTagNameNS("*","c")) {
        if(cell.getAttribute("t")==="inlineStr"&&!cell.children.length&&!cell.textContent.trim()) {
          const value=doc.createElementNS(cell.namespaceURI,"is");
          value.appendChild(doc.createElementNS(cell.namespaceURI,"t"));cell.appendChild(value);
        }
      }
      return doc;
    }},e=Uint8Array,t=Uint16Array,n=Uint32Array,o=new e([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),i=new e([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),u=new e([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),a=function(r,e){for(var o=new t(31),i=0;i<31;++i)o[i]=e+=1<<r[i-1];var u=new n(o[30]);for(i=1;i<30;++i)for(var a=o[i];a<o[i+1];++a)u[a]=a-o[i]<<5|i;return[o,u]},l=a(o,2),f=l[0],c=l[1];f[28]=258,c[258]=28;for(var s=a(i,0)[0],p=new t(32768),y=0;y<32768;++y){var m=(43690&y)>>>1|(21845&y)<<1;m=(61680&(m=(52428&m)>>>2|(13107&m)<<2))>>>4|(3855&m)<<4,p[y]=((65280&m)>>>8|(255&m)<<8)>>>1}var b=function(r,e,n){for(var o=r.length,i=0,u=new t(e);i<o;++i)r[i]&&++u[r[i]-1];var a,l=new t(e);for(i=0;i<e;++i)l[i]=l[i-1]+u[i-1]<<1;if(n){a=new t(1<<e);var f=15-e;for(i=0;i<o;++i)if(r[i])for(var c=i<<4|r[i],s=e-r[i],y=l[r[i]-1]++<<s,m=y|(1<<s)-1;y<=m;++y)a[p[y]>>>f]=c}else for(a=new t(o),i=0;i<o;++i)r[i]&&(a[i]=p[l[r[i]-1]++]>>>15-r[i]);return a},v=new e(288);for(y=0;y<144;++y)v[y]=8;for(y=144;y<256;++y)v[y]=9;for(y=256;y<280;++y)v[y]=7;for(y=280;y<288;++y)v[y]=8;var d=new e(32);for(y=0;y<32;++y)d[y]=5;var h=b(v,9,1),g=b(d,5,1),w=function(r){for(var e=r[0],t=1;t<r.length;++t)r[t]>e&&(e=r[t]);return e},O=function(r,e,t){var n=e/8|0;return(r[n]|r[n+1]<<8)>>(7&e)&t},S=function(r,e){var t=e/8|0;return(r[t]|r[t+1]<<8|r[t+2]<<16)>>(7&e)},j=function(r,o,i){(null==o||o<0)&&(o=0),(null==i||i>r.length)&&(i=r.length);var u=new(2==r.BYTES_PER_ELEMENT?t:4==r.BYTES_PER_ELEMENT?n:e)(i-o);return u.set(r.subarray(o,i)),u},P=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],E=function(r,e,t){var n=new Error(e||P[r]);if(n.code=r,Error.captureStackTrace&&Error.captureStackTrace(n,E),!t)throw n;return n},A=function(r,t,n){var a=r.length;if(!a||n&&n.f&&!n.l)return t||new e(0);var l=!t||n,c=!n||n.i;n||(n={}),t||(t=new e(3*a));var p=function(r){var n=t.length;if(r>n){var o=new e(Math.max(2*n,r));o.set(t),t=o}},y=n.f||0,m=n.p||0,v=n.b||0,d=n.l,P=n.d,A=n.m,C=n.n,x=8*a;do{if(!d){y=O(r,m,1);var I=O(r,m+1,3);if(m+=3,!I){var N=r[(B=4+((m+7)/8|0))-4]|r[B-3]<<8,k=B+N;if(k>a){c&&E(0);break}l&&p(v+N),t.set(r.subarray(B,k),v),n.b=v+=N,n.p=m=8*k,n.f=y;continue}if(1==I)d=h,P=g,A=9,C=5;else if(2==I){var T=O(r,m,31)+257,D=O(r,m+10,15)+4,F=T+O(r,m+5,31)+1;m+=14;for(var V=new e(F),_=new e(19),M=0;M<D;++M)_[u[M]]=O(r,m+3*M,7);m+=3*D;var U=w(_),R=(1<<U)-1,$=b(_,U,1);for(M=0;M<F;){var B,L=$[O(r,m,R)];if(m+=15&L,(B=L>>>4)<16)V[M++]=B;else{var q=0,X=0;for(16==B?(X=3+O(r,m,3),m+=2,q=V[M-1]):17==B?(X=3+O(r,m,7),m+=3):18==B&&(X=11+O(r,m,127),m+=7);X--;)V[M++]=q}}var z=V.subarray(0,T),G=V.subarray(T);A=w(z),C=w(G),d=b(z,A,1),P=b(G,C,1)}else E(1);if(m>x){c&&E(0);break}}l&&p(v+131072);for(var Y=(1<<A)-1,W=(1<<C)-1,H=m;;H=m){var J=(q=d[S(r,m)&Y])>>>4;if((m+=15&q)>x){c&&E(0);break}if(q||E(2),J<256)t[v++]=J;else{if(256==J){H=m,d=null;break}var K=J-254;if(J>264){var Q=o[M=J-257];K=O(r,m,(1<<Q)-1)+f[M],m+=Q}var Z=P[S(r,m)&W],rr=Z>>>4;Z||E(3),m+=15&Z;G=s[rr];if(rr>3){Q=i[rr];G+=S(r,m)&(1<<Q)-1,m+=Q}if(m>x){c&&E(0);break}l&&p(v+131072);for(var er=v+K;v<er;v+=4)t[v]=t[v-G],t[v+1]=t[v+1-G],t[v+2]=t[v+2-G],t[v+3]=t[v+3-G];v=er}}n.l=d,n.p=H,n.b=v,n.f=y,d&&(y=1,n.m=A,n.d=P,n.n=C)}while(!y);return v==t.length?t:j(t,0,v)},C=new e(0),x=function(r,e){return r[e]|r[e+1]<<8},I=function(r,e){return(r[e]|r[e+1]<<8|r[e+2]<<16|r[e+3]<<24)>>>0},N=function(r,e){return I(r,e)+4294967296*I(r,e+4)};function k(r,e){return A(r,e)}var T="undefined"!=typeof TextDecoder&&new TextDecoder;try{T.decode(C,{stream:!0}),1}catch(r){}var D=function(r){for(var e="",t=0;;){var n=r[t++],o=(n>127)+(n>223)+(n>239);if(t+o>r.length)return[e,j(r,t-1)];o?3==o?(n=((15&n)<<18|(63&r[t++])<<12|(63&r[t++])<<6|63&r[t++])-65536,e+=String.fromCharCode(55296|n>>10,56320|1023&n)):e+=1&o?String.fromCharCode((31&n)<<6|63&r[t++]):String.fromCharCode((15&n)<<12|(63&r[t++])<<6|63&r[t++]):e+=String.fromCharCode(n)}};function F(r,e){if(e){for(var t="",n=0;n<r.length;n+=16384)t+=String.fromCharCode.apply(null,r.subarray(n,n+16384));return t}if(T)return T.decode(r);var o=D(r),i=o[0];return o[1].length&&E(8),i}var V=function(r,e){return e+30+x(r,e+26)+x(r,e+28)},_=function(r,e,t){var n=x(r,e+28),o=F(r.subarray(e+46,e+46+n),!(2048&x(r,e+8))),i=e+46+n,u=I(r,e+20),a=t&&4294967295==u?M(r,i):[u,I(r,e+24),I(r,e+42)],l=a[0],f=a[1],c=a[2];return[x(r,e+10),l,f,o,i+x(r,e+30)+x(r,e+32),c]},M=function(r,e){for(;1!=x(r,e);e+=4+x(r,e+2));return[N(r,e+12),N(r,e+4),N(r,e+20)]};function U(r){var t=function(r,t){for(var n={},o=r.length-22;101010256!=I(r,o);--o)(!o||r.length-o>65558)&&E(13);var i=x(r,o+8);if(!i)return{};var u=I(r,o+16),a=4294967295==u||65535==i;if(a){var l=I(r,o-12);(a=101075792==I(r,l))&&(i=I(r,l+32),u=I(r,l+48))}for(var f=t&&t.filter,c=0;c<i;++c){var s=_(r,u,a),p=s[0],y=s[1],m=s[2],b=s[3],v=s[4],d=s[5],h=V(r,d);u=v,f&&!f({name:b,size:y,originalSize:m,compression:p})||(p?8==p?n[b]=k(r.subarray(h,h+y),new e(m)):E(14,"unknown compression type "+p):n[b]=j(r,h,h+y))}return n}(new Uint8Array(r));return Promise.resolve(function(r){for(var e=[],t=0,n=Object.keys(r);t<n.length;t++){var o=n[t];e[o]=F(r[o])}return e}(t))}function R(r,e){for(var t=0;t<r.childNodes.length;){var n=r.childNodes[t];if(1===n.nodeType&&q(n)===e)return n;t++}}function $(r,e){for(var t=[],n=0;n<r.childNodes.length;){var o=r.childNodes[n];1===o.nodeType&&q(o)===e&&t.push(o),n++}return t}function B(r,e,t){for(var n=0;n<r.childNodes.length;){var o=r.childNodes[n];e?1===o.nodeType&&q(o)===e&&t(o,n):t(o,n),n++}}var L=/.+\:/;function q(r){return r.tagName.replace(L,"")}function X(r){if(1!==r.nodeType)return r.textContent;for(var e="<"+q(r),t=0;t<r.attributes.length;)e+=" "+r.attributes[t].name+'="'+r.attributes[t].value+'"',t++;e+=">";for(var n=0;n<r.childNodes.length;)e+=X(r.childNodes[n]),n++;return e+="</"+q(r)+">"}function z(r){var e,t,n=r.documentElement;return e=function(r){var e=R(r,"t");if(e)return e.textContent;var t="";return B(r,"r",(function(r){t+=R(r,"t").textContent})),t},t=[],B(n,"si",(function(r,n){t.push(e(r,n))})),t}function G(r,e){var t=e.createDocument(r),n={},o=R(t.documentElement,"workbookPr");o&&"1"===o.getAttribute("date1904")&&(n.epoch1904=!0),n.sheets=[];return function(r){return $(R(r.documentElement,"sheets"),"sheet")}(t).forEach((function(r){r.getAttribute("name")&&n.sheets.push({id:r.getAttribute("sheetId"),name:r.getAttribute("name"),relationId:r.getAttribute("r:id")})})),n}function Y(r,e){var t=e.createDocument(r),n={sheets:{},sharedStrings:void 0,styles:void 0};return function(r){return $(r.documentElement,"Relationship")}(t).forEach((function(r){var e=r.getAttribute("Target");switch(r.getAttribute("Type")){case"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles":n.styles=W(e);break;case"http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings":n.sharedStrings=W(e);break;case"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet":n.sheets[r.getAttribute("Id")]=W(e)}})),n}function W(r){return"/"===r[0]?r.slice(1):"xl/"+r}function H(r){return H="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(r){return typeof r}:function(r){return r&&"function"==typeof Symbol&&r.constructor===Symbol&&r!==Symbol.prototype?"symbol":typeof r},H(r)}function J(r,e){var t=Object.keys(r);if(Object.getOwnPropertySymbols){var n=Object.getOwnPropertySymbols(r);e&&(n=n.filter((function(e){return Object.getOwnPropertyDescriptor(r,e).enumerable}))),t.push.apply(t,n)}return t}function K(r){for(var e=1;e<arguments.length;e++){var t=null!=arguments[e]?arguments[e]:{};e%2?J(Object(t),!0).forEach((function(e){Q(r,e,t[e])})):Object.getOwnPropertyDescriptors?Object.defineProperties(r,Object.getOwnPropertyDescriptors(t)):J(Object(t)).forEach((function(e){Object.defineProperty(r,e,Object.getOwnPropertyDescriptor(t,e))}))}return r}function Q(r,e,t){return(e=function(r){var e=function(r,e){if("object"!==H(r)||null===r)return r;var t=r[Symbol.toPrimitive];if(void 0!==t){var n=t.call(r,e||"default");if("object"!==H(n))return n;throw new TypeError("@@toPrimitive must return a primitive value.")}return("string"===e?String:Number)(r)}(r,"string");return"symbol"===H(e)?e:String(e)}(e))in r?Object.defineProperty(r,e,{value:t,enumerable:!0,configurable:!0,writable:!0}):r[e]=t,r}function Z(r,e){if(!r)return{};var t,n,o=e.createDocument(r),i=(t=o,n=R(t.documentElement,"cellStyleXfs"),n?$(n,"xf"):[]).map(er),u=function(r){var e=R(r.documentElement,"numFmts");return e?$(e,"numFmt"):[]}(o).map(rr).reduce((function(r,e){return r[e.id]=e,r}),[]);return function(r){var e=R(r.documentElement,"cellXfs");return e?$(e,"xf"):[]}(o).map((function(r){return r.hasAttribute("xfId")?K(K({},i[r.xfId]),er(r,u)):er(r,u)}))}function rr(r){return{id:r.getAttribute("numFmtId"),template:r.getAttribute("formatCode")}}function er(r,e){var t={};if(r.hasAttribute("numFmtId")){var n=r.getAttribute("numFmtId");e[n]?t.numberFormat=e[n]:t.numberFormat={id:n}}return t}function tr(r,e){e&&e.epoch1904&&(r+=1462);return new Date(Math.round(24*(r-25569)*36e5))}function nr(r,e){var t="undefined"!=typeof Symbol&&r[Symbol.iterator]||r["@@iterator"];if(t)return(t=t.call(r)).next.bind(t);if(Array.isArray(r)||(t=function(r,e){if(!r)return;if("string"==typeof r)return or(r,e);var t=Object.prototype.toString.call(r).slice(8,-1);"Object"===t&&r.constructor&&(t=r.constructor.name);if("Map"===t||"Set"===t)return Array.from(r);if("Arguments"===t||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t))return or(r,e)}(r))||e&&r&&"number"==typeof r.length){t&&(r=t);var n=0;return function(){return n>=r.length?{done:!0}:{done:!1,value:r[n++]}}}throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")}function or(r,e){(null==e||e>r.length)&&(e=r.length);for(var t=0,n=new Array(e);t<e;t++)n[t]=r[t];return n}function ir(r,e,t){if(r){var n=e[r];if(!n)throw new Error("Cell style not found: ".concat(r));if(!n.numberFormat)return!1;if(ur.indexOf(Number(n.numberFormat.id))>=0||t.dateFormat&&n.numberFormat.template===t.dateFormat||!1!==t.smartDateParser&&n.numberFormat.template&&function(r){for(var e,t=nr((r=(r=(r=r.toLowerCase()).replace(ar,"")).replace(lr,"")).split(/\W+/));!(e=t()).done;){var n=e.value;if(fr.indexOf(n)<0)return!1}return!0}(n.numberFormat.template))return!0}}var ur=[14,15,16,17,18,19,20,21,22,27,30,36,45,46,47,50,57],ar=/^\[\$-414\]/,lr=/;@$/;var fr=["ss","mm","h","hh","am","pm","d","dd","m","mm","mmm","mmmm","yy","yyyy","e"];function cr(r,e,t){var n=t.getInlineStringValue,o=t.getInlineStringXml,i=t.getStyleId,u=t.styles,a=t.values,l=t.properties,f=t.options;switch(e||(e="n"),e){case"str":r=sr(r,f);break;case"inlineStr":if(void 0===(r=n()))throw new Error('Unsupported "inline string" cell value structure: '.concat(o()));r=sr(r,f);break;case"s":var c=Number(r);if(isNaN(c))throw new Error('Invalid "shared" string index: '.concat(r));if(c>=a.length)throw new Error('An out-of-bounds "shared" string index: '.concat(r));r=sr(r=a[c],f);break;case"b":if("1"===r)r=!0;else{if("0"!==r)throw new Error('Unsupported "boolean" cell value: '.concat(r));r=!1}break;case"z":r=void 0;break;case"e":r=function(r){switch(r){case 0:return"#NULL!";case 7:return"#DIV/0!";case 15:return"#VALUE!";case 23:return"#REF!";case 29:return"#NAME?";case 36:return"#NUM!";case 42:return"#N/A";case 43:return"#GETTING_DATA";default:return"#ERROR_".concat(r)}}(r);break;case"d":if(void 0===r)break;var s=new Date(r);if(isNaN(s.valueOf()))throw new Error('Unsupported "date" cell value: '.concat(r));r=s;break;case"n":if(void 0===r)break;r=ir(i(),u,f)?tr(r=pr(r),l):(f.parseNumber||pr)(r);break;default:throw new TypeError("Cell type not supported: ".concat(e))}return void 0===r&&(r=null),r}function sr(r,e){return!1!==e.trim&&(r=r.trim()),""===r&&(r=void 0),r}function pr(r){var e=Number(r);if(isNaN(e))throw new Error('Invalid "numeric" cell value: '.concat(r));return e}var yr=["","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"];function mr(r){for(var e=0,t=0;t<r.length;)e*=26,e+=yr.indexOf(r[t]),t++;return e}function br(r){return r=r.split(/(\d+)/),[parseInt(r[1]),mr(r[0].trim())]}function vr(r,e,t,n,o,i,u){var a,l=br(r.getAttribute("r")),f=function(r,e){return R(e,"v")}(0,r),c=f&&f.textContent;return r.hasAttribute("t")&&(a=r.getAttribute("t")),{row:l[0],column:l[1],value:cr(c,a,{getInlineStringValue:function(){return function(r,e){if(e.firstChild&&"is"===q(e.firstChild)&&e.firstChild.firstChild&&"t"===q(e.firstChild.firstChild))return e.firstChild.firstChild.textContent}(0,r)},getInlineStringXml:function(){return X(r)},getStyleId:function(){return r.getAttribute("s")},styles:o,values:n,properties:i,options:u})}}function dr(r,e,t,n,o,i){var u=function(r){var e=R(r.documentElement,"sheetData"),t=[];return B(e,"row",(function(r){B(r,"c",(function(r){t.push(r)}))})),t}(r);return 0===u.length?[]:u.map((function(r){return vr(r,0,0,t,n,o,i)}))}function hr(r,e){return function(r){if(Array.isArray(r))return r}(r)||function(r,e){var t=null==r?null:"undefined"!=typeof Symbol&&r[Symbol.iterator]||r["@@iterator"];if(null!=t){var n,o,i,u,a=[],l=!0,f=!1;try{if(i=(t=t.call(r)).next,0===e){if(Object(t)!==t)return;l=!1}else for(;!(l=(n=i.call(t)).done)&&(a.push(n.value),a.length!==e);l=!0);}catch(r){f=!0,o=r}finally{try{if(!l&&null!=t.return&&(u=t.return(),Object(u)!==u))return}finally{if(f)throw o}}return a}}(r,e)||function(r,e){if(!r)return;if("string"==typeof r)return gr(r,e);var t=Object.prototype.toString.call(r).slice(8,-1);"Object"===t&&r.constructor&&(t=r.constructor.name);if("Map"===t||"Set"===t)return Array.from(r);if("Arguments"===t||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t))return gr(r,e)}(r,e)||function(){throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")}()}function gr(r,e){(null==e||e>r.length)&&(e=r.length);for(var t=0,n=new Array(e);t<e;t++)n[t]=r[t];return n}function wr(r){var e=function(r){var e=R(r.documentElement,"dimension");if(e)return e.getAttribute("ref")}(r);if(e)return 1===(e=e.split(":").map(br).map((function(r){var e=hr(r,2);return{row:e[0],column:e[1]}}))).length&&(e=[e[0],e[0]]),e}function Or(r,e){var t="undefined"!=typeof Symbol&&r[Symbol.iterator]||r["@@iterator"];if(t)return(t=t.call(r)).next.bind(t);if(Array.isArray(r)||(t=function(r,e){if(!r)return;if("string"==typeof r)return Sr(r,e);var t=Object.prototype.toString.call(r).slice(8,-1);"Object"===t&&r.constructor&&(t=r.constructor.name);if("Map"===t||"Set"===t)return Array.from(r);if("Arguments"===t||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t))return Sr(r,e)}(r))||e&&r&&"number"==typeof r.length){t&&(r=t);var n=0;return function(){return n>=r.length?{done:!0}:{done:!1,value:r[n++]}}}throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")}function Sr(r,e){(null==e||e>r.length)&&(e=r.length);for(var t=0,n=new Array(e);t<e;t++)n[t]=r[t];return n}function jr(r,e){var t="undefined"!=typeof Symbol&&r[Symbol.iterator]||r["@@iterator"];if(t)return(t=t.call(r)).next.bind(t);if(Array.isArray(r)||(t=function(r,e){if(!r)return;if("string"==typeof r)return Pr(r,e);var t=Object.prototype.toString.call(r).slice(8,-1);"Object"===t&&r.constructor&&(t=r.constructor.name);if("Map"===t||"Set"===t)return Array.from(r);if("Arguments"===t||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t))return Pr(r,e)}(r))||e&&r&&"number"==typeof r.length){t&&(r=t);var n=0;return function(){return n>=r.length?{done:!0}:{done:!1,value:r[n++]}}}throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")}function Pr(r,e){(null==e||e>r.length)&&(e=r.length);for(var t=0,n=new Array(e);t<e;t++)n[t]=r[t];return n}function Er(r,e){return function(r){if(Array.isArray(r))return r}(r)||function(r,e){var t=null==r?null:"undefined"!=typeof Symbol&&r[Symbol.iterator]||r["@@iterator"];if(null!=t){var n,o,i,u,a=[],l=!0,f=!1;try{if(i=(t=t.call(r)).next,0===e){if(Object(t)!==t)return;l=!1}else for(;!(l=(n=i.call(t)).done)&&(a.push(n.value),a.length!==e);l=!0);}catch(r){f=!0,o=r}finally{try{if(!l&&null!=t.return&&(u=t.return(),Object(u)!==u))return}finally{if(f)throw o}}return a}}(r,e)||Ar(r,e)||function(){throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")}()}function Ar(r,e){if(r){if("string"==typeof r)return Cr(r,e);var t=Object.prototype.toString.call(r).slice(8,-1);return"Object"===t&&r.constructor&&(t=r.constructor.name),"Map"===t||"Set"===t?Array.from(r):"Arguments"===t||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)?Cr(r,e):void 0}}function Cr(r,e){(null==e||e>r.length)&&(e=r.length);for(var t=0,n=new Array(e);t<e;t++)n[t]=r[t];return n}function xr(r,e){var t=r.dimensions,n=r.cells;if(0===n.length)return[];var o=Er(t,2);o[0];for(var i=o[1],u=i.column,a=i.row,l=new Array(a),f=0;f<a;){l[f]=new Array(u);for(var c=0;c<u;)l[f][c]=null,c++;f++}for(var s,p=function(r,e){var t="undefined"!=typeof Symbol&&r[Symbol.iterator]||r["@@iterator"];if(t)return(t=t.call(r)).next.bind(t);if(Array.isArray(r)||(t=Ar(r))||e&&r&&"number"==typeof r.length){t&&(r=t);var n=0;return function(){return n>=r.length?{done:!0}:{done:!1,value:r[n++]}}}throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")}(n);!(s=p()).done;){var y=s.value,m=y.row-1,b=y.column-1;b<u&&m<a&&(l[m][b]=y.value)}var v=e.rowMap;if(v)for(var d=0;d<l.length;)v[d]=d,d++;return l=function(r){for(var e=arguments.length>1&&void 0!==arguments[1]?arguments[1]:{},t=e.rowIndexMap,n=e.accessor,o=void 0===n?function(r){return r}:n,i=e.onlyTrimAtTheEnd,u=r.length-1;u>=0;){for(var a,l=!0,f=Or(r[u]);!(a=f()).done;)if(null!==o(a.value)){l=!1;break}if(l)r.splice(u,1),t&&t.splice(u,1);else if(i)break;u--}return r}(function(r){for(var e=arguments.length>1&&void 0!==arguments[1]?arguments[1]:{},t=e.accessor,n=void 0===t?function(r){return r}:t,o=e.onlyTrimAtTheEnd,i=r[0].length-1;i>=0;){for(var u,a=!0,l=jr(r);!(u=l()).done;)if(null!==n(u.value[i])){a=!1;break}if(a)for(var f=0;f<r.length;)r[f].splice(i,1),f++;else if(o)break;i--}return r}(l,{onlyTrimAtTheEnd:!0}),{onlyTrimAtTheEnd:!0,rowIndexMap:v}),e.transformData&&(l=e.transformData(l)),l}function Ir(r){return Ir="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(r){return typeof r}:function(r){return r&&"function"==typeof Symbol&&r.constructor===Symbol&&r!==Symbol.prototype?"symbol":typeof r},Ir(r)}function Nr(r,e){var t="undefined"!=typeof Symbol&&r[Symbol.iterator]||r["@@iterator"];if(t)return(t=t.call(r)).next.bind(t);if(Array.isArray(r)||(t=function(r,e){if(!r)return;if("string"==typeof r)return kr(r,e);var t=Object.prototype.toString.call(r).slice(8,-1);"Object"===t&&r.constructor&&(t=r.constructor.name);if("Map"===t||"Set"===t)return Array.from(r);if("Arguments"===t||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t))return kr(r,e)}(r))||e&&r&&"number"==typeof r.length){t&&(r=t);var n=0;return function(){return n>=r.length?{done:!0}:{done:!1,value:r[n++]}}}throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")}function kr(r,e){(null==e||e>r.length)&&(e=r.length);for(var t=0,n=new Array(e);t<e;t++)n[t]=r[t];return n}function Tr(r,e){var t=Object.keys(r);if(Object.getOwnPropertySymbols){var n=Object.getOwnPropertySymbols(r);e&&(n=n.filter((function(e){return Object.getOwnPropertyDescriptor(r,e).enumerable}))),t.push.apply(t,n)}return t}function Dr(r){for(var e=1;e<arguments.length;e++){var t=null!=arguments[e]?arguments[e]:{};e%2?Tr(Object(t),!0).forEach((function(e){Fr(r,e,t[e])})):Object.getOwnPropertyDescriptors?Object.defineProperties(r,Object.getOwnPropertyDescriptors(t)):Tr(Object(t)).forEach((function(e){Object.defineProperty(r,e,Object.getOwnPropertyDescriptor(t,e))}))}return r}function Fr(r,e,t){return(e=function(r){var e=function(r,e){if("object"!==Ir(r)||null===r)return r;var t=r[Symbol.toPrimitive];if(void 0!==t){var n=t.call(r,e||"default");if("object"!==Ir(n))return n;throw new TypeError("@@toPrimitive must return a primitive value.")}return("string"===e?String:Number)(r)}(r,"string");return"symbol"===Ir(e)?e:String(e)}(e))in r?Object.defineProperty(r,e,{value:t,enumerable:!0,configurable:!0,writable:!0}):r[e]=t,r}function Vr(r,e){var t=arguments.length>2&&void 0!==arguments[2]?arguments[2]:{};t.sheet||(t=Dr({sheet:1},t));var n=function(e){if(!r[e])throw new Error('"'.concat(e,'" file not found inside the *.xlsx file zip archive'));return r[e]},o=Y(n("xl/_rels/workbook.xml.rels"),e),i=o.sharedStrings?function(r,e){return r?z(e.createDocument(r)):[]}(n(o.sharedStrings),e):[],u=o.styles?Z(n(o.styles),e):{},a=G(n("xl/workbook.xml"),e);if(t.getSheets)return a.sheets.map((function(r){return{name:r.name}}));var l=function(r,e){if("number"==typeof r){var t=e[r-1];return t&&t.relationId}for(var n,o=Nr(e);!(n=o()).done;){var i=n.value;if(i.name===r)return i.relationId}}(t.sheet,a.sheets);if(!l||!o.sheets[l])throw function(r,e){var t=e&&e.map((function(r,e){return'"'.concat(r.name,'" (#').concat(e+1,")")})).join(", ");return new Error("Sheet ".concat("number"==typeof r?"#"+r:'"'+r+'"'," not found in the *.xlsx file.").concat(e?" Available sheets: "+t+".":""))}(t.sheet,a.sheets);var f=function(r,e,t,n,o,i){var u=e.createDocument(r),a=dr(u,0,t,n,o,i),l=wr(u)||function(r){var e=function(r,e){return r-e},t=r.map((function(r){return r.row})).sort(e),n=r.map((function(r){return r.column})).sort(e),o=t[0],i=t[t.length-1];return[{row:o,column:n[0]},{row:i,column:n[n.length-1]}]}(a);return{cells:a,dimensions:l}}(n(o.sheets[l]),e,i,u,a,t),c=xr(f,t=Dr({rowMap:[]},t));return t.properties?{data:c,properties:a}:c}function _r(r){return _r="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(r){return typeof r}:function(r){return r&&"function"==typeof Symbol&&r.constructor===Symbol&&r!==Symbol.prototype?"symbol":typeof r},_r(r)}function Mr(r,e){for(var t=0;t<e.length;t++){var n=e[t];n.enumerable=n.enumerable||!1,n.configurable=!0,"value"in n&&(n.writable=!0),Object.defineProperty(r,(o=n.key,i=void 0,i=function(r,e){if("object"!==_r(r)||null===r)return r;var t=r[Symbol.toPrimitive];if(void 0!==t){var n=t.call(r,e||"default");if("object"!==_r(n))return n;throw new TypeError("@@toPrimitive must return a primitive value.")}return("string"===e?String:Number)(r)}(o,"string"),"symbol"===_r(i)?i:String(i)),n)}var o,i}function Ur(r){var e=Br();return function(){var t,n=qr(r);if(e){var o=qr(this).constructor;t=Reflect.construct(n,arguments,o)}else t=n.apply(this,arguments);return function(r,e){if(e&&("object"===_r(e)||"function"==typeof e))return e;if(void 0!==e)throw new TypeError("Derived constructors may only return object or undefined");return function(r){if(void 0===r)throw new ReferenceError("this hasn't been initialised - super() hasn't been called");return r}(r)}(this,t)}}function Rr(r){var e="function"==typeof Map?new Map:void 0;return Rr=function(r){if(null===r||(t=r,-1===Function.toString.call(t).indexOf("[native code]")))return r;var t;if("function"!=typeof r)throw new TypeError("Super expression must either be null or a function");if(void 0!==e){if(e.has(r))return e.get(r);e.set(r,n)}function n(){return $r(r,arguments,qr(this).constructor)}return n.prototype=Object.create(r.prototype,{constructor:{value:n,enumerable:!1,writable:!0,configurable:!0}}),Lr(n,r)},Rr(r)}function $r(r,e,t){return $r=Br()?Reflect.construct.bind():function(r,e,t){var n=[null];n.push.apply(n,e);var o=new(Function.bind.apply(r,n));return t&&Lr(o,t.prototype),o},$r.apply(null,arguments)}function Br(){if("undefined"==typeof Reflect||!Reflect.construct)return!1;if(Reflect.construct.sham)return!1;if("function"==typeof Proxy)return!0;try{return Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],(function(){}))),!0}catch(r){return!1}}function Lr(r,e){return Lr=Object.setPrototypeOf?Object.setPrototypeOf.bind():function(r,e){return r.__proto__=e,r},Lr(r,e)}function qr(r){return qr=Object.setPrototypeOf?Object.getPrototypeOf.bind():function(r){return r.__proto__||Object.getPrototypeOf(r)},qr(r)}var Xr=function(r){!function(r,e){if("function"!=typeof e&&null!==e)throw new TypeError("Super expression must either be null or a function");r.prototype=Object.create(e&&e.prototype,{constructor:{value:r,writable:!0,configurable:!0}}),Object.defineProperty(r,"prototype",{writable:!1}),e&&Lr(r,e)}(i,r);var e,t,n,o=Ur(i);function i(r){var e;return function(r,e){if(!(r instanceof e))throw new TypeError("Cannot call a class as a function")}(this,i),(e=o.call(this,"invalid")).reason=r,e}return e=i,t&&Mr(e.prototype,t),n&&Mr(e,n),Object.defineProperty(e,"prototype",{writable:!1}),e}(Rr(Error));function zr(r){if("string"==typeof r){var e=r;if(r=Number(r),String(r)!==e)throw new Xr("not_a_number")}if("number"!=typeof r)throw new Xr("not_a_number");if(isNaN(r))throw new Xr("invalid_number");if(!isFinite(r))throw new Xr("out_of_bounds");return r}function Gr(r){if("string"==typeof r)return r;if("number"==typeof r){if(isNaN(r))throw new Xr("invalid_number");if(!isFinite(r))throw new Xr("out_of_bounds");return String(r)}throw new Xr("not_a_string")}function Yr(r){if("boolean"==typeof r)return r;throw new Xr("not_a_boolean")}function Wr(r,e){return function(r){if(Array.isArray(r))return r}(r)||function(r,e){var t=null==r?null:"undefined"!=typeof Symbol&&r[Symbol.iterator]||r["@@iterator"];if(null!=t){var n,o,i,u,a=[],l=!0,f=!1;try{if(i=(t=t.call(r)).next,0===e){if(Object(t)!==t)return;l=!1}else for(;!(l=(n=i.call(t)).done)&&(a.push(n.value),a.length!==e);l=!0);}catch(r){f=!0,o=r}finally{try{if(!l&&null!=t.return&&(u=t.return(),Object(u)!==u))return}finally{if(f)throw o}}return a}}(r,e)||Jr(r,e)||function(){throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")}()}function Hr(r){return Hr="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(r){return typeof r}:function(r){return r&&"function"==typeof Symbol&&r.constructor===Symbol&&r!==Symbol.prototype?"symbol":typeof r},Hr(r)}function Jr(r,e){if(r){if("string"==typeof r)return Kr(r,e);var t=Object.prototype.toString.call(r).slice(8,-1);return"Object"===t&&r.constructor&&(t=r.constructor.name),"Map"===t||"Set"===t?Array.from(r):"Arguments"===t||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)?Kr(r,e):void 0}}function Kr(r,e){(null==e||e>r.length)&&(e=r.length);for(var t=0,n=new Array(e);t<e;t++)n[t]=r[t];return n}function Qr(r,e){var t=Object.keys(r);if(Object.getOwnPropertySymbols){var n=Object.getOwnPropertySymbols(r);e&&(n=n.filter((function(e){return Object.getOwnPropertyDescriptor(r,e).enumerable}))),t.push.apply(t,n)}return t}function Zr(r){for(var e=1;e<arguments.length;e++){var t=null!=arguments[e]?arguments[e]:{};e%2?Qr(Object(t),!0).forEach((function(e){re(r,e,t[e])})):Object.getOwnPropertyDescriptors?Object.defineProperties(r,Object.getOwnPropertyDescriptors(t)):Qr(Object(t)).forEach((function(e){Object.defineProperty(r,e,Object.getOwnPropertyDescriptor(t,e))}))}return r}function re(r,e,t){return(e=function(r){var e=function(r,e){if("object"!==Hr(r)||null===r)return r;var t=r[Symbol.toPrimitive];if(void 0!==t){var n=t.call(r,e||"default");if("object"!==Hr(n))return n;throw new TypeError("@@toPrimitive must return a primitive value.")}return("string"===e?String:Number)(r)}(r,"string");return"symbol"===Hr(e)?e:String(e)}(e))in r?Object.defineProperty(r,e,{value:t,enumerable:!0,configurable:!0,writable:!0}):r[e]=t,r}var ee={schemaPropertyValueForMissingColumn:void 0,schemaPropertyValueForUndefinedCellValue:void 0,schemaPropertyValueForNullCellValue:null,schemaPropertyShouldSkipRequiredValidationForMissingColumn:function(){return!1},getEmptyObjectValue:function(){return null},getEmptyArrayValue:function(){return null},isColumnOriented:!1,arrayValueSeparator:","};function te(r,e,t){var n=t=t?Zr(Zr({},ee),t):ee,o=n.isColumnOriented,i=n.rowIndexMap;!function(r){for(var e=0,t=Object.keys(r);e<t.length;e++){var n=t[e];if(!r[n].prop)throw new Error('"prop" not defined for schema entry "'.concat(n,'".'))}}(e),o&&(r=ae(r));for(var u=r[0],a=[],l=[],f=1;f<r.length;f++){var c=ne(e,r[f],f,void 0,u,l,t);a.push(c)}if(i)for(var s,p=function(r,e){var t="undefined"!=typeof Symbol&&r[Symbol.iterator]||r["@@iterator"];if(t)return(t=t.call(r)).next.bind(t);if(Array.isArray(r)||(t=Jr(r))||e&&r&&"number"==typeof r.length){t&&(r=t);var n=0;return function(){return n>=r.length?{done:!0}:{done:!1,value:r[n++]}}}throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")}(l);!(s=p()).done;){var y=s.value;y.row=i[y.row-1]+1}return{rows:a,errors:l}}function ne(r,e,t,n,o,i,u){for(var a={},l=!0,f=function(e){var n=e.column,o=e.value,i=e.error,u=e.reason,a={error:i,row:t+1,column:n,value:o};return u&&(a.reason=u),r[n].type&&(a.type=r[n].type),a},c=[],s=function(){var s,m,b,v,d=y[p],h=r[d],g="object"===Hr(h.type)&&!Array.isArray(h.type),w="".concat(n||"",".").concat(h.prop),O=o.indexOf(d),S=O<0;if(S||(s=e[O]),g)m=ne(h.type,e,t,w,o,i,u);else if(S)m=u.schemaPropertyValueForMissingColumn;else if(void 0===s)m=u.schemaPropertyValueForUndefinedCellValue;else if(null===s)m=u.schemaPropertyValueForNullCellValue;else if(Array.isArray(h.type)){var j=function(r,e){var t=[],n=0;for(;n<r.length;){var o=Wr(ue(r,e,n),2),i=o[0];n+=o[1]+e.length,t.push(i.trim())}return t}(s,u.arrayValueSeparator).map((function(r){if(!b){var e=oe(r,h,u);return e.error&&(m=r,b=e.error,v=e.reason),e.value}}));if(!b){var P=j.every(le);m=P?u.getEmptyArrayValue(j,{path:w}):j}}else{var E=oe(s,h,u);b=E.error,v=E.reason,m=b?s:E.value}!b&&le(m)&&h.required&&c.push({column:d,value:m,isMissingColumn:S}),b?i.push(f({column:d,value:m,error:b,reason:v})):(l&&!le(m)&&(l=!1),void 0!==m&&(a[h.prop]=m))},p=0,y=Object.keys(r);p<y.length;p++)s();if(l)return u.getEmptyObjectValue(a,{path:n});for(var m=0,b=c;m<b.length;m++){var v=b[m],d=v.column,h=v.value;if(!(v.isMissingColumn&&u.schemaPropertyShouldSkipRequiredValidationForMissingColumn(d,{object:a}))){var g=r[d].required;("boolean"==typeof g?g:g(a))&&i.push(f({column:d,value:h,error:"required"}))}}return a}function oe(r,e,t){if(null===r)return{value:null};var n;if(n=e.parse?ie(r,e.parse):e.type?function(r,e,t){switch(e){case String:return ie(r,Gr);case Number:return ie(r,zr);case Date:return ie(r,(function(r){return function(r,e){var t=e.properties;if(r instanceof Date){if(isNaN(r.valueOf()))throw new Xr("out_of_bounds");return r}if("number"==typeof r){if(isNaN(r))throw new Xr("invalid_number");if(!isFinite(r))throw new Xr("out_of_bounds");var n=tr(r,t);if(isNaN(n.valueOf()))throw new Xr("out_of_bounds");return n}throw new Xr("not_a_date")}(r,{properties:t.properties})}));case Boolean:return ie(r,Yr);default:if("function"==typeof e)return ie(r,e);throw new Error("Unsupported schema type: ".concat(e&&e.name||e))}}(r,Array.isArray(e.type)?e.type[0]:e.type,t):{value:r},n.error)return n;if(null!==n.value){if(e.oneOf&&e.oneOf.indexOf(n.value)<0)return{error:"invalid",reason:"unknown"};if(e.validate)try{e.validate(n.value)}catch(r){return{error:r.message}}}return n}function ie(r,e){try{var t=e(r);return void 0===t?{value:null}:{value:t}}catch(r){var n={error:r.message};return r.reason&&(n.reason=r.reason),n}}function ue(r,e,t){for(var n=0,o="";t+n<r.length;){var i=r[t+n];if(i===e)return[o,n];if('"'===i){var u=ue(r,'"',t+n+1);o+=u[0],n+=1+u[1]+1}else o+=i,n++}return[o,n]}var ae=function(r){return r[0].map((function(e,t){return r.map((function(r){return r[t]}))}))};function le(r){return null==r}function fe(r){return fe="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(r){return typeof r}:function(r){return r&&"function"==typeof Symbol&&r.constructor===Symbol&&r!==Symbol.prototype?"symbol":typeof r},fe(r)}function ce(r,e){var t=Object.keys(r);if(Object.getOwnPropertySymbols){var n=Object.getOwnPropertySymbols(r);e&&(n=n.filter((function(e){return Object.getOwnPropertyDescriptor(r,e).enumerable}))),t.push.apply(t,n)}return t}function se(r){for(var e=1;e<arguments.length;e++){var t=null!=arguments[e]?arguments[e]:{};e%2?ce(Object(t),!0).forEach((function(e){pe(r,e,t[e])})):Object.getOwnPropertyDescriptors?Object.defineProperties(r,Object.getOwnPropertyDescriptors(t)):ce(Object(t)).forEach((function(e){Object.defineProperty(r,e,Object.getOwnPropertyDescriptor(t,e))}))}return r}function pe(r,e,t){return(e=function(r){var e=function(r,e){if("object"!==fe(r)||null===r)return r;var t=r[Symbol.toPrimitive];if(void 0!==t){var n=t.call(r,e||"default");if("object"!==fe(n))return n;throw new TypeError("@@toPrimitive must return a primitive value.")}return("string"===e?String:Number)(r)}(r,"string");return"symbol"===fe(e)?e:String(e)}(e))in r?Object.defineProperty(r,e,{value:t,enumerable:!0,configurable:!0,writable:!0}):r[e]=t,r}function ye(r,e){var t=arguments.length>2&&void 0!==arguments[2]?arguments[2]:{},n=t.includeNullValues,o=t.ignoreEmptyRows,i=t.isColumnOriented,u=t.rowMap,a={schemaPropertyValueForMissingColumn:void 0,schemaPropertyValueForUndefinedCellValue:void 0,schemaPropertyValueForNullCellValue:void 0,schemaPropertyShouldSkipRequiredValidationForMissingColumn:function(r,e){return e.path,!1},getEmptyObjectValue:function(r,e){return e.path?void 0:null},getEmptyArrayValue:function(){return null},arrayValueSeparator:","};n&&(a.schemaPropertyValueForMissingColumn=null,a.schemaPropertyValueForUndefinedCellValue=null,a.schemaPropertyValueForNullCellValue=null,a.getEmptyObjectValue=function(r,e){return e.path,null});var l=te(r,e,se(se({},a),{},{rowIndexMap:u,isColumnOriented:i}));return!1!==o&&(l.rows=l.rows.filter((function(r){return r!==a.getEmptyObjectValue(r,{path:void 0})}))),l}function me(r){return me="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(r){return typeof r}:function(r){return r&&"function"==typeof Symbol&&r.constructor===Symbol&&r!==Symbol.prototype?"symbol":typeof r},me(r)}var be=["schemaPropertyValueForEmptyCell"];function ve(r,e){var t=Object.keys(r);if(Object.getOwnPropertySymbols){var n=Object.getOwnPropertySymbols(r);e&&(n=n.filter((function(e){return Object.getOwnPropertyDescriptor(r,e).enumerable}))),t.push.apply(t,n)}return t}function de(r){for(var e=1;e<arguments.length;e++){var t=null!=arguments[e]?arguments[e]:{};e%2?ve(Object(t),!0).forEach((function(e){he(r,e,t[e])})):Object.getOwnPropertyDescriptors?Object.defineProperties(r,Object.getOwnPropertyDescriptors(t)):ve(Object(t)).forEach((function(e){Object.defineProperty(r,e,Object.getOwnPropertyDescriptor(t,e))}))}return r}function he(r,e,t){return(e=function(r){var e=function(r,e){if("object"!==me(r)||null===r)return r;var t=r[Symbol.toPrimitive];if(void 0!==t){var n=t.call(r,e||"default");if("object"!==me(n))return n;throw new TypeError("@@toPrimitive must return a primitive value.")}return("string"===e?String:Number)(r)}(r,"string");return"symbol"===me(e)?e:String(e)}(e))in r?Object.defineProperty(r,e,{value:t,enumerable:!0,configurable:!0,writable:!0}):r[e]=t,r}function ge(r,e){if(null==r)return{};var t,n,o=function(r,e){if(null==r)return{};var t,n,o={},i=Object.keys(r);for(n=0;n<i.length;n++)t=i[n],e.indexOf(t)>=0||(o[t]=r[t]);return o}(r,e);if(Object.getOwnPropertySymbols){var i=Object.getOwnPropertySymbols(r);for(n=0;n<i.length;n++)t=i[n],e.indexOf(t)>=0||Object.prototype.propertyIsEnumerable.call(r,t)&&(o[t]=r[t])}return o}function we(r){return we="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(r){return typeof r}:function(r){return r&&"function"==typeof Symbol&&r.constructor===Symbol&&r!==Symbol.prototype?"symbol":typeof r},we(r)}function Oe(r){for(var e={},t=0,n=Object.keys(r);t<n.length;t++){var o=n[t],i=r[o],u=void 0;"object"===we(i)&&(i=Object.keys(r[o])[0],u=Oe(r[o][i])),e[o]={prop:i},u&&(e[o].type=u)}return e}function Se(r){return Se="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(r){return typeof r}:function(r){return r&&"function"==typeof Symbol&&r.constructor===Symbol&&r!==Symbol.prototype?"symbol":typeof r},Se(r)}var je=["schema","map"];function Pe(r,e){var t=Object.keys(r);if(Object.getOwnPropertySymbols){var n=Object.getOwnPropertySymbols(r);e&&(n=n.filter((function(e){return Object.getOwnPropertyDescriptor(r,e).enumerable}))),t.push.apply(t,n)}return t}function Ee(r){for(var e=1;e<arguments.length;e++){var t=null!=arguments[e]?arguments[e]:{};e%2?Pe(Object(t),!0).forEach((function(e){Ae(r,e,t[e])})):Object.getOwnPropertyDescriptors?Object.defineProperties(r,Object.getOwnPropertyDescriptors(t)):Pe(Object(t)).forEach((function(e){Object.defineProperty(r,e,Object.getOwnPropertyDescriptor(t,e))}))}return r}function Ae(r,e,t){return(e=function(r){var e=function(r,e){if("object"!==Se(r)||null===r)return r;var t=r[Symbol.toPrimitive];if(void 0!==t){var n=t.call(r,e||"default");if("object"!==Se(n))return n;throw new TypeError("@@toPrimitive must return a primitive value.")}return("string"===e?String:Number)(r)}(r,"string");return"symbol"===Se(e)?e:String(e)}(e))in r?Object.defineProperty(r,e,{value:t,enumerable:!0,configurable:!0,writable:!0}):r[e]=t,r}function Ce(r,e){if(null==r)return{};var t,n,o=function(r,e){if(null==r)return{};var t,n,o={},i=Object.keys(r);for(n=0;n<i.length;n++)t=i[n],e.indexOf(t)>=0||(o[t]=r[t]);return o}(r,e);if(Object.getOwnPropertySymbols){var i=Object.getOwnPropertySymbols(r);for(n=0;n<i.length;n++)t=i[n],e.indexOf(t)>=0||Object.prototype.propertyIsEnumerable.call(r,t)&&(o[t]=r[t])}return o}function xe(r,e,t){var n=t.schema,o=t.map,i=Ce(t,je);!n&&o&&(n=Oe(o));var u=Vr(r,e,Ee(Ee({},i),{},{properties:n||i.properties}));return n?function(r,e,t){var n=arguments.length>3&&void 0!==arguments[3]?arguments[3]:{},o=n.schemaPropertyValueForEmptyCell;return r(e,t,de(de({},ge(n,be)),{},{schemaPropertyValueForNullCellValue:o}))}(ye,u.data,n,Ee(Ee({},i),{},{properties:u.properties})):u}return function(e){var t,n=arguments.length>1&&void 0!==arguments[1]?arguments[1]:{};return(t=e,t instanceof File||t instanceof Blob?t.arrayBuffer().then(U):U(t)).then((function(e){return xe(e,r,n)}))}}));

return module.exports;})();
// ===== 续传账本：按店铺隔离的 IndexedDB 记录 =====
// 设计要点：
// 1. 粒度到「款 + 图片回执 + 草稿 ID」，不是整款。
// 2. 写前意图：提交前先落盘 submitting，回执不明转 uncertain，绝不自动重发。
// 3. 失败保留草稿，不删除，方便人工核对与续跑。
// 4. 状态机与跳过判定是纯函数，可离线单测；IndexedDB 只负责存取。

const LEDGER_DB = 'temuListingLedger';
const LEDGER_VER = 1;
const STORE_BATCH = 'batch';
const STORE_ROW = 'row';

// 款状态
const ROW_STATE = {
    pending: 'pending',       // 待处理
    images: 'images',         // 图片处理中
    draft: 'draft',           // 草稿已建（可复用 productDraftId）
    submitting: 'submitting', // 写前意图：请求已发出，回执未知
    done: 'done',             // 已完成（草稿已存 / 已上架）
    failed: 'failed',         // 失败，带原因，可重试
    uncertain: 'uncertain',   // 回执不明，必须人工核对，禁止自动重发
    skipped: 'skipped'        // 主动跳过（店内已有货号等），不算失败
};

// ---------- 纯函数：状态机与判定（可离线单测） ----------

// 恢复时遇到 submitting：说明上次请求发出后没拿到回执。
// 上架动作可能已经成功，绝不能自动重发 → 转 uncertain 等人工核对。
function recoverState(row) {
    if (!row) return null;
    if (row.state === ROW_STATE.submitting) {
        return Object.assign({}, row, {
            state: ROW_STATE.uncertain,
            reason: row.reason || '上次没能确认提交结果，请先按货号查看草稿箱或商品列表',
            updatedAt: Date.now()
        });
    }
    return row;
}

// 这一款本次要不要处理。返回 { run:boolean, why:string }
function decideRun(row, action) {
    const r = recoverState(row);
    if (!r) return { run: true, why: '首次处理' };
    if (r.state === ROW_STATE.done) {
        // 已完成且动作一致 → 跳过；动作不一致（上架 vs 存草稿）仍要处理
        if (!r.action || r.action === action) return { run: false, why: '上次已完成' };
        return { run: true, why: '上次动作是' + (r.action === 'submit' ? '上架' : '存草稿') + '，本次不同' };
    }
    if (r.state === ROW_STATE.uncertain) {
        return { run: false, why: '回执不明，需人工核对' };
    }
    if (r.state === ROW_STATE.skipped) {
        return { run: false, why: r.reason || '已跳过' };
    }
    // pending / images / draft / failed → 可以继续跑
    return { run: true, why: r.state === ROW_STATE.failed ? '上次失败，重试' : '续跑' };
}

// 是否复用已有草稿（避免重复建草稿）
function reusableDraftId(row) {
    if (!row) return '';
    const s = recoverState(row).state;
    if (s === ROW_STATE.draft || s === ROW_STATE.failed || s === ROW_STATE.images) return row.draftId ? String(row.draftId) : '';
    return '';
}

// 逐图回执：返回这一张是否已确认（用于统计与断点定位）
function imageDone(row, seq) {
    if (!row || !Array.isArray(row.images)) return false;
    const hit = row.images.find(x => Number(x.seq) === Number(seq));
    return !!(hit && hit.url);
}

// 写前意图：提交前调用。落盘成功才允许发请求。
function buildIntent(row, action, draftId) {
    return Object.assign({}, row, {
        state: ROW_STATE.submitting,
        action: action,
        draftId: draftId || row.draftId || '',
        intentAt: Date.now(),
        updatedAt: Date.now(),
        reason: ''
    });
}

function buildDone(row, action, note) {
    return Object.assign({}, row, {
        state: ROW_STATE.done,
        [action === 'submit' ? 'publishedAt' : 'draftSavedAt']: Date.now(),
        action: action,
        reason: note || (action === 'submit' ? '上架成功' : '草稿已保存'),
        updatedAt: Date.now()
    });
}

function buildFailed(row, reason, keepDraft) {
    return Object.assign({}, row, {
        state: ROW_STATE.failed,
        reason: String(reason || '未知错误'),
        // 失败保留草稿，续跑时复用；keepDraft=false 时清掉草稿号
        draftId: keepDraft === false ? '' : (row.draftId || ''),
        updatedAt: Date.now()
    });
}

// 统计：成功/失败/待核对/剩余，四个数字互不重叠
function summarize(rows) {
    const out = { total: 0, done: 0, failed: 0, uncertain: 0, pending: 0, skipped: 0 };
    (rows || []).forEach(r => {
        out.total++;
        const s = recoverState(r).state;
        if (s === ROW_STATE.done) out.done++;
        else if (s === ROW_STATE.failed) out.failed++;
        else if (s === ROW_STATE.uncertain) out.uncertain++;
        else if (s === ROW_STATE.skipped) out.skipped++;
        else out.pending++;
    });
    out.pending = out.total - out.done - out.failed - out.uncertain - out.skipped;
    return out;
}

// 需要重跑的款（失败 + 未完成），不含待核对与已跳过。
// 动作不同（上架 vs 存草稿）时，已完成的款也要重跑，判定统一交给 decideRun。
function retryableRows(rows, action) {
    return (rows || []).filter(r => {
        const s = recoverState(r).state;
        if (s === ROW_STATE.uncertain || s === ROW_STATE.skipped) return false;
        return decideRun(r, action).run;
    });
}

// 批次指纹：同一个表格 + 同一个文件夹 → 同一批
function loadListingUploadLog(mallId) {
    const records = readJSON(lsKey(mallId, 'listing:uploadLog'), []);
    return Array.isArray(records) ? records.filter(item => item && typeof item.id === 'string').slice(0, 30) : [];
}

function saveListingUploadLog(mallId, record) {
    const records = loadListingUploadLog(mallId);
    const index = records.findIndex(item => item.id === record.id);
    if (index >= 0) records[index] = record;
    else records.unshift(record);
    writeJSON(lsKey(mallId, 'listing:uploadLog'), records.slice(0, 30));
    return records.slice(0, 30);
}

function listingUploadLogText(records) {
    const time = value => Number.isFinite(value) ? new Date(value + 8*3600000).toISOString().slice(0,19).replace('T',' ') : '未记录';
    return records.map(item => [
        '开始：' + time(item.startedAt) + '　' + (item.action === 'submit' ? '正式上架' : '只存草稿'),
        '结束：' + (item.finishedAt ? time(item.finishedAt) : '运行中'),
        '表格：' + item.excelName,
        '图片文件夹：' + (item.folderName || '未记录'),
        '结果：' + (item.result || '运行中'),
        item.note ? '说明：' + item.note : ''
    ].filter(Boolean).join('\n')).join('\n\n');
}

function listingResultsCsv(rows, run) {
    const fmt = t => Number.isFinite(t) && t>0 ? new Date(t+8*3600000).toISOString().slice(0,19).replace('T',' ') : '';
    const mode = a => a==='submit'?'正式上架':a==='save'?'只存草稿':'';
    const states={done:'成功',failed:'失败',uncertain:'待核对',skipped:'跳过',pending:'未处理',images:'图片处理中',draft:'已建草稿'};
    const cell = value => {
        let s=String(value ?? '');
        if (/^[\s]*[=+@-]|^[\t\r\n]/.test(s)) s="'"+s;
        return '"'+s.replace(/"/g,'""')+'"';
    };
    const data=[['商品文件夹或原货号','提交货号','本次操作','本次结果','本次原因','本次处理时间（北京时间）','最近一次操作','已记录的结果','草稿 ID','SPU ID','结果说明','草稿保存成功时间（北京时间）','上架提交成功时间（北京时间）']];
    for (const raw of rows) {
        const r=recoverState(raw), attempt=run?.get(r.huohao);
        // 老版本 buildDone 只在确认成功时以这些固定原因写 updatedAt。人工确认时间不能用作平台回执时间。
        const oldTime = (a,note)=>r.state==='done' && r.action===a && r.reason===note ? r.updatedAt : null;
        data.push([r.folder || r.huohao,r.huohaoNew || r.huohao,mode(attempt?.action),attempt?.status,attempt?.reason,fmt(attempt?.at),mode(r.attemptAction || r.action),states[r.state] || r.state,r.draftId,r.spuId,r.reason,
            fmt(r.draftSavedAt || oldTime('save','草稿已保存')),fmt(r.publishedAt || oldTime('submit','上架成功'))]);
    }
    return '\uFEFF'+data.map(row=>row.map(cell).join(',')).join('\r\n');
}

function batchKeyOf(excelFile, folderName) {
    const f = excelFile || {};
    const raw = [f.name || '', f.size || 0, f.lastModified || 0, folderName || ''].join('|');
    // 简单稳定哈希（FNV-1a），不依赖异步 crypto，够用且可复现
    let h = 2166136261;
    for (let i = 0; i < raw.length; i++) {
        h ^= raw.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
    }
    return 'b' + h.toString(36);
}

// ---------- IndexedDB 存取 ----------

function openLedger() {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(LEDGER_DB, LEDGER_VER);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_BATCH)) {
                db.createObjectStore(STORE_BATCH, { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains(STORE_ROW)) {
                const st = db.createObjectStore(STORE_ROW, { keyPath: 'id' });
                st.createIndex('byBatch', 'batchId', { unique: false });
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('打开本地记录库失败'));
    });
}

const rowId = (mallId, batchKey, huohao) => mallId + '|' + batchKey + '|' + huohao;
const batchId = (mallId, batchKey) => mallId + '|' + batchKey;

function tx(db, stores, mode, fn) {
    return new Promise((resolve, reject) => {
        const t = db.transaction(stores, mode);
        let result;
        t.oncomplete = () => resolve(result);
        t.onerror = () => reject(t.error || new Error('本地记录写入失败'));
        t.onabort = () => reject(t.error || new Error('本地记录写入被中止'));
        result = fn(t);
    });
}

function reqP(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// 建立或复用一个批次。已存在则不覆盖 rows，保留原有进度。
async function ensureBatch(db, mallId, batchKey, meta) {
    const id = batchId(mallId, batchKey);
    const exist = await tx(db, [STORE_BATCH], 'readonly', t => reqP(t.objectStore(STORE_BATCH).get(id)));
    const now = Date.now();
    const batch = exist
        ? Object.assign({}, exist, { mode: meta.mode, action: meta.action, updatedAt: now })
        : {
            id, mallId, batchKey,
            excelName: meta.excelName || '',
            folderName: meta.folderName || '',
            mode: meta.mode || '',
            action: meta.action || 'save',
            total: 0,
            createdAt: now, updatedAt: now
        };
    await tx(db, [STORE_BATCH], 'readwrite', t => { t.objectStore(STORE_BATCH).put(batch); });
    return batch;
}

async function loadRows(db, mallId, batchKey) {
    const bid = batchId(mallId, batchKey);
    const all = await tx(db, [STORE_ROW], 'readonly', t =>
        reqP(t.objectStore(STORE_ROW).index('byBatch').getAll(bid)));
    return (all || []).sort((a, b) => (a.order || 0) - (b.order || 0));
}

async function getRow(db, mallId, batchKey, huohao) {
    const id = rowId(mallId, batchKey, huohao);
    const r = await tx(db, [STORE_ROW], 'readonly', t => reqP(t.objectStore(STORE_ROW).get(id)));
    return r || null;
}

async function putRow(db, row) {
    row.id = rowId(row.mallId, row.batchKey, row.huohao);
    row.batchId = batchId(row.mallId, row.batchKey);
    await tx(db, [STORE_ROW], 'readwrite', t => { t.objectStore(STORE_ROW).put(row); });
    return row;
}

// 首次登记本批全部款（不覆盖已有记录）
async function registerRows(db, mallId, batchKey, items) {
    const existing = await loadRows(db, mallId, batchKey);
    const have = new Set(existing.map(r => String(r.huohao)));
    let order = existing.length;
    for (const it of items) {
        if (have.has(String(it.huohao))) continue;
        await putRow(db, {
            mallId, batchKey,
            huohao: String(it.huohao),
            huohaoNew: String(it.huohaoNew || it.huohao),
            folder: it.folder || '',
            title: it.title || '',
            order: order++,
            state: ROW_STATE.pending,
            reason: '',
            action: '',
            draftId: '',
            images: [],
            createdAt: Date.now(),
            updatedAt: Date.now()
        });
    }
    const rows = await loadRows(db, mallId, batchKey);
    await tx(db, [STORE_BATCH], 'readwrite', t => {
        const st = t.objectStore(STORE_BATCH);
        const g = st.get(batchId(mallId, batchKey));
        g.onsuccess = () => {
            const b = g.result;
            if (b) { b.total = rows.length; b.updatedAt = Date.now(); st.put(b); }
        };
    });
    return rows;
}

async function listBatches(db, mallId) {
    const all = await tx(db, [STORE_BATCH], 'readonly', t => reqP(t.objectStore(STORE_BATCH).getAll()));
    return (all || []).filter(b => String(b.mallId) === String(mallId))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

async function dropBatch(db, mallId, batchKey) {
    const bid = batchId(mallId, batchKey);
    const rows = await loadRows(db, mallId, batchKey);
    await tx(db, [STORE_BATCH, STORE_ROW], 'readwrite', t => {
        const rs = t.objectStore(STORE_ROW);
        rows.forEach(r => rs.delete(r.id));
        t.objectStore(STORE_BATCH).delete(bid);
    });
}

// 人工确认后：把待核对标成已确认完成（不重发请求）
function buildConfirmed(row, note) {
    return Object.assign({}, row, {
        state: ROW_STATE.done,
        reason: note || '人工确认已完成',
        updatedAt: Date.now()
    });
}

    // 由 build.py 注入，与脚本头 @version 保持一致。
    const SCRIPT_VERSION = '1.7.25';
    // ===== 图片规则 / SKU 配置：统一给界面与执行前校验使用 =====
    function listingSkus(productModel) {
        const skcs = productModel && productModel.model && productModel.model.productSkcReqs;
        return Array.isArray(skcs) && skcs.length === 1 && Array.isArray(skcs[0].productSkuReqs)
            ? skcs[0].productSkuReqs : [];
    }

    function listingSpecText(specs) {
        return (Array.isArray(specs) ? specs : []).map(s => {
            const name = s.specName || s.specValueName || s.specValue || s.specValueText || '';
            const parent = s.parentSpecName || '';
            return name ? (parent ? parent + '：' + name : String(name)) : '';
        }).filter(Boolean).join(' / ');
    }

    function listingSkuName(productModel, i) {
        const sku = listingSkus(productModel)[i] || {};
        const skc = productModel && productModel.model && productModel.model.productSkcReqs[0];
        const parts = [listingSpecText(skc && (skc.mainProductSkuSpecReqs || skc.productSkcSpecList)), listingSpecText(sku.productSkuSpecReqs || sku.productSkuSpecList)].filter(Boolean);
        return parts.length ? parts.join(' / ') : '规格名称未提供（模板第 ' + (i + 1) + ' 个 SKU）';
    }

    // 图片序号列表：兼容 # / 逗号 / 空格分隔，去重保序，非法项丢弃
    function parseSeq(v) {
        const out = [];
        String(v == null ? '' : v).replace(/[#，,、;；\s]+/g, ' ').trim().split(' ').forEach(x => {
            const n = Number(x);
            if (Number.isInteger(n) && n > 0 && out.indexOf(n) < 0) out.push(n);
        });
        return out;
    }
    function seqText(list) { return (list || []).join('#'); }
    // 形如 1,2,3…N 的连续序号：视为脚本/模板的默认值，选完图片文件夹后可被实际张数覆盖
    function isAutoSeq(list) {
        return Array.isArray(list) && list.length > 0 && list.every((v, i) => Number(v) === i + 1);
    }

    // 模板原商品的图片张数（存模板时记录）。老模板没有这份数据，返回 0 表示“未知，按当前款实际张数”。
    function tplImageCount(p) {
        const t = p && p.tplImageCount, n = v => {
            const num = Number(v);
            return Number.isInteger(num) && num > 0 ? num : 0;
        };
        return { carousel: n(t && t.carousel), detail: n(t && t.detail) };
    }

    // 面板设置 -> 读取：缺项保持空白，不把第一个 SKU 的价格复制给其他 SKU。
    // 旧模板只有数量字段时，按「从第 1 张起连续取 N 张」还原成序号列表。
    function listingSettingsFromModel(p) {
        const split = v => String(v == null ? '' : v).replace(/，/g, ',').split(',').map(x => x.trim());
        const images = split(p && p.inputSKUIndex), prices = split(p && p.inputSKUPrice);
        const legacy = (text, count) => {
            const list = parseSeq(text);
            if (list.length) return list;
            const n = Number(count);
            const size = Number.isInteger(n) && n > 0 ? n : 5;
            return Array.from({ length: size }, (_, i) => i + 1);
        };
        const carouselList = legacy(p && p.inputLBTImages, p && p.inputLBTCount || 5);
        const detailList = legacy(p && p.inputXQTImages, p && p.inputXQTCount || 5);
        return {
            carousel: seqText(carouselList),
            detail: seqText(detailList),
            material: String(parseSeq(p && p.inputMaterialImage)[0] || 1),
            autoCarousel: !p?.fixedImageRules && isAutoSeq(carouselList),
            autoDetail: !p?.fixedImageRules && isAutoSeq(detailList),
            tplImages: tplImageCount(p),
            skus: listingSkus(p).map((_, i) => ({
                image: images[i] && Number.isInteger(Number(images[i])) && Number(images[i]) > 0 ? String(Number(images[i])) : '',
                price: prices[i] || ''
            }))
        };
    }

    function listingSettingsErrors(p, s) {
        const errors = [], skus = listingSkus(p);
        if (!skus.length) return ['先在第 ① 步选择有效模板（只支持一个 SKC，可包含多个 SKU）'];
        const l = parseSeq(s.carousel), d = parseSeq(s.detail), m = parseSeq(s.material);
        if (!l.length) errors.push('轮播图请填用哪几张，如 1 2 3 4 5');
        if (l.length > 10) errors.push('轮播图最多 10 张');
        if (!d.length) errors.push('详情图请填用哪几张，如 1 2 3 4 5 6');
        if (!/^\d+$/.test(String(s.material).trim()) || m.length!==1) errors.push('素材图只填一个正整数');
        for (const [label,text] of [['轮播图',s.carousel],['详情图',s.detail]]) {
            if (String(text).trim() && !String(text).trim().split(/[#，,、;；\s]+/).every(v=>/^\d+$/.test(v) && Number.isSafeInteger(Number(v)) && Number(v)>0)) errors.push(label+'请填正整数，用空格或逗号隔开');
        }
        if (!Array.isArray(s.skus) || s.skus.length !== skus.length) {
            errors.push('SKU 设置与模板不一致，请重新选择模板');
            return errors;
        }
        s.skus.forEach((v, i) => {
            const label = 'SKU ' + (i + 1) + '（' + listingSkuName(p, i) + '）';
            const n = Number(v.image);
            if (!/^\d+$/.test(String(v.image).trim()) || !Number.isSafeInteger(n) || n < 1)
                errors.push(label + '：主图编号请填正整数');
            if (!/^\d+(?:\.\d{1,2})?$/.test(String(v.price).trim()) || !Number.isFinite(Number(v.price)) || Number(v.price) <= 0)
                errors.push(label + '：价格请填大于 0 的金额，最多两位小数');
        });
        return errors;
    }

    function listingSettingsToLegacy(p, s) {
        const l = parseSeq(s.carousel), d = parseSeq(s.detail), m = parseSeq(s.material);
        return {
            inputLBTImages: seqText(l), inputXQTImages: seqText(d),
            inputMaterialImage: String(m[0] || 1),
            inputLBTCount: l.length || 5, inputXQTCount: d.length || 5, inputSKCIndex: 1,
            inputSKUIndex: s.skus.map(v => Number(v.image)).join(','),
            inputSKUPrice: s.skus.map(v => String(v.price).trim()).join(',')
        };
    }

    // 文件只保留在当前页。每项持有独立的 FileList，切换时不触发自动改图序的 change 事件。
    function installListingQueue(r, host, el, settings, currentAction, actionName, rememberMode) {
        const waiting = [];
        let active = null, editor = null, paused = false, cooling = false;
        const box = el('div','margin:8px 0;padding:10px 12px;border:1px solid #cedfea;border-radius:9px;background:#f5f9fc;');
        box.className = 'wz-queue';
        const flex = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;';
        const top = el('div',flex), status = el('strong','flex:1;min-width:150px;');
        const list = el('div','max-height:160px;overflow:auto;');
        const note = el('div','font-size:12px;color:#8f4200;');
        note.setAttribute('role','status');
        const button = (text, click, primary=false) => {
            const b=el('button','cursor:pointer;padding:5px 10px;border:1px solid #acc6da;border-radius:7px;font-size:13px;'+
                (primary?'background:#1667a1;color:white;':'background:white;color:#24485e;'),text);
            b.type='button'; b.onclick=click; return b;
        };
        const add=button('添加任务', openEditor, true);
        const resume=button('继续队列',()=>{
            if(active || !waiting.length || !check(waiting[0])) return;
            if(!confirm('继续执行剩余 '+waiting.length+' 个任务？本批未完成的款请用原表另行续跑。')) return;
            run(waiting.shift());
        });
        top.append(status,resume,add); box.append(top,list,note); host.insertBefore(box,host.children[1]);
        const config = () => JSON.stringify({mallId,action:currentAction(),mode:r.selectMode.value,
            managed:r.chkManaged.checked,model:r.productModel,rules:settings(),
            multiple:readJSON(lsKey(mallId,'config:阶梯核价设置'),{})?.priceMultiple?.[mallId] || 1});
        const task = (sheets,images,action,onlyRetry=false) => {
            const folder=images[0]?.webkitRelativePath?.split('/')[0] || '';
            return {sheets,images,action,onlyRetry,config:config(),key:batchKeyOf(sheets[0],folder),
                name:(sheets[0]?.name || '未选表格')+' / '+folder};
        };
        const warn = text => {note.textContent=text;box.style.display='block';return false;};
        function check(job) {
            if(localStorage.getItem('agentseller-mall-info-id')!==mallId) return warn('店铺已切换，请回原店铺再操作。');
            if(job.config!==config() || job.action!==currentAction()) return warn('设置已改变。请恢复入队时的模板、价格、图序及模式，或移除后重新添加。');
            return true;
        }
        function draw() {
            r.queueBusy=!!(active || waiting.length || editor);
            box.style.display=r.queueBusy || note.textContent?'block':'none';
            status.textContent=(active?(cooling?'限流冷却中':'正在'+(active.action==='submit'?'正式上架':'存草稿'))+' · '+active.name:
                paused?'队列已暂停':'任务队列')+'　等待 '+waiting.length+' 个';
            add.hidden=!!editor || !active;
            resume.hidden=!!active || !waiting.length;
            list.replaceChildren();
            waiting.forEach((job,i)=>{
                const row=el('div',flex+'margin-top:6px;padding-top:6px;border-top:1px solid #dbe5eb;');
                row.append(el('span','flex:1;min-width:140px;', (i+1)+'. '+job.name+'　'+(job.action==='submit'?'正式上架':'只存草稿')));
                if(i) row.append(button('上移',()=>{waiting.splice(i,1);waiting.splice(i-1,0,job);draw();}));
                row.append(button('移除',()=>{waiting.splice(i,1);note.textContent='';draw();})); list.append(row);
            });
        }
        function closeEditor() {editor.remove(); editor=null; note.textContent=''; draw();}
        function openEditor() {
            if(!active || editor) return;
            const base=active;
            editor=el('div',flex+'margin-top:8px;');
            const picker=(label,input)=>{
                const wrap=el('label','flex:1;min-width:180px;',label+'　');
                const field=input.cloneNode(false); field.value=''; field.disabled=false; field.style.cssText='width:100%;';
                field.setAttribute('aria-label',label); wrap.append(field);editor.append(wrap);return field;
            };
            const sheet=picker('下一批表格',r.inputExcelPath), folder=picker('下一批图片文件夹',r.inputImagePath);
            const hint=el('div','width:100%;font-size:12px;color:#405b72;');
            const describe=()=>{hint.textContent='沿用「'+r.selectedModel.selectedOptions[0].textContent+'」、价格、图序和'+
                (base.action==='submit'?'正式上架':'只存草稿')+'。刷新或关闭页面会清空队列。 '+(folder.files[0]?.webkitRelativePath.split('/')[0] || '');};
            folder.onchange=describe; describe();
            editor.append(button('加入队列',()=>{
                if(!sheet.files.length || !folder.files.length) return warn('请选择下一批表格和图片文件夹。');
                if(!check(base)) return;
                const next=task(sheet.files,folder.files,base.action);
                if(next.key===base.key || next.key===active?.key || waiting.some(t=>t.key===next.key)) return warn('该表格和目录已在队列中，请勿重复添加。');
                if(next.action==='submit' && !confirm('确认加入队列并自动正式上架？到时不会再次询问。\n店铺：'+mallName+'\n模板：'+r.selectedModel.selectedOptions[0].textContent+'\n'+next.name)) return;
                waiting.push(next); closeEditor();
                if(!active && !paused) run(waiting.shift());
            },true),button('取消',closeEditor),hint);
            box.append(editor); draw();
        }
        async function run(job) {
            if(active) return;
            paused=false;note.textContent='';
            try {
                while(job) {
                    if(!check(job)) {waiting.unshift(job);paused=true;break;}
                    active=job; draw();
                    r.inputExcelPath.files=job.sheets; r.inputImagePath.files=job.images;
                    r.excelLabel.textContent=' '+(job.sheets[0]?.name || '未选择表格');
                    r.imageLabel.textContent=' 已选 '+job.images.length+' 个文件';
                    r.imageFiles=Array.from(job.images);
                    r._lastAction=job.action;
                    const ok=await mainFun(r,actionName(job.action),{onlyRetry:job.onlyRetry,
                        statement:job.action==='submit'?listingComplianceStatement:undefined,
                        checkStore:()=>localStorage.getItem('agentseller-mall-info-id')===mallId,
                        onCooldown:on=>{cooling=on;draw();}});
                    if(!ok || r.stopRequested) {paused=true;break;}
                    job=waiting.shift();
                }
            } catch(error) {paused=true;warn('队列已暂停，请检查本批文件：'+error.message);}
            finally {
                active=null;cooling=false;
                if(paused && waiting.length && !note.textContent) warn('后续任务未启动。请先处理当前批次，再继续队列。');
                draw();
            }
        }
        draw();
        return (action,onlyRetry)=>{
            if(active || r.isUploading || r.validateListingSettings().length) return;
            if(action==='submit') {
                if(currentAction()!=='submit') rememberMode();
                if(!confirm(onlyRetry?'确认正式上架本批失败项吗？':'确认正式上架本批商品吗？')) return;
            }
            const job=task(r.inputExcelPath.files,r.inputImagePath.files,action,onlyRetry);
            if(waiting.some(t=>t.key===job.key)) return warn('该批次已在等待列表中，请使用继续队列或先移除。');
            if(waiting.length && !confirm('本批完成后自动继续已确认的 '+waiting.length+' 个等待任务？')) return;
            run(job);
        };
    }

    // ===== 向导界面：四步 + 统计 + 失败列表 =====
    // 不重写原有控件，只把它们重新分组、加统计区、换按钮文字。
    const listingComplianceStatement = Object.freeze({
        protocolVersion: 'V1.0',
        protocolUrl: 'https://bdl.cdnfe.com/upload_bdl/seller-protocol/00f56a69-7bee-4768-8cef-e1682ffd58e3.html'
    });

    function installWizard(rundata) {
        const C = {
            bg: '#f2f2f7', card: '#ffffff', line: '#e5e5ea',
            text: '#1c1c1e', sub: '#8e8e93', blue: '#007aff', red: '#ff3b30',
            green: '#34c759', orange: '#ff9500'
        };
        const el = (tag, css, text) => {
            const e = document.createElement(tag);
            if (css) e.style.cssText = css;
            if (text != null) e.textContent = text;
            return e;
        };
        const card = (title, hint) => {
            const box = el('div', 'background:' + C.card + ';border:1px solid ' + C.line + ';border-radius:12px;padding:12px 14px;margin-bottom:10px;');
            if (title) {
                box.appendChild(el('div', 'font-size:15px;font-weight:600;color:' + C.text + ';margin-bottom:2px;', title));
                if (hint) box.appendChild(el('div', 'font-size:12px;color:' + C.sub + ';margin-bottom:8px;', hint));
            }
            return box;
        };

        const box = rundata.container;
        box.id = 'temuListingWizard';
        box.__rundata = rundata;
        box.style.cssText = 'display:block;'; // 双击 Ctrl 的旧入口仍可整体隐藏（包括遮罩）
        const shade = el('div'); shade.className = 'wz-shade'; shade.setAttribute('aria-hidden','true');
        const panel = el('section'); panel.className = 'wz-panel';
        panel.setAttribute('aria-label','批量上架');
        const head = el('div'); head.className = 'wz-head';
        const titleEl = el('div', '', '批量上架 v' + SCRIPT_VERSION + ' · ' + (mallName || ''));
        titleEl.className = 'wz-title';
        const summary = el('span', '', '尚未开始'); summary.className = 'wz-summary';
        const btnHide = el('button'); btnHide.type = 'button'; btnHide.className = 'wz-hide';
        const body = el('div'); body.className = 'wz-body';
        const batchCard = el('div'); batchCard.className = 'wz-batch'; batchCard.hidden = true;
        const batchTop = el('div'); batchTop.className = 'wz-batch-top';
        const batchTitle = el('strong', '', '当前批次');
        const batchStatus = el('span'); batchStatus.className = 'wz-batch-status';
        batchTop.append(batchTitle, batchStatus);
        const batchFolder = el('div'); batchFolder.className = 'wz-batch-folder';
        const batchSheet = el('div'); batchSheet.className = 'wz-batch-sheet';
        const batchTimes = el('div'); batchTimes.className = 'wz-batch-times';
        const batchResults = el('div'); batchResults.className = 'wz-batch-results';
        const batchNote = el('div'); batchNote.className = 'wz-batch-note'; batchNote.hidden = true;
        batchCard.append(batchTop, batchFolder, batchSheet, batchTimes, batchResults, batchNote);
        head.append(titleEl, summary, btnHide); panel.append(head,batchCard,body); box.append(shade,panel);
        let currentBatch = null, batchRestored = false;
        const batchColors = {成功:'#16763a',失败:'#c52d35',跳过:'#596675',待核对:'#9a5300',未完成:'#9a5300'};
        const batchTime = value => Number.isFinite(value) ? new Date(value + 8*3600000).toISOString().slice(0,19).replace('T',' ') : '未记录';
        const renderBatchResults = text => {
            batchResults.replaceChildren(el('span', 'color:#596675;', '结果：'));
            String(text || '运行中').split('；').forEach(part => {
                const label = part.trim();
                const status = Object.keys(batchColors).find(key => label.startsWith(key + ' '));
                const item = el('span', 'color:' + (batchColors[status] || '#285777') + ';', label);
                item.className = 'wz-batch-result';
                if (status) item.dataset.status = status;
                batchResults.appendChild(item);
            });
        };
        const renderBatchNote = () => {
            const historical = batchRestored ? (currentBatch.finishedAt ? '历史记录。' : '历史记录未记结束；刷新后不会自动运行，请先核对原批次。') : '';
            const text = historical + (currentBatch.note || '');
            batchNote.textContent = text ? '说明：' + text : '';
            batchNote.hidden = !text;
        };
        const renderCurrentBatch = (record, restored = false) => {
            currentBatch = record ? {...record} : null; batchRestored = restored;
            batchCard.hidden = !currentBatch;
            if (!currentBatch) return;
            batchTitle.textContent = restored ? '最近批次（历史记录）' : '当前批次';
            batchStatus.textContent = (record.action === 'submit' ? '正式上架' : '只存草稿') + ' · ' +
                (restored ? (record.finishedAt ? '已结束' : '未记结束') : (record.finishedAt ? '已结束' : '运行中'));
            batchFolder.textContent = '图片文件夹：' + (record.folderName || '未记录');
            batchSheet.textContent = '表格：' + (record.excelName || '未记录');
            batchTimes.replaceChildren(
                el('span', '', '开始：' + batchTime(record.startedAt)),
                el('span', '', '结束：' + (record.finishedAt ? batchTime(record.finishedAt) : restored ? '未记录' : '运行中'))
            );
            renderBatchResults(record.result); renderBatchNote();
        };
        const updateBatchResults = () => {
            if (!currentBatch || batchRestored || currentBatch.finishedAt || !runRows) return;
            const values = [...runRows.values()];
            if (!values.length) return;
            const parts = Object.keys(batchColors).map(status => status + ' ' + values.filter(row => status === '未完成' ?
                !['成功','失败','跳过','待核对'].includes(row.status) : row.status === status).length + ' 款');
            renderBatchResults(parts.join('；'));
        };
        if (!document.getElementById('temuWizardStyle')) {
            const st = el('style'); st.id = 'temuWizardStyle';
            st.textContent = `
#temuListingWizard{position:fixed;inset:0;z-index:99999;font:13px/1.45 -apple-system,BlinkMacSystemFont,"Microsoft YaHei",sans-serif;color:#192c42;}
#temuListingWizard .wz-shade{position:absolute;inset:0;background:rgba(16,32,50,.42);}
#temuListingWizard .wz-panel{position:absolute;inset:0;margin:auto;width:min(1280px,calc(100% - 40px));height:min(940px,calc(100% - 40px));display:flex;flex-direction:column;background:#f2f5f8;border:1px solid #d6dfe7;border-radius:16px;overflow:hidden;box-shadow:0 20px 90px #10243840;box-sizing:border-box;}
#temuListingWizard .wz-head{display:flex;align-items:center;gap:12px;flex:none;padding:13px 20px;border-bottom:1px solid #d6dfe7;background:#fff;}
#temuListingWizard .wz-title{font-size:17px;font-weight:700;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#temuListingWizard .wz-summary{margin-left:auto;color:#285777;background:#edf4f8;border-radius:6px;padding:4px 9px;white-space:nowrap;font-variant-numeric:tabular-nums;}
#temuListingWizard .wz-hide{cursor:pointer;border:1px solid #c8d4de;border-radius:7px;color:#244156;background:white;padding:5px 12px;white-space:nowrap;}
#temuListingWizard .wz-batch{flex:none;min-height:0;max-height:40%;overflow:auto;margin:10px 16px 0;padding:10px 14px;background:#fff;border:1px solid #cbdce9;border-left:4px solid #285777;border-radius:10px;font-size:13px;line-height:1.6;overflow-wrap:anywhere;}
#temuListingWizard .wz-batch-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:3px;color:#24485e;}
#temuListingWizard .wz-batch-status{padding:1px 8px;border-radius:5px;background:#edf4f8;color:#285777;font-size:12px;}
#temuListingWizard .wz-batch-folder{font-size:15px;font-weight:700;color:#17496e;white-space:pre-wrap;user-select:text;}
#temuListingWizard .wz-batch-sheet{color:#244156;}
#temuListingWizard .wz-batch-times{display:flex;gap:6px 24px;flex-wrap:wrap;color:#596675;font-size:12px;font-variant-numeric:tabular-nums;}
#temuListingWizard .wz-batch-results{display:flex;align-items:center;gap:4px 8px;flex-wrap:wrap;margin-top:5px;}
#temuListingWizard .wz-batch-result{padding:2px 8px;border:1px solid currentColor;border-radius:6px;font-weight:600;background:#fff;}
#temuListingWizard .wz-batch-note{margin-top:6px;padding:5px 8px;border-radius:6px;background:#fff6e8;color:#824700;white-space:pre-wrap;}
#temuListingWizard .wz-body{min-height:0;overflow:auto;overscroll-behavior:contain;display:grid;grid-template-columns:minmax(290px,1fr) minmax(0,1.8fr);grid-template-areas:"progress progress" "model settings" "files settings" "action settings" ". settings";align-content:start;gap:12px;padding:16px;}
#temuListingWizard .wz-body>div{min-width:0;margin:0!important;overflow-wrap:anywhere;}
#temuListingWizard .wz-progress{grid-area:progress;} #temuListingWizard .wz-model{grid-area:model;} #temuListingWizard .wz-files{grid-area:files;} #temuListingWizard .wz-settings{grid-area:settings;} #temuListingWizard .wz-action{grid-area:action;align-self:start;}
#temuListingWizard.wz-running .wz-body{grid-template-areas:"progress" "action";grid-template-columns:minmax(0,1fr);}
#temuListingWizard input,#temuListingWizard select,#temuListingWizard button{font-family:inherit;box-sizing:border-box;max-width:100%;}
#temuListingWizard .wz-files>div{flex-wrap:wrap;}
#temuListingWizard .wz-settings input:not([type=hidden]),#temuListingWizard .wz-settings select{float:none!important;min-width:0!important;max-width:100%!important;}
#temuListingWizard input[type=hidden]{display:none!important;} #temuListingWizard .wz-settings label{white-space:normal!important;line-height:1.5;}
@media(max-width:799px){#temuListingWizard .wz-panel{width:calc(100% - 12px);height:calc(100% - 12px);} #temuListingWizard .wz-body{display:flex;flex-direction:column;padding:8px;gap:8px;} #temuListingWizard .wz-head{gap:6px;padding:10px;} #temuListingWizard .wz-title{font-size:14px;} #temuListingWizard .wz-batch{margin:8px 8px 0;padding:8px 10px;} #temuListingWizard .wz-action{align-self:stretch;}}
#temuListingWizard.wz-collapsed{inset:50% 0 auto auto;transform:translateY(-50%);}
#temuListingWizard.wz-collapsed .wz-panel,#temuListingWizard.wz-collapsed .wz-head{position:static;width:auto;height:auto;background:transparent;border:0;box-shadow:none;padding:0;}
#temuListingWizard.wz-collapsed .wz-shade,#temuListingWizard.wz-collapsed .wz-body,#temuListingWizard.wz-collapsed .wz-title,#temuListingWizard.wz-collapsed .wz-summary,#temuListingWizard.wz-collapsed .wz-batch{display:none;}
#temuListingWizard.wz-collapsed .wz-panel{border-radius:9px 0 0 9px;box-shadow:0 2px 12px #10243830;} #temuListingWizard.wz-collapsed .wz-hide{padding:11px 13px;background:#24485e;color:white;border:0;border-radius:0;}`;
            document.head.appendChild(st);
        }
        const applyCollapsed = (collapsed, focus = true) => {
            box.classList.toggle('wz-collapsed', collapsed);
            panel.setAttribute('role',collapsed ? 'region' : 'dialog');
            if (collapsed) panel.removeAttribute('aria-modal'); else panel.setAttribute('aria-modal','true');
            btnHide.textContent = collapsed ? '批量上架' : '收起';
            btnHide.setAttribute('aria-expanded',String(!collapsed));
            btnHide.setAttribute('aria-label',collapsed ? '展开批量上架' : '收起批量上架');
            if (focus) btnHide.focus({preventScroll:true});
        };
        btnHide.onclick = () => applyCollapsed(!box.classList.contains('wz-collapsed'));
        shade.onclick = () => applyCollapsed(true);
        panel.addEventListener('keydown', e => {
            if (box.classList.contains('wz-collapsed') || e.defaultPrevented) return;
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); applyCollapsed(true); }
            if (e.key !== 'Tab') return;
            const tabs = [...panel.querySelectorAll('button,input,select,a[href],[tabindex]')].filter(n => !n.disabled && n.tabIndex >= 0 && n.getClientRects().length);
            const edge = e.shiftKey ? tabs[0] : tabs[tabs.length-1];
            if (edge && e.target === edge) { e.preventDefault(); (e.shiftKey ? tabs[tabs.length-1] : tabs[0]).focus(); }
        });
        applyCollapsed(true,false);

        // 原来的标题行不要了
        if (rundata.pTitle) rundata.pTitle.style.display = 'none';

        // ---------- 第 1 步 ----------
        const step1 = card('① 选一个商品模板', '同一品类的款共用一个模板；换品类就换一个。要加新模板：打开一个已上架商品的编辑页，点右上角「存为模板」');
        step1.appendChild(rundata.divModel);

        // ---- 模板管理：本店模板列表 / 重命名 / 删除 / 查看已存规则 ----
        const tplTools = el('div', 'display:flex;align-items:center;gap:8px;margin-top:8px;');
        const btnManage = el('button', 'border:none;background:' + C.bg + ';color:' + C.blue + ';border-radius:8px;padding:7px 10px;cursor:pointer;font:inherit;font-size:12px;font-weight:600;', '管理模板');
        const tplCount = el('div', 'font-size:11px;color:' + C.sub + ';', '');
        tplTools.appendChild(btnManage);
        tplTools.appendChild(tplCount);
        step1.appendChild(tplTools);
        const tplPanel = el('div', 'display:none;margin-top:8px;padding-top:8px;border-top:1px solid ' + C.line + ';');
        tplPanel.className = 'wz-tpl-panel';
        step1.appendChild(tplPanel);

        const pad2 = n => String(n).padStart(2, '0');
        const fmtTime = ts => {
            const n = Number(ts);
            if (!n) return '';
            const d = new Date(n);
            if (isNaN(d.getTime())) return '';
            return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
        };

        const renderTplPanel = () => {
            const list = (productModelListData && productModelListData.productModelList) || [];
            tplCount.textContent = list.length ? '本店 ' + list.length + ' 个模板' : '本店还没有模板';
            btnManage.textContent = list.length ? '管理模板（' + list.length + '）' : '管理模板';
            tplPanel.replaceChildren();
            // 下拉里缺的模板补上，避免「用这个」切不过去
            list.forEach(item => {
                if (!rundata.selectedModel.querySelector('option[value="' + item.modelId + '"]'))
                    rundata.selectedModel.appendChild(new Option(item.text || item.value || item.modelId, String(item.modelId)));
            });
            if (!list.length) {
                tplPanel.appendChild(el('div', 'font-size:12px;color:' + C.sub + ';padding:6px 0;line-height:1.7;',
                    '还没有模板。打开一个已上架商品的编辑页，点右上角「存为模板」。单规格模板只能传单规格商品。'));
                return;
            }
            const busy = !!rundata.isUploading;
            list.slice().sort((a, b) => Number(b.updatedAt || b.createdAt || 0) - Number(a.updatedAt || a.createdAt || 0)).forEach(p => {
                const cur = String(p.modelId) === String(rundata.selectedModel.value);
                const skus = listingSkus(p), s = listingSettingsFromModel(p);
                const row = el('div', 'border:1px solid ' + (cur ? C.blue : C.line) + ';border-radius:10px;padding:9px;margin:8px 0;background:' + C.card + ';');
                row.className = 'wz-tpl-row';
                const head = el('div', 'display:flex;align-items:center;gap:6px;');
                head.appendChild(el('div', 'flex:1;min-width:0;font-size:13px;font-weight:600;word-break:break-all;color:' + C.text + ';', p.text || p.value || p.modelId));
                if (cur) head.appendChild(el('span', 'flex:0 0 auto;font-size:10px;color:#fff;background:' + C.blue + ';border-radius:4px;padding:1px 5px;', '当前'));
                row.appendChild(head);
                const when = fmtTime(p.updatedAt || p.createdAt);
                row.appendChild(el('div', 'font-size:11px;color:' + C.sub + ';margin-top:3px;line-height:1.6;',
                    (when || '时间未记录') + ' · ' + (skus.length ? skus.length + ' 个规格' : '无可用规格（多 SKC 模板不能用）')));
                row.appendChild(el('div', 'font-size:11px;color:' + C.text + ';margin-top:2px;line-height:1.6;word-break:break-all;',
                    '轮播 ' + (s.autoCarousel && s.tplImages.carousel ? '跟模板 ' + s.tplImages.carousel + ' 张' : (parseSeq(s.carousel).join(' ') || '未设')) +
                    '｜详情 ' + (s.autoDetail && s.tplImages.detail ? '跟模板 ' + s.tplImages.detail + ' 张' : (s.autoDetail ? '按实际张数' : (parseSeq(s.detail).join(' ') || '未设'))) +
                    '｜素材 ' + (s.material || '未设')));
                const prices = s.skus.map(v => v.price).filter(Boolean);
                row.appendChild(el('div', 'font-size:11px;color:' + C.sub + ';margin-top:2px;line-height:1.6;word-break:break-all;',
                    prices.length ? '价格 ' + prices.slice(0, 4).map(v => '¥' + v).join(' / ') + (prices.length > 4 ? ' 等 ' + prices.length + ' 个' : '')
                        : '价格未存，选这个模板要逐行填'));

                const detailBox = el('div', 'display:none;margin-top:7px;padding:8px;background:' + C.bg + ';border-radius:8px;font-size:11px;line-height:1.7;color:' + C.text + ';word-break:break-all;');
                detailBox.className = 'wz-tpl-detail';
                row.appendChild(detailBox);

                const acts = el('div', 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;');
                const mk = (text, color, fn) => {
                    const b = el('button', 'border:1px solid ' + C.line + ';background:' + C.card + ';color:' + (color || C.blue) + ';border-radius:7px;padding:5px 8px;cursor:pointer;font:inherit;font-size:11px;', text);
                    b.type = 'button';
                    if (busy) b.disabled = true; else b.addEventListener('click', fn);
                    return b;
                };
                if (!cur) acts.appendChild(mk('用这个', C.blue, () => {
                    rundata.selectedModel.value = String(p.modelId);
                    rundata.selectedModel.dispatchEvent(new Event('change', { bubbles: true }));
                    renderTplPanel();
                }));
                acts.appendChild(mk('编辑规则', C.blue, () => {
                    detailBox.replaceChildren(); detailBox.style.display='block';
                    const addField = (label,value,type) => {
                        const input = ruleInput(type);
                        input.value = value; detailBox.appendChild(field(label,input)); return input;
                    };
                    const carousel=addField('轮播图顺序（空格或逗号隔开）',parseSeq(s.carousel).join(' '),'sequence');
                    const detail=addField('详情图顺序（空格或逗号隔开）',parseSeq(s.detail).join(' '),'sequence');
                    const material=addField('素材图编号',s.material,'image');
                    const entries=s.skus.map((sku,i)=>{
                        detailBox.appendChild(el('strong','',listingSkuName(p,i)));
                        return {image:addField('SKU 主图编号',sku.image,'image'),price:addField('价格（元）',sku.price,'price')};
                    });
                    const error=el('div','color:'+C.red+';white-space:pre-line;'); detailBox.appendChild(error);
                    const save=mk('保存修改',C.blue,async()=>{
                        const values={carousel:carousel.value,detail:detail.value,material:material.value,skus:entries.map(r=>({image:r.image.value,price:r.price.value}))};
                        const errors=listingSettingsErrors(p,values);
                        if(errors.length){error.textContent=errors.join('\n');return;}
                        save.disabled=true;
                        try {
                            await persistRules(p,values);
                            drafts.delete(String(p.modelId));
                            if(String(rundata.productModel?.modelId)===String(p.modelId)){renderSkuRows();refreshDefaultSequences();}
                            renderTplPanel();
                        } catch(e){error.textContent='规则没保存：'+e.message;save.disabled=false;}
                    });
                    detailBox.append(save,mk('取消',C.text,()=>{detailBox.replaceChildren();detailBox.style.display='none';}));
                    carousel.focus();
                }));
                acts.appendChild(mk('重命名', C.blue, async () => {
                    const old = p.text || p.value || p.modelId;
                    const input = prompt('给模板改个名字（只改本地面板显示名，不动平台上的商品）', old);
                    if (input == null) return;
                    const name = input.trim();
                    if (!name) { alert('名字不能空着'); return; }
                    if (name === old) return;
                    if (list.some(v => String(v.modelId) !== String(p.modelId) && String(v.text || v.value || '').trim() === name)) {
                        alert('已经有一个叫「' + name + '」的模板了，换个名字'); return;
                    }
                    try {
                        await productModelAdd(mallId, Object.assign({}, p, { text: name, value: name, updatedAt: Date.now() }));
                        await loadProductModel();
                        const opt = rundata.selectedModel.querySelector('option[value="' + p.modelId + '"]');
                        if (opt) opt.textContent = name;
                        if (cur && rundata.productModel && String(rundata.productModel.modelId) === String(p.modelId)) {
                            rundata.productModel.text = name; rundata.productModel.value = name;
                        }
                        renderTplPanel();
                    } catch (e) { alert('改名失败：' + (e && e.message ? e.message : e)); }
                }));
                acts.appendChild(mk('删除', C.red, async () => {
                    if (!confirm('删除模板「' + (p.text || p.value || p.modelId) + '」？\n\n删了就找不回来。正在用它的批次会停住。')) return;
                    try {
                        await productModelDel(mallId, p.modelId);
                        await loadProductModel();
                        const opt = rundata.selectedModel.querySelector('option[value="' + p.modelId + '"]');
                        if (opt) opt.remove();
                        if (cur) {
                            rundata.selectedModel.value = '';
                            rundata.selectedModel.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                        renderTplPanel();
                    } catch (e) { alert('删除失败：' + (e && e.message ? e.message : e)); }
                }));
                row.appendChild(acts);
                tplPanel.appendChild(row);
            });
        };
        btnManage.onclick = () => {
            const open = tplPanel.style.display !== 'none';
            if (!open) renderTplPanel();
            tplPanel.style.display = open ? 'none' : 'block';
        };
        rundata.refreshTemplatePanel = () => { if (tplPanel.style.display !== 'none') renderTplPanel(); };
        rundata.selectedModel.addEventListener('change', () => {
            if (tplPanel.style.display !== 'none') renderTplPanel();
        });
        tplCount.textContent = ((productModelListData && productModelListData.productModelList) || []).length + ' 个模板';
        const customHint = el('div','margin-top:6px;font-size:12px;color:#285777;');
        customHint.className = 'wz-customization';
        step1.appendChild(customHint);
        function showCustomization(model) {
            const legacy = model?.productSaleExtAttr?.productCustomizationTechnology;
            const craft = model?.productSaleExtAttrReq?.customizedTechnologyReq || legacy;
            const label = craft?.technologyType === 2 ? '组合工艺' : '单一工艺';
            customHint.textContent = !model ? '' : model.personalizationSwitch === 1 ? '定制商品 · ' + label :
                model.personalizationSwitch === undefined && legacy ? '旧模板 · ' + label + '，运行前自动核对原商品定制开关' : '非定制商品';
        }
        rundata.selectedModel.addEventListener('change', () => showCustomization(rundata.productModel?.model));
        showCustomization(rundata.productModel?.model);
        step1.classList.add('wz-model');
        body.appendChild(step1);

        // ---------- 第 2 步 ----------
        const step2 = card('② 选表格和图片', '表格选「上架表格.xlsx」，图片选装满商品小文件夹的那个大文件夹');
        // 原生文件框长得像空输入框，前面加一句说明，避免不知道点哪
        const cap = (text) => el('div', 'font-size:12px;color:' + C.sub + ';margin:8px 0 2px;', text);
        step2.appendChild(cap('表格文件'));
        step2.appendChild(rundata.divExcelPath);
        step2.appendChild(cap('图片文件夹'));
        step2.appendChild(rundata.divImagePath);
        step2.appendChild(rundata.divMode);
        step2.appendChild(rundata.divManaged);
        [rundata.divExcelPath, rundata.divImagePath, rundata.divMode, rundata.divManaged].forEach(d => {
            d.style.cssText = 'display:flex;align-items:center;gap:8px;margin:6px 0;clear:both;';
        });
        [rundata.inputExcelPath, rundata.inputImagePath].forEach(i => { i.style.float = 'none'; i.style.flex = '0 0 auto'; });
        [rundata.excelLabel, rundata.imageLabel].forEach(l => { l.style.marginLeft = '0'; l.style.color = C.sub; });
        rundata.modeLabel.style.color = C.text;
        rundata.modeLabel.style.fontWeight = '600';
        rundata.managedLabel.style.color = C.text;
        step2.classList.add('wz-files');
        body.appendChild(step2);

        // ---------- 第 3 步：固定标签 + 逐规格图片与价格，默认展开 ----------
        const step3 = card('③ 设置图片和每个规格的价格', '每个 SKU 单独一行。不用写逗号，也不用记第几个价格对应哪个规格。');
        step3.classList.add('wz-settings');
        const controlCss = 'display:block;float:none;margin:0;width:100%;min-width:0;max-width:100%;height:36px;padding:6px 8px;' +
            'border:1px solid ' + C.line + ';border-radius:8px;font-size:13px;line-height:20px;box-sizing:border-box;background:' + C.card + ';color:' + C.text + ';';
        const smallBtn = text => el('button', 'border:1px solid ' + C.line + ';background:' + C.card + ';color:' + C.blue + ';border-radius:8px;padding:7px 10px;cursor:pointer;font:inherit;', text);
        const field = (label, input, hint) => {
            const wrap = el('label', 'display:block;min-width:0;');
            wrap.appendChild(el('div', 'font-size:12px;font-weight:600;color:' + C.text + ';margin-bottom:5px;', label));
            input.style.cssText = controlCss;
            input.setAttribute('aria-label', label);
            wrap.appendChild(input);
            if (hint) wrap.appendChild(el('div', 'font-size:11px;line-height:1.5;color:' + C.sub + ';margin-top:4px;', hint));
            return wrap;
        };
        const ruleInput = kind => {
            const input=el('input',controlCss); input.autocomplete='off';
            if(kind==='sequence') { input.type='text'; input.placeholder='例如 3 1 5'; }
            else { input.type='number'; input.min=input.step=kind==='price'?'0.01':'1'; }
            return input;
        };
        rundata.inputCarouselSeq=ruleInput('sequence'); rundata.inputDetailSeq=ruleInput('sequence'); rundata.inputMaterialSeq=ruleInput('image');
        rundata.inputCarouselSeq.className = 'wz-seq-carousel';
        rundata.inputDetailSeq.className = 'wz-seq-detail';
        rundata.inputMaterialSeq.className = 'wz-seq-material';
        rundata.inputCarouselSeq.placeholder = '1 2 3 4 5';
        rundata.inputDetailSeq.placeholder = '1 2 3 4 5 6';
        rundata.inputMaterialSeq.placeholder = '1';
        const counts = el('div', 'display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;');
        counts.appendChild(field('轮播图：用哪几张？', rundata.inputCarouselSeq, '例如 3 1 5，空格或逗号隔开，排第一张的是商品主图'));
        counts.appendChild(field('详情图：用哪几张？', rundata.inputDetailSeq, '按展示顺序填图片编号，空格或逗号隔开'));
        step3.appendChild(counts);
        step3.appendChild(field('素材图：用第几张？', rundata.inputMaterialSeq, '商品主图之外的那张素材图，一般填 1'));
        const ruleNote = el('div', 'font-size:12px;line-height:1.6;margin:8px 0;color:' + C.sub + ';');
        ruleNote.className = 'wz-image-rule';
        step3.appendChild(ruleNote);
        // 原 SKC 索引并未用于提交：不再展示这个无效输入。商品主图由轮播首图决定。
        [rundata.divLBT, rundata.divXQT, rundata.divSKCIndex, rundata.divSKUIndex, rundata.divSKUPrice].forEach(d => { d.style.display = 'none'; });
        rundata.inputSKCIndex.value = '1';
        rundata.inputSKUIndex.type = rundata.inputSKUPrice.type = 'hidden';
        step3.appendChild(rundata.inputSKUIndex);
        step3.appendChild(rundata.inputSKUPrice);
        const sequenceStatus=el('div','font-size:12px;color:'+C.sub+';'); step3.appendChild(sequenceStatus);
        const skuTitle = el('div', 'font-size:13px;font-weight:700;margin:12px 0 4px;', '每个规格怎么设置');
        step3.appendChild(skuTitle);
        step3.appendChild(el('div', 'font-size:11px;color:' + C.sub + ';line-height:1.5;margin-bottom:8px;', '图片编号就是文件名的 01、02…；每款都按相同编号取自己的图。价格默认取模板原价，可逐个改。'));
        const skuList = el('div', '');
        skuList.className = 'wz-sku-list';
        step3.appendChild(skuList);
        const uniformPrice = el('input', controlCss);
        uniformPrice.type = 'number'; uniformPrice.min = '0.01'; uniformPrice.step = '0.01'; uniformPrice.placeholder = '所有规格同价时才填';
        const uniformRow = el('div', 'display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:8px;margin-top:8px;');
        const applyPrice = smallBtn('全部用这个价');
        uniformRow.appendChild(field('统一价格（元，可选）', uniformPrice));
        uniformRow.appendChild(applyPrice);
        step3.appendChild(uniformRow);
        const uniformImage = el('input', controlCss);
        uniformImage.type = 'number'; uniformImage.min = '1'; uniformImage.step = '1'; uniformImage.placeholder = '所有规格用同一张主图时才填';
        const uniformImageRow = el('div', 'display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:8px;margin-top:8px;');
        const applyImage = smallBtn('全部用这张');
        uniformImageRow.appendChild(field('统一 SKU 主图（第几张，可选）', uniformImage));
        uniformImageRow.appendChild(applyImage);
        step3.appendChild(uniformImageRow);
        const saveSettings = smallBtn('记住这套图片和价格设置');
        saveSettings.style.marginTop = '10px';
        step3.appendChild(saveSettings);
        const settingsStatus = el('div', 'font-size:12px;line-height:1.5;margin-top:6px;white-space:pre-line;color:' + C.sub + ';');
        settingsStatus.className = 'wz-settings-status';
        step3.appendChild(settingsStatus);
        body.appendChild(step3);

        let skuRows = [], sequenceReadToken = 0;
        const drafts = new Map();
        const currentSettings = () => ({
            carousel: rundata.inputCarouselSeq.value, detail: rundata.inputDetailSeq.value,
            material: rundata.inputMaterialSeq.value,
            skus: skuRows.map(r => ({ image: r.image.value, price: r.price.value }))
        });
        const syncLegacy = () => {
            const s = currentSettings(), p = rundata.productModel;
            const v = listingSettingsToLegacy(p, s);
            rundata.inputSKUIndex.value = v.inputSKUIndex;
            rundata.inputSKUPrice.value = v.inputSKUPrice;
            rundata.inputSKCIndex.value = '1';
            if (p && p.modelId) drafts.set(String(p.modelId), s);
        };
        const touched = () => {
            syncLegacy();
            settingsStatus.style.color = C.sub;
            settingsStatus.textContent = '本次已修改。点「记住设置」后，下次选这个模板会自动带出。';
        };
        const nn = n => String(n).padStart(2, '0');
        const maxSeq = () => Math.max.apply(null, [0].concat(
            parseSeq(rundata.inputCarouselSeq.value),
            parseSeq(rundata.inputDetailSeq.value),
            parseSeq(rundata.inputMaterialSeq.value)
        ));
        const updateRule = () => {
            const l = parseSeq(rundata.inputCarouselSeq.value), d = parseSeq(rundata.inputDetailSeq.value), m = parseSeq(rundata.inputMaterialSeq.value);
            const autoNote = (rundata.inputDetailSeq.dataset.auto === '1' || rundata.inputCarouselSeq.dataset.auto === '1')
                ? '（已按模板原图的 ' + (tplImageCount(rundata.productModel).detail || '实际') + ' 张填好，文件夹里不够会自动减，可手改）' : '';
            ruleNote.textContent = '轮播 ' + (l.length ? l.map(nn).join('、') : '未填') +
                '；详情 ' + (d.length ? d.map(nn).join('、') : '未填') +
                '；素材 ' + (m.length ? nn(m[0]) : '未填') + '。' + autoNote +
                '序号就是文件名开头的 01、02…，可以跳号。商品主图是轮播第一张。';
        };
        const renderSkuRows = () => {
            const p = rundata.productModel, cached = p && drafts.get(String(p.modelId));
            const s = cached || listingSettingsFromModel(p);
            rundata.inputCarouselSeq.value = cached ? s.carousel : parseSeq(s.carousel).join(' ');
            rundata.inputDetailSeq.value = cached ? s.detail : parseSeq(s.detail).join(' ');
            rundata.inputMaterialSeq.value = s.material;
            rundata.inputDetailSeq.dataset.auto = (!cached && s.autoDetail) ? '1' : '';
            rundata.inputCarouselSeq.dataset.auto = (!cached && s.autoCarousel) ? '1' : '';
            skuRows = []; skuList.replaceChildren();
            uniformPrice.value = '';
            listingSkus(p).forEach((_, i) => {
                const row = el('div', 'border:1px solid ' + C.line + ';border-radius:10px;padding:10px;margin:7px 0;background:' + C.bg + ';');
                row.className = 'wz-sku-row'; row.dataset.skuIndex = String(i);
                row.appendChild(el('div', 'font-size:12px;font-weight:600;line-height:1.6;word-break:break-word;margin-bottom:7px;',
                    'SKU ' + (i + 1) + ' · ' + listingSkuName(p, i)));
                const grid = el('div','display:grid;grid-template-columns:1fr 1fr;gap:8px;');
                const image=ruleInput('image'),price=ruleInput('price');
                image.className = 'wz-sku-image'; price.className = 'wz-sku-price';
                price.type = 'number'; price.min = '0.01'; price.step = '0.01'; price.placeholder = '必填';
                price.value = s.skus[i] && s.skus[i].price || '';
                const r = {image,price};
                image.value = s.skus[i] && s.skus[i].image || '';
                grid.appendChild(field('这个规格用哪张图？', image));
                grid.appendChild(field('价格（元）', price));
                row.appendChild(grid);
                image.addEventListener('input', touched);
                price.addEventListener('input', touched);
                skuList.appendChild(row); skuRows.push(r);
            });
            if (!skuRows.length) skuList.appendChild(el('div', 'font-size:12px;color:' + C.sub + ';padding:8px 0;', '先在第 ① 步选模板，这里就会显示每个规格。'));
            saveSettings.disabled = applyPrice.disabled = applyImage.disabled = !skuRows.length;
            settingsStatus.style.color = C.sub;
            settingsStatus.textContent = skuRows.length ? '已读取 ' + skuRows.length + ' 个 SKU；图片和价格逐行确认。' : '';
            syncLegacy(); updateRule();
        };
        const refreshDefaultSequences = async () => {
            const token = ++sequenceReadToken;
            rundata.imageFiles = Array.from(rundata.inputImagePath.files || []);
            const file = (rundata.inputExcelPath.files || [])[0], mode = rundata.selectMode.value;
            if (!file || !rundata.imageFiles.length || !mode) {
                sequenceStatus.textContent = ''; return;
            }
            sequenceStatus.style.color = C.sub; sequenceStatus.textContent = '正在核对图片编号…';
            try {
                const data = await readExcelContent(file, mallId, mode);
                if (token !== sequenceReadToken) return;
                const firstCode=data.excelContent[0]?.[1];
                const first=firstCode && {huohao:firstCode,folder:data.folderMap?.[firstCode] || ''};
                if (first) {
                    let count = 0, miss = 0;
                    for (let i = 1; i <= 60 && miss < 2; i++) {
                        try { resolveImageFile(rundata, first.huohao, first.folder, i, rundata.selectMode.value); count = i; miss = 0; }
                        catch (e) { miss++; }
                    }
                    if (count >= 1) {
                        const detailInput = rundata.inputDetailSeq, carouselInput = rundata.inputCarouselSeq;
                        // 默认张数：模板记录了几张就用几张，文件夹不够时按实际张数降级
                        const tpl = tplImageCount(rundata.productModel);
                        const detailTarget = Math.min(tpl.detail || count, count);
                        const carouselTarget = Math.min(tpl.carousel || Math.min(5, detailTarget), detailTarget);
                        if (detailInput.dataset.auto === '1') {
                            detailInput.value = Array.from({ length: detailTarget }, (_, i) => i + 1).join(' ');
                            detailInput.dataset.auto = '1';
                        }
                        if (carouselInput.dataset.auto === '1') {
                            carouselInput.value = Array.from({ length: carouselTarget }, (_, i) => i + 1).join(' ');
                            carouselInput.dataset.auto = '1';
                        }
                        updateRule(); syncLegacy();
                    }
                }
                sequenceStatus.textContent='';
            } catch (e) {
                if (token !== sequenceReadToken) return;
                sequenceStatus.style.color = C.red; sequenceStatus.textContent = '读取表格或图片失败：' + e.message;
            }
        };
        rundata.validateListingSettings = () => {
            const errors = listingSettingsErrors(rundata.productModel, currentSettings());
            syncLegacy();
            if (errors.length) {
                settingsStatus.style.color = C.red; settingsStatus.textContent = errors.join('\n');
                step3.scrollIntoView({ block: 'start', behavior: 'smooth' });
            }
            return errors;
        };
        rundata.setListingSettingsEnabled = enabled => {
            step3.querySelectorAll('input,select,button').forEach(c => { c.disabled = !enabled; });
            if (enabled) saveSettings.disabled = applyPrice.disabled = applyImage.disabled = !skuRows.length;
        };
        [rundata.inputCarouselSeq, rundata.inputDetailSeq, rundata.inputMaterialSeq].forEach(input => input.addEventListener('input', () => {
            input.dataset.auto = '';
            touched(); updateRule();
        }));
        rundata.selectedModel.addEventListener('change', () => { renderSkuRows(); refreshDefaultSequences(); });
        [rundata.inputExcelPath, rundata.inputImagePath, rundata.selectMode].forEach(input => input.addEventListener('change', refreshDefaultSequences));
        applyImage.addEventListener('click', () => {
            const n = Number(uniformImage.value), max = maxSeq();
            if (!Number.isInteger(n) || n < 1 || n > max) {
                settingsStatus.style.color = C.red; settingsStatus.textContent = '统一主图请填第 01～' + String(max).padStart(2, '0') + ' 之间的一张图。'; return;
            }
            skuRows.forEach(r => { r.image.value = String(n); });
            touched();
            settingsStatus.style.color = C.green;
            settingsStatus.textContent = '所有规格的主图都改成第 ' + String(n).padStart(2, '0') + ' 张。';
        });
        applyPrice.addEventListener('click', () => {
            if (!/^\d+(?:\.\d{1,2})?$/.test(uniformPrice.value) || Number(uniformPrice.value) <= 0) {
                settingsStatus.style.color = C.red; settingsStatus.textContent = '统一价格请填大于 0 的金额，最多两位小数。'; return;
            }
            if (skuRows.some(r => r.price.value && r.price.value !== uniformPrice.value) && !confirm('把所有 SKU 的价格改成 ' + uniformPrice.value + ' 元？原来单独填写的价格会被覆盖。')) return;
            skuRows.forEach(r => { r.price.value = uniformPrice.value; }); touched();
        });
        async function persistRules(p,values) {
            const fields={...listingSettingsToLegacy(p,values),fixedImageRules:true,updatedAt:Date.now()};
            const saved={...p,...fields};
            await productModelAdd(mallId,saved);
            const list=productModelListData?.productModelList;
            const i=list?.findIndex(v=>String(v.modelId)===String(p.modelId));
            if(i>=0) list[i]=saved;
            if(String(rundata.productModel?.modelId)===String(p.modelId)) Object.assign(rundata.productModel,fields);
            return saved;
        }
        saveSettings.addEventListener('click', async () => {
            if (rundata.validateListingSettings().length) return;
            const p = rundata.productModel, id = p.modelId;
            saveSettings.disabled = true;
            try {
                const saved=await persistRules(p,currentSettings());
                if(String(rundata.productModel?.modelId)===String(id)) {
                    rundata.inputCarouselSeq.dataset.auto=rundata.inputDetailSeq.dataset.auto='';
                    settingsStatus.style.color = C.green;
                    settingsStatus.textContent = '已记住在本店模板「' + (saved.text || id) + '」里，下次自动带出。没有上传或发布。';
                }
                if (rundata.refreshTemplatePanel) rundata.refreshTemplatePanel();
            } catch (e) {
                settingsStatus.style.color = C.red; settingsStatus.textContent = '设置没存成：' + e.message;
            } finally { saveSettings.disabled = !skuRows.length; }
        });
        renderSkuRows(); refreshDefaultSequences();
        // 跑起来后把前 3 步收起来，让进度和失败列表占满视野
        [step1, step2, step3].forEach(s => { s.classList.add('wz-step'); });

        // ---------- 第 4 步：先选模式，再点开始 ----------
        const step4 = card('④ 选模式，然后开始', '不确定就选「只存草稿」。草稿不会发布，传完去草稿箱检查，没问题再上架');
        const modeWrap = el('div', 'display:flex;flex-direction:column;gap:6px;margin-bottom:10px;');
        const mkMode = (value, title, desc, danger) => {
            const lab = el('label', 'display:flex;align-items:flex-start;gap:8px;padding:9px 10px;border:1px solid ' + C.line + ';border-radius:10px;cursor:pointer;');
            const radio = el('input', 'margin-top:3px;flex:0 0 auto;');
            radio.type = 'radio';
            radio.name = 'wzAction';
            radio.value = value;
            const txt = el('div', 'flex:1;min-width:0;');
            txt.appendChild(el('div', 'font-size:13px;font-weight:600;color:' + (danger ? C.orange : C.text) + ';', title));
            txt.appendChild(el('div', 'font-size:11px;color:' + C.sub + ';margin-top:2px;', desc));
            lab.appendChild(radio);
            lab.appendChild(txt);
            modeWrap.appendChild(lab);
            return { lab, radio };
        };
        const mSave = mkMode('save', '只存草稿', '不会发布出去。传完去草稿箱检查', false);
        const mSubmit = mkMode('submit', '正式上架', '会真的发布出去，不能撤销', true);
        const actionModeKey = lsKey(mallId, 'listing:actionMode');
        const rememberedMode = readJSON(actionModeKey, 'save');
        mSubmit.radio.checked = rememberedMode === 'submit';
        mSave.radio.checked = !mSubmit.radio.checked;
        step4.appendChild(modeWrap);
        const btnGo = el('button', 'width:100%;border:none;color:#fff;border-radius:10px;padding:11px;cursor:pointer;font-size:15px;font-weight:600;', '开始存草稿');
        step4.appendChild(btnGo);
        step4.classList.add('wz-action');
        body.appendChild(step4);

        // 选中的模式变危险时，按钮跟着变色提醒
        const syncGo = () => {
            const isSubmit = mSubmit.radio.checked;

            btnGo.textContent = isSubmit ? '确认上架' : '开始存草稿';
            btnGo.style.background = isSubmit ? C.orange : C.blue;
            [mSave, mSubmit].forEach(m => {
                m.lab.style.borderColor = m.radio.checked ? C.blue : C.line;
                m.lab.style.background = m.radio.checked ? '#f0f7ff' : '#fff';
            });
        };
        const rememberMode = () => {
            writeJSON(actionModeKey, mSubmit.radio.checked ? 'submit' : 'save');
            syncGo();
        };
        mSave.radio.addEventListener('change', rememberMode);
        mSubmit.radio.addEventListener('change', rememberMode);
        syncGo();

        // ---------- 统计区 ----------
        const stat = card('进度', '');
        const runResult = el('div', 'display:none;margin:6px 0 10px;padding:8px 10px;border-radius:7px;background:#edf4f8;color:#24485e;font-weight:600;');
        runResult.className = 'wz-run-result'; stat.appendChild(runResult);
        const nums = el('div', 'display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0 10px;');
        const mkNum = (label, color) => {
            const cell = el('div', 'background:' + C.bg + ';border-radius:10px;padding:8px 4px;text-align:center;');
            const v = el('div', 'font-size:20px;font-weight:700;color:' + color + ';line-height:1.2;', '0');
            cell.appendChild(v);
            cell.appendChild(el('div', 'font-size:11px;color:' + C.sub + ';margin-top:2px;', label));
            nums.appendChild(cell);
            return v;
        };
        const nDone = mkNum('本批累计成功', C.green);
        const nFail = mkNum('失败', C.red);
        const nUnc = mkNum('待核对', C.orange);
        const nLeft = mkNum('剩余', C.text);
        stat.appendChild(nums);

        const barWrap = el('div', 'height:6px;background:' + C.bg + ';border-radius:3px;overflow:hidden;');
        const bar = el('div', 'height:100%;width:0;background:' + C.blue + ';transition:width .3s;');
        barWrap.appendChild(bar);
        stat.appendChild(barWrap);

        // 整体进度文字（含预计剩余时间）
        const overall = el('div', 'margin-top:6px;font-size:12px;color:' + C.sub + ';', '');
        stat.appendChild(overall);

        // 当前款 + 四个步骤指示
        const curBox = el('div', 'margin-top:10px;display:none;');
        const curName = el('div', 'font-size:12px;color:' + C.text + ';font-weight:600;word-break:break-all;', '');
        curBox.appendChild(curName);
        const stepsRow = el('div', 'display:flex;gap:4px;margin-top:6px;');
        const STEPS = [['check', '查重'], ['images', '传图'], ['draft', '建草稿'], ['submit', '提交']];
        const stepEls = {};
        STEPS.forEach(([k, label]) => {
            const s = el('div', 'flex:1;text-align:center;font-size:11px;padding:5px 2px;border-radius:6px;background:' + C.bg + ';color:' + C.sub + ';transition:background .2s;', label);
            s.className = 'wz-stepind';
            stepsRow.appendChild(s);
            stepEls[k] = s;
        });
        curBox.appendChild(stepsRow);
        // 当前款的图片小进度
        const imgRow = el('div', 'display:none;align-items:center;gap:8px;margin-top:6px;');
        const imgText = el('div', 'font-size:11px;color:' + C.sub + ';flex:0 0 auto;', '');
        const imgBarWrap = el('div', 'flex:1;height:4px;background:' + C.bg + ';border-radius:2px;overflow:hidden;');
        const imgBar = el('div', 'height:100%;width:0;background:' + C.blue + ';transition:width .2s;');
        imgBarWrap.appendChild(imgBar);
        imgRow.appendChild(imgText);
        imgRow.appendChild(imgBarWrap);
        curBox.appendChild(imgRow);
        const productSteps=el('div','margin-top:6px;font-size:12px;line-height:1.65;word-break:break-all;');
        const activeSteps=new Map();
        stat.appendChild(productSteps);
        stat.appendChild(curBox);

        const stage = el('div', 'margin-top:8px;font-size:12px;color:' + C.sub + ';min-height:16px;word-break:break-all;', '还没开始');
        stat.appendChild(stage);

        // 失败 / 待核对 列表
        const listWrap = el('div', 'margin-top:10px;display:none;');
        stat.appendChild(listWrap);

        // 最近处理日志（新的在上面，最多留 30 条）
        const logWrap = el('div', 'margin-top:10px;display:none;');
        logWrap.appendChild(el('div', 'font-size:12px;color:' + C.sub + ';margin-bottom:4px;', '最近处理'));
        const logList = el('div', 'max-height:150px;overflow-y:auto;');
        logWrap.appendChild(logList);
        stat.appendChild(logWrap);

        const fmtDur = (ms) => {
            const s = Math.round(ms / 1000);
            if (s < 60) return s + ' 秒';
            if (s < 3600) return Math.round(s / 60) + ' 分钟';
            return (s / 3600).toFixed(1) + ' 小时';
        };
        const addLog = (r) => {
            const map = {
                done: ['✓', C.green], failed: ['✗', C.red],
                uncertain: ['?', C.orange], skipped: ['–', C.sub]
            };
            const [icon, color] = map[r.state] || ['·', C.sub];
            const item = el('div', 'display:flex;gap:6px;font-size:11px;padding:4px 0;border-top:1px solid ' + C.line + ';');
            item.appendChild(el('span', 'color:' + color + ';flex:0 0 auto;font-weight:700;', icon));
            const body = el('div', 'flex:1;min-width:0;word-break:break-all;');
            body.appendChild(el('span', 'color:' + C.text + ';', (r.huohaoNew || r.huohao) + '　'));
            body.appendChild(el('span', 'color:' + color + ';', r.reason || ''));
            item.appendChild(body);
            logList.insertBefore(item, logList.firstChild);
            while (logList.children.length > 30) logList.removeChild(logList.lastChild);
            logWrap.style.display = 'block';
        };

        const uploadHistory = el('details', 'margin-top:10px;font-size:12px;');
        uploadHistory.className = 'wz-upload-history';
        const historyTitle = el('summary', 'cursor:pointer;color:' + C.sub + ';', '上传记录');
        const historyText = el('pre', 'white-space:pre-wrap;word-break:break-all;max-height:180px;overflow:auto;font-family:inherit;font-size:12px;line-height:1.7;');
        historyText.className = 'wz-upload-history-text';
        const renderHistory = (records, error) => {
            historyTitle.textContent = '上传记录（' + records.length + '）';
            historyText.textContent = (error ? error + '\n' : '') + (listingUploadLogText(records) || '还没有上传记录');
        };
        const initialHistory = loadListingUploadLog(mallId);
        renderHistory(initialHistory);
        if (initialHistory.length) renderCurrentBatch(initialHistory[0], true);
        const downloadHistory = el('button', 'cursor:pointer;', '下载文字记录');
        downloadHistory.type = 'button';
        downloadHistory.addEventListener('click', () => {
            const text = listingUploadLogText(loadListingUploadLog(mallId));
            if (!text) return;
            const url = URL.createObjectURL(new Blob(['\uFEFF' + text], {type:'text/plain;charset=utf-8'}));
            const link = document.createElement('a');
            link.href = url; link.download = 'TEMU上传记录.txt';
            document.body.appendChild(link);link.click();link.remove();
            setTimeout(() => URL.revokeObjectURL(url),2000);
        });
        uploadHistory.append(historyTitle, historyText, downloadHistory); stat.appendChild(uploadHistory);

        const runRow = el('div', 'display:flex;gap:8px;margin-top:10px;');
        const btnRetry = el('button', 'flex:1;border:1px solid ' + C.blue + ';background:#fff;color:' + C.blue + ';border-radius:10px;padding:8px;cursor:pointer;font-size:13px;display:none;', '只重跑失败项');
        const btnStop = el('button', 'flex:1;border:1px solid ' + C.line + ';background:#fff;color:' + C.text + ';border-radius:10px;padding:8px;cursor:pointer;font-size:13px;display:none;', '停止');
        let resultRows=[], runRows=null;
        const exportBtn=el('button','flex:1;border:1px solid '+C.line+';background:#fff;color:'+C.text+';border-radius:10px;padding:8px;cursor:pointer;font-size:13px;display:none;', '导出本批结果（CSV）');
        exportBtn.addEventListener('click',()=>{
            if (!resultRows.length) return;
            const a=document.createElement('a'), url=URL.createObjectURL(new Blob([listingResultsCsv(resultRows,runRows)],{type:'text/csv;charset=utf-8'}));
            a.href=url; a.download='TEMU上架结果_'+String(mallId)+'_'+new Date().toISOString().replace(/[:.]/g,'-')+'.csv';
            document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),2000);
        });
        runRow.appendChild(exportBtn);
        runRow.appendChild(btnRetry);
        runRow.appendChild(btnStop);
        stat.appendChild(runRow);
        stat.classList.add('wz-progress');
        body.prepend(stat);

        // 原来的 infoDiv 留着兜底，藏起来
        if (rundata.infoDiv) { rundata.infoDiv.style.display = 'none'; }
        if (rundata.bottomDiv) { rundata.bottomDiv.style.display = 'none'; }

        // ---------- 行为 ----------
        // 记住上次选的模式，重跑失败项时沿用
        rundata._lastAction = mSubmit.radio.checked ? 'submit' : 'save';
        const currentAction = () => (mSubmit.radio.checked ? 'submit' : 'save');
        const actionName = (a) => (a === 'submit' ? '上架' : '存草稿');

        const startBatch = installListingQueue(rundata, stat, el, currentSettings, currentAction, actionName,
            () => { mSubmit.radio.checked = true; rememberMode(); });
        btnGo.addEventListener('click', () => startBatch(currentAction(), false));
        btnRetry.addEventListener('click', () => startBatch(rundata._lastAction || 'save', true));
        btnStop.addEventListener('click', () => { rundata.stopRequested = true; stage.textContent = "正在停止…（当前这张图传完就停）"; });

        // 覆盖原有按钮，避免旧监听重复触发
        if (rundata.buttonSave) rundata.buttonSave.onclick = null;
        if (rundata.buttonSubmit) rundata.buttonSubmit.onclick = null;

        // 进度计时：用来估算剩余时间
        let runStartAt = 0, runStartDone = 0;
        let firstStats = true;
        const seenState = {};

        rundata.ui = {
            setCustomization: showCustomization,
            setCurrentBatch: record => renderCurrentBatch(record),
            setUploadHistory(records, error) { renderHistory(records, error); },
            setRunRows(rows) { runRows=rows; updateBatchResults(); },
            setRunResult(t) { runResult.textContent=t; runResult.style.display=t?'block':'none'; },
            setStage(t) {
                stage.textContent = t || '';
                if (currentBatch && !batchRestored && !currentBatch.finishedAt) {
                    currentBatch.note = t || ''; renderBatchNote();
                }
            },
            setProductStep(code,index,total,key,info){
                let node=activeSteps.get(code);
                if(!node){node=el('div','');activeSteps.set(code,node);productSteps.appendChild(node);}
                const label={check:'查重',images:'传图',wait:'等待提交',draft:'准备草稿',submit:'提交中'}[key] || key;
                node.textContent=`第 ${index}/${total} 款 · ${code} · ${label}`+(key==='images'?` ${info.seq}/${info.total}`:'');
            },
            clearProductStep(code){activeSteps.get(code)?.remove();activeSteps.delete(code);},
            setCurrent(huohao, i, n) {
                stage.textContent = "正在处理 " + huohao + "（" + i + "/" + n + "）";
                curName.textContent = "第 " + i + " / " + n + " 款：" + huohao;
                curBox.style.display = 'block';
                // 新一款开始：步骤条复位
                STEPS.forEach(([k]) => {
                    stepEls[k].style.background = C.bg;
                    stepEls[k].style.color = C.sub;
                });
                imgRow.style.display = 'none';
            },
            setStep(key, info) {
                const curIdx = STEPS.findIndex(x => x[0] === key);
                if (curIdx < 0) return;
                STEPS.forEach(([k], idx) => {
                    const e = stepEls[k];
                    if (idx < curIdx) { e.style.background = '#e6f7ea'; e.style.color = C.green; }
                    else if (idx === curIdx) { e.style.background = C.blue; e.style.color = '#fff'; }
                    else { e.style.background = C.bg; e.style.color = C.sub; }
                });
                if (key === 'images' && info && info.total) {
                    imgRow.style.display = 'flex';
                    imgText.textContent = '已确认 ' + info.seq + ' / ' + info.total + ' 张图';
                    imgBar.style.width = Math.round(info.seq / info.total * 100) + '%';
                } else if (key === 'submit') {
                    imgRow.style.display = 'none';
                }
            },
            setRunning(on) {
                exportBtn.disabled=on;
                if (on) {
                    ++sequenceReadToken; firstStats=true; logList.replaceChildren(); logWrap.style.display='none';
                    for (const key of Object.keys(seenState)) delete seenState[key];
                    this.setStats(summarize([]),[]); firstStats=true;
                    runRows=null; resultRows=[]; exportBtn.style.display='none'; runResult.textContent=''; runResult.style.display='none'; }
                btnGo.disabled = on;
                btnGo.style.opacity = on ? '.5' : '1';
                mSave.radio.disabled = on;
                mSubmit.radio.disabled = on;
                rundata.setListingSettingsEnabled(!on);
                [rundata.selectedModel, rundata.inputExcelPath, rundata.inputImagePath, rundata.selectMode, rundata.chkManaged].forEach(c => { c.disabled = on; });
                btnStop.style.display = on ? 'block' : 'none';
                btnRetry.style.display = on ? 'none' : (Number(nFail.textContent) > 0 ? 'block' : 'none');
                if (on) {
                    runStartAt = Date.now();
                    runStartDone = 0;
                } else {
                    curBox.style.display = 'none';
                    imgRow.style.display = 'none';
                }
                // 跑起来：收起前 3 步，把进度卡顶到眼前；跑完再展开
                box.querySelectorAll('.wz-step').forEach(s => { s.style.display = on ? 'none' : ''; });
                box.classList.toggle('wz-running',on);
                body.scrollTop = 0;
            },
            setStats(s, rows) {
                updateBatchResults();
                resultRows=(rows || []).slice();
                exportBtn.style.display=resultRows.length ? 'block' : 'none';
                nDone.textContent = s.done;
                nFail.textContent = s.failed;
                nUnc.textContent = s.uncertain;
                nLeft.textContent = s.pending;
                const pct = s.total ? Math.round((s.total - s.pending) / s.total * 100) : 0;
                bar.style.width = pct + '%';
                bar.style.background = s.failed || s.uncertain ? C.orange : C.green;
                btnRetry.style.display = (!rundata.isUploading && s.failed > 0) ? 'block' : 'none';

                // 整体进度文字 + 预计剩余
                const doneNow = s.total - s.pending;
                let txt = s.total ? ('已处理 ' + doneNow + ' / ' + s.total + ' 款（' + pct + '%）') : '还没有批次';
                if (rundata.isUploading && runStartAt) {
                    if (!runStartDone) runStartDone = doneNow;
                    const processed = doneNow - runStartDone;
                    if (processed > 0 && s.pending > 0) {
                        const per = (Date.now() - runStartAt) / processed;
                        txt += ' · 预计还需 ' + fmtDur(per * s.pending);
                    }
                }
                overall.textContent = txt;
                summary.textContent = s.total ? ('总进度 ' + doneNow + '/' + s.total + ' · ' + pct + '%') : '尚未开始';

                // 状态变了就记一条日志（首次加载只记状态，不刷屏）
                (rows || []).forEach(r => {
                    const prev = seenState[r.huohao];
                    if (!firstStats && prev !== r.state &&
                        (r.state === ROW_STATE.done || r.state === ROW_STATE.failed ||
                         r.state === ROW_STATE.uncertain || r.state === ROW_STATE.skipped)) {
                        addLog(r);
                    }
                    seenState[r.huohao] = r.state;
                });
                firstStats = false;

                // 列表
                listWrap.innerHTML = '';
                const bad = (rows || []).filter(r => r.state === ROW_STATE.failed || r.state === ROW_STATE.uncertain);
                if (!bad.length) { listWrap.style.display = 'none'; return; }
                listWrap.style.display = 'block';
                const title = el('div', 'font-size:12px;color:' + C.sub + ';margin-bottom:4px;', "需要你处理（" + bad.length + " 款）");
                listWrap.appendChild(title);
                bad.slice(0, 50).forEach(r => {
                    const isUnc = r.state === ROW_STATE.uncertain;
                    const row = el('div', 'display:flex;align-items:flex-start;gap:6px;padding:6px 0;border-top:1px solid ' + C.line + ';');
                    const left = el('div', 'flex:1;min-width:0;');
                    left.appendChild(el('div', 'font-size:12px;font-weight:600;word-break:break-all;', r.huohaoNew || r.huohao));
                    left.appendChild(el('div', 'font-size:11px;color:' + (isUnc ? C.orange : C.red) + ';word-break:break-all;', r.reason || '没写原因'));
                    row.appendChild(left);
                    if (isUnc) {
                        const b = el('button', 'flex:0 0 auto;border:1px solid ' + C.orange + ';background:#fff;color:' + C.orange + ';border-radius:8px;padding:4px 8px;cursor:pointer;font-size:11px;', '我已核对，确实成了');
                        b.onclick = async () => {
                            try {
                                await confirmUncertain(rundata, r.huohao);
                                stage.textContent = "已标成完成：" + (r.huohaoNew || r.huohao);
                                const db = await openLedger();
                                const f = rundata.inputExcelPath.files[0];
                                const fl = rundata.imageFiles && rundata.imageFiles[0];
                                const folderName = fl && fl.webkitRelativePath ? String(fl.webkitRelativePath).split('/')[0] : '';
                                const rows2 = await loadRows(db, mallId, batchKeyOf(f, folderName));
                                rundata.ui.setStats(summarize(rows2), rows2);
                            } catch (e) { stage.textContent = "标记失败：" + e.message; }
                        };
                        row.appendChild(b);
                    }
                    listWrap.appendChild(row);
                });
                if (bad.length > 50) listWrap.appendChild(el('div', 'font-size:11px;color:' + C.sub + ';padding-top:4px;', "…还有 " + (bad.length - 50) + " 款没显示"));
            },
            setFinished(s) {
                if (s.failed > 0) btnRetry.style.display = 'block';
            }
        };
    }

    // ===== 模板管理：编辑页「存为模板」 =====
    // 只用已验证的只读接口 product/query，不猜草稿接口。
    function installTemplateCapture() {
        if (String(location.pathname || '').indexOf('/goods/edit') !== 0) return;

        const box = document.createElement('div');
        box.id = 'temuTemplateCapture';
        box.style.cssText = 'z-index:99999;position:fixed;top:70px;right:16px;' +
            'background:#fff;border:1px solid #e5e5ea;border-radius:12px;padding:10px 12px;' +
            'box-shadow:0 6px 24px rgba(0,0,0,.16);font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;' +
            'font-size:13px;color:#1c1c1e;max-width:300px;';

        const tip = document.createElement('div');
        tip.style.cssText = 'font-size:12px;color:#8e8e93;margin-bottom:8px;line-height:1.5;';
        tip.textContent = '把这一款存成模板。以后同一品类的款都用它，不用再填类目和属性。';
        box.appendChild(tip);

        const btn = document.createElement('button');
        btn.textContent = '存为模板';
        btn.style.cssText = 'width:100%;border:none;background:#007aff;color:#fff;border-radius:10px;' +
            'padding:9px 12px;cursor:pointer;font-size:14px;font-weight:600;';
        box.appendChild(btn);

        const msg = document.createElement('div');
        msg.style.cssText = 'margin-top:8px;font-size:12px;line-height:1.5;word-break:break-all;';
        box.appendChild(msg);

        btn.onclick = async () => {
            const params = new URLSearchParams(location.search);
            const pid = params.get('productId') || '';
            if (!pid) {
                msg.style.color = '#ff3b30';
                msg.textContent = '没识别到商品 ID。草稿页不能存模板——请到商品列表里找一个已上架的商品，点「编辑」打开后再存。';
                return;
            }
            const name = prompt('给这个模板起个名字，比如「抱枕」「毯子」', '');
            if (!name || !name.trim()) { msg.textContent = ''; return; }
            const clean = name.trim();
            btn.disabled = true;
            btn.textContent = '正在保存…';
            msg.style.color = '#8e8e93';
            msg.textContent = '';
            try {
                await captureTemplate(pid, clean);
                btn.textContent = '已存好';
                msg.style.color = '#34c759';
                msg.textContent = '模板「' + clean + '」已存到本店。去商品列表页打开上架面板，就能在第 1 步选到它。';
            } catch (e) {
                btn.disabled = false;
                btn.textContent = '存为模板';
                msg.style.color = '#ff3b30';
                msg.textContent = '存模板失败：' + (e && e.message ? e.message : e);
            }
        };

        document.body.appendChild(box);
    }

// 本地适配层：把原脚本对杨总下载器(127.0.0.1:3000)的依赖换成页面内实现。
// 依据：下载器 EXE 内 public.js / 路由实现，以及 TEMU 官方前端容器脚本的上传协议。
// 不含任何密钥；skey 只是下载器自用授权，与 TEMU 接口无关，已整体移除。
// 后续如需本地助手（大批量更稳），在此层增加助手通道即可，上层调用不变。

const LS_PREFIX = 'yangLocal:';
const lsKey = (mallId, name) => LS_PREFIX + mallId + ':' + name;

function readJSON(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
    } catch (e) {
        return fallback;
    }
}
function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

// ---- postTemu：原 public.js 实现，页面内 fetch + mallid 头，无需下载器 ----
async function postTemu(url, data, mallIdInput) {
    const res = await fetch(url, {
        method: 'POST',
        headers: {
            'accept': '*/*',
            'content-type': 'application/json',
            'mallid': mallIdInput ? mallIdInput : mallId
        },
        body: JSON.stringify(data)
    });
    if (res.status === 429) throw new Error('平台限流（HTTP 429）');
    return res.json();
}

// 该商品列表接口的页面 fetch 可能被扩展改写；用 XHR 单独做只读查询。
function queryListingCode(code) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', 'https://agentseller.temu.com/visage-agent-seller/product/skc/pageQuery');
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.setRequestHeader('mallid', mallId);
        xhr.responseType = 'json';
        xhr.timeout = 30000;
        xhr.onload = () => {
            if (xhr.status < 200 || xhr.status >= 300) reject(new Error('HTTP ' + xhr.status));
            else resolve(xhr.response);
        };
        xhr.onerror = () => reject(new Error('网络连接失败'));
        xhr.ontimeout = () => reject(new Error('查询超时'));
        xhr.onabort = () => reject(new Error('查询中断'));
        xhr.send(JSON.stringify({page: 1, pageSize: 20, skuExtCodes: [code]}));
    });
}

// ---- 配置：原 /getConfig /saveConfig ----
async function getConfig(mallId, theName) {
    const stored = readJSON(lsKey(mallId, 'config:' + theName), null);
    if (stored == null) return { success: false, msg: '本地没有「' + theName + '」配置，请在面板中填写' };
    return { success: true, data: JSON.stringify(stored) };
}
async function saveConfig(mallId, theName, theValue) {
    writeJSON(lsKey(mallId, 'config:' + theName), typeof theValue === 'string' ? JSON.parse(theValue) : theValue);
    return { success: true };
}

// ---- 模板：原 /productModelList /productModelAdd /productModelDel ----
function loadModelList(mallId) {
    const list = readJSON(lsKey(mallId, 'productModelList'), []);
    return Array.isArray(list) ? list : [];
}
function saveModelList(mallId, list) {
    writeJSON(lsKey(mallId, 'productModelList'), list);
}
async function productModelList(mallId) {
    return { success: true, productModelList: loadModelList(mallId) };
}
async function productModelAdd(mallId, productModel) {
    const list = loadModelList(mallId);
    if (!productModel.modelId) productModel.modelId = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const i = list.findIndex(v => v.modelId == productModel.modelId);
    if (i >= 0) list[i] = productModel; else list.push(productModel);
    saveModelList(mallId, list);
    return { success: true, productModel };
}
async function productModelDel(mallId, modelId) {
    saveModelList(mallId, loadModelList(mallId).filter(v => v.modelId != modelId));
    return { success: true };
}

// ---- 已发记录：原 /productInfoAdd，用于查重与续跑 ----
function loadProductLog(mallId) {
    const log = readJSON(lsKey(mallId, 'temuProduct'), {});
    return log && typeof log === 'object' ? log : {};
}
function hasProductLog(mallId, huohao) {
    return Object.prototype.hasOwnProperty.call(loadProductLog(mallId), String(huohao));
}
function productInfoAdd(mallId, record) {
    const log = loadProductLog(mallId);
    log[String(record.huohao)] = {
        theName: record.theName,
        imageArr: record.imageArr || [],
        theState: record.theState,
        theNote: record.theNote,
        updateTime: new Date().toISOString()
    };
    writeJSON(lsKey(mallId, 'temuProduct'), log);
    return { success: true };
}

// ---- MD5：浏览器没有原生实现，这里用纯 JS 计算 ----
const md5 = (function () {
    const K = [];
    for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
    const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    const rotl = (x, c) => (x << c) | (x >>> (32 - c));
    return function (bytes) {
        const n = bytes.length;
        const words = new Int32Array(((n + 8) >> 6) + 1 << 4);
        for (let i = 0; i < n; i++) words[i >> 2] |= bytes[i] << ((i % 4) << 3);
        words[n >> 2] |= 0x80 << ((n % 4) << 3);
        words[words.length - 2] = n << 3;
        words[words.length - 1] = n >>> 29;
        let a = 0x67452301, b = 0xefcdab89, c = 0x98badcfe, d = 0x10325476;
        for (let i = 0; i < words.length; i += 16) {
            let A = a, B = b, C = c, D = d;
            for (let j = 0; j < 64; j++) {
                let F, g;
                if (j < 16) { F = (b & c) | (~b & d); g = j; }
                else if (j < 32) { F = (d & b) | (~d & c); g = (5 * j + 1) % 16; }
                else if (j < 48) { F = b ^ c ^ d; g = (3 * j + 5) % 16; }
                else { F = c ^ (b | ~d); g = (7 * j) % 16; }
                const tmp = d;
                d = c; c = b;
                const sum = (a + F + K[j] + words[i + g]) | 0;
                b = (b + rotl(sum, S[j % 4 + (j >> 4) * 4])) | 0;
                a = tmp;
            }
            a = (a + A) | 0; b = (b + B) | 0; c = (c + C) | 0; d = (d + D) | 0;
        }
        const out = [];
        for (const v of [a, b, c, d]) for (let i = 0; i < 4; i++) out.push((v >>> (i << 3)) & 0xff);
        return out.map(v => v.toString(16).padStart(2, '0')).join('');
    };
})();

// ---- 图片：原 /getFileListMD5 + /storeImageList ----
// 下载器用 sharp 把图统一缩放成 JPEG 再传；浏览器用 canvas 做同一件事。
async function normalizeToJpeg(file, width, height) {
    const bitmap = await createImageBitmap(file);
    try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(bitmap, 0, 0, width, height);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.92));
        if (!blob) throw new Error('图片转换失败：' + file.name);
        return blob;
    } finally {
        bitmap.close();
    }
}

async function computeFileInfo(files, fileInfo, width, height) {
    const out = [];
    for (const item of fileInfo) {
        const file = files.get(item.filename);
        if (!file) throw new Error('缺少图片文件：' + item.filename);
        const jpeg = await normalizeToJpeg(file, width, height);
        const bytes = new Uint8Array(await jpeg.arrayBuffer());
        out.push(Object.assign({}, item, { md5: md5(bytes), blob: jpeg, size: bytes.length }));
    }
    return out;
}

// 上传单张：字段 image + url_width_height + upload_sign，响应 JSON 顶层 url。
// 官方 SDK 使用 SuperAgent，response.body 已是解析后的 JSON；fetch.json() 不再包一层 body。
async function storeImage(mallId, item) {
    const fd = new FormData();
    fd.append('url_width_height', 'true');
    fd.append('image', item.blob, item.filename);
    fd.append('upload_sign', item.signature);
    const res = await fetch('https://agentseller.temu.com/api/galerie/v3/store_image?sdk_version=js-0.0.40&tag_name=product-material-tag', {
        method: 'POST',
        headers: { 'mallid': mallId },
        body: fd
    });
    let data;
    try {
        data = await res.json();
    } catch (e) {
        throw new Error('图片上传失败：平台返回格式异常（HTTP ' + res.status + '）');
    }
    const url = data && typeof data.url === 'string' ? data.url.trim() : '';
    let validUrl = false;
    try {
        const parsed = new URL(url);
        validUrl = parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (e) { /* 缺失或无效的地址不能作为上传回执 */ }
    if (!res.ok || (data && data.success === false) || !validUrl) {
        const message = data && (data.error_msg || data.errorMsg);
        const code = data && (data.error_code != null ? data.error_code : data.errorCode);
        const codeText = typeof code === 'number' || typeof code === 'string' ? '，错误码 ' + String(code).slice(0, 80) : '';
        throw new Error('图片上传失败：' + (typeof message === 'string' && message ? message : '平台未返回有效图片地址') +
            '（HTTP ' + res.status + codeText + '）');
    }
    return url;
}

// 编辑页数据 -> 提交体模板转换。
// 依据：实店只读查询 product/query 的真实返回结构。
// 查询侧是 categories.catN.catId + productSkcList[].productSkuList；
// 提交侧要 cat1Id..cat10Id + productSkcReqs[].productSkuReqs，字段名不同，必须显式转换。

const ID_FIELDS = new Set([
    'productId', 'goodsId', 'productSkcId', 'productSkuId', 'spu', 'skc', 'sku',
    'productDraftId', 'skcStatus', 'selectedSecondaryStatus', 'matchSelected',
    'createdAt', 'updatedAt', 'productCreateTime', 'removeStatus',
    'skcSiteStatus', 'skcTopStatus', 'auditStatus', 'productAuditDraftVO',
    'inProcessEditTaskList', 'inProcessAddSizeSpecEditTask', 'skcQcAdjustmentNote',
    'productAuditDraft', 'siteTeamId', 'supplierId', 'bomId'
]);

// 只读字段：不能带进新商品，否则会被平台当成改已有商品
const STRIP_KEYS = new Set([
    'carouselImageUrls', 'materialImgUrl', 'outerPackageImages', 'guideFilePageImages',
    'goodsLayerDecorationReqs', 'goodsLayerDecorationVOList', 'goodsLayerDecorationCustomizeI18nVOList',
    'previewImgUrls', 'colorImageUrl', 'productSkcImageExtList', 'productSkcImageProcessExtVOList',
    'thumbUrl', 'productSkuThumbUrlI18nVOList', 'productSkuImageProcessExtVOList',
    'productImageProcessExtVOList', 'carouselImageI18nVOList', 'carouseVideoVOList',
    'detailVideoVOList', 'productName', 'productI18nList', 'goodsI18nList',
    'descriptionI18nList', 'extCode', 'supplierPrice', 'siteSupplierPrices',
    'siteReferPriceList', 'productSkuSuggestedPrice', 'productSkuUsSuggestedPrice',
    'productSkuQuantity', 'categories', 'productSkcList', 'productCategoryPredictList',
    'copyFromProductId', 'productTotalSalesVolume'
]);

function stripIds(value) {
    if (Array.isArray(value)) return value.map(stripIds);
    if (value && typeof value === 'object') {
        const out = {};
        for (const [k, v] of Object.entries(value)) {
            if (ID_FIELDS.has(k) || STRIP_KEYS.has(k)) continue;
            out[k] = stripIds(v);
        }
        return out;
    }
    return value;
}

// 原商品的图片张数：轮播一张列表，详情按每个装饰层的图数累加。
// 只用来给面板做默认值，图片本身不会带进模板（已被 STRIP_KEYS 清掉）。
function countTemplateImages(queryResult) {
    const arr = v => (Array.isArray(v) ? v : []);
    const carousel = arr(queryResult && queryResult.carouselImageUrls).filter(Boolean).length;
    let detail = 0;
    arr(queryResult && queryResult.goodsLayerDecorationReqs).forEach(req => {
        if (!req) return;
        const list = arr(req.contentList).filter(c => c && (c.imgUrl || c.imageUrl));
        detail += list.length || (req.imgUrl || req.imageUrl ? 1 : 0);
    });
    return { carousel, detail };
}

// 查询与提交的字段名来自商品编辑页的两套模型。数值已经是接口单位。
function listingFields(source, keys) {
    if (!source) return undefined;
    const entries = keys.filter(key => source[key] != null).map(key => [key, source[key]]);
    return entries.length ? Object.fromEntries(entries) : undefined;
}

function listingWarehouse(warehouse) {
    if (!warehouse) return undefined;
    return {
        productSkuVolumeReq: listingFields(warehouse.productSkuVolume, ['len','width','height','inputLen','inputWidth','inputHeight','inputUnit']),
        productSkuWeightReq: listingFields(warehouse.productSkuWeight, ['value','inputValue','inputUnit']),
        productSkuNetWeightReq: listingFields(warehouse.productSkuNetWeight, ['value','inputValue','inputUnit']),
        productSkuSensitiveAttrReq: listingFields(warehouse.productSkuSensitiveAttr, ['isSensitive','sensitiveList']),
        productSkuSensitiveLimitReq: listingFields(warehouse.productSkuSensitiveLimit, ['maxLiquidCapacityHp','maxKnifeLengthHp','knifeTipAngle','maxBatteryCapacityHp'])
    };
}

function listingBarcodes(warehouse) {
    const codes = warehouse?.productSkuBarCodes ?? warehouse?.productSkuBarCodeList ?? [];
    if (!Array.isArray(codes)) throw new Error('原商品的 SKU 条码格式异常，请检查原商品');
    return JSON.parse(JSON.stringify(codes));
}

function listingMultiPack(pack) {
    if (!pack) return undefined;
    return {
        ...listingFields(pack, ['skuClassification','numberOfPieces','pieceUnitCode','numberOfPiecesNew','pieceNewUnitCode','mixedType','individuallyPacked','totalNetContent']),
        productSkuNetContentReq: listingFields(pack.productSkuNetContent, ['netContentNumber','netContentUnitCode'])
    };
}

function listingProductFields(source) {
    const warehouse = source.productWhExtAttr;
    const propertyKeys = ['templatePid','pid','refPid','propName','vid','propValue','valueUnit','valueExtendInfo','numberInputValue'];
    const specKeys = propertyKeys.concat(['parentSpecId','specId','valueGroupId','valueGroupName']);
    return {
        productPropertyReqs: source.productPropertyList?.map(item => listingFields(item, propertyKeys)),
        productSpecPropertyReqs: source.productSpecPropertyVOS?.map(item => listingFields(item, specKeys)),
        productWhExtAttrReq: warehouse && {
            ...listingFields(warehouse, ['outerGoodsUrl']),
            productOrigin: listingFields(warehouse.productOrigin, ['countryShortName','region2Id'])
        },
        productOuterPackageReq: listingFields(warehouse?.productOuterPackage, ['packageShape','packageType']),
        productOuterPackageImageReqs: source.outerPackageImages?.map(item => {
            if (!item?.imageUrl) throw new Error('模板外包装图片缺少原图地址');
            return {imageUrl:item.imageUrl};
        }),
        materialMultiLanguages: source.productLocalExtAttr?.materialMultiLanguages
    };
}

// 官方编辑页把仓储侧的定制开关放在提交体顶层，工艺放在销售属性请求中。
function listingCraft(value) {
    const validId = n => Number.isSafeInteger(n) && n > 0;
    const {technologyType, firstType, twiceType} = value || {};
    if (![1, 2].includes(technologyType) || !validId(firstType) ||
        (twiceType != null && (!Array.isArray(twiceType) || !twiceType.every(validId))) ||
        (technologyType === 2 && new Set(twiceType || []).size < 2)) {
        throw new Error('定制工艺不完整，请核对原商品并重新存为模板');
    }
    const result = {technologyType, firstType};
    if (twiceType !== undefined) result.twiceType = twiceType === null ? null : [...twiceType];
    return result;
}

function listingCustomization(source) {
    const flag = source.productWhExtAttr?.personalizationSwitch;
    const craft = source.productSaleExtAttr?.productCustomizationTechnology;
    if (flag === 0) return {personalizationSwitch: 0};
    if (flag == null && craft == null) return {};
    if (flag !== 1) throw new Error('定制开关与工艺不一致，请核对原商品');
    return {personalizationSwitch: 1, productSaleExtAttrReq: {customizedTechnologyReq: listingCraft(craft)}};
}

function customizationDifferences(body, product) {
    if (body.personalizationSwitch !== 1) return [];
    const missing = [];
    if (product?.productWhExtAttr?.personalizationSwitch !== 1) missing.push('定制商品开关');
    const wanted = body.productSaleExtAttrReq.customizedTechnologyReq;
    const got = product?.productSaleExtAttr?.productCustomizationTechnology;
    const ids = v => JSON.stringify(Array.isArray(v) ? [...v].sort((a,b)=>a-b) : v);
    if (!got || got.technologyType !== wanted.technologyType || got.firstType !== wanted.firstType ||
        ids(got.twiceType) !== ids(wanted.twiceType)) missing.push('定制工艺');
    return missing;
}

// v1.7.23 及以前保留了查询侧工艺，却未保存定制开关。只补提交副本，不能靠模板名推断。
async function prepareListingTemplate(template, readProduct) {
    const saved = template.model;
    let model = saved;
    const legacy = saved.productSaleExtAttr?.productCustomizationTechnology;
    if (saved.personalizationSwitch === undefined && legacy != null) {
        const id = Number(template.sourceProductId);
        if (!Number.isSafeInteger(id) || id < 1) throw new Error('旧模板缺少原商品 ID，请重新存为模板');
        const reply = await readProduct('https://agentseller.temu.com/visage-agent-seller/product/query', {productId:id, productEditTaskUid:''});
        const source = reply?.result;
        if (!reply?.success || String(source?.productId) !== String(id) || !source?.productWhExtAttr ||
            !Object.hasOwn(source.productWhExtAttr, 'personalizationSwitch')) {
            throw new Error('无法核对原商品定制信息，请检查原商品或重新存为模板');
        }
        const restored = listingCustomization(source);
        const expected = {personalizationSwitch:1, productSaleExtAttrReq:{customizedTechnologyReq:listingCraft(legacy)}};
        if (customizationDifferences(expected, source).length) throw new Error('原商品定制开关或工艺已变化，请核对后重新存为模板');
        model = {...saved, ...restored};
        if (restored.productSaleExtAttrReq) model.productSaleExtAttrReq = {...saved.productSaleExtAttrReq, ...restored.productSaleExtAttrReq};
    }
    return buildListingSubmitModel(model);
}

async function verifyPublishedCustomization(body, spu, readProduct) {
    if (!Number.isSafeInteger(Number(spu)) || Number(spu) < 1) throw new Error('未返回可查询的商品 ID');
    const reply = await readProduct('https://agentseller.temu.com/visage-agent-seller/product/query', {productId:Number(spu), productEditTaskUid:''});
    if (!reply?.success || String(reply.result?.productId) !== String(spu)) throw new Error('未能读回新商品');
    const missing = customizationDifferences(body, reply.result);
    if (missing.length) throw new Error(missing.join('、') + '与模板不一致');
}

function buildTemplateModel(queryResult) {
    if (!queryResult || typeof queryResult !== 'object') throw new Error('编辑页数据为空');
    const model = stripIds(queryResult);
    Object.assign(model, listingProductFields(queryResult), listingCustomization(queryResult));
    for (const key of ['productPropertyList', 'productSpecPropertyVOS', 'productWhExtAttr']) delete model[key];
    const defaultImages = countTemplateImages(queryResult);

    // 类目：categories.catN.catId -> catNId
    const categories = queryResult.categories || {};
    let catId = 0;
    for (let n = 1; n <= 10; n++) {
        const c = categories['cat' + n];
        const id = c && Number(c.catId) > 0 ? Number(c.catId) : 0;
        model['cat' + n + 'Id'] = id;
        if (id > 0) catId = id;
    }
    if (catId < 1) throw new Error('编辑页数据里没有有效类目');

    // SKC/SKU：productSkcList[].productSkuList -> productSkcReqs[].productSkuReqs
    const skcList = queryResult.productSkcList || [];
    if (skcList.length !== 1) throw new Error('模板只支持单个 SKC，当前为 ' + skcList.length + ' 个');
    const skc = skcList[0];
    const skuList = skc.productSkuList || [];
    if (skuList.length < 1) throw new Error('模板里没有 SKU');

    // 记下原商品每个 SKU 的售价（分），只是给面板做默认值，不写进提交体
    const defaultPricesCents = skuList.map(sku => {
        const cents = Number(sku.supplierPrice);
        return Number.isFinite(cents) && cents > 0 ? Math.round(cents) : 0;
    });

    model.productSkcReqs = [{
        extCode: '',
        // 主销售规格在提交体中必须叫 mainProductSkuSpecReqs；查询结果使用 productSkcSpecList。
        mainProductSkuSpecReqs: stripIds(skc.productSkcSpecList || []),
        productSkuReqs: skuList.map(sku => ({
            extCode: '',
            thumbUrl: '',
            supplierPrice: 0,
            productSkuSpecReqs: stripIds(sku.productSkuSpecList || []),
            productSkuWhExtAttrReq: {
                ...listingWarehouse(sku.productSkuWhExtAttr),
                productSkuBarCodeReqs: listingBarcodes(sku.productSkuWhExtAttr)
            },
            productSkuSuggestedPriceReq: listingFields(sku.productSkuSuggestedPrice, ['suggestedPrice','specialSuggestedPrice','suggestedPriceCurrencyType']),
            productSkuUsSuggestedPriceReq: listingFields(sku.productSkuUsSuggestedPrice, ['suggestedPrice','specialSuggestedPrice','suggestedPriceCurrencyType']),
            productSkuAccessoriesReq: sku.productSkuAccessories && {productSkuAccessories: sku.productSkuAccessories.productSkuAccessories?.map(item => listingFields(item, ['vid','num','unitCode']))},
            productSkuMultiPackReq: listingMultiPack(sku.productSkuMultiPack),
            currencyType: sku.currencyType
        }))
    }];

    // 提交体需要的空图片容器
    model.carouselImageUrls = [];
    model.materialImgUrl = '';
    model.goodsLayerDecorationReqs = [];
    model.productName = '';
    model.productDraftId = null;

    return { model, catId, skuCount: skuList.length, defaultPricesCents, defaultImages };
}

// 老模板保留查询字段：只在提交副本里迁移，不改本店已保存的模板。
// 官方 4332.77c85a54.chunk.js 和上游动态 SKU 脚本均提交 productSkuSpecReqs。
function buildListingSubmitModel(savedModel) {
    const model = JSON.parse(JSON.stringify(savedModel));
    if (model.personalizationSwitch === 1) {
        const craft = listingCraft(model.productSaleExtAttrReq?.customizedTechnologyReq);
        model.productSaleExtAttrReq = {...model.productSaleExtAttrReq, customizedTechnologyReq: craft};
    } else if (model.personalizationSwitch === 0) {
        if (model.productSaleExtAttrReq) delete model.productSaleExtAttrReq.customizedTechnologyReq;
    } else if (model.personalizationSwitch != null || model.productSaleExtAttrReq?.customizedTechnologyReq != null ||
               model.productSaleExtAttr?.productCustomizationTechnology != null) {
        throw new Error('缺少有效定制开关，请重新核对模板');
    }
    if (model.productSaleExtAttr) delete model.productSaleExtAttr.productCustomizationTechnology;
    // 官方编辑页把未绑定尺码表的两个字段都提交为数组；历史模板可能存的是 null。
    for (const key of ['sizeTemplateIds', 'showSizeTemplateIds']) {
        if (model[key] == null) model[key] = [];
        else if (!Array.isArray(model[key])) throw new Error('模板尺码表格式异常，请打开原商品重新存为模板');
    }
    const skcs = model && model.productSkcReqs;
    if (!Array.isArray(skcs) || skcs.length !== 1 || !Array.isArray(skcs[0].productSkuReqs) || !skcs[0].productSkuReqs.length)
        throw new Error('模板规格不完整，请重新存一次模板');
    // 兼容旧模板：主规格和 SKU 规格都从查询字段迁移到提交字段。
    const skc = skcs[0];
    const mainSpecs = skc.mainProductSkuSpecReqs !== undefined ? skc.mainProductSkuSpecReqs : skc.productSkcSpecList;
    if (!Array.isArray(mainSpecs) || !mainSpecs.length)
        throw new Error('模板主销售规格为空，请打开原商品重新存一次模板');
    skc.mainProductSkuSpecReqs = mainSpecs;
    delete skc.productSkcSpecList;
    skc.productSkuReqs.forEach((sku, i) => {
        const specs = sku.productSkuSpecReqs !== undefined ? sku.productSkuSpecReqs : sku.productSkuSpecList;
        if (!Array.isArray(specs) || !specs.length)
            throw new Error('模板第 ' + (i + 1) + ' 个规格信息为空，请打开原商品重新存一次模板');
        sku.productSkuSpecReqs = specs;
        delete sku.productSkuSpecList;
    });
    return model;
}

// 旧版采集时丢失了条码。只补缺字段的 SKU；明确保存的空列表也属于模板值。
async function restoreListingBarcodes(model, productId, readProduct) {
    const missing = model.productSkcReqs[0].productSkuReqs.filter(sku => sku.productSkuWhExtAttrReq?.productSkuBarCodeReqs == null);
    if (!missing.length) return;
    const resave = '请打开原商品编辑页重新存为模板';
    if (!productId || !/^\d+$/.test(String(productId))) throw new Error('旧模板没有记录条码和原商品 ID，' + resave);
    const reply = await readProduct('https://agentseller.temu.com/visage-agent-seller/product/query', {productId:Number(productId), productEditTaskUid:''});
    if (!reply?.success) throw new Error('读取原商品条码失败：' + (reply?.errorMsg || '请稍后再试'));
    const groups = reply.result?.productSkcList;
    if (groups?.length !== 1 || !Array.isArray(groups[0]?.productSkuList)) throw new Error('原商品规格数据不完整，' + resave);
    const specKey = specs => {
        if (!Array.isArray(specs) || !specs.length || specs.some(s => s?.specId == null || s.parentSpecId == null)) return null;
        return JSON.stringify(specs.map(s => [String(s.parentSpecId), String(s.specId)]).sort());
    };
    const source = groups[0].productSkuList;
    const all = model.productSkcReqs[0].productSkuReqs;
    for (const sku of missing) {
        const key = specKey(sku.productSkuSpecReqs);
        const matches = source.filter(item => key !== null && specKey(item?.productSkuSpecList) === key);
        if (matches.length !== 1 || all.filter(item => specKey(item.productSkuSpecReqs) === key).length !== 1) {
            throw new Error('旧模板与原商品的 SKU 规格无法一一对应，' + resave);
        }
        sku.productSkuWhExtAttrReq = {...sku.productSkuWhExtAttrReq, productSkuBarCodeReqs:listingBarcodes(matches[0].productSkuWhExtAttr)};
    }
}

// 平台可能补默认值、调整属性或 SKU 顺序；核对发送过的有效值，并保留重复的成分行。
function listingValuesMatch(expected, actual) {
    if (expected == null || expected === '') return true;
    if (Array.isArray(expected)) {
        if (!expected.length) return true;
        if (!Array.isArray(actual)) return false;
        const remaining = actual.slice();
        return expected.every(value => {
            const index = remaining.findIndex(item => listingValuesMatch(value, item));
            if (index < 0) return false;
            remaining.splice(index, 1);
            return true;
        });
    }
    if (typeof expected === 'object') {
        return Object.entries(expected).every(([key, value]) => listingValuesMatch(value, actual?.[key]));
    }
    if (typeof expected === 'number') return actual != null && actual !== '' && Number(actual) === expected;
    return actual != null && String(actual) === String(expected);
}

function listingDraftDifferences(body, draft) {
    const missing = [];
    const check = (label, expected, actual) => {
        if (!listingValuesMatch(expected, actual)) missing.push(label);
    };
    missing.push(...customizationDifferences(body, draft));
    const read = listingProductFields(draft);
    check('商品属性', body.productPropertyReqs, read.productPropertyReqs);
    check('规格属性', body.productSpecPropertyReqs, read.productSpecPropertyReqs);
    check('产地', body.productWhExtAttrReq, read.productWhExtAttrReq);
    check('外包装', body.productOuterPackageReq, read.productOuterPackageReq);
    check('包装图片', body.productOuterPackageImageReqs, read.productOuterPackageImageReqs);
    check('商品名称', body.productName, draft.productName);
    check('英文名称', body.productI18nReqs, draft.productI18nList);
    const expected = body.productSkcReqs[0], actual = draft.productSkcList?.[0];
    // 草稿中的图片必须与发送顺序一致；成分等可换序的列表仍按值匹配。
    const orderedImages = (label, wanted, got) => {
        if (wanted?.length && (!Array.isArray(got) || wanted.length !== got.length || wanted.some((url,i) => url !== got[i]))) missing.push(label);
    };
    orderedImages('轮播图或顺序',body.carouselImageUrls,draft.carouselImageUrls);
    const detailUrls = layers => (layers || []).flatMap(layer => (layer.contentList || []).map(item => item.imgUrl || item.imageUrl).filter(Boolean));
    orderedImages('详情图或顺序',detailUrls(body.goodsLayerDecorationReqs),detailUrls(draft.goodsLayerDecorationVOList || draft.goodsLayerDecorationReqs));
    check('素材图',body.materialImgUrl,draft.materialImgUrl);
    check('货号', expected.extCode, actual?.extCode);
    const rows = (actual?.productSkuList || []).slice();
    if (rows.length !== expected.productSkuReqs.length) missing.push('SKU 数量');
    expected.productSkuReqs.forEach((sku, i) => {
        const prefix = `SKU ${i + 1} `;
        const index = rows.findIndex(row => listingValuesMatch(sku.productSkuSpecReqs, row.productSkuSpecList));
        if (index < 0) { missing.push(prefix + '规格'); return; }
        const [row] = rows.splice(index, 1);
        check(prefix + '主图',sku.thumbUrl,row.thumbUrl);
        check(prefix + '价格', sku.supplierPrice, row.supplierPrice);
        const {productSkuBarCodeReqs, ...warehouse} = sku.productSkuWhExtAttrReq || {};
        const codes = listingBarcodes(row.productSkuWhExtAttr);
        if (Array.isArray(productSkuBarCodeReqs) && (codes.length !== productSkuBarCodeReqs.length || !listingValuesMatch(productSkuBarCodeReqs, codes))) missing.push(prefix + '条码');
        check(prefix + '体积、重量或敏感属性', warehouse, listingWarehouse(row.productSkuWhExtAttr));
        check(prefix + '分类或件数', sku.productSkuMultiPackReq, listingMultiPack(row.productSkuMultiPack));
    });
    return missing;
}


// ===== 表格读取：兼容佳同「附加参数」与原脚本列序 =====
function parseCSVText(text) {
    const rows = []; let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === '"') { if (quoted && text[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted; }
        else if (ch === ',' && !quoted) { row.push(cell); cell = ''; }
        else if (/[\r\n]/.test(ch) && !quoted) { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
        else cell += ch;
    }
    row.push(cell); rows.push(row);
    // 末尾换行会多出一个空行，去掉避免被当成一条商品
    const last = rows[rows.length - 1];
    if (rows.length > 1 && last.length === 1 && last[0] === '') rows.pop();
    return rows;
}

async function readSheetRows(file) {
    if (/\.csv$/i.test(file.name)) return parseCSVText(await file.text());
    let sheets = [];
    try { sheets = await parseExcel(file, { getSheets: true }); } catch (e) { sheets = []; }
    const names = (sheets || []).map(s => s && s.name).filter(Boolean);
    const target = names.includes('附加参数') ? '附加参数' : names[0];
    const rows = await parseExcel(file, target ? { sheet: target } : undefined);
    return (rows || []).map(r => Array.isArray(r) ? r : [r]);
}

// 两种模式由用户显式选择，脚本不做自动识别或兜底：
//   subdir  = 每款一个子文件夹，图片按序号前缀排序（佳同格式）
//   flat    = 所有图片平铺在一个文件夹，文件名「货号-01.jpg」（原脚本格式）
const IMAGE_MODES = {
    subdir: { label: '每款一个子文件夹（图片按 01_/02_ 序号）', needHeader: true },
    flat: { label: '所有图片平铺（文件名 货号-01.jpg）', needHeader: false }
};

// 返回与原下载器一致的 excelContent：每行 [isExist, 货号, 标题, '', 新货号]
async function readExcelContent(file, mallId, mode) {
    if (!IMAGE_MODES[mode]) throw new Error('请先选择图片模式');
    const rows = await readSheetRows(file);
    if (!rows.length) throw new Error('表格为空');
    const cell = v => (v == null ? '' : String(v)).trim();
    const isSubdir = mode === 'subdir';
    const out = [];
    const folderMap = {};
    // 子目录模式有表头行，平铺模式首行即数据
    for (let i = isSubdir ? 1 : 0; i < rows.length; i++) {
        const r = rows[i] || [];
        if (!r.some(v => cell(v))) continue;
        let huohao, title, huohaoNew, folder = '';
        if (isSubdir) {
            folder = cell(r[0]);
            title = cell(r[1]);
            huohaoNew = cell(r[4]) || folder;
            huohao = folder;
        } else {
            huohao = cell(r[0]);
            title = cell(r[1]);
            huohaoNew = cell(r[3]) || huohao;
        }
        if (!huohao) continue;
        folderMap[huohao] = folder;
        out.push([hasProductLog(mallId, huohaoNew), huohao, title, '', huohaoNew]);
    }
    if (!out.length) throw new Error('表格里没有可用的商品行');
    return { success: true, excelContent: out, folderMap, mode };
}

// 严格按所选模式找图，不跨模式兜底
function resolveImageFile(rundata, huohao, folder, seq, mode) {
    if (!IMAGE_MODES[mode]) throw new Error('请先选择图片模式');
    const nn = String(seq).padStart(2, '0');
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let hits;
    if (mode === 'flat') {
        // 只认「货号-NN」平铺文件，忽略目录层级
        const flatRe = new RegExp('^' + esc(huohao) + '-' + nn + '(?!\\d)', 'i');
        hits = rundata.imageFiles.filter(f => flatRe.test(f.name));
    } else {
        // 只认「商品子目录内、文件名以 NN 开头」
        if (!folder) throw new Error('子目录模式下表格 A 列必须是完整商品文件夹名：' + huohao);
        const subRe = new RegExp('^' + nn + '(?!\\d)', 'i');
        hits = rundata.imageFiles.filter(f => {
            const parts = String(f.webkitRelativePath || '').split('/');
            const parent = parts.length >= 2 ? parts[parts.length - 2] : '';
            return parent === folder && subRe.test(f.name);
        });
    }
    const where = mode === 'flat' ? '平铺模式' : '子目录模式';
    if (hits.length === 0) throw new Error('缺图（' + where + '）：' + huohao + ' 第 ' + nn + ' 张');
    if (hits.length > 1) throw new Error('图片有歧义（' + where + '）：' + huohao + ' 第 ' + nn + ' 张匹配到 ' + hits.length + ' 个文件');
    return hits[0];
}

async function computeFileInfo(rundata, huohao, fileInfo, width, height, mode) {
    const folder = (rundata.folderMap || {})[huohao] || '';
    const out = [];
    for (let i = 0; i < fileInfo.length; i++) {
        const item = fileInfo[i];
        const file = resolveImageFile(rundata, huohao, folder, item.seq ?? (i + 1), mode);
        const jpeg = await normalizeToJpeg(file, width, height);
        const bytes = new Uint8Array(await jpeg.arrayBuffer());
        out.push(Object.assign({}, item, { md5: md5(bytes), blob: jpeg, size: bytes.length }));
    }
    return out;
}

// ===== 模板：从已有商品抓取为本店模板 =====
async function captureTemplate(productId, name) {
    const d = await postTemu("https://agentseller.temu.com/visage-agent-seller/product/query", { productId: Number(productId), productEditTaskUid: "" });
    if (!d.success || !d.result) throw new Error(d.errorMsg || '读取商品数据失败');
    const { model, catId, skuCount, defaultPricesCents, defaultImages } = buildTemplateModel(d.result);
    // 模板原商品的图片张数：面板默认就按这个数填，和模板保持一致
    const tplCarousel = Math.min(Math.max(Number(defaultImages && defaultImages.carousel) || 0, 1), 10);
    const tplDetail = Math.max(Number(defaultImages && defaultImages.detail) || 0, tplCarousel, 1);
    const seqOf = n => Array.from({ length: n }, (_, i) => i + 1).join('#');
    // 模板原价（分）换算成面板默认值：先把核价倍数除掉，提交时再乘回去，避免价格翻倍
    let priceMultiple = 1;
    try {
        const cfg = readJSON(lsKey(mallId, "config:阶梯核价设置"), {});
        const v = cfg && cfg.priceMultiple && cfg.priceMultiple[mallId];
        if (v > 0) priceMultiple = v;
    } catch (e) { console.log(e); }
    const defaultPrices = (defaultPricesCents || []).map(c => {
        const yuan = c > 0 ? Math.round(c / priceMultiple) / 100 : 0;
        return yuan > 0 ? yuan.toFixed(2) : '';
    });
    const productModel = {
        modelId: 'm' + Date.now().toString(36),
        templateFormat: 2,
        sourceProductId: String(productId),
        text: name || ('模板-' + productId),
        value: name || ('模板-' + productId),
        title: '',
        inputLBTCount: tplCarousel,
        inputXQTCount: tplDetail,
        inputLBTImages: seqOf(tplCarousel),
        inputXQTImages: seqOf(tplDetail),
        inputMaterialImage: '1',
        // 模板原商品的图片张数，选完文件夹后作为默认值的上限
        tplImageCount: { carousel: tplCarousel, detail: tplDetail },
        inputImageWidth: 1200,
        inputImageHeight: 1200,
        inputSKCIndex: 1,
        inputSKUIndex: Array(skuCount).fill('').join(','),
        inputSKUPrice: defaultPrices.join(','),
        defaultPrices,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        model
    };
    await productModelAdd(mallId, productModel);
    return { productModel, catId };
}


    const LIMIT_COUNT = 2;
    const REPEAT_TIME = 1000 * 60 * 50;//50分钟
    const CLICK_ACTION = "manual";//manual=不自动触发；save=自动存草稿；submit=自动上架
    const NeedCheckTitle = true;

    let mallId = localStorage.getItem('agentseller-mall-info-id');
    if (!mallId) {
        console.log("未识别到店铺，请先登录 TEMU 卖家后台");
        return;
    }
    window.mallId = mallId;
    let mallName = "";

    //页面定时重载一次，防止页面卡顿
    setTimeout(function () {
        if (!rundataArr.some(r => r.isUploading || r.queueBusy)) location.reload();
    }, REPEAT_TIME);

    let userInfoData = await postTemu("https://agentseller.temu.com/api/seller/auth/userInfo", { });
    if(!userInfoData.success){
        console.log(userInfoData.errorMsg)
        return;
    }
    const mallList = userInfoData.result.mallList;
    const currentMall = mallList.find(m => String(m.mallId) === String(mallId));
    mallName = currentMall ? currentMall.mallName : String(mallId);
    // 全托版：managedType / mallMode 的取值含义未验证，不能凭猜测拦截。
    // 改为让用户显式确认本店为全托管；未确认则不执行，避免误用于半托店铺。
    if (localStorage.getItem(lsKey(mallId, "confirmedFullManaged")) !== "1") {
        console.log("本脚本是全托管版。请在面板中确认本店为全托管店铺后再使用。");
    }
    // console.log(mallList)
//      [
//             {
//                 "mallId": 634418227746085,
//                 "mallName": "Idaaal",
//                 "managedType": 0,
//                 "mallMode": 0,
//                 "uniqueId": "eyJ1IjoiSHEyVS9EOTh2S0pwbzVqM2ZkSFd6QT09IiwidiI6MX0="
//             }
//     ]

    let productModelListData;
    let rundataArr = [];
    let intervalId;//定时器句柄

    await loadProductModel();
    // 商品编辑页只显示「存为模板」按钮；商品列表页才开上架面板
    if (String(location.pathname || '').indexOf('/goods/edit') === 0) {
        installTemplateCapture();
    } else {
        createPanel([{ tableid: null, selectedModel: "", excelPath: "", imagePath: "" }]);
    }

    const expHuohao = [
    ]

    let globalSetting = { success: true, data: JSON.stringify(readJSON(lsKey(mallId, "config:全局设置"), {})) };
    globalSetting = JSON.parse(globalSetting.data);
    const sensitiveWordFiltering = globalSetting.sensitiveWordFiltering || [];

    let PriceMultiple = 1.0;

    let lastKeyPressTime = 0;
    //双击ctrl自动触发
    document.addEventListener('keydown', function (event) {
        const currentTime = new Date().getTime();
        const timeDiff = currentTime - lastKeyPressTime;

        // 检查是否是Ctrl键，并且两次按键时间间隔小于阈值
        if ((event.key === 'Control' || event.keyCode === 17) && timeDiff > 150 && timeDiff < 300) {
            console.log("双击Ctrl：" + timeDiff)

            if (rundataArr.length > 0) {
                rundataArr.forEach((rundata) => {
                    if (rundata.container.style.display == "block") {
                        rundata.container.style.display = "none";
                    } else {
                        rundata.container.style.display = "block";
                    }
                })
            } else {
                const span = document.querySelector('span[data-testid="beast-core-ellipsis"]');
                showTip(span.textContent + "(" + mallId + ")-没有上架任务", 10 * 1000, 60, 0)
            }

            lastKeyPressTime = currentTime + 300;//屏蔽过快点击造成双闪
        } else {
            lastKeyPressTime = currentTime;
        }
    });

    //获取商品模板数据
    async function loadProductModel() {
        //console.log("发起请求productModelList")
        productModelListData = await productModelList(mallId);
        //console.log(productModelListData);
        if (!productModelListData.success) {
            rundataArr.forEach((rundata) => {
                rundata.infoDiv.textContent = productModelListData.msg;
            })
            return;
        }
    }
    // await loadProductModel();

    async function finishAutoUploadTask(autoUploadTaskTableid, totalCount, successCount) {
        writeJSON(lsKey(mallId, 'lastRun'), { totalCount, successCount, finishedAt: new Date().toISOString() });
    }

    function createPanel(autoUploadTaskArr) {
        let top = 10;
        autoUploadTaskArr.forEach((autoUploadTask) => {
            let rundata = {};

            rundata.totalCount = 0;
            rundata.successCount = 0;

            // 创建容器
            rundata.container = document.createElement("div");
            rundata.container.id = "workarea";
            rundata.container.style = "z-index:9999;position: absolute;top: " + top + "px;left: 0px;background-color: lightgreen;padding: 5px;display:none;";
            top += 300;

            rundata.pTitle = document.createElement("p");
            rundata.pTitle.textContent = "批量上架商品到店铺-" + mallName + "(" + mallId + ")";
            rundata.pTitle.style = "text-align: center;";
            rundata.container.appendChild(rundata.pTitle);

            rundata.productModel = null;
            rundata.divModel = document.createElement("div");
            rundata.divModel.style = "display:block;";
            rundata.selectedModel = document.createElement('select');
            rundata.selectedModel.id = 'selectedModel';
            rundata.selectedModel.appendChild(new Option('--请选择商品模板--', ''));
            rundata.divModel.appendChild(rundata.selectedModel);
            rundata.aLoadModel = document.createElement("a");
            rundata.aLoadModel.textContent = "刷新模板";
            rundata.aLoadModel.style = "margin: 5px 0 5px 5px;color:red;cursor: pointer;";
            rundata.aLoadModel.onclick = loadProductModel;
            rundata.divModel.appendChild(rundata.aLoadModel);
            rundata.container.appendChild(rundata.divModel);

            rundata.selectedModel.innerHTML = "";
            rundata.selectedModel.appendChild(new Option('--请选择商品模板--', ''));
            productModelListData.productModelList.forEach((item) => {
                rundata.selectedModel.appendChild(new Option(item.text, item.modelId));
            });
            rundata.selectedModel.addEventListener('change', e => {
                if (e.target.value) {
                    rundata.productModel = productModelListData.productModelList.find(o => o.modelId == e.target.value);
                    rundata.inputLBTCount.value = rundata.productModel.inputLBTCount;
                    rundata.inputXQTCount.value = rundata.productModel.inputXQTCount;
                    rundata.inputSKCIndex.value = rundata.productModel.inputSKCIndex;
                    rundata.inputSKUIndex.value = rundata.productModel.inputSKUIndex;
                    rundata.inputSKUPrice.value = rundata.productModel.inputSKUPrice;
                    rundata.aLoadModel.style.display = "none";
                } else {
                    rundata.productModel = null;
                    rundata.inputLBTCount.value = "";
                    rundata.inputXQTCount.value = "";
                    rundata.inputSKCIndex.value = "";
                    rundata.inputSKUIndex.value = "";
                    rundata.inputSKUPrice.value = "";
                    rundata.aLoadModel.style.display = "";
                }
                rundata.infoDiv.textContent = "";
            });

            rundata.divExcelPath = document.createElement("div");
            rundata.divExcelPath.style = "display:block;margin:5px 0;";
            rundata.inputExcelPath = document.createElement("input");
            rundata.inputExcelPath.type = "file";
            rundata.inputExcelPath.accept = ".xlsx,.xls,.csv";
            rundata.inputExcelPath.style = "float:left;";
            rundata.excelLabel = document.createElement("span");
            rundata.excelLabel.textContent = " 未选择表格";
            rundata.excelLabel.style = "margin-left:8px;color:#555;";
            rundata.inputExcelPath.onchange = () => {
                const f = rundata.inputExcelPath.files[0];
                rundata.excelLabel.textContent = f ? " " + f.name : " 未选择表格";
            };
            rundata.divExcelPath.appendChild(rundata.inputExcelPath);
            rundata.divExcelPath.appendChild(rundata.excelLabel);
            rundata.container.appendChild(rundata.divExcelPath);

            rundata.divImagePath = document.createElement("div");
            rundata.divImagePath.style = "display:block;margin:5px 0;";
            rundata.inputImagePath = document.createElement("input");
            rundata.inputImagePath.type = "file";
            rundata.inputImagePath.webkitdirectory = true;
            rundata.inputImagePath.multiple = true;
            rundata.inputImagePath.style = "float:left;";
            rundata.imageLabel = document.createElement("span");
            rundata.imageLabel.textContent = " 未选择图片文件夹";
            rundata.imageLabel.style = "margin-left:8px;color:#555;";
            rundata.inputImagePath.onchange = () => {
                const n = rundata.inputImagePath.files.length;
                rundata.imageLabel.textContent = n ? " 已选 " + n + " 个文件" : " 未选择图片文件夹";
            };
            rundata.divImagePath.appendChild(rundata.inputImagePath);
            rundata.divImagePath.appendChild(rundata.imageLabel);
            rundata.container.appendChild(rundata.divImagePath);

            // 图片模式：必须显式选择，脚本不自动识别
            rundata.divMode = document.createElement("div");
            rundata.divMode.style = "display:block;margin:5px 0;clear:both;";
            rundata.modeLabel = document.createElement("span");
            rundata.modeLabel.textContent = "图片模式：";
            rundata.modeLabel.style = "color:#c00;font-weight:bold;";
            rundata.divMode.appendChild(rundata.modeLabel);
            rundata.selectMode = document.createElement("select");
            rundata.selectMode.id = "selectImageMode";
            rundata.selectMode.appendChild(new Option("--请选择图片模式--", ""));
            rundata.selectMode.appendChild(new Option(IMAGE_MODES.subdir.label, "subdir"));
            rundata.selectMode.appendChild(new Option(IMAGE_MODES.flat.label, "flat"));
            rundata.selectMode.value = localStorage.getItem(lsKey(mallId, "imageMode")) || "";
            rundata.selectMode.onchange = () => {
                localStorage.setItem(lsKey(mallId, "imageMode"), rundata.selectMode.value);
                rundata.infoDiv.textContent = "";
            };
            rundata.divMode.appendChild(rundata.selectMode);
            rundata.container.appendChild(rundata.divMode);

            // 全托确认：managedType/mallMode 含义未验证，不做自动拦截，改由用户确认
            rundata.divManaged = document.createElement("div");
            rundata.divManaged.style = "display:block;margin:5px 0;clear:both;";
            rundata.chkManaged = document.createElement("input");
            rundata.chkManaged.type = "checkbox";
            rundata.chkManaged.id = "chkFullManaged";
            rundata.chkManaged.checked = localStorage.getItem(lsKey(mallId, "confirmedFullManaged")) === "1";
            rundata.chkManaged.onchange = () => {
                localStorage.setItem(lsKey(mallId, "confirmedFullManaged"), rundata.chkManaged.checked ? "1" : "0");
                rundata.infoDiv.textContent = "";
            };
            rundata.divManaged.appendChild(rundata.chkManaged);
            rundata.managedLabel = document.createElement("span");
            rundata.managedLabel.textContent = " 我确认本店是全托管店铺（半托管请勿使用本脚本）";
            rundata.managedLabel.style = "color:#c00;";
            rundata.divManaged.appendChild(rundata.managedLabel);
            rundata.container.appendChild(rundata.divManaged);

            rundata.divLBT = document.createElement("div");
            rundata.inputLBTCount = document.createElement("input");
            rundata.inputLBTCount.id = "inputLBTCount";
            rundata.inputLBTCount.placeholder = "轮播图片数量";
            rundata.inputLBTCount.style = "display:inline;margin: 5px 0 5px 0;float: left;";
            rundata.divLBT.appendChild(rundata.inputLBTCount);
            rundata.container.appendChild(rundata.divLBT);

            rundata.divXQT = document.createElement("div");
            rundata.inputXQTCount = document.createElement("input");
            rundata.inputXQTCount.id = "inputXQTCount";
            rundata.inputXQTCount.placeholder = "详情图片数量";
            rundata.inputXQTCount.style = "display:inline;margin: 5px 0 5px 5px;float: left;";
            rundata.divXQT.appendChild(rundata.inputXQTCount);
            rundata.container.appendChild(rundata.divXQT);

            rundata.divSKCIndex = document.createElement("div");
            rundata.inputSKCIndex = document.createElement("input");
            rundata.inputSKCIndex.id = "inputSKCIndex";
            rundata.inputSKCIndex.placeholder = "SKC主图索引";
            rundata.inputSKCIndex.style = "display:inline;margin: 5px 0 5px 5px;float: left;";
            rundata.divSKCIndex.appendChild(rundata.inputSKCIndex);
            rundata.container.appendChild(rundata.divSKCIndex);

            rundata.divSKUIndex = document.createElement("div");
            rundata.inputSKUIndex = document.createElement("input");
            rundata.inputSKUIndex.id = "inputSKUIndex";
            rundata.inputSKUIndex.placeholder = "SKU主图索引(用逗号分隔)";
            rundata.inputSKUIndex.style = "margin: 5px 0 5px 0;float: left;width: 800px;";
            rundata.divSKUIndex.appendChild(rundata.inputSKUIndex);
            rundata.container.appendChild(rundata.divSKUIndex);

            rundata.divSKUPrice = document.createElement("div");
            rundata.inputSKUPrice = document.createElement("input");
            rundata.inputSKUPrice.id = "inputSKUPrice";
            rundata.inputSKUPrice.placeholder = "SKU价格(单位:元，用逗号分隔)";
            rundata.inputSKUPrice.style = "margin: 5px 0 5px 0;float: left;width: 800px;";
            rundata.divSKUPrice.appendChild(rundata.inputSKUPrice);
            rundata.container.appendChild(rundata.divSKUPrice);

            rundata.bottomDiv = document.createElement("div");
            rundata.infoDiv = document.createElement("div");
            //infoDiv.textContent = "信息提示";
            rundata.infoDiv.style = "display:inline;float: left;color: red;";
            rundata.bottomDiv.appendChild(rundata.infoDiv);
            rundata.buttonSubmit = document.createElement("button");
            rundata.buttonSubmit.textContent = "上架";
            rundata.buttonSubmit.style = "float: right;width: 80px;height: 30px;background-color: #fb7701;color: white;border: none;border-radius: 6px;";
            rundata.buttonSave = document.createElement("button");
            rundata.buttonSave.textContent = "保存草稿";
            rundata.buttonSave.style = "float: right;width: 80px;height: 30px;background-color: #fb7701;color: white;border: none;border-radius: 6px;margin-left:5px";
            rundata.bottomDiv.appendChild(rundata.buttonSave);
            rundata.bottomDiv.appendChild(rundata.buttonSubmit);

            rundata.container.appendChild(rundata.bottomDiv);

            document.body.appendChild(rundata.container);
            rundataArr.push(rundata);

            rundata.container.style.display = "block";
            rundata.autoUploadTaskTableid = autoUploadTask.tableid;
            rundata.selectedModel.value = autoUploadTask.selectedModel;
            // 原任务下发的磁盘路径不再使用，改为浏览器选择文件

            rundata.isUploading = false;

            rundata.selectedModel.dispatchEvent(new Event('change', { bubbles: true })); // 手动触发选择上架模板

            installWizard(rundata);   // 向导界面接管按钮与统计

            // manual = 不自动触发（原逻辑在 manual 时会落到 else 自动点保存草稿，已修正）
            if (CLICK_ACTION == "submit") mainFun(rundata, "上架");
            else if (CLICK_ACTION == "save") mainFun(rundata, "存草稿");
        })
    }

    // ===== 主流程（续传版）=====
    // opts.onlyRetry = true 时只处理「失败 + 未完成」的款。
    // 每款独立记账：图片回执、草稿号、写前意图、失败原因，任何一步中断都能续跑。
    // 最多六张在途；分配序号是同步的。任何失败都先等在途任务退出，不提交半套图片。
    async function collectListingImages(sequences, upload, record, stopped) {
        let next = 0, failure, writes = Promise.resolve();
        const receipts = new Map();
        async function worker() {
            while (!failure && !stopped() && next < sequences.length) {
                const seq = sequences[next++];
                try {
                    const receipt = await upload(seq);
                    if (receipt?.seq !== seq || !receipt.md5 || !/^https?:\/\//i.test(receipt.url || '') || !new URL(receipt.url).hostname)
                        throw new Error('图片回执无效');
                    receipts.set(seq, receipt);
                    // 串行写账本，以免较早的异步写覆盖已收到的另一张图。
                    const snapshot = [...receipts.values()].sort((a,b) => a.seq-b.seq);
                    writes = writes.then(() => record(snapshot));
                    await writes;
                } catch (e) { if (!failure) failure = new Error('第 ' + seq + ' 张图：' + (e.message || e)); }
            }
        }
        await Promise.all(Array.from({length: Math.min(6, sequences.length)}, worker));
        if (stopped()) return null;
        if (failure) throw failure;
        if (!sequences.length || receipts.size !== sequences.length) throw new Error('图片回执不完整');
        return receipts;
    }

    // 检查最终请求体中的图片角色、数量和顺序，而非仅检查上传函数是否成功。
    function verifyListingImages(body, receipts, rules, template) {
        const valid = (url, label, publicImage=true) => {
            let u; try { u=new URL(url); } catch (_) { /* 统一提示 */ }
            if (typeof url !== 'string' || !u || u.protocol !== 'https:' || !u.hostname || u.username || u.password || (publicImage && /\/product-material-private-tag\//i.test(u.pathname)))
                throw new Error('图片核验失败：'+label+' 没有可用的 HTTPS 图片地址');
        };
        const check = (label, seqs, urls) => {
            if (!seqs.length || !Array.isArray(urls) || seqs.length !== urls.length) throw new Error('图片核验失败：'+label+' 数量不对');
            seqs.forEach((seq,i) => {
                const n=Number(seq), hit=receipts.get(n), pos=label+' 第 '+(i+1)+' 项（文件序号 '+n+'）';
                if (hit?.seq!==n || !hit.md5 || hit.url!==urls[i]) throw new Error('图片核验失败：'+pos+' 与本款上传回执不一致');
                valid(urls[i],pos);
            });
        };
        const skc=body.productSkcReqs?.[0];
        check('轮播图',rules.carousel,body.carouselImageUrls);
        check('SKC 预览图',rules.carousel,skc?.previewImgUrls);
        check('详情图',rules.detail,body.goodsLayerDecorationReqs?.map(layer=>layer?.contentList?.length===1 ? layer.contentList[0].imgUrl : null));
        check('素材图',[rules.material],[body.materialImgUrl]);
        check('SKU 主图',rules.sku,skc?.productSkuReqs?.map(sku=>sku.thumbUrl));
        const packs=body.productOuterPackageImageReqs || [], original=template.productOuterPackageImageReqs || [];
        if (!Array.isArray(packs) || packs.length!==original.length) throw new Error('图片核验失败：外包装图数量与模板不同');
        packs.forEach((item,i)=>{
            if(item?.imageUrl!==original[i]?.imageUrl) throw new Error('图片核验失败：外包装图与模板不同');
            valid(item?.imageUrl,'外包装图 '+(i+1),false);
        });
    }

    // 两个工作位各自持有一款；平台写操作共用一条串行队列。
    async function runListingProducts(items, stopped, handle) {
        let cursor=0, fatal=null, tail=Promise.resolve();
        const halted=()=>!!fatal || stopped();
        const submit=task=>{
            const next=tail.then(()=>halted()?undefined:task());
            tail=next.catch(()=>{});
            return next;
        };
        async function worker(){
            while (!halted() && cursor<items.length) {
                const index=cursor++;
                try { await handle(items[index],index,submit,halted); }
                catch(e){fatal=fatal || e;}
            }
        }
        await Promise.all([worker(),worker()]);
        if(fatal) throw fatal;
    }

    function listingCodeExists(reply) {
        if (reply?.success !== true) throw new Error(reply?.errorMsg || '平台没有返回查询结果');
        const {total, pageItems} = reply.result || {};
        const count = typeof total === 'string' && /^\d+$/.test(total) ? Number(total) : total;
        if (!Number.isSafeInteger(count) || count < 0 || !Array.isArray(pageItems) ||
            pageItems.length !== Math.min(count, 20) || pageItems.some(item => !item || typeof item !== 'object' || Array.isArray(item))) {
            throw new Error('平台返回的商品列表不完整，请稍后重查');
        }
        if (pageItems.some(item => item.removeStatus !== 1 && item.removeStatus !== '1')) return true;
        if (count > pageItems.length) throw new Error('匹配记录超过一页，请到商品列表核对货号');
        return false;
    }

    async function mainFun(rundata, actionName, opts) {
        opts = opts || {};
        const action = actionName === "上架" ? "submit" : "save";
        const ui = rundata.ui || {};
        let uploadLog = null, uploadRunRows = null, uploadNote = '', uploadLogFinished = false;
        const say = (t) => { if (t) uploadNote = t; if (ui.setStage) ui.setStage(t); else if (rundata.infoDiv) rundata.infoDiv.textContent = t; };
        const fail = (t) => { uploadNote = t || ''; if (rundata.infoDiv) rundata.infoDiv.textContent = t; if (ui.setStage) ui.setStage(t); };

        if (rundata.isUploading) return;
        if (action === 'submit' && opts.statement !== listingComplianceStatement) {
            fail('请从批量上架面板确认正式上架');
            return;
        }
        if (rundata.validateListingSettings && rundata.validateListingSettings().length) return;
        rundata.isUploading = true;
        rundata.stopRequested = false;
        if (ui.setRunning) ui.setRunning(true);

        const persistUploadLog = () => {
            if (!uploadLog) return;
            ui.setCurrentBatch?.(uploadLog);
            try { ui.setUploadHistory?.(saveListingUploadLog(mallId, uploadLog)); }
            catch (error) { ui.setUploadHistory?.(loadListingUploadLog(mallId), '本次上传记录未保存：' + error.message); }
        };
        const selectedSheet = rundata.inputExcelPath?.files?.[0];
        const selectedImage = rundata.inputImagePath?.files?.[0];
        if (selectedSheet && selectedImage) {
            const path = String(selectedImage.webkitRelativePath || '').split('/');
            uploadLog = {id:Date.now().toString(36) + '-' + Math.random().toString(36).slice(2), action,
                startedAt:Date.now(), excelName:selectedSheet.name, folderName:path.length > 1 ? path[0] : '', result:'运行中'};
            persistUploadLog();
        }
        const finish = async () => {
            if (uploadLog && !uploadLogFinished) {
                uploadLogFinished = true;
                const values = uploadRunRows ? [...uploadRunRows.values()] : [];
                const count = status => values.filter(row => row.status === status).length;
                const unfinished = values.filter(row => !['成功','失败','跳过','待核对'].includes(row.status)).length;
                uploadLog = {...uploadLog, finishedAt:Date.now(), note:uploadNote,
                    result:values.length ? '成功 ' + count('成功') + ' 款；失败 ' + count('失败') + ' 款；跳过 ' + count('跳过') + ' 款；待核对 ' + count('待核对') + ' 款；未完成 ' + unfinished + ' 款' : '未开始处理商品'};
                persistUploadLog();
            }
            rundata.isUploading = false;
            if (ui.setRunning) ui.setRunning(false);
        };

        try {
            if (!navigator.locks?.request) { fail('当前浏览器不支持店铺运行锁，请用 Chrome 打开'); return; }
            return await navigator.locks.request('temu-listing-run:' + mallId, {ifAvailable:true}, async lock => {
            if (!lock) { fail('本店另一个标签页正在运行，本次没有开始'); return; }
            // ---------- 价格倍数 ----------
            try {
                const priceCfg = readJSON(lsKey(mallId, "config:阶梯核价设置"), {});
                PriceMultiple = priceCfg?.priceMultiple?.[mallId] || 1;
            } catch (e) { console.log(e); }

            const finalSubmitURL = action === "submit"
                ? "https://agentseller.temu.com/visage-agent-seller/product/add"
                : "https://agentseller.temu.com/visage-agent-seller/product/draft/save";

            // ---------- 前置校验：一次讲清缺什么 ----------
            const miss = [];
            if (!rundata.inputExcelPath.files || !rundata.inputExcelPath.files[0]) miss.push("表格文件");
            if (!rundata.inputImagePath.files || rundata.inputImagePath.files.length < 1) miss.push("图片文件夹");
            if (!IMAGE_MODES[rundata.selectMode.value]) miss.push("图片模式");
            if (!rundata.chkManaged.checked) miss.push("全托管确认");
            if (!listingSkus(rundata.productModel).length) miss.push("有效商品模板");
            if (miss.length) { fail("还差这些没填：" + miss.join("、")); return await finish(); }
            // 图片放置规则：轮播 / 详情 / 素材图各自用第几张（# 分隔）
            const seqList = (v) => {
                const out = [];
                String(v == null ? '' : v).replace(/[#，,、;；\s]+/g, ' ').trim().split(' ').forEach(x => {
                    const n = Number(x);
                    if (Number.isInteger(n) && n > 0 && out.indexOf(n) < 0) out.push(n);
                });
                return out;
            };
            const carouselSeq = seqList(rundata.inputCarouselSeq && rundata.inputCarouselSeq.value);
            const detailSeq = seqList(rundata.inputDetailSeq && rundata.inputDetailSeq.value);
            const materialSeq = seqList(rundata.inputMaterialSeq && rundata.inputMaterialSeq.value);
            const settingsErrors = listingSettingsErrors(rundata.productModel, listingSettingsFromModel(Object.assign({}, rundata.productModel, {
                inputLBTImages: (rundata.inputCarouselSeq || {}).value, inputXQTImages: (rundata.inputDetailSeq || {}).value,
                inputMaterialImage: (rundata.inputMaterialSeq || {}).value,
                inputSKUIndex: rundata.inputSKUIndex.value, inputSKUPrice: rundata.inputSKUPrice.value
            })));
            if (settingsErrors.length) { fail(settingsErrors.join("\n")); return await finish(); }
            if (rundata.productModel.templateFormat !== 2) {
                fail('这个旧模板没有记录外包装图等原始数据。请打开原商品编辑页，点「存为模板」，再选择新模板。');
                return await finish();
            }
            // 在上传前验证模板。
            let submitTemplate;
            try {
                submitTemplate = await prepareListingTemplate(rundata.productModel, postTemu);
                ui.setCustomization?.(submitTemplate);
            }
            catch (e) { fail(e.message); return await finish(); }

            if (rundata.stopRequested || (opts.checkStore && !opts.checkStore())) {
                fail('任务已停止或店铺已切换，本批未提交'); return await finish();
            }
            let inputSKUImageIndexValue = rundata.inputSKUIndex.value.replaceAll("，", ",");
            const skuImageIndexArr = inputSKUImageIndexValue.split(",");
            let inputSKUPriceValue = rundata.inputSKUPrice.value.replaceAll("，", ",");
            const skuPriceArr = inputSKUPriceValue.split(",");

            if (skuPriceArr.length != skuImageIndexArr.length) { fail("SKU 价格个数和 SKU 主图序号个数对不上"); return await finish(); }
            if (skuPriceArr.length != rundata.productModel.model.productSkcReqs[0].productSkuReqs.length) {
                fail("SKU 价格个数和模板里的 SKU 个数对不上（模板 " + rundata.productModel.model.productSkcReqs[0].productSkuReqs.length + " 个，填了 " + skuPriceArr.length + " 个）");
                return await finish();
            }
            if (skuImageIndexArr.some(x => !/^\d+$/.test(x) || !Number.isSafeInteger(Number(x)) || Number(x) < 1)) { fail("SKU 主图序号必须为正整数"); return await finish(); }

            const catId = getCatIdFromModel(rundata.productModel.model);
            if (catId < 1) { fail("模板里的分类信息不完整，重新存一次模板"); return await finish(); }

            let listingSizeOverride;
            // 只有真的新建过尺码表才替换；原商品已有的模板 ID 保持原值。
            if (rundata.productModel.model.sizeTemplateIds && rundata.productModel.model.sizeTemplateIds.length > 0) {
                let getConfigData = readJSON(lsKey(mallId, "config:尺码设置"), {});
                let sizespec = getConfigData["sizespec" + rundata.productModel.modelId];
                if (!sizespec && rundata.productModel.sizespec) {
                    const q = rundata.productModel.sizespec.result;
                    const groups = q.sizeSpecDataVO.contentVO.meta.groups;
                    const elements = q.sizeSpecDataVO.contentVO.meta.elements;
                    const createSizeSpecBody = {
                        name: "",
                        content: {
                            meta: { elements: [], groups: [] },
                            records: q.sizeSpecDataVO.contentVO.records,
                            generalSizeType: q.sizeSpecDataVO.contentVO.generalSizeType,
                            localSizeSource: q.sizeSpecDataVO.contentVO.localSizeSource
                        },
                        catId: catId, groupId: groups.id, reusable: false, productCreateTime: null
                    };
                    elements.forEach(e => createSizeSpecBody.content.meta.elements.push({ id: e.id, name: e.name, unit: e.unit }));
                    groups.forEach(g => createSizeSpecBody.content.meta.groups.push({ id: g.id, name: g.name }));
                    const d = await postTemu("https://agentseller.temu.com/anniston-agent-seller/sizespec/createSizeSpec", createSizeSpecBody);
                    if (!d.success) { fail("尺码模板创建失败：" + d.errorMsg); return await finish(); }
                    sizespec = d.result.businessId;
                    getConfigData["sizespec" + rundata.productModel.modelId] = sizespec;
                    await saveConfig(mallId, "尺码设置", getConfigData);
                }
                if (sizespec) listingSizeOverride = sizespec;
            }

            let inputImageWidthValue = Number(rundata.productModel.inputImageWidth) || 1200;
            let inputImageHeightValue = Number(rundata.productModel.inputImageHeight) || 1200;

            // ---------- 读表格 ----------
            say("正在读表格……");
            const imageMode = rundata.selectMode.value;
            let getExcelContenData;
            try {
                getExcelContenData = await readExcelContent(rundata.inputExcelPath.files[0], mallId, imageMode);
            } catch (e) {
                fail("表格读不了：" + e.message);
                return await finish();
            }
            rundata.imageFiles = Array.from(rundata.inputImagePath.files);
            rundata.imageMode = imageMode;
            // 子目录模式：货号 → 子文件夹名，computeFileInfo 靠它定位图片目录
            rundata.folderMap = getExcelContenData.folderMap || {};

            // ---------- 打开账本，登记本批 ----------
            const excelFile = rundata.inputExcelPath.files[0];
            const folderName = (() => {
                const f = rundata.imageFiles[0];
                if (!f || !f.webkitRelativePath) return '';
                const p = String(f.webkitRelativePath).split('/');
                return p.length >= 2 ? p[0] : '';
            })();
            const batchKey = batchKeyOf(excelFile, folderName);

            let db;
            try {
                db = await openLedger();
            } catch (e) {
                fail("读不到上次的上传记录，请检查浏览器是否允许保存数据：" + e.message);
                return await finish();
            }
            await ensureBatch(db, mallId, batchKey, {
                excelName: excelFile.name, folderName, mode: imageMode, action
            });
            const items = getExcelContenData.excelContent.map(r => ({
                huohao: r[1], huohaoNew: r[4] || r[1], title: r[2],
                folder: (getExcelContenData.folderMap || {})[r[1]] || ''
            }));
            if (new Set(items.map(i => String(i.huohaoNew).trim())).size !== items.length || new Set(items.map(i => String(i.huohao).trim())).size !== items.length) {
                fail('表格有重复的货号或商品行，本批未开始'); return await finish();
            }
            let rows = await registerRows(db, mallId, batchKey, items);

            const refresh = async () => {
                rows = await loadRows(db, mallId, batchKey);
                const s = summarize(rows);
                if (ui.setStats) ui.setStats(s, rows);
                return s;
            };
            await refresh();

            const totalCount = rows.length;
            rundata.totalCount = totalCount;

            // 本次要处理哪些款
            const todo = opts.onlyRetry
                ? retryableRows(rows, action)
                : rows.filter(r => decideRun(r, action).run);


            // 仅用于本次展示，不把历史完成改写成 skipped，也不改变续跑判定。
            const queued = new Set(todo.map(r => r.huohao));
            const runRows = new Map();
            uploadRunRows = runRows;
            const record = (r,status,reason,at=Date.now()) => runRows.set(r.huohao,{action,status,reason,at});
            for (const r of rows) {
                if (queued.has(r.huohao)) record(r,'未处理','尚未开始',null);
                else if (recoverState(r).state===ROW_STATE.uncertain) record(r,'待核对','上次没确认成功，请按货号查看草稿箱或商品列表');
                else record(r,'跳过',r.state===ROW_STATE.done?(action==='save'?'重复，已经存过草稿':'重复，已经提交上架'):(r.reason || '上次已跳过'));
            }
            ui.setRunRows?.(runRows);
            const history = summarize(rows.filter(r => !queued.has(r.huohao)));
            let savedNow = 0, duplicate = history.done, excluded = 0, otherSkipped = 0;
            for (const r of rows) if (!queued.has(r.huohao) && r.state===ROW_STATE.skipped) {
                if (r.reason?.includes('店内已经有这个货号')) duplicate++;
                else if (r.reason?.includes('排除名单')) excluded++;
                else otherSkipped++;
            }
            const reportRun = () => {
                const parts = [];
                if (savedNow) parts.push(action==='save'?'已存 '+savedNow+' 款草稿':savedNow+' 款已提交上架');
                if (submitTemplate.personalizationSwitch === 1) parts.push('定制商品 · ' + (submitTemplate.productSaleExtAttrReq.customizedTechnologyReq.technologyType === 2 ? '组合工艺' : '单一工艺'));
                if (duplicate) parts.push(duplicate+' 款重复，已跳过');
                if (excluded) parts.push(excluded+' 款在排除名单里，已跳过');
                if (otherSkipped) parts.push(otherSkipped+' 款上次已跳过');
                if (history.uncertain) parts.push(history.uncertain+' 款需要核对，请按货号查看草稿箱或商品列表');
                ui.setRunResult?.(parts.join('；'));
            };
            reportRun();
            if (!todo.length) {
                say('');
                await finish();
                return !history.uncertain && !rundata.stopRequested;
            }

            try { await restoreListingBarcodes(submitTemplate, rundata.productModel.sourceProductId, postTemu); }
            catch (error) { fail('本批尚未提交。' + error.message); return await finish(); }

            let hitDailyLimit=false, hitRateLimit=false;
            const detectRate=value=>{ if (/HTTP 429|^429$|请求过于频繁|请求频繁|too many requests/i.test(String(value || ''))) hitRateLimit=true; };
            const platform=async (...args)=>{
                try { const reply=await postTemu(...args); detectRate(reply?.errorCode); detectRate(reply?.errorMsg); return reply; }
                catch(e){detectRate(e.message);throw e;}
            };
            let needsCheck=history.uncertain>0;
            const stopped=()=>rundata.stopRequested || hitDailyLimit || hitRateLimit || needsCheck || (opts.checkStore && !opts.checkStore());
            // 只有只读查重允许自动重试一次，两个工作位共用冷却时间，绝不重放写请求。
            let cooldown=null;
            async function checkedCode(code,halted) {
                if(cooldown) await cooldown;
                if(halted()) return;
                try { return await queryListingCode(code); }
                catch(error) {
                    if(error.message!=='HTTP 429' || !opts.onCooldown || halted()) throw error;
                    if(!cooldown) {
                        opts.onCooldown(true); say('查货号限流，60 秒后自动重查一次，可点停止');
                        cooldown=(async()=>{
                            const until=Date.now()+60000;
                            while(!stopped() && Date.now()<until) await new Promise(resolve=>setTimeout(resolve,500));
                        })().finally(()=>{cooldown=null;opts.onCooldown(false);});
                    }
                    await cooldown;
                    if(!halted()) return queryListingCode(code);
                }
            }
            await runListingProducts(todo,stopped,async (item,index,submit,halted)=>{
                let row=item;
                record(item,'处理中','正在处理',null);
                const terminal = async (r) => {
                    if(r.state===ROW_STATE.uncertain) needsCheck=true;
                    await putRow(db,r);
                    record(r,({done:'成功',failed:'失败',uncertain:'待核对',skipped:'跳过'})[r.state] || '未完成',r.reason || '');
                };
                row = {...row, attemptAction:action};
                if (!row.draftSavedAt && item.state===ROW_STATE.done && item.action==='save' && item.reason==='草稿已保存') row.draftSavedAt=item.updatedAt;
                if (!row.publishedAt && item.state===ROW_STATE.done && item.action==='submit' && item.reason==='上架成功') row.publishedAt=item.updatedAt;

                const huohao = row.huohao;
                const huohaoNew = row.huohaoNew || huohao;
                // 开始传图后状态会改成 images，先保留可复用的草稿号。
                const previousDraftId = reusableDraftId(row) || (row.state === ROW_STATE.done && row.action === 'save' ? row.draftId : '');

                const step=(key,info)=>ui.setProductStep?.(huohaoNew,index+1,todo.length,key,info);
                step('check');
                try {
                // ---------- 排除货号 ----------
                if (expHuohao.indexOf(huohao) > -1 || expHuohao.indexOf(huohaoNew) > -1) {
                    row = Object.assign({}, row, { state: ROW_STATE.skipped, reason: "在排除名单里", updatedAt: Date.now() });
                    await terminal(row); excluded++; reportRun(); await refresh(); return;
                }

                // ---------- 标题 ----------
                let productName = row.title || "";
                if (productName.length < 60 && rundata.productModel.title && rundata.productModel.title.length > 0) {
                    productName = rundata.productModel.title.replace("${name}", productName);
                }
                if (productName.length < 60) {
                    row = buildFailed(row, "标题太短（" + productName.length + " 字，至少 60 字），在表格里把标题写长一点");
                    await terminal(row); await refresh(); return;
                }
                if (NeedCheckTitle && sensitiveWordFiltering && sensitiveWordFiltering.length > 0) {
                    const t = productName.replace(/\r? |\r/g, '').toLowerCase();
                    const hit = sensitiveWordFiltering.find(w => t.includes(w));
                    if (hit) {
                        row = buildFailed(row, "标题里有敏感词「" + hit + "」，改一下表格里的标题");
                        await terminal(row); await refresh(); return;
                    }
                }

                try {
                    // ---------- 平台查重：店内已有这个货号 ----------
                    step('check');
                    let duplicateCode;
                    try {
                        const reply = await checkedCode(huohaoNew,halted);
                        if(halted()) return;
                        detectRate(reply?.errorCode);
                        detectRate(reply?.errorMsg);
                        duplicateCode = listingCodeExists(reply);
                    } catch (error) {
                        detectRate(error.message);
                        row = buildFailed(row, '查货号失败，本次没有提交。' + friendlyReason(error.message));
                        await terminal(row); await refresh(); return;
                    }
                    if (duplicateCode) {
                        row = Object.assign({}, row, {
                            state: ROW_STATE.skipped, action,
                            reason: "店内已经有这个货号了，没重复发", updatedAt: Date.now()
                        });
                        await terminal(row); duplicate++; reportRun(); await refresh(); return;
                    }

                    // ---------- 图片 ----------
                    row = Object.assign({}, row, { state: ROW_STATE.images, updatedAt: Date.now() });
                    await putRow(db, row);

                    const sequences = [...new Set([...carouselSeq, ...detailSeq, materialSeq[0], ...skuImageIndexArr.map(Number)])].sort((a,b) => a-b);
                    let images;
                    try {
                        step('images', {seq:0, total:sequences.length});
                        images = await collectListingImages(sequences, async seq => {
                            const materialName = huohao + '-' + String(seq).padStart(2,'0');
                            const [fi] = await computeFileInfo(rundata, huohao, [{seq,materialName,filename:materialName+'.jpg'}], inputImageWidthValue,inputImageHeightValue,imageMode);
                            const created = await platform('https://agentseller.temu.com/phoenix-mms/material/create', {
                                folderId:0,createDetailList:[{materialType:1,materialMd5:fi.md5,materialName}]
                            });
                            const detail = created?.result?.responseDetailList?.[0];
                            if (!created?.success || !detail) throw new Error(created?.errorMsg || '图片校验失败');
                            let url = detail.imgUrl;
                            if (!detail.alreadyExists) {
                                const sig = await platform('https://agentseller.temu.com/general_auth/get_signature?sdk_version=js-0.0.40&tag_name=product-material-tag&scene_id=agent-seller', {bucket_tag:'product-material-tag'});
                                if (!sig?.signature) throw new Error(sig?.errorMsg || '获取上传许可失败');
                                fi.signature=sig.signature; fi.materialid=detail.id;
                                try {url=await storeImage(mallId,fi);} catch(e){detectRate(e.message);throw e;}
                            }
                            return {seq,md5:fi.md5,url};
                        }, async receipts => {
                            row = {...row,images:receipts,updatedAt:Date.now()};
                            await putRow(db,row);
                            step('images',{seq:receipts.length,total:sequences.length});
                        }, halted);
                    } catch (e) {
                        detectRate(e.message);
                        row=buildFailed(row,friendlyReason(e.message)); await terminal(row); await refresh();
                        return;
                    }
                    if (!images || halted()) { say('已停止，未提交当前商品'); return; }

                    // ---------- 组装提交体（与原脚本一致）----------
                    // 每款独立复制，避免运行时的标题/图片/货号污染保存的模板。
                    const body = JSON.parse(JSON.stringify(submitTemplate));
                    if (action === 'submit') body.productComplianceStatementReq = {...listingComplianceStatement};
                    else delete body.productComplianceStatementReq;
                    if (listingSizeOverride) {
                        body.sizeTemplateIds[0] = listingSizeOverride;
                        body.showSizeTemplateIds = [listingSizeOverride, ...(body.showSizeTemplateIds || []).slice(1)];
                    }
                    body.productName = productName;
                    // 表格只有一个标题字段。英文标题使用本款内容，中文标题不冒充译文。
                    if (/[A-Za-z]/.test(productName) && !/\p{Script=Han}/u.test(productName)) {
                        body.productI18nReqs = [{language: 'en', productName}];
                    }
                    // 显式按文件序号取回执，网络返回顺序不影响位置。
                    const urlOfSeq = n => { const hit=images.get(Number(n)); if (!hit?.url) throw new Error('缺少第 '+n+' 张图片'); return hit.url; };
                    body.carouselImageUrls = carouselSeq.map(urlOfSeq).filter(Boolean);
                    body.productSkcReqs[0].previewImgUrls = body.carouselImageUrls;
                    body.materialImgUrl = urlOfSeq(materialSeq[0] || 1);
                    body.goodsLayerDecorationReqs = detailSeq.map((n, idx) => ({
                        floorId: null, lang: "zh", key: "DecImage", type: "image",
                        priority: idx,
                        contentList: [{ imgUrl: urlOfSeq(n), height: inputImageHeightValue, width: inputImageWidthValue }]
                    }));
                    body.productSkcReqs[0].extCode = huohaoNew;
                    for (let i3 = 0; i3 < body.productSkcReqs[0].productSkuReqs.length; i3++) {
                        body.productSkcReqs[0].productSkuReqs[i3].thumbUrl = urlOfSeq(skuImageIndexArr[i3]);
                        body.productSkcReqs[0].productSkuReqs[i3].extCode = huohaoNew;
                        body.productSkcReqs[0].productSkuReqs[i3].supplierPrice = Math.round(Number(skuPriceArr[i3]) * 100 * PriceMultiple);
                    }

                    if (halted()) { say('已停止，未提交当前商品'); return; }
                    verifyListingImages(body,images,{carousel:carouselSeq,detail:detailSeq,material:materialSeq[0],sku:skuImageIndexArr},rundata.productModel.model);
                    step('wait');
                    await submit(async()=>{
                    // ---------- 草稿：能复用就复用 ----------
                    step('draft');
                    let draftId = previousDraftId;
                    if (!draftId) {
                        let addData;
                        try {
                            // 创建草稿也可能已成功但没有回执；先记意图，避免重试建两份。
                            const preDraft=row;row=buildIntent(row,action,'');await putRow(db,row);
                            if(halted()){row=preDraft;await putRow(db,row);return;}
                            addData=await platform("https://agentseller.temu.com/visage-agent-seller/product/draft/add",{catId});
                            if(typeof addData?.success!=='boolean' || (addData.success && !addData.result?.productDraftId)) throw new Error('缺少草稿号');
                        } catch(e){
                            row={...row,state:ROW_STATE.uncertain,reason:'没查到建草稿的结果，请先到草稿箱按货号查一下',updatedAt:Date.now()};
                            await terminal(row);await refresh();return;
                        }
                        if (!addData || !addData.success) {
                            row = buildFailed(row, "建草稿失败：" + ((addData && addData.errorMsg) || "接口没返回结果"));
                            await terminal(row); await refresh(); return;
                        }
                        draftId = addData.result.productDraftId;
                        row = Object.assign({}, row, { draftId: String(draftId), state: ROW_STATE.draft, updatedAt: Date.now() });
                        await putRow(db, row);
                    }

                    body.productDraftId = draftId;
                    if (halted()) { say('已停止，未提交当前商品'); return; }
                    // ---------- 写前意图：先落盘，再发请求 ----------
                    const beforeIntent=row;
                    row = buildIntent(row, action, draftId);
                    await putRow(db, row);
                    if (halted()) {row=beforeIntent;await putRow(db,row);return;}
                    say((action === "submit" ? "正在上架 " : "正在存草稿 ") + huohaoNew);
                    step('submit', { action: action });

                    let addData;
                    try {
                        addData = await platform(finalSubmitURL, body, false);
                        if (typeof addData?.success !== 'boolean') throw new Error('回执缺少结果标志');
                    } catch (e) {
                        // 请求发出去了但没拿到回执：不能当失败重发，标待核对
                        row = Object.assign({}, row, {
                            state: ROW_STATE.uncertain,
                            reason: "提交时断线了，请先按货号查看草稿箱或商品列表，别重复提交",
                            updatedAt: Date.now()
                        });
                        await terminal(row); await refresh(); return;
                    }

                    if (addData && addData.success) {
                        if (action === 'save') {
                            try {
                                const saved = await platform('https://agentseller.temu.com/visage-agent-seller/product/draft/query', {productDraftId: draftId});
                                if (!saved?.success || !saved.result) throw new Error(saved?.errorMsg || '未能读取已保存的草稿');
                                const missing = listingDraftDifferences(body, saved.result);
                                if (missing.length) throw new Error('与提交值不一致：' + missing.join('、'));
                            } catch (error) {
                                row = Object.assign({}, row, {state: ROW_STATE.uncertain, updatedAt: Date.now(),
                                    reason: '草稿已保存，核对未通过：' + error.message});
                                await terminal(row); await refresh(); return;
                            }
                        }
                        if (action === 'submit' && body.personalizationSwitch === 1) {
                            const spu = addData.result?.productId ?? addData.result?.spuId;
                            try {
                                await verifyPublishedCustomization(body, spu, platform);
                            } catch (error) {
                                row = {...row, state:ROW_STATE.uncertain, updatedAt:Date.now(),
                                    reason:'平台已接收，定制核对未通过：' + error.message + '。请按货号查看商品编辑页，勿重复提交'};
                                if (/^[1-9]\d*$/.test(String(spu))) row.spuId=String(spu);
                                await terminal(row); await refresh(); return;
                            }
                        }
                        row = buildDone(row, action, action === "submit" ? "上架成功" : "草稿已保存");
                        if (action === 'submit') {
                            const spu=addData.result?.productId ?? addData.result?.spuId;
                            if (/^[1-9]\d*$/.test(String(spu))) row.spuId=String(spu);
                        }
                        await terminal(row);
                        savedNow++; reportRun();
                        if (action === "submit") console.log(getNowStr() + " 上架成功：", huohaoNew);
                        else console.log(getNowStr() + " 保存草稿成功：", huohaoNew);
                    } else {
                        const msg = (addData && addData.errorMsg) || "接口没返回结果";
                        // 失败保留草稿（原来会删掉，续跑时就没法复用了）
                        row = buildFailed(row, friendlyReason(msg));
                        await terminal(row);
                        console.log("提交失败：", huohaoNew, msg);
                        if (/已超出当日发品限制|已超出今日发品数量限制|创建商品数量超过当日额度|创建商品数量达到上限/.test(msg)) {
                            hitDailyLimit = true;
                            localStorage.setItem('limitDateForUpload' + mallId, getTodayStr());
                        }
                    }
                    await refresh();
                    });
                } catch (error) {
                    console.error('Error:', error);
                    // 写前意图一旦落盘，提交后的本地异常也不能把商品改成可自动重发。
                    if ([ROW_STATE.submitting, ROW_STATE.uncertain, ROW_STATE.done].includes(row.state)) {
                        if (row.state === ROW_STATE.submitting) row = recoverState(row);
                    } else row = buildFailed(row, friendlyReason(error && error.message));
                    try { await terminal(row); } catch (e2) { console.log(e2); }
                    await refresh();
                }
                } finally { if(runRows.get(item.huohao)?.status==='处理中') record(item,'未完成','中断或停止，未确认完成'); ui.clearProductStep?.(huohaoNew); }
            });

            for (const r of todo) if (runRows.get(r.huohao)?.status==='未处理') record(r,'未处理','已停止，这款还没开始');
            const s = await refresh();
            if (opts.checkStore && !opts.checkStore()) { say('店铺已切换，已停止。请回原店铺核对进度');
            } else if (hitDailyLimit) {
                say("今天的发品额度用完了。明天用同一张表再开始就行");
            } else if(hitRateLimit) { say('平台提示操作太频繁，已暂停。稍后用同一张表再开始');
            } else if(rundata.stopRequested) { say('已停止。下次用同一张表，会接着处理没完成的款');
            } else if (s.uncertain > 0) {
                say('已暂停。有 ' + s.uncertain + ' 款待核对，请按货号查看草稿箱或商品列表，核对后再继续');
            } else if (s.failed > 0) {
                say("跑完了，有 " + s.failed + " 款失败。点「只重跑失败项」就行，成功的不会重来");
            } else {
                say("全部完成");
            }
            if (ui.setFinished) ui.setFinished(s, rows);
            await finishAutoUploadTask(rundata.autoUploadTaskTableid, totalCount, s.done);
            await finish();
            return !stopped() && !s.uncertain && !s.pending
                && rows.every(r=>r.state!==ROW_STATE.failed || /缺图/.test(r.reason || ''));
            });
        } catch (e) {
            console.error(e);
            fail("出错了：" + (e && e.message ? e.message : e));
        } finally { if (rundata.isUploading) await finish(); }
    }

    // 人工核对后：把待核对的款标成已完成（只改本地记录，不重发请求）
    async function confirmUncertain(rundata, huohao) {
        const excelFile = rundata.inputExcelPath.files[0];
        const folderName = (() => {
            const f = (rundata.imageFiles || [])[0];
            if (!f || !f.webkitRelativePath) return '';
            const p = String(f.webkitRelativePath).split('/');
            return p.length >= 2 ? p[0] : '';
        })();
        const db = await openLedger();
        const key = batchKeyOf(excelFile, folderName);
        let row = await getRow(db, mallId, key, huohao);
        if (!row) return false;
        await putRow(db, buildConfirmed(row, "人工确认已完成"));
        return true;
    }

    // 把接口原文翻译成人话
    function friendlyReason(msg) {
        const m = String(msg == null ? '' : msg);
        if (!m) return "不知道哪里出错，点了重试还是这样就把这条发给开发者";
        if (/已超出当日发品限制|已超出今日发品数量限制|创建商品数量超过当日额度|创建商品数量达到上限/.test(m))
            return "今天的发品额度用完了，明天再继续";
        if (/size chart id list cannot be empty/i.test(m))
            return '平台要求填写尺码表。请在原商品编辑页检查并绑定适用的尺码表，然后重新保存模板。';
        if (/product sku bar\s*code cannot be empty/i.test(m))
            return '平台提示 SKU 缺少条码。请在商品草稿中按货号查看每个规格的条码要求，再决定是否填写本款条码。';
        if (/缺图/.test(m)) return m;
        if (/歧义/.test(m)) return m;
        if (/标题太短/.test(m)) return m;
        if (/敏感词/.test(m)) return m;
        if (/Failed to fetch|NetworkError|network error|ERR_/i.test(m))
            return "网络断了。点「继续」会从这一步接着跑，不会重传已传好的图";
        if (/timeout|timed out/i.test(m)) return "请求超时了。点「继续」会从这一步接着跑";
        if (/登录|login|未登录|401|403/i.test(m)) return "店铺登录掉了，重新登录 TEMU 后点「继续」";
        if (/图片转换失败/.test(m)) return "这张图读不了（可能不是图片或已损坏），换一张试试";
        return m;
    }

    function getTodayStr() {
        // 创建一个Date对象，表示当前日期和时间
        const today = new Date();

        // 获取年、月、日
        const year = today.getFullYear(); // 获取完整的年份，例如2024
        const month = today.getMonth() + 1; // 获取月份，注意月份是从0开始的，所以需要加1，并补零
        const day = today.getDate(); // 获取日期，并补零

        return year * 10000 + month * 100 + day;
    }
    function getNowStr() {
        // 创建一个Date对象，表示当前日期和时间
        const today = new Date();

        // 获取年、月、日
        const year = today.getFullYear(); // 获取完整的年份，例如2024
        const month = today.getMonth() + 1; // 获取月份，注意月份是从0开始的，所以需要加1，并补零
        const day = today.getDate(); // 获取日期，并补零
        const hour = today.getHours();
        const minute = today.getMinutes();
        const second = today.getSeconds();

        return (year + "-" + month + "-" + day) + " " + (hour + ":" + minute + ":" + second);
    }
    function getCatIdFromModel(model) {
        for (let i = 10; i > 0; i--) {
            if (model["cat" + i + "Id"] > 0) return model["cat" + i + "Id"];
        }
        return 0;
    }
    function isBoolean(value) {
        return typeof value === 'boolean';
    }
})();
