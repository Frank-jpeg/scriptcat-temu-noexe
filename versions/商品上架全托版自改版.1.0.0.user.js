// ==UserScript==
// @name         商品上架全托版自改版
// @namespace    https://github.com/Frank-jpeg/scriptcat-temu-noexe
// @description  上架商品（全托管）；表格/图片/模板在浏览器内处理，不依赖杨总下载器
// @author       TonyTonyYang（改造：去除下载器依赖）
// @match        https://agentseller.temu.com/goods/list*
// @match        https://agentseller.temu.com/goods/edit*
// @grant        none
// @version      1.0.0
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
    return res.json();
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

// 上传单张：TEMU 官方前端协议，字段 image + url_width_height + upload_sign，返回 body.url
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
    const data = await res.json();
    const url = data && data.body && data.body.url;
    if (!url) throw new Error('图片上传失败：' + (data && (data.error_msg || data.errorMsg) || '无返回地址'));
    return url;
}

// 编辑页数据 -> 提交体模板转换。
// 依据：2TEMU02 实店只读查询 product/query 的真实返回结构。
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

function buildTemplateModel(queryResult) {
    if (!queryResult || typeof queryResult !== 'object') throw new Error('编辑页数据为空');
    const model = stripIds(queryResult);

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

    model.productSkcReqs = [{
        extCode: '',
        productSkcSpecList: skc.productSkcSpecList || [],
        productSkuReqs: skuList.map(sku => ({
            extCode: '',
            thumbUrl: '',
            supplierPrice: 0,
            productSkuSpecList: sku.productSkuSpecList || [],
            productSkuWhExtAttr: sku.productSkuWhExtAttr || {},
            productSkuSaleExtAttr: sku.productSkuSaleExtAttr || {},
            productSkuNonAuditExtAttr: sku.productSkuNonAuditExtAttr || {},
            productSkuMultiPack: sku.productSkuMultiPack || null,
            currencyType: sku.currencyType
        }))
    }];

    // 提交体需要的空图片容器
    model.carouselImageUrls = [];
    model.materialImgUrl = '';
    model.goodsLayerDecorationReqs = [];
    model.productName = '';
    model.productDraftId = null;

    return { model, catId, skuCount: skuList.length };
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
        const file = resolveImageFile(rundata, huohao, folder, i + 1, mode);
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
    const { model, catId, skuCount } = buildTemplateModel(d.result);
    const productModel = {
        modelId: 'm' + Date.now().toString(36),
        text: name || ('模板-' + productId),
        value: name || ('模板-' + productId),
        title: '',
        inputLBTCount: 5,
        inputXQTCount: Math.max(5, skuCount),
        inputImageWidth: 1200,
        inputImageHeight: 1200,
        inputSKCIndex: 1,
        inputSKUIndex: '1',
        inputSKUPrice: '',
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
        location.reload();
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
    // 原下载器任务队列已移除：直接开一个本地任务面板
    createPanel([{ tableid: null, selectedModel: "", excelPath: "", imagePath: "" }]);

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
            rundata.buttonSubmit.addEventListener('click', () => mainFun(rundata, "上架"));
            rundata.buttonSave.addEventListener('click', () => mainFun(rundata, "存草稿"));

            if(CLICK_ACTION == "submit"){
                rundata.buttonSubmit.click();
            } else {
                rundata.buttonSave.click();
            }
        })
    }

    async function mainFun(rundata, actionName) {
        console.log("rundata.isUploading=", rundata.isUploading)
        if (rundata.isUploading) return;
        else rundata.isUploading = true;

        //价格倍数设置
        try {
            const priceCfg = readJSON(lsKey(mallId, "config:阶梯核价设置"), {});
            if (priceCfg.priceMultiple && priceCfg.priceMultiple[mallId]) PriceMultiple = priceCfg.priceMultiple[mallId];
        } catch (e) {
            console.log(e)
        }

        // let todayStr = getTodayStr();
        // let limitDateForUpload = localStorage.getItem('limitDateForUpload' + mallId);
        // if (limitDateForUpload && limitDateForUpload >= todayStr) {
        //     rundata.infoDiv.textContent = "已超出当日发品限制。-->" + limitDateForUpload;
        //     console.log("已超出当日发品限制。-->" + limitDateForUpload);
        //     rundata.container.style.display = "none";
        //     rundata.isUploading = false;
        //     return;
        // }
        // localStorage.removeItem('limitDateForUpload' + mallId);

        let finalSubmitURL;
        if (actionName == "上架") finalSubmitURL = "https://agentseller.temu.com/visage-agent-seller/product/add";
        else finalSubmitURL = "https://agentseller.temu.com/visage-agent-seller/product/draft/save";

        rundata.totalCount = 0;
        rundata.successCount = 0;
        rundata.infoDiv.textContent = "";

        if (!rundata.inputExcelPath.files || !rundata.inputExcelPath.files[0]) {
            rundata.infoDiv.textContent = "请选择Excel表格文件";
            rundata.isUploading = false;
            return;
        }
        if (!rundata.inputImagePath.files || rundata.inputImagePath.files.length < 1) {
            rundata.infoDiv.textContent = "请选择图片文件夹";
            rundata.isUploading = false;
            return;
        }
        if (!IMAGE_MODES[rundata.selectMode.value]) {
            rundata.infoDiv.textContent = "请先选择图片模式";
            rundata.isUploading = false;
            return;
        }
        if (!rundata.chkManaged.checked) {
            rundata.infoDiv.textContent = "请先确认本店是全托管店铺；半托管请勿使用本脚本";
            rundata.isUploading = false;
            return;
        }
        if (rundata.inputLBTCount.value < 5 || rundata.inputLBTCount.value > 10) {
            rundata.infoDiv.textContent = "轮播图片数量必须5到10张";
            rundata.isUploading = false;
            return;
        }
        if (rundata.inputXQTCount.value < 5) {
            rundata.infoDiv.textContent = "详情图片至少5张";
            rundata.isUploading = false;
            return;
        }
        if (rundata.inputLBTCount.value > rundata.inputXQTCount.value) {
            rundata.infoDiv.textContent = "轮播图片比详情图片多";
            rundata.isUploading = false;
            return;
        }
        if (rundata.inputSKCIndex.value < 1) {
            rundata.infoDiv.textContent = "SKC主图索引不能为空";
            rundata.isUploading = false;
            return;
        }
        if (rundata.inputSKUIndex.value.length == 0) {
            rundata.infoDiv.textContent = "SKU主图索引不能为空";
            rundata.isUploading = false;
            return;
        }
        let inputSKUImageIndexValue = rundata.inputSKUIndex.value;
        inputSKUImageIndexValue = inputSKUImageIndexValue.replaceAll("，", ",");
        let skuImageIndexArr = inputSKUImageIndexValue.split(",");
        if (skuImageIndexArr.length < 1) {
            rundata.infoDiv.textContent = "SKU主图索引不能为空";
            rundata.isUploading = false;
            return;
        }

        if (rundata.inputSKUPrice.value.length == 0) {
            rundata.infoDiv.textContent = "SKU价格不能为空";
            rundata.isUploading = false;
            return;
        }
        let inputSKUPriceValue = rundata.inputSKUPrice.value;
        inputSKUPriceValue = inputSKUPriceValue.replaceAll("，", ",");
        let skuPriceArr = inputSKUPriceValue.split(",");
        if (skuPriceArr.length < 1) {
            rundata.infoDiv.textContent = "SKU价格不能为空";
            rundata.isUploading = false;
            return;
        }

        if (skuPriceArr.length != skuImageIndexArr.length) {
            rundata.infoDiv.textContent = "SKU价格数量 和 SKU主图索引数量 不相等";
            rundata.isUploading = false;
            return;
        }

        if (skuPriceArr.length != rundata.productModel.model.productSkcReqs[0].productSkuReqs.length) {
            rundata.infoDiv.textContent = "SKU价格数量 和 模板中SKU数量 不相等";
            rundata.isUploading = false;
            return;
        }

        if (skuImageIndexArr.some(skuImageIndex => Number(skuImageIndex) > Number(rundata.inputXQTCount.value))) {
            rundata.infoDiv.textContent = "SKU主图索引不能超出详情图范围";
            rundata.isUploading = false;
            return;
        }

        let catId = getCatIdFromModel(rundata.productModel.model);
        if (catId < 1) {
            rundata.infoDiv.textContent = "从模型数据获取分类ID出错";
            rundata.isUploading = false;
            return;
        }

        if (rundata.productModel.model.sizeTemplateIds && rundata.productModel.model.sizeTemplateIds.length > 0) {
            let getConfigData = readJSON(lsKey(mallId, "config:尺码设置"), {});
            let sizespec = getConfigData["sizespec" + rundata.productModel.modelId];

            if (!sizespec && rundata.productModel.sizespec) {
                let sizespecQueryBody = rundata.productModel.sizespec.result;

                let groups = sizespecQueryBody.sizeSpecDataVO.contentVO.meta.groups;
                let elements = sizespecQueryBody.sizeSpecDataVO.contentVO.meta.elements;

                let createSizeSpecBody = {
                    "name": "",
                    "content": {
                        "meta": {
                            "elements": [
                            ],
                            "groups": [
                            ],
                        },
                        "records": sizespecQueryBody.sizeSpecDataVO.contentVO.records,
                        "generalSizeType": sizespecQueryBody.sizeSpecDataVO.contentVO.generalSizeType,
                        "localSizeSource": sizespecQueryBody.sizeSpecDataVO.contentVO.localSizeSource,
                    },
                    "catId": catId,
                    "groupId": groups.id,
                    "reusable": false,
                    "productCreateTime": null,
                };
                elements.forEach((element) => {
                    createSizeSpecBody.content.meta.elements.push({ "id": element.id, "name": element.name, "unit": element.unit });
                })
                groups.forEach((group) => {
                    createSizeSpecBody.content.meta.groups.push({ "id": group.id, "name": group.name });
                })

                let createSizeSpecData = await postTemu("https://agentseller.temu.com/anniston-agent-seller/sizespec/createSizeSpec", createSizeSpecBody);
                if (!createSizeSpecData.success) {
                    rundata.infoDiv.textContent = createSizeSpecData.errorMsg;
                    return;
                } else {
                    sizespec = createSizeSpecData.result.businessId;
                    getConfigData["sizespec" + rundata.productModel.modelId] = sizespec;
                    await saveConfig(mallId, "尺码设置", getConfigData);
                }
            }

            rundata.productModel.model.sizeTemplateIds[0] = sizespec;
            rundata.productModel.model.showSizeTemplateIds[0] = sizespec;
        }

        let inputImageWidthValue = Number(rundata.productModel.inputImageWidth);
		if(!inputImageWidthValue) inputImageWidthValue=1200;
        let inputImageHeightValue = Number(rundata.productModel.inputImageHeight);
		if(!inputImageHeightValue) inputImageHeightValue=1200;

        // 浏览器选择文件，无需处理磁盘路径引号

        //console.log("Excel文件路径",inputExcelPath.value);
        //console.log("图片文件夹路径",inputImagePath.value);

        //console.log("轮播图片数量",inputLBTCount.value);
        //console.log("详情图片数量",inputXQTCount.value);

        //console.log("SKC主图索引",inputSKCIndex.value);

        //console.log("SKU主图索引",skuImageIndexArr);
        //console.log("SKU价格",skuPriceArr);
        //console.log("商品类型",catId);

        rundata.infoDiv.textContent = "正在进行中：解析标题Excel文件，并逐个排查货号是否已上架过……";
        let getExcelContenData;
        const imageMode = rundata.selectMode.value;
        try {
            getExcelContenData = await readExcelContent(rundata.inputExcelPath.files[0], mallId, imageMode);
        } catch (e) {
            rundata.infoDiv.textContent = "读取表格失败：" + e.message;
            rundata.isUploading = false;
            return;
        }
        rundata.imageFiles = Array.from(rundata.inputImagePath.files);
        rundata.imageMode = imageMode;

        rundata.totalCount = getExcelContenData.excelContent.length;
        //console.log("总个数",totalCount)
        rundata.infoDiv.textContent = "进度：商品总数" + rundata.totalCount + "个-开始提交";

        for (let index = 0; index < rundata.totalCount; index++) {
            let item = getExcelContenData.excelContent[index];
            //console.log(item)
            let isExist = item[0];
            if (!isBoolean(isExist)) {
                console.log("请更新下载器到最新版本");
                rundata.infoDiv.textContent = "请更新下载器到最新版本";
                rundata.isUploading = false;
                return;
            }
            if (isExist) {
                rundata.successCount++;
                console.log("进度：商品总数" + rundata.totalCount + "个/已提交" + (index + 1) + "个，成功" + rundata.successCount + "个");
                rundata.infoDiv.textContent = "进度：商品总数" + rundata.totalCount + "个/已提交" + (index + 1) + "个，成功" + rundata.successCount + "个";
                continue;
            }

            let huohao = item[1];
            let huohaoNew = "";
            if (item.length > 4) huohaoNew = item[4];

            if (huohaoNew == null || huohaoNew == "") {
                huohaoNew = huohao;
            }

            if (expHuohao.indexOf(huohao) > -1 || expHuohao.indexOf(huohaoNew) > -1) {
                console.log("需要排除的货号", huohaoNew);
                rundata.infoDiv.textContent = "需要排除的货号" + huohaoNew;
                continue;
            }
            let productName = item[2];
            if (productName.length < 60 && rundata.productModel.title && rundata.productModel.title.length > 0) {
                productName = rundata.productModel.title.replace("${name}", productName);
            }
            if (productName.length < 60) {
                console.log("商品" + huohaoNew + "的标题太短了，建议标题至少60个字");
                rundata.infoDiv.textContent = "商品" + huohaoNew + "的标题太短了，建议标题至少60个字";
                continue;
            }
            if (NeedCheckTitle && sensitiveWordFiltering && sensitiveWordFiltering.length > 0) {
                //标题敏感词过滤
                let tempTtile = productName.replace(/\r? |\r/g, '').toLowerCase();

                if (sensitiveWordFiltering.some(sensitiveWord => tempTtile.includes(sensitiveWord))) {
                    console.log("商品" + huohaoNew + "的标题中出现敏感词");
                    rundata.infoDiv.textContent = "商品" + huohaoNew + "的标题中出现敏感词";
                    continue;
                }
            }

            let allImageArr = [];

            try {
                let pageQueryData = await postTemu("https://agentseller.temu.com/visage-agent-seller/product/skc/pageQuery", { page: 1, pageSize: 20, skuExtCodes: [huohaoNew] });

                if (!pageQueryData.result) {
                    console.log("查询货号" + huohaoNew + "的商品时接口报错");
                    rundata.infoDiv.textContent = "查询货号" + huohaoNew + "的商品时接口报错";
                    continue;
                }
                if (pageQueryData.result.total > 0 && pageQueryData.result.pageItems[0].removeStatus != 1) {//店铺内已经有这个货号了
                    rundata.successCount++;
                    productInfoAdd(mallId, { theName: productName, huohao: huohaoNew, imageArr: [], theState: 0, theNote: "店内已存在该货号" });

                    console.log("进度：商品总数" + rundata.totalCount + "个/已提交" + (index + 1) + "个，成功" + rundata.successCount + "个");
                    rundata.infoDiv.textContent = "进度：商品总数" + rundata.totalCount + "个/已提交" + (index + 1) + "个，成功" + rundata.successCount + "个";
                    continue;
                }

                console.log("进度：商品总数" + rundata.totalCount + "个/已提交" + (index) + "个，成功" + rundata.successCount + "个，正在提交" + huohaoNew);
                rundata.infoDiv.textContent = "进度：商品总数" + rundata.totalCount + "个/已提交" + (index) + "个，成功" + rundata.successCount + "个，正在提交" + huohaoNew;

                let isUploadImgSuccess = true;
                let fileInfo = [];
                let j = 0;
                let totalImageCount = rundata.inputXQTCount.value;
                if (inputImageHeightValue != inputImageWidthValue) {
                    totalImageCount++;
                }
                for (j = 0; j < totalImageCount; j++) {
                    const materialName = huohao + "-" + (j + 1).toString().padStart(2, '0');
                    const filename = materialName + ".jpg";
                    fileInfo.push({ materialName, filename });
                }
                try {
                    fileInfo = await computeFileInfo(rundata, huohao, fileInfo, inputImageWidthValue, inputImageHeightValue, rundata.imageMode);
                } catch (e) {
                    console.log(e.message);
                    rundata.infoDiv.textContent = e.message;
                    isUploadImgSuccess = false;
                    continue;
                }
                for (j = 0; j < totalImageCount; j++) {
                    const materialName = fileInfo[j].materialName;
                    //const filename = fileInfo[j].filename;
                    const materialMd5 = fileInfo[j].md5;

                    //检查MD5是否已存在
                    let createServerData = await postTemu("https://agentseller.temu.com/phoenix-mms/material/create", {
                        folderId: 0,
                        createDetailList: [{
                            materialType: 1,
                            materialMd5,
                            materialName
                        }],
                    });
                    if (!createServerData || !createServerData.success) {
                        console.log("temu接口校验图片MD5异常:" + createServerData.errorMsg);
                        rundata.infoDiv.textContent = "temu接口校验图片MD5异常:" + createServerData.errorMsg;
                        isUploadImgSuccess = false;
                        break;
                    }
                    fileInfo[j].materialid = createServerData.result.responseDetailList[0].id;
                    fileInfo[j].url = "";
                    if (createServerData.result.responseDetailList[0].alreadyExists) {
                        fileInfo[j].url = createServerData.result.responseDetailList[0].imgUrl;
                        fileInfo[j].isNeedUpload = false;
                    } else {
                        fileInfo[j].isNeedUpload = true;
                        let signatureServerData = await postTemu("https://agentseller.temu.com/general_auth/get_signature?sdk_version=js-0.0.40&tag_name=product-material-tag&scene_id=agent-seller", { bucket_tag: "product-material-tag" });
                        //console.log(signatureServerData);
                        //{
                        //    "signature": "MDqXDTtvrKDjI9JcAi8EP8JSUlFMxlTid-................"
                        //}
                        if (!signatureServerData || !signatureServerData.signature) {
                            console.log("temu接口获取图片签名异常");
                            rundata.infoDiv.textContent = "temu接口获取图片签名异常";
                            isUploadImgSuccess = false;
                            break;
                        }
                        fileInfo[j].signature = signatureServerData.signature;
                    }
                }
                if (!isUploadImgSuccess) {
                    continue;
                }
                //console.log(fileInfo)
                for (j = 0; j < totalImageCount; j++) {
                    if (!fileInfo[j].isNeedUpload) continue;
                    try {
                        fileInfo[j].url = await storeImage(mallId, fileInfo[j]);
                    } catch (e) {
                        console.log(e.message);
                        rundata.infoDiv.textContent = e.message;
                        isUploadImgSuccess = false;
                        break;
                    }
                }
                if (!isUploadImgSuccess) {
                    continue;
                }

                for (j = 0; j < totalImageCount; j++) {
                    // if(fileInfo[j].isNeedUpload){
                    //     let editServerData = await postTemu("https://agentseller.temu.com/phoenix-mms/material/edit", {
                    //         id:fileInfo[j].materialid,
                    //         url:fileInfo[j].url,
                    //         materialName:fileInfo[j].materialName,
                    //         uploadStatus:3,
                    //         materialType:1,
                    //     });
                    // 	//console.log(editServerData);
                    // 	//{
                    // 	//    "result": {
                    // 	//        "imgUrl": "https://img.cdnfe.com/product/fancy/502f32bd-b932-4e71-9611-49e3e534141a.jpg",
                    // 	//        "uploadStatus": 3,
                    // 	//        "id": 250623669528131
                    // 	//    },
                    // 	//    "success": true,
                    // 	//    "errorCode": 1000000,
                    // 	//    "errorMsg": null
                    // 	//}
                    //     if (!editServerData || !editServerData.success) {
                    //         console.log("temu接口保存图片异常");
                    //         rundata.infoDiv.textContent = "temu接口保存图片异常";
                    //         isUploadImgSuccess = false;
                    //         break;
                    //     }
                    //     fileInfo[j].url = editServerData.result.imgUrl;
                    // }
                    allImageArr.push(fileInfo[j].url);
                }

                if (!isUploadImgSuccess) {
                    continue;
                }

                const productDraftAddServerData = await postTemu("https://agentseller.temu.com/visage-agent-seller/product/draft/add", { catId });
                //{
                //    "success": true,
                //    "errorCode": 1000000,
                //    "errorMsg": null,
                //    "result": {
                //        "productDraftId": 7145908089
                //    }
                //}

                if (!productDraftAddServerData.success) {
                    console.log("创建草稿失败：", productDraftAddServerData.errorMsg);
                    rundata.infoDiv.textContent = "创建草稿失败：" + productDraftAddServerData.errorMsg;
                    continue;
                }

                let body = rundata.productModel.model;
                body.productDraftId = productDraftAddServerData.result.productDraftId;

                //标题
                body.productName = productName;

                //SKC轮播图片
                if (inputImageHeightValue == inputImageWidthValue) {
                    body.carouselImageUrls = allImageArr.slice(0, rundata.inputLBTCount.value);
                } else {
                    //跳过首图
                    body.carouselImageUrls = allImageArr.slice(1, rundata.inputLBTCount.value + 1);
                }
                //SKC预览图
                body.productSkcReqs[0].previewImgUrls = body.carouselImageUrls;
                //console.log(body.carouselImageUrls)

                //首图
                body.materialImgUrl = allImageArr[0];
                //console.log(body.materialImgUrl)

                //详情图
                body.goodsLayerDecorationReqs = [];
                for (let i2 = inputImageHeightValue == inputImageWidthValue ? 0 : 1; i2 < allImageArr.length; i2++) {
                    let imgUrl = allImageArr[i2];

                    body.goodsLayerDecorationReqs.push({
                        "floorId": null,//系统审核后会生成新的floorId
                        "lang": "zh",
                        "key": "DecImage",
                        "type": "image",
                        "priority": inputImageHeightValue == inputImageWidthValue ? i2 : i2 - 1,
                        "contentList": [
                            {
                                "imgUrl": imgUrl,
                                "height": inputImageHeightValue,//不同产品对图片尺寸要求不一样
                                "width": inputImageWidthValue//不同产品对图片尺寸要求不一样
                            }
                        ]
                    })
                }

                //SKC货号
                body.productSkcReqs[0].extCode = huohaoNew;
                for (let i3 = 0; i3 < body.productSkcReqs[0].productSkuReqs.length; i3++) {
                    //SKU主图
                    if (inputImageHeightValue == inputImageWidthValue) {
                        body.productSkcReqs[0].productSkuReqs[i3].thumbUrl = allImageArr[skuImageIndexArr[i3] - 1];
                    } else {
                        body.productSkcReqs[0].productSkuReqs[i3].thumbUrl = allImageArr[skuImageIndexArr[i3]];
                    }
                    //SKU货号
                    body.productSkcReqs[0].productSkuReqs[i3].extCode = huohaoNew;
                    //价格
                    body.productSkcReqs[0].productSkuReqs[i3].supplierPrice = Math.floor(skuPriceArr[i3] * 100 * PriceMultiple);
                }
                //console.log(body.productSkcReqs[0].productSkuReqs)

                //3、创建商品或保存草稿
                let productAddData = await postTemu(finalSubmitURL, body, false);
                if (productAddData.success) {
                    rundata.successCount++;
                    
                    if(actionName=="上架") console.log(getNowStr() + " 上架成功：", huohaoNew);
                    else console.log(getNowStr() + " 保存草稿成功：", huohaoNew);
                    
                    productInfoAdd(mallId, {
                        theName: productName,
                        huohao: huohaoNew,
                        imageArr: allImageArr,
                        theState: 0,
                        theNote: actionName == "上架" ? "上架成功" : "保存草稿成功"
                    });
                } else {
                    console.log("上架异常：", huohaoNew, productAddData.errorMsg);
                    await postTemu("https://agentseller.temu.com/visage-agent-seller/product/draft/batchDelete", { productDraftIds: [body.productDraftId] });//删除草稿箱
                    if (productAddData.errorMsg.indexOf("已超出当日发品限制") > -1
                        || productAddData.errorMsg.indexOf("已超出今日发品数量限制") > -1
                        || productAddData.errorMsg.indexOf("创建商品数量超过当日额度") > -1
                        || productAddData.errorMsg.indexOf("创建商品数量达到上限，请明天再试") > -1
                    ) {
                        //店铺违规次数较多，已超出当日发品限制。违规详情:当前店铺及/或其关联店铺的商品存在多次违规情形，对当前店铺采取限制创建商品数量的处理措施。整改建议:请对店铺内的商品进行自查，勿再发生违规行为。如有疑问，请联系对应的运营
                        let limitDateForUploadDate = getTodayStr();
                        localStorage.setItem('limitDateForUpload' + mallId, limitDateForUploadDate);
                        console.log("已超出当日发品限制。-->" + limitDateForUploadDate);
                        rundata.infoDiv.textContent = "已超出当日发品限制。-->" + limitDateForUploadDate;

                        rundata.isUploading = false;
                        return;
                    }
                }

                console.log("进度：商品总数" + rundata.totalCount + "个/已提交" + (index + 1) + "个，成功" + rundata.successCount + "个");
                rundata.infoDiv.textContent = "进度：商品总数" + rundata.totalCount + "个/已提交" + (index + 1) + "个，成功" + rundata.successCount + "个";
            } catch (error) {
                console.error('Error:', error)
            }
        }//for

        console.log("进度：商品总数" + rundata.totalCount + "个/已提交" + (rundata.totalCount) + "个，成功" + rundata.successCount + "个");
        rundata.infoDiv.textContent = "进度：商品总数" + rundata.totalCount + "个/已提交" + (rundata.totalCount) + "个，成功" + rundata.successCount + "个";

        await finishAutoUploadTask(rundata.autoUploadTaskTableid, rundata.totalCount, rundata.successCount);

        // 浏览器选择文件，无需清理路径缓存

        rundata.isUploading = false;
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