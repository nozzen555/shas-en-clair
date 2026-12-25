/* Emporter ses données (dapim étudiés, marque-pages, passages) vers une autre adresse ou un autre appareil.
   Tout voyage dans la partie du lien placée après « # » : elle n'est envoyée à aucun serveur.
   Utilisé par l'appli et par demenage.html. */
window.TRANSFERT=(function(){
"use strict";
var KEYS=["read","rts","hist","last","pos","marks","stars","hz","pks","pcats","ivl","fs","theme","sujets"],D=/^[a-z]+(-[a-z]+)*-\d{1,3}$/;
function get(k){try{var v=localStorage.getItem(k);return v==null?null:JSON.parse(v)}catch(e){return null}}
function set(k,v){localStorage.setItem(k,JSON.stringify(v))}
function b64(u){var s="";for(var i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function un64(s){var b=atob(s.replace(/-/g,"+").replace(/_/g,"/")),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function flux(u,C){return new Response(new Blob([u]).stream().pipeThrough(new C("deflate-raw"))).arrayBuffer().then(function(b){return new Uint8Array(b)})}
/* "z" = compressé, "t" = tel quel (appareils anciens) */
function pack(){var o={};KEYS.forEach(function(k){var v=get(k);if(v!=null)o[k]=v});var u=new TextEncoder().encode(JSON.stringify(o));
  if(!window.CompressionStream)return Promise.resolve("t"+b64(u));
  return flux(u,CompressionStream).then(function(z){return "z"+b64(z)},function(){return "t"+b64(u)})}
function unpack(s){return new Promise(function(r){r(un64(s.slice(1)))}).then(function(u){return s.charAt(0)==="z"?flux(u,DecompressionStream):u}).then(function(u){var o=JSON.parse(new TextDecoder().decode(u));if(!o||typeof o!=="object"||Array.isArray(o))throw new Error("format");return o})}

/* un lien peut venir de n'importe qui : on ne garde que les formes attendues */
function num(v){return typeof v==="number"&&isFinite(v)}
function map(o,f){var r={};if(o&&typeof o==="object"&&!Array.isArray(o))Object.keys(o).slice(0,3000).forEach(function(k){if(D.test(k)){var v=f(o[k]);if(v!=null)r[k]=v}});return r}
function n(v){return num(v)?v:null}
function rep(v){return v&&num(v.i)&&num(v.t)&&typeof v.x==="string"?{i:v.i,x:v.x.slice(0,60),f:num(v.f)?v.f:0,t:v.t}:null}
function txt(v,l){return String(v==null?"":v).slice(0,l)}
function propre(o){var r={read:map(o.read,function(v){return v?1:null}),rts:map(o.rts,n),hist:map(o.hist,n),hz:map(o.hz,n),stars:map(o.stars,function(v){return num(v)&&v>=1&&v<=5?Math.round(v):null}),pos:map(o.pos,rep),marks:map(o.marks,rep)};
  if(o.last&&num(o.last.n)&&D.test(o.last.slug+"-"+o.last.n))r.last={slug:o.last.slug,n:o.last.n};
  r.pcats=(Array.isArray(o.pcats)?o.pcats:[]).slice(0,100).map(function(c){return txt(c,40)}).filter(Boolean);
  r.pks=(Array.isArray(o.pks)?o.pks:[]).slice(0,3000).filter(function(p){return p&&D.test(p.slug+"-"+p.n)&&Array.isArray(p.paras)&&/^[a-z0-9]{1,40}$/i.test(p.id)}).map(function(p){return {id:p.id,slug:p.slug,n:+p.n,sec:num(p.sec)?p.sec:null,sel:p.sel?1:0,title:txt(p.title,300),paras:p.paras.slice(0,60).map(function(x){return txt(x,6000)}),cats:(Array.isArray(p.cats)?p.cats:[]).slice(0,20).map(function(c){return txt(c,40)}),note:txt(p.note,6000),ts:num(p.ts)?p.ts:0}});
  if(Array.isArray(o.ivl)&&o.ivl.length===6&&o.ivl.every(function(v){return num(v)&&v>=1&&v<=365}))r.ivl=o.ivl;
  if(num(o.fs)&&o.fs>=15&&o.fs<=26)r.fs=o.fs;if(o.theme==="dark"||o.theme==="light")r.theme=o.theme;if(typeof o.sujets==="boolean")r.sujets=o.sujets;
  return r}
function vide(){return !["read","marks","stars","hist"].some(function(k){return Object.keys(get(k)||{}).length})&&!(get("pks")||[]).length}
/* on ajoute sans rien effacer : le plus récent gagne, les notes déjà posées ici restent */
function merge(r){
  function fus(k,f){var a=get(k)||{},b=r[k];Object.keys(b).forEach(function(x){a[x]=x in a?f(a[x],b[x]):b[x]});set(k,a)}
  var max=function(a,b){return Math.max(a,b)},rec=function(a,b){return b.t>a.t?b:a},ici=function(a){return a};
  fus("read",ici);fus("rts",max);fus("hist",max);fus("hz",max);fus("stars",ici);fus("pos",rec);fus("marks",rec);
  var p=get("pks")||[],ids={};p.forEach(function(x){ids[x.id]=1});if(r.pks.length)set("pks",p.concat(r.pks.filter(function(x){return !ids[x.id]})).sort(function(a,b){return (b.ts||0)-(a.ts||0)}));
  if(r.pcats.length){var c=get("pcats")||[];set("pcats",c.concat(r.pcats.filter(function(x){return c.indexOf(x)<0})))}
  ["last","ivl","fs","theme","sujets"].forEach(function(k){if(k in r&&get(k)==null)set(k,r[k])})}
return {propre:propre,pack:pack,lire:function(s){return unpack(s).then(propre)},merge:merge,vide:vide}})();
