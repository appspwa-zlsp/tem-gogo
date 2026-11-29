/* C120.27 — parse only Tem Gogó links, never follow arbitrary QR URLs. */
(function(root){'use strict';
const room=/^(?:[a-f0-9]{8}|[a-f0-9]{12})$/i, token=/^[0-9a-f]{64}$/, control=/^#tg120-control=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([0-9a-f]{64})$/, pair=/^#tg108_pair=([a-f0-9]{64})$/;
function parse(raw,baseHref){
 if(typeof raw!=='string'||raw.length>2048)return null;const value=raw.trim();
 if(room.test(value))return {kind:'room',room:value.toUpperCase()};
 try{const b=new URL('./',baseHref),u=new URL(value);if(!['https:','http:'].includes(u.protocol)||u.origin!==b.origin||![b.pathname,b.pathname+'index.html'].includes(u.pathname)||u.username||u.password)return null;
 if(u.hash&&!u.search){const inv=u.hash.slice('#tg115-invite='.length);if(u.hash.startsWith('#tg115-invite=')&&token.test(inv))return {kind:'battle',token:inv};const m=control.exec(u.hash);return m?{kind:'control',festival_id:m[1],token:m[2]}:null;}
 const r=u.searchParams.get('room'),remote=u.searchParams.get('remote');if(!room.test(r||'')||u.searchParams.getAll('room').length!==1||u.searchParams.getAll('remote').length>1||[...u.searchParams.keys()].some(k=>!['room','remote'].includes(k))||remote!==null&&remote!=='1')return null;
 if(u.hash){const m=pair.exec(u.hash);return remote==='1'&&m?{kind:'remote',room:r.toUpperCase(),pair:m[1]}:null;}
 return {kind:remote==='1'?'remote':'room',room:r.toUpperCase()};
 }catch{return null;}
}
const api=Object.freeze({parse});if(typeof module==='object'&&module.exports)module.exports=api;else root.TG120_QR=api;
})(typeof window==='object'?window:globalThis);
