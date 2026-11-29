/* C120.16: display-only cinematic layer using official server identifiers. */
(function(root){'use strict';
const uid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
const avatars={urbano:'cantor-urbano.png',esporte:'cantor-esporte.png',ruiva:'cantora-ruiva.png',oculos:'cantora-oculos.png'};
const array=v=>Array.isArray(v)?v:[];
const known=['draft','registration','qualifying','bracket','intermission','technical_intermission','completed','completed_no_champion','cancelled'];
function normalize(d,f){
 if(d?.version!==1||d.festival_id!==f||!uid(f)||!known.includes(d.state)||!Array.isArray(d.members)||!Array.isArray(d.matches)||!Array.isArray(d.seeds))throw Error('Espetáculo não confirmado.');
 const people=new Map();
 for(const m of d.members){if(!uid(m?.member_id)||people.has(m.member_id)||typeof m.name!=='string')throw Error('Elenco inválido.');people.set(m.member_id,{id:m.member_id,name:m.name.slice(0,120),avatar:Object.hasOwn(avatars,m.avatar_key)?avatars[m.avatar_key]:null,competitor:m.competitor===true});}
 const matches=new Map(),byFixture=new Map();
 for(const m of d.matches){if(!uid(m?.match_id)||matches.has(m.match_id)||!Number.isInteger(m.attempt)||m.attempt<1||typeof m.state!=='string')throw Error('Confronto inválido.');const x={...m,winner:m.state==='completed'&&uid(m.winner)&&[m.a,m.b].includes(m.winner)?m.winner:null};matches.set(m.match_id,x);if(typeof m.fixture_key==='string'){if(byFixture.has(m.fixture_key))throw Error('Confronto duplicado.');byFixture.set(m.fixture_key,x);}}
 const seeds=new Map();for(const s of d.seeds){if(!Number.isInteger(s.seed)||s.seed<1||s.seed>12||seeds.has(s.seed)||!uid(s.member_id))throw Error('Classificação inválida.');seeds.set(s.seed,s.member_id);}
 const p=d.plan,fixtures=array(p?.fixtures),plan=p&&p.layout_version==='seeded_tree_v1'&&Number.isInteger(p.contestants)&&p.contestants>=2&&p.contestants<=12&&[2,4,8,16].includes(p.bracket_size)&&fixtures.length>0&&fixtures.length<=12?{...p,fixtures}:null;
 const podium=d.state==='completed'&&d.podium?.status==='awarded'&&d.podium.winner_source==='official_results_only'&&typeof d.podium.gold==='string'&&typeof d.podium.silver==='string'&&Array.isArray(d.podium.bronze)&&d.podium.bronze.every(n=>typeof n==='string')?d.podium:null;
 return {f,state:d.state,version:d.state_version,people,matches,byFixture,seeds,plan,podium};
}
const name=(m,id)=>m.people.get(id)?.name||'A definir';
function fighter(m,id){const p=m.people.get(id);return '<div class="tg120-fighter">'+(p?.avatar?'<img src="./'+p.avatar+'" alt="">':'<span class="tg120-avatar">'+esc((p?.name||'?').slice(0,1))+'</span>')+'<strong>'+esc(p?.name||'A definir')+'</strong></div>';}
function bracket(m){
 const p=m.plan;if(!p)return '';
 const fixtures=p.fixtures,keys=new Set(fixtures.map(f=>f?.key));
 if(keys.size!==fixtures.length||fixtures.some(f=>!f||typeof f.key!=='string'||!Number.isInteger(f.round)||f.round<1||f.round>4||!Number.isInteger(f.pair)||f.pair<1||f.pair>8||!['elimination','final','bronze'].includes(f.kind)||![f.left,f.right].every(s=>s&&(s.kind==='seed'?Number.isInteger(s.seed_no)&&s.seed_no>=1&&s.seed_no<=12:['winner','loser'].includes(s.kind)&&keys.has(s.fixture)&&s.fixture!==f.key))))return '<p>Chave oficial aguardando confirmação.</p>';
 const source=s=>s.kind==='seed'?name(m,m.seeds.get(s.seed_no)):'A definir';
 const rounds=Math.log2(p.bracket_size),nodes=fixtures.filter(f=>f.kind!=='bronze'),pos=f=>({x:10+(f.round-1)*240,y:18+(f.pair-.5)*2**(f.round-1)*96-36});
 const paths=nodes.flatMap(f=>[f.left,f.right].filter(s=>s.kind==='winner').map(s=>{const q=nodes.find(q=>q.key===s.fixture);if(!q||q.round>=f.round)return '';const a=pos(q),b=pos(f);return '<path d="M'+(a.x+210)+' '+(a.y+36)+' H'+(a.x+225)+' V'+(b.y+36)+' H'+b.x+'" stroke="#c58bff" stroke-width="2" fill="none"/>';})).join('');
 const cards=nodes.map(f=>{const a=pos(f),x=m.byFixture.get(f.key),win=x?.winner;const line=(id,s)=>esc(Array.from(id?name(m,id):source(s)).slice(0,24).join(''));return '<g><rect x="'+a.x+'" y="'+a.y+'" width="210" height="72" rx="10" fill="#24162f" stroke="'+(win?'#ffd166':'#8d68b2')+'"/><text x="'+(a.x+10)+'" y="'+(a.y+15)+'" fill="#cab0e4" font-size="10">'+esc(f.kind==='final'?'FINAL':f.key)+'</text><text x="'+(a.x+10)+'" y="'+(a.y+35)+'" fill="'+(win&&win===x?.a?'#ffd166':'#fff')+'" font-size="13">'+(win&&win===x?.a?'★ ':'')+line(x?.a,f.left)+'</text><text x="'+(a.x+10)+'" y="'+(a.y+55)+'" fill="'+(win&&win===x?.b?'#ffd166':'#fff')+'" font-size="13">'+(win&&win===x?.b?'★ ':'')+line(x?.b,f.right)+'</text></g>';}).join('');
 const bronze=fixtures.find(f=>f.kind==='bronze'),b=bronze&&m.byFixture.get(bronze.key);
 const mobile=nodes.slice().sort((a,b)=>a.round-b.round||a.pair-b.pair).map(f=>{const x=m.byFixture.get(f.key),label=f.kind==='final'?'Final':'Rodada '+f.round+' · Duelo '+f.pair;return '<article><small>'+esc(label)+'</small>'+[[x?.a,f.left],[x?.b,f.right]].map(([id,s])=>'<span'+(id&&x?.winner===id?' class="tg120-bracket-winner"':'')+'>'+esc(id?name(m,id):source(s))+'</span>').join('')+'</article>';}).join('');
 return '<div class="tg120-official-bracket"><svg role="img" aria-label="Chave oficial da Batalha" viewBox="0 0 '+(rounds*240)+' '+(p.bracket_size*48+28)+'">'+paths+cards+'</svg><div class="tg120-bracket-rounds">'+mobile+'</div>'+(bronze?'<p>🥉 Bronze: '+esc(b?.a?name(m,b.a):'A definir')+' × '+esc(b?.b?name(m,b.b):'A definir')+(b?.winner?' · Vencedor: '+esc(name(m,b.winner)):'')+'</p>':'')+'</div>';
}
function lineup(m){return [...m.matches.values()].map(x=>({id:x.match_id,kind:x.kind,stage:x.stage_order,state:x.state,names:[name(m,x.a),...(x.b?[name(m,x.b)]:[])],hit:typeof x.hit==='string'?x.hit:'',winner:x.winner?name(m,x.winner):null}));}
function scene(m,workspace,now=Date.now()){
 if(!m||workspace?.festival?.id!==m.f||workspace.festival.state!==m.state)return null;
 const ms=[...m.matches.values()],active=ms.filter(x=>x.state==='singing');if(active.length)return null;
 const ws=array(workspace.voting_windows).filter(w=>!w.result_confirmed&&['open','closed','paused'].includes(w.state));
 const ready=ms.filter(x=>x.state==='ready'),last=ms.filter(x=>x.winner).at(-1);
 let key='',html='';
 if(m.podium){key='podium';html='<h2>Grande premiação</h2><div class="tg120-podium">'+[['🥉',...m.podium.bronze],['🥈',m.podium.silver],['🥇',m.podium.gold]].flatMap(([medal,...ns])=>ns.map(n=>'<div><b>'+medal+'</b><strong>'+esc(n)+'</strong></div>')).join('')+'</div>';}
 else if(m.state==='completed_no_champion'||m.state==='cancelled'){key=m.state;html='<h2>Espetáculo encerrado</h2><p>Sem premiação confirmada.</p>';}
 else if(ws.length===1){const w=ws[0],match=m.matches.get(w.match_id);if(!match)return null;key='vote:'+w.id+':'+w.state;html='<h2>'+(w.state==='open'?'Hora das estrelas!':w.state==='paused'?'Votação pausada':'E quem vai avançar?')+'</h2><div class="tg120-versus">'+fighter(m,match.a)+(match.b?'<b>VS</b>'+fighter(m,match.b):'')+'</div>'+(w.state==='open'&&Number.isFinite(Date.parse(w.deadline_at))?'<p data-tg120-vote-end="'+esc(w.deadline_at)+'">'+Math.max(0,Math.ceil((Date.parse(w.deadline_at)-now)/1000))+' s</p>':'');}
 else if(ws.length>1)return null;
 else if(['intermission','technical_intermission'].includes(m.state)){key=m.state;html='<h2>Intervalo</h2><p>Aguarde a orientação da produção.</p>';}
 else if(ms.some(x=>x.state==='result_pending')){const x=ms.find(x=>x.state==='result_pending');key='evaluation:'+x.match_id;html='<h2>Avaliação da apresentação</h2><div class="tg120-versus">'+fighter(m,x.a)+(x.b?'<b>VS</b>'+fighter(m,x.b):'')+'</div><p>Aguarde a confirmação oficial e a abertura da votação.</p>';}
 else if(ready.length>=1){const x=ready[0];key='ready:'+x.match_id+':'+x.attempt;html='<small>'+esc(x.kind==='qualifier'?'Classificatória':x.kind==='final'?'Grande final':'Duelo de estrelas')+'</small><div class="tg120-versus">'+fighter(m,x.a)+(x.b?'<b>VS</b>'+fighter(m,x.b):'')+'</div>'+(x.hit?'<div class="tg120-hit"><small>O hit confirmado é…</small><h3>'+esc(x.hit)+'</h3></div>':'');}
 else if(last){key='result:'+last.match_id+':'+last.attempt+':'+last.winner;html='<small>Resultado oficial</small><h2>Uma estrela avançou!</h2>'+fighter(m,last.winner);}
 else {key=m.state+':waiting';html='<h2>'+(['draft','registration'].includes(m.state)?'Todo mundo no camarim!':'O espetáculo continua')+'</h2><p>Aguarde a próxima chamada oficial.</p>';}
 if(m.plan&&!ready.length&&!ws.length&&!m.podium&&!last&&!ms.some(x=>x.state==='result_pending'))html+=bracket(m);
 return {key:m.f+':'+key,html,ready:key.startsWith('ready:'),duel:key.startsWith('ready:')&&!!ready[0]?.b,hit:key.startsWith('ready:')?(ready[0]?.hit||''):''};
}
const api=Object.freeze({normalize,bracket,scene,fighter,lineup});
if(typeof module==='object'&&module.exports){module.exports=api;return;}
root.TG120_OFFICIAL_SHOW=api;
let job=null,shown=null,at=0,pending=null,layer=null,voice=null,voiceTimer=null,caption=null,lastKey='',currentSnapshot=null,currentModel=null,currentScene=null,sequence=null;
const ctx=()=>root.TG_APP_CONTEXT;
function scope(){const a=ctx(),t=a?.getBattleTransport?.(),s=a?.getBattleShowAudio?.();return root.TEM_GOGO_CONFIG?.TG120_DEVICE_UI_ALLOWED===true&&s&&t&&['local','display'].includes(t.role)&&t.room_id===s.room&&!document.querySelector('dialog[open]')?{room:s.room,uid:s.uid,epoch:s.epoch,g:t.generation,f:t.festival_id,c:a.getClient(),auth:a.getDeviceScope()}:null;}
const same=a=>{const b=scope();return !!a&&!!b&&['room','uid','epoch','g','f','c','auth'].every(k=>a[k]===b[k]);};
function stopVoice(){clearTimeout(voiceTimer);voiceTimer=null;const v=voice;voice=null;if(v)try{v.onended=null;v.onerror=null;v.ontimeupdate=null;v.pause();v.removeAttribute('src');v.load();}catch{}if(caption)caption.textContent='';const presenter=layer?.querySelector('.tg120-presenter');if(presenter)presenter.hidden=true;}
function clear(){job=null;pending=null;shown=null;currentSnapshot=null;currentModel=null;currentScene=null;at=0;lastKey='';sequence=null;stopVoice();layer?.remove();layer=null;caption=null;delete document.body.dataset.tgFestivalReveal;}
function reveal(n){if(!sequence||!layer)return;sequence.phase=Math.max(sequence.phase,n);layer.dataset.reveal=String(sequence.phase);if(currentScene?.ready)document.body.dataset.tgFestivalReveal=String(sequence.phase);}
function intents(a,m,w){
 const media={media:[...m.matches.values()].filter(x=>x.hit&&x.kind!=='qualifier').map(x=>({match_id:x.match_id,attempt_no:x.attempt,origin:x.attempt===1?'duel_initial':'rematch'}))};
 const list=root.TG75_BATTLE_PANEL?.stageIntents?.(w,media)||[];
 const order={battle_final:0,battle_confronto:1,battle_sorteio:2};
 return list.slice().sort((x,y)=>(order[x.event]??0)-(order[y.event]??0));
}
function paint(x,a){
 if(!same(a)||!x){clear();return;}const host=document.getElementById('video-placeholder');if(!host||host.hidden){clear();return;}
 if(!layer?.isConnected){layer=document.createElement('section');layer.className='tg120-stage-cinema';layer.setAttribute('aria-label','Espetáculo do Festival');host.append(layer);}
 const previousScene=currentScene;currentScene=x;
 if(x.key!==lastKey){
   pending=null;stopVoice();lastKey=x.key;
   sequence={key:x.key,phase:x.ready?0:3,done:new Set(),failed:new Map(),created:Date.now(),complete:!x.ready};
   layer.innerHTML='<div class="tg120-presenter" hidden><img src="./diva-busto.png" alt="Diva Gogó"><strong>DIVA GOGÓ</strong></div><div class="tg120-stage-scene">'+x.html+'</div><p class="tg120-stage-caption" aria-live="polite"></p>';
   caption=layer.querySelector('.tg120-stage-caption');layer.dataset.ready=String(x.ready);layer.dataset.duel=String(x.duel);if(!x.ready)delete document.body.dataset.tgFestivalReveal;reveal(sequence.phase);
 }else if(x.ready&&previousScene?.hit!==x.hit){if(sequence.phase===3&&x.hit){sequence.phase=2;sequence.complete=false;sequence.visual=false;reveal(2);}layer.querySelector('.tg120-stage-scene').innerHTML=x.html;}else if(!x.ready&&!voice&&!pending&&sequence?.html!==x.html){layer.querySelector('.tg120-stage-scene').innerHTML=x.html;}
 if(sequence)sequence.html=x.html;
}
function valid(a){return same(a)&&shown&&Date.now()-at<=10000&&Date.now()>=at;}
function remaining(a,m,w){return intents(a,m,w).filter(i=>!sequence?.done.has(i.key)&&!root.TG75_BATTLE_PANEL?.stageCueSeen(a.uid,i.key));}
function scheduleVisual(a,seq){if(seq.visual)return;seq.visual=true;const born=Date.now();const advance=()=>{if(sequence!==seq||!valid(a))return;const dt=Date.now()-born;reveal(dt>=2400?3:dt>=1400?2:1);if(dt>=2400){seq.complete=true;return;}setTimeout(advance,500);};advance();}
async function speak(a,m,w){
 const studio=root.TG74_DIVA_STUDIO,panel=root.TG75_BATTLE_PANEL,seq=sequence;
 if(!seq||voice||voiceTimer||pending||!valid(a)||studio?.isBusy?.())return;
 const list=remaining(a,m,w);
 if(currentScene?.ready&&list.length)seq.complete=false;
 if(studio?.getAuto()!==true){if(currentScene?.ready)scheduleVisual(a,seq);return;}
 if(!list.length){if(currentScene?.ready&&!seq.complete){if(seq.phase>=3)seq.complete=true;else scheduleVisual(a,seq);}return;}
 const intent=list[0],retry=seq.failed.get(intent.key);if(retry&&Date.now()-retry.at<2500)return;
 if(!studio.isUnlocked()&&currentScene?.ready&&Date.now()-seq.created<5000)return;
 const k={};pending=k;
 const active=()=>sequence===seq&&valid(a)&&currentModel&&currentSnapshot&&intents(a,currentModel,currentSnapshot).some(i=>i.key===intent.key);
 const finish=()=>{if(sequence!==seq||seq.done.has(intent.key))return;stopVoice();seq.done.add(intent.key);panel.markStageCue(a.uid,intent.key);if(intent.event==='battle_confronto')reveal(2);if(['battle_sorteio','battle_classificatoria'].includes(intent.event))reveal(3);if(!remaining(a,currentModel,currentSnapshot).length&&currentScene?.ready){reveal(3);seq.complete=true;}if(valid(a))setTimeout(()=>{if(sequence===seq&&currentModel&&currentSnapshot)void speak(a,currentModel,currentSnapshot);},300);};
 const effect=()=>{if(!active()){stopVoice();return;}stopVoice();if(intent.event==='battle_confronto')reveal(2);if(['battle_sorteio','battle_classificatoria'].includes(intent.event))reveal(3);
   const file=({battle_apuracao:'./pop-suspense.wav',battle_sorteio:'./whoosh.mp3',battle_confronto:'./transition.mp3',battle_final:'./pop-vinheta.wav'})[intent.event];
   if(!file||document.body.classList.contains('effects-off')||!(studio.getPopVolume()>0)||!studio.isUnlocked()){finish();return;}
   const e=new Audio(new URL(file,document.baseURI).href);voice=e;e.volume=studio.getPopVolume()/100;e.onended=finish;e.onerror=finish;voiceTimer=setTimeout(finish,10000);Promise.resolve(e.play()).catch(finish);
 };
 try{
   const req=a.c.rpc('tg48_battle_cue',{p_room:a.room,p_festival:a.f,p_event:intent.event,p_match:intent.match,p_attempt:intent.attempt,p_window:intent.window});let timer;let r;
   try{r=await Promise.race([req,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('cue timeout')),5000);})]);}finally{clearTimeout(timer);}
   if(pending!==k||!active())return;
   const v=root.TG74_VOICES?.find(v=>v.id===intent.id&&r.data?.id===v.id);
   if(r.error||!v||typeof r.data.caption!=='string'||r.data.caption.length<3||r.data.caption.length>600)throw Error('cue not confirmed');
   if(caption)caption.textContent=r.data.caption;
   if(['battle_abertura','battle_classificatoria','battle_final'].includes(intent.event)){const presenter=layer?.querySelector('.tg120-presenter');if(presenter)presenter.hidden=false;}
   if(intent.event==='battle_confronto')reveal(1);
   if(!studio.isUnlocked()||!(studio.getVolume()>0)||document.body.classList.contains('tg93-voice-previews-off')){voiceTimer=setTimeout(effect,4500);return;}
   const clip=new Audio(new URL(v.file,document.baseURI).href);voice=clip;clip.volume=studio.getVolume()/100;
   clip.ontimeupdate=()=>{if(!active()){stopVoice();return;}if(intent.event==='battle_confronto'&&Number.isFinite(clip.duration)&&clip.currentTime>=clip.duration*.55)reveal(2);};
   clip.onended=effect;clip.onerror=effect;voiceTimer=setTimeout(effect,90000);
   try{await clip.play();}catch{if(active()){stopVoice();if(caption)caption.textContent=r.data.caption;const presenter=layer?.querySelector('.tg120-presenter');if(presenter&&['battle_abertura','battle_classificatoria','battle_final'].includes(intent.event))presenter.hidden=false;voiceTimer=setTimeout(effect,4500);}}
 }catch{if(pending===k&&sequence===seq){const count=(retry?.count||0)+1;seq.failed.set(intent.key,{count,at:Date.now()});if(count>=2){seq.done.add(intent.key);if(currentScene?.ready&&!remaining(a,m,w).length)scheduleVisual(a,seq);}}}
 finally{if(pending===k)pending=null;}
}
async function refresh(confirmed=null){
 const a=scope();if(!a){clear();return;}if(job)return;
 if(confirmed){const m=confirmed.model,w=confirmed.workspace;if(m?.f!==a.f||w?.festival?.id!==a.f||m.state!==w.festival.state||String(m.version)!==String(w.festival.state_version))return;const x=scene(m,w);if(!x){clear();return;}shown=a;at=Date.now();currentSnapshot=w;currentModel=m;paint(x,a);void speak(a,m,w);return;}
 const k={};job=k;let timer;const started=Date.now();
 try{const rs=await Promise.race([Promise.all([a.c.rpc('tg120_show_state',{p_festival:a.f}),a.c.rpc('tg30_battle_workspace',{p_festival:a.f})]),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),4500);})]);
 if(job!==k||!same(a)||rs.some(r=>r.error)||Date.now()-started>4500)return;
 const m=normalize(rs[0].data,a.f),w=rs[1].data;if(w?.workspace_version!==1||w.festival?.id!==a.f||w.festival.state!==m.state||String(w.festival.state_version)!==String(m.version))throw Error('Estado divergente.');
 const x=scene(m,w);if(!x){clear();return;}shown=a;at=Date.now();currentSnapshot=w;currentModel=m;paint(x,a);void speak(a,m,w);
 }catch{if(job===k)clear();}finally{clearTimeout(timer);if(job===k)job=null;}
}
root.TG120_STAGE_SHOW=Object.freeze({refresh,clear,isSpeaking:()=>!!voice,isCuePending:()=>!!(pending||voice||voiceTimer||sequence&&currentScene?.ready&&!sequence.complete),isRevealing:()=>!!(sequence&&currentScene?.ready&&!sequence.complete)});
setInterval(()=>{if(!shown)return;if(!valid(shown)){clear();return;}if(layer){const el=layer.querySelector('[data-tg120-vote-end]');if(el)el.textContent=Math.max(0,Math.ceil((Date.parse(el.dataset.tg120VoteEnd)-Date.now())/1000))+' s';}if(voice&&(!root.TG74_DIVA_STUDIO?.isUnlocked()||root.TG74_DIVA_STUDIO?.getAuto()!==true))stopVoice();if(!voice&&!pending&&!voiceTimer&&currentModel&&currentSnapshot)void speak(shown,currentModel,currentSnapshot);},500);
root.addEventListener('offline',clear);root.addEventListener('pagehide',clear);
})(typeof window==='object'?window:globalThis);
