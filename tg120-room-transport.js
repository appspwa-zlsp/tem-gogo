/* R120: pure transport guards. Only applied to competitive rooms. */
(function(root){'use strict';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const rtc=new Set(['offer','answer','candidate','bye']);
const member=new Set(['offer','candidate','bye','score-ready','stage-profile','stage-ready-status','stage-recado']);
const display=new Set(['answer','candidate','bye','notice','score-flush','stage-prepare','stage-prepare-cancel']);
const remote=new Set(['host-remote','offer','candidate','bye','score-ready','stage-profile','stage-ready-status']);
function normalize(d,r,role,now=Date.now()){
 if(d?.version!==1||d.room_id!==r||!uuid(r)||!uuid(d.festival_id)||!uuid(d.generation)||!Number.isFinite(Date.parse(d.expires_at))||Date.parse(d.expires_at)<=now||!(role==='host'?['local','display'].includes(d.role):role==='remote'?d.role==='remote':role==='guest'&&d.role==='member'))throw Error('Autoridade competitiva não confirmada.');
 return Object.freeze({room_id:r,festival_id:d.festival_id,generation:d.generation,role:d.role,expires_at:d.expires_at});
}
function stamp(c,kind,p,channel,song,emergency){
 if(!c||!p||typeof p!=='object'||Array.isArray(p))throw Error('Transporte não confirmado.');
 const k=c.role,ok=channel==='ordinary'?(k==='member'?member.has(kind):['local','display'].includes(k)&&display.has(kind)):channel==='host'?k==='display'&&(display.has(kind)||kind==='host-remote-ack'):channel==='remote'?k==='remote'&&remote.has(kind):false;
 if(!ok)throw Error('Sinal não autorizado para este aparelho.');
 const out={...p};delete out._tg86Generation;delete out._tg30Generation;delete out._tg120Song;
 out._tg86Generation=c.generation;if(emergency!=null){if(!uuid(emergency))throw Error('Geração de emergência inválida.');out._tg30Generation=emergency;}
 if(rtc.has(kind)){if(!uuid(song))throw Error('Música do sinal não confirmada.');out._tg120Song=song;}
 if(['stage-prepare','stage-prepare-cancel','stage-ready-status','score-flush','score-ready'].includes(kind)&&!uuid(out.songId))throw Error('Música não confirmada.');
 return out;
}
function accepts(c,row,uid,owner,emergency,playing,peerSong){
 if(!c||row?.room_id!==c.room_id||row?.payload?._tg86Generation!==c.generation||(row.payload?._tg30Generation??null)!==(emergency??null))return false;
 const k=c.role,kind=row.kind;
 if(row._ownerDevice===true){if(row.sender_id!==uid||row.receiver_id!==uid||uid!==owner)return false;if(k==='display'){if(row.sender_role!=='remote'||row.receiver_role!=='host'||!remote.has(kind))return false;}else if(k==='remote'){if(row.sender_role!=='host'||row.receiver_role!=='remote'||!(display.has(kind)||kind==='host-remote-ack'))return false;}else return false;}
 else {if(row.receiver_id!==uid)return false;if(k==='member'){if(row.sender_id!==owner||!display.has(kind))return false;}else if(['local','display'].includes(k)){if(row.sender_id===owner||!member.has(kind))return false;}else return false;}
 if(rtc.has(kind)){const s=row.payload._tg120Song;if(!uuid(s)||s!==playing&&!(kind==='bye'&&s===peerSong))return false;}
 return true;
}
const api=Object.freeze({normalize,stamp,accepts});if(typeof module==='object'&&module.exports)module.exports=api;else root.TG120_ROOM_TRANSPORT=api;
})(typeof window==='object'?window:globalThis);
