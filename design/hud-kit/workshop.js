import '../../src/style.css';
import '../../src/game.css';
import '../../src/hud-kit.css';
import './workshop.css';
import {mountHudPieces,playerCard,regionBadge,HUD_PIECES} from '../../src/hud-pieces.js';
import {REGIONS} from '../../src/data.js';
const $=s=>document.querySelector(s),stage=$('#app');
mountHudPieces(stage);
const original={phase:$('.phase'),hint:$('#coach'),tray:$('#tray-content'),references:$('.board-strip'),map:$('.camera-controls'),preview:$('#map-actions')};
original.hint.hidden=false;original.hint.querySelector('#tip-title').textContent='Blue · Begin a new group';original.hint.querySelector('#tip-text').textContent='Turn New start ON to place away from your numbers. Confirming spends one of your two starts.';
original.phase.querySelector('#phase-label').textContent='BLUE · ROUND 4';original.phase.querySelector('#instruction').textContent='Place 3 · Tidebreak';
original.tray.innerHTML='<div class="dock-title">Your pile · 1/3 used</div><div class="dice">'+REGIONS.slice(0,3).map((r,i)=>`<button class="die" data-hud-piece="die" style="--die:${r.color}" aria-label="Sample ${r.name} ${i}"><span>${i}</span><small>${r.name.split(' ')[0]}</small></button>`).join('')+'</div><p class="choice-hint">Choose a die to use.</p><button class="primary" data-hud-piece="primary-action">FINISH PILE</button>';
original.preview.hidden=false;original.preview.style.visibility='visible';original.preview.innerHTML='<b>Place 3 · preview</b><small>Spends 1 New start · treasure</small><div><button aria-label="Cancel sample preview">✕</button><button class="primary">✓ Place 3</button></div>';
const sampleRegion=REGIONS.map((r,i)=>regionBadge(r,{strength:[i+2,i],reward:[3,i%2?2:3],slots:i%2?[0]:[0,1]})).join('');
const samples=[
 ['score-red','Red clan score',playerCard({seat:0,name:'Red',earned:4,projected:13,active:false})],
 ['score-blue','Blue clan score',playerCard({seat:1,name:'Blue',earned:3,projected:11,active:true})],
 ['regions','Six region badges',`<div class="region-panel"><div class="region-heading">STRENGTH / REWARD · ● RED : ◆ BLUE</div><div id="regions">${sampleRegion}</div></div>`],
 ['turn','Turn banner',original.phase],['hint','Learning hint',original.hint],['tray','Dice and action tray',original.tray],['references','Reference tools',original.references],['map','Map tools',original.map],['preview','Map confirmation',original.preview],
 ['die','Individual die','<div class="dice"><button data-hud-piece="die" class="die" style="--die:#567f96"><span>3</span><small>Tidebreak</small></button></div>'],
 ['action','Action button','<button data-hud-piece="primary-action" class="primary">PLAY PILE A</button>'],
 ['card','Power project','<div class="direct-choices project-choices"><button data-hud-piece="ability-card"><b>Founding Flame</b><small>1/2 treasures · 1 more unlocks</small><span>Place 1 in any region. Connection or New start required.</span></button></div>'],
];
stage.replaceChildren();
const pieces=samples.map(([id,name,body])=>{const el=document.createElement('section');el.className='kit-piece';el.dataset.piece=id;el.setAttribute('aria-label',name);const handle=document.createElement('button');handle.className='piece-handle';handle.type='button';handle.textContent='⠿ '+name;handle.setAttribute('aria-label',`Move ${name}. Drag or use arrow keys.`);const content=document.createElement('div');content.className='piece-content';if(typeof body==='string')content.innerHTML=body;else content.append(body);el.append(handle,content);stage.append(el);const option=document.createElement('option');option.value=id;option.textContent=name;$('#piece-select').append(option);return {id,name,el,handle,x:0,y:0};});
let device='phone',selected=pieces[0],stack=1;
function choose(p){selected=p;$('#piece-select').value=p.id;pieces.forEach(q=>q.el.classList.toggle('selected-piece',q===p));p.el.style.zIndex=++stack;}
function move(p,x,y,announce=true){const maxX=Math.max(0,stage.clientWidth-p.el.offsetWidth),maxY=Math.max(0,stage.clientHeight-p.el.offsetHeight);p.x=Math.max(0,Math.min(maxX,x));p.y=Math.max(0,Math.min(maxY,y));p.el.style.left=p.x+'px';p.el.style.top=p.y+'px';if(announce)$('#workshop-status').textContent=`${p.name} moved. Layout only; your match is unchanged.`;}
function layout(next=device){device=next;const w=device==='phone'?Math.min(390,$('.stage-scroll').clientWidth):1280;stage.style.width=w+'px';stage.style.height=(device==='phone'?1400:900)+'px';const mobile={
 'score-red':[10,18,(w-30)/2],'score-blue':[(w+10)/2,18,(w-30)/2],regions:[10,125,w-20],turn:[10,520,w-20],hint:[10,625,w-20],tray:[10,800,w-20],references:[10,425,w-20],map:[10,250,75],preview:[Math.max(90,w-245),250,Math.min(230,w-100)],die:[10,1070,70],action:[95,1070,w-110],card:[10,1185,w-20]},desktop={
 'score-red':[40,30,180],'score-blue':[240,30,180],regions:[460,30,430],turn:[920,170,320],hint:[920,290,320],tray:[920,470,320],references:[40,700,320],map:[1130,30,90],preview:[550,300,240],die:[40,220,70],action:[150,220,200],card:[40,350,300]};
 pieces.forEach(p=>{const [x,y,width]=(device==='phone'?mobile:desktop)[p.id];p.el.style.width=width+'px';move(p,x,y,false);});$('#phone').setAttribute('aria-pressed',String(device==='phone'));$('#desktop').setAttribute('aria-pressed',String(device==='desktop'));$('#workshop-status').textContent=`${device==='phone'?'Phone':'Desktop'} sample layout. Drag handles or use the move controls.`;}
pieces.forEach(p=>{let grab;
 p.el.addEventListener('pointerdown',()=>choose(p));
 p.handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;choose(p);const r=p.el.getBoundingClientRect();grab={x:e.clientX-r.left,y:e.clientY-r.top};p.handle.setPointerCapture(e.pointerId);});
 p.handle.addEventListener('pointermove',e=>{if(!p.handle.hasPointerCapture(e.pointerId))return;const r=stage.getBoundingClientRect();move(p,e.clientX-r.left-grab.x,e.clientY-r.top-grab.y,false);p.handle.classList.add('dragging');});
 p.handle.addEventListener('lostpointercapture',()=>{p.handle.classList.remove('dragging');$('#workshop-status').textContent=`${p.name} moved. Layout only; your match is unchanged.`;});
 p.handle.addEventListener('focus',()=>choose(p));
 p.handle.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const n=e.shiftKey?1:10;move(p,p.x+(e.key==='ArrowRight'?n:e.key==='ArrowLeft'?-n:0),p.y+(e.key==='ArrowDown'?n:e.key==='ArrowUp'?-n:0));});
});
$('#piece-select').onchange=()=>choose(pieces.find(p=>p.id===$('#piece-select').value));
document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{const d=b.dataset.move;move(selected,selected.x+(d==='right'?10:d==='left'?-10:0),selected.y+(d==='down'?10:d==='up'?-10:0));});
$('#phone').onclick=()=>layout('phone');$('#desktop').onclick=()=>layout('desktop');$('#reset').onclick=()=>layout();
const snapshot=()=>({version:1,device,stage:{width:stage.clientWidth,height:stage.clientHeight},pieces:pieces.map(p=>({id:p.id,name:p.name,x:p.x,y:p.y,width:p.el.offsetWidth})),registry:HUD_PIECES});
$('#save-layout').onclick=()=>{try{localStorage.setItem('ember-hud-layout-v1',JSON.stringify(snapshot()));$('#workshop-status').textContent='Layout saved in this browser. Your match save is untouched.';}catch{$('#workshop-status').textContent='Layout could not be saved. Use Export JSON instead.';}};
$('#export-layout').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='ember-pact-hud-layout.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
const manifest=await (await fetch(`${import.meta.env.BASE_URL}assets/hud/manifest.json`)).json();
$('#asset-grid').innerHTML=manifest.assets.map(a=>`<article><img src="${import.meta.env.BASE_URL}assets/hud/${a.file}" width="64" height="64" alt="${a.purpose}"><h3>${a.id}</h3><p>${a.size.join(' × ')} · ${a.slice?'16px slices':'transparent icon'}</p><a href="${import.meta.env.BASE_URL}assets/hud/${a.file}" download>Download SVG</a></article>`).join('');
layout();
try{
 const saved=JSON.parse(localStorage.getItem('ember-hud-layout-v1'));
 if(saved?.version===1&&['phone','desktop'].includes(saved.device)&&Array.isArray(saved.pieces)&&saved.pieces.length===pieces.length&&saved.pieces.every(p=>pieces.some(q=>q.id===p.id)&&[p.x,p.y,p.width].every(Number.isFinite)&&p.width>=44&&p.width<=1280)){
  layout(saved.device);saved.pieces.forEach(p=>{const q=pieces.find(q=>q.id===p.id);q.el.style.width=Math.min(p.width,stage.clientWidth-20)+'px';move(q,p.x,p.y,false);});$('#workshop-status').textContent='Saved layout restored. Sample state only; your match is unchanged.';
 }
}catch{/* Ignore an unavailable or incompatible workshop layout. */}
choose(selected);let lastWidth=$('.stage-scroll').clientWidth;new ResizeObserver(()=>{const w=$('.stage-scroll').clientWidth;if(w===lastWidth)return;lastWidth=w;if(device==='phone'){const oldW=stage.clientWidth;stage.style.width=Math.min(390,w)+'px';pieces.forEach(p=>{if(p.el.offsetWidth>stage.clientWidth-20)p.el.style.width=stage.clientWidth-20+'px';move(p,p.x*stage.clientWidth/oldW,p.y,false);});}}).observe($('.stage-scroll'));
window.hudLayoutSnapshot=snapshot;
