/* C120.14: QR de controle, diferente do convite de participante. */
(function(w){'use strict';const h=w.location.hash||'';if(!h.startsWith('#tg120-control='))return;
const m=/^#tg120-control=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([0-9a-f]{64})$/.exec(h),start=w.performance.now();
try{const u=new URL(w.location.href);u.hash='';w.history.replaceState(w.history.state,'',u.href);}catch{return;}
if(!m)return;let p={festival_id:m[1],token:m[2]};
const has=()=>{if(w.performance.now()-start>=90000)p=null;return !!p;};
Object.defineProperty(w,'TG120_CONTROL_CAPTURE',{value:Object.freeze({has,take(){const x=has()?p:null;p=null;return x;},discard(){p=null;}})});
})(window);
