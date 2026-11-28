/* C120.14: integração de pareamento. Flag fechada até QA coordenado. */
(function(w){'use strict';
const enabled=()=>w.TEM_GOGO_CONFIG?.TG120_DEVICE_UI_ALLOWED===true,ctx=()=>w.TG_APP_CONTEXT;
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const token=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v),need=b=>{if(!b)throw Error('Controle não confirmado.');};
const active=new Set('draft registration qualifying bracket intermission technical_intermission completed cancelled'.split(' '));
let terminal=false;
const prod=new Set('open_registration host_competes lock_roster freeze_seeds freeze_bracket prepare_stage complete_stage open_vote enter_technical exit_technical open_reentry cancel_unstarted finalize_podium close_no_champion extend_vote close_vote commit_result start_rematch pause_vote resume_vote invalidate_performance retry_invalidated apply_walkover verify_reentry close_reentry music_add music_remove music_suggest music_resolve music_prepare review_ready access_decision decide_member save_battle resume_battle prepare_cancel cancel_battle close_battle_room'.split(' '));
const screen=new Set('bind_live capture_performance open_competitive_stage reserve_room'.split(' '));
let scope=null,view=null,verified=0,job=null,qr=null,box=null,lastPoll=0,feedback='',change=null,signature='',incoming=false;
function normalize(d){need(d&&['unpaired','revoked','local','waiting','pending','paired'].includes(d.state));
 if(['unpaired','revoked'].includes(d.state)){need(d.device==='local'&&d.paired===false);return {state:d.state,device:'none',generation:null,expires_at:null,production:false,display:false};}
 if(d.device==='other'){need(d.paired===false&&d.generation==null&&d.expires_at==null);return {state:d.state,device:'other',generation:null,expires_at:null,production:false,display:false};}
 need(['display','remote'].includes(d.device)&&uuid(d.generation)&&typeof d.expires_at==='string'&&Number.isFinite(Date.parse(d.expires_at)));
 need(d.paired===undefined||d.paired===(d.state==='paired'));need(!['local','waiting'].includes(d.state)||d.device==='display');
 const live=Date.parse(d.expires_at)>Date.now();return {state:d.state,device:d.device,generation:d.generation,expires_at:d.expires_at,production:live&&(d.state==='local'&&d.device==='display'||d.state==='paired'&&d.device==='remote'),display:live&&d.device==='display'};
}
function authScope(f){const a=ctx(),u=a?.getUser(),c=a?.getClient(),s=a?.getDeviceScope();need(enabled()&&uuid(f)&&uuid(u?.id)&&u.is_anonymous===false&&c&&s);return {f,u:u.id,c,s};}
function same(a){const c=ctx();return enabled()&&a&&a.c===c?.getClient()&&a.u===c?.getUser()?.id&&c?.getUser()?.is_anonymous===false&&a.s===c?.getDeviceScope();}
function current(f){return scope?.f===f&&same(scope)&&view&&navigator.onLine!==false&&Date.now()>=verified&&Date.now()-verified<=10000&&(!view.expires_at||Date.parse(view.expires_at)>Date.now())?view:null;}
function access(f,a){if(!enabled()||!prod.has(a)&&!screen.has(a))return true;const d=current(f);return prod.has(a)?d?.production===true:d?.display===true;}
function reset(){terminal=false;scope=null;view=null;verified=0;qr=null;feedback='';lastPoll=0;job=null;signature='';box?.remove();box=null;change=null;}
const key=d=>d?[d.state,d.device,d.generation,d.production,d.display].join(':'):'unconfirmed';
function notify(){const k=key(scope&&current(scope.f));if(k!==signature){signature=k;change?.();}}
function el(t,v){const e=document.createElement(t);if(v!==undefined)e.textContent=v;return e;}
function paint(){if(!box?.isConnected||!scope)return;
 const d=current(scope.f),b=box,wasOpen=b.querySelector('details')?.open===true,prior=b.querySelector('textarea')?.value||'',focused=b.querySelector('textarea')===document.activeElement;b.replaceChildren();b.className='tg75-card tg120-device-card';b.append(el('h3','Aparelho de controle'));
 const say=t=>b.append(el('p',t));
 const btn=(t,fn)=>{const x=el('button',t);x.type='button';x.className='tg75-button';x.disabled=!!job;x.addEventListener('click',()=>{if(!x.disabled)void fn();});b.append(x);return x;};
 if(terminal){say(!d?'Conferindo o controle para encerrar o palco.':d.production?'Aparelho autorizado para encerramento oficial com MFA.':'Festival encerrado. Use o aparelho de produção autorizado para fechar o palco.');btn('Verificar controle',()=>refresh(true));if(feedback)say(feedback);return;}
 if(!d){say('Aguardando confirmação do aparelho.');btn('Verificar conexão',()=>refresh(true));}
 else if(d.device==='other'){say('Esta Batalha já tem uma telona autorizada. No celular, leia o QR de controle na telona. Se perdeu a telona, use a recuperação abaixo.');}
 else if(['unpaired','revoked'].includes(d.state)){say('Use este aparelho como telona, com ou sem celular de controle.');btn('Controlar nesta tela',()=>act('local'));btn('Conectar meu celular',()=>act('issue'));}
 else if(d.state==='local'){say('Controle e telona autorizados neste aparelho.');btn('Conectar celular por QR',()=>act('issue'));}
 else if(['waiting','pending'].includes(d.state)){
 say(d.device==='remote'?'Pedido enviado. Aguarde a confirmação na telona.':d.state==='pending'?'Pedido recebido. Autorize somente se for seu celular.':'Leia o QR com seu celular e entre na mesma conta.');
 if(d.device==='display'&&d.state==='pending')btn('Autorizar meu celular',()=>act('approve',d.generation));
 if(d.device==='display'&&d.state==='waiting'){if(qr&&qr.generation===d.generation&&Date.now()<qr.until){const q=el('div');q.className='tg115b-qr';if(w.QRCode)try{new w.QRCode(q,{text:qr.url,width:180,height:180});}catch{}b.append(q);
 btn('Copiar link de controle',async()=>{if(!qr||Date.now()>=qr.until)return;try{await navigator.clipboard.writeText(qr.url);}catch{ctx()?.notifyAccess?.('Não foi possível copiar. Leia o QR com a câmera.');}});say('QR de controle: até 90 segundos. Não é o convite da plateia.');
 }else btn('Gerar novo QR',()=>act('issue'));}
 btn('Cancelar pareamento',()=>act('revoke',d.generation));
 }else if(d.state==='paired'){say(d.device==='display'?'Telona autorizada. A produção está no celular.':'Celular autorizado para controlar a produção.');btn('Desconectar celular',()=>act('revoke',d.generation));}
 if(d&&d.device==='other'&&!job){const details=el('details'),summary=el('summary','Perdi acesso à telona anterior'),form=el('form'),label=el('label','Conte brevemente o que aconteceu'),reason=el('textarea');reason.value=prior;reason.required=true;reason.minLength=20;reason.maxLength=500;label.append(reason);const submit=el('button','Confirmar recuperação');submit.type='submit';submit.className='tg75-button';form.append(label,submit);const security=el('button','1. Confirmar minha identidade');security.type='button';security.className='tg75-button';security.addEventListener('click',()=>w.TG75_BATTLE_PANEL?.openSecurity());details.append(summary,el('p','Use a verificação em duas etapas: um código de seis números gerado no aplicativo autenticador da sua conta.'),security,el('p','2. Saia da conta na telona anterior, volte aqui e explique por que perdeu o acesso. Nenhuma música será retomada automaticamente.'),form);details.open=wasOpen;b.append(details);if(focused&&wasOpen)reason.focus();form.addEventListener('submit',e=>{e.preventDefault();if(form.reportValidity())void recover(reason.value);});}
 if(feedback){const p=el('p',feedback);p.setAttribute('role','status');b.append(p);}
}
async function rpc(a,n,p){need(same(a));let timer;try{const r=await Promise.race([a.c.rpc(n,p),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),8000);})]);need(same(a)&&r);if(r.error)throw Error(String(r.error.message||'Controle não confirmado.'));return r.data;}finally{clearTimeout(timer);}}
async function perform(work){if(terminal||job||!scope||!same(scope))return;const a=scope,ticket={};job=ticket;feedback='';paint();try{const r=await work(a);need(job===ticket&&scope===a&&same(a));view=r.d;verified=Date.now();qr=r.qr||null;feedback=r.message||'';}catch(e){if(job===ticket&&scope===a){view=null;verified=0;qr=null;const m=String(e?.message||'');feedback=m.includes('TG120_ACTIVE_SHOW')?'Aguarde a apresentação ou votação terminar para trocar o controle.':m.includes('TG120_RECOVERY_PREVIOUS_SESSION')?'Saia da conta na telona anterior antes de recuperar.':m.includes('TG120_RECOVERY')?'Confirme sua identidade nas opções de segurança antes de recuperar.':m.includes('TG120_PAIR_OCCUPIED')?'Outra telona está vinculada. Volte ao aparelho anterior ou recupere o controle.':'A operação não foi confirmada. Atualize o estado antes de tentar novamente.';}}finally{if(job===ticket){job=null;paint();notify();}}}
async function act(action,g){return perform(async a=>{const p=['approve','revoke'].includes(action)?{generation:g}:{};if('generation'in p)need(uuid(g));
 const raw=await rpc(a,'tg120_control',{p_action:action,p_festival:a.f,p_payload:p}),d=normalize(raw);
 if(action==='local')need(d.state==='local'&&d.device==='display'&&d.production&&d.display);
 if(action==='issue'){need(d.state==='waiting'&&d.device==='display'&&token(raw.token));const u=new URL('./',location.href);need(u.protocol==='https:');u.hash='tg120-control='+a.f+'.'+raw.token;return {d,qr:{url:u.href,generation:d.generation,until:Date.parse(d.expires_at)}};}
 if(action==='approve')need(d.state==='paired'&&d.device==='display'&&d.generation===g);if(action==='revoke'){need(d.state==='revoked');return {d,message:'Celular desconectado. Na telona original, toque em Controlar nesta tela.'};}return {d};});}
async function recover(reason){if(typeof reason!=='string'||reason.trim().length<20||reason.trim().length>500)return;return perform(async a=>{const d=await rpc(a,'tg120_recover_device',{p_festival:a.f,p_confirm:true,p_reason:reason.trim()});need(d?.recovered===true&&d.state==='local'&&d.device==='display'&&d.automatic_playback===false&&d.automatic_retry===false);return {d:normalize(d),message:'Aparelho recuperado. Confira a etapa antes de continuar.'};});}
async function refresh(force=false){if(!scope||job)return;const a=scope;if(!same(a)){reset();return;}if(document.hidden&&!force)return;if(!force&&Date.now()-lastPoll<4500)return;const ticket={},started=Date.now();job=ticket;lastPoll=started;
 try{const raw=await rpc(a,'tg120_control',{p_action:'status',p_festival:a.f,p_payload:{}});need(job===ticket&&scope===a&&Date.now()-started<=10000);const d=normalize(raw);view=d;verified=Date.now();if(qr&&(d.state!=='waiting'||d.generation!==qr.generation||Date.now()>=qr.until))qr=null;feedback='';}
 catch{if(job===ticket&&scope===a){view=null;verified=0;qr=null;feedback='Não foi possível confirmar o aparelho.';}}
 finally{if(job===ticket){job=null;if(key(current(a.f))!==signature||!box?.querySelector('h3'))paint();notify();}}}
function mount({festival,phase,controller,anchor,onChange}){if(!enabled()||!controller||!active.has(phase)||!uuid(festival)||!anchor?.isConnected){if(scope||box)reset();return;}
 let a;try{a=authScope(festival);}catch{reset();return;}if(!scope||scope.f!==a.f||scope.u!==a.u||scope.s!==a.s||scope.c!==a.c){reset();scope=a;}const ended=['completed','cancelled'].includes(phase),changed=ended!==terminal;terminal=ended;change=onChange;if(!box?.isConnected){box=el('section');box.setAttribute('aria-label','Aparelho de controle');anchor.before(box);paint();}else if(changed)paint();void refresh();}
function tick(){if(!scope)return;if(!same(scope)||!box?.isConnected){reset();return;}if(!current(scope.f)&&signature!=='unconfirmed'){qr=null;paint();notify();}void refresh();}
const hasIncoming=()=>enabled()&&w.TG120_CONTROL_CAPTURE?.has()===true;
async function offerIncoming(){if(!hasIncoming()||incoming||ctx()?.getUser()?.is_anonymous!==false||!ctx()?.getDeviceScope())return false;incoming=true;const p=w.TG120_CONTROL_CAPTURE.take();
 try{if(!p)return false;const a=authScope(p.festival_id);need(token(p.token));if(!await w.TG_UI.confirm('Solicitar controle neste celular? A telona ainda precisa autorizar.',{title:'Controle da Batalha',confirmText:'Solicitar controle'}))return false;need(same(a));const d=normalize(await rpc(a,'tg120_control',{p_action:'request',p_festival:a.f,p_payload:{token:p.token}}));need(d.state==='pending'&&d.device==='remote');await w.TG75_BATTLE_PANEL?.open({intro:false,festival:a.f});return true;}
 catch{ctx()?.notifyAccess?.('Pareamento não confirmado. Peça um novo QR de controle.');return false;}finally{incoming=false;}}
w.addEventListener('offline',()=>{view=null;verified=0;qr=null;paint();notify();});w.addEventListener('pagehide',()=>{reset();w.TG120_CONTROL_CAPTURE?.discard();});
w.TG120_DEVICE_UI=Object.freeze({enabled,mount,tick,reset,current,access,hasIncoming,offerIncoming,normalize});
})(window);
