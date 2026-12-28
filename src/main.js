import {sameClan,roomWord,toggleReward} from './entry.js';
import {roomInvite} from './invitation.js';
import {prepareOffline,installGame,installSheet,checkBuild} from './install.js';
import {matchId,seriesTally,nextSeries} from './records.js';
import {signals,seriesOver,inviteLink,invitedWord} from './game-night.js';
import {rival} from './rival.js';
import {cameraTray,decreeCard,decreeStrip} from './tavern.js';
import {recordMove,highlights} from './activity.js';
import {isHosted,lastSeat,enterRoom} from './online.js';
import {tintRegions,expedition,trackView,powerCard,laurels,chronicle} from './expedition.js';
import {icon,measureTrays,settleTrays,bindTraySwipe} from './controls.js';
import {art,phoneControls,phoneScores,dealSplit,moveRecord,restoreOrder,draftMarkup} from './phone.js';
import {pileRead,pileStrength,draftRead,openingRead} from './draft-read.js';
import {showDecision} from './decision.js';
import {mountTable,canvasBounds} from './table.js';
import {study} from './study-flag.js';
import {phoneView} from './perspective.js';
const manualCamera=()=>study&&phoneView(innerWidth,innerHeight);
import {standings,victorySummary,targetGroups} from './turn-summary.js';
import {bindTributeDrag} from './touch.js';
import {createScore} from './island-score.js';
import {createSound,moveCue} from './sound.js';
import './style.css';
import './game.css';
import './hud-kit.css';
import './polish.css';
import './board-study.css';
import './phone.css';
import './controls.css';
import './expedition.css';
import './tavern.css';
import './mobile.css';
import './field-guide.css';
import './choices.css';
import './ceremony.css';
import './tabletop.css';
import './buttons.css';
import './game-night.css';
import './island-hud.css';
import './lettering.css';
import './hex-prompt.css';
import './mobile-board.css';
import './navigation.css';
import './victory.css';
import {victoryMarkup,victoryAction,selectVictoryTab} from './victory.js';
import {anchorPrompt} from './hex-prompt.js';
import {placementChoices,placementHint} from './placement.js';
import grenzeNotice from './fonts/grenze-LICENSE.txt?raw';
import lilitaNotice from './fonts/lilita-one-LICENSE.txt?raw';
import nunitoNotice from './fonts/nunito-LICENSE.txt?raw';
import {prepareTable} from './table-renderer.js';
import {clanBook,journalTabs,lesson} from './field-guide.js';
const review=typeof __REVIEW__!=='undefined'&&__REVIEW__;
let moves=[];
import {mountHudPieces,playerCard,regionBadge,clanCrest} from './hud-pieces.js';
import {CELLS,REGIONS,PROJECTS,RELIC_REWARDS,cellById,tileById,itemName} from './data.js';
import * as R from './rules.js';
import {playCommand,context,unassigned,canLock,relicTrack,relicProgress,regionalPreview,blockedReason,scoreSwing} from './engine.js';
import {createWorld} from './world.js';
import {helpMarkup,selectHelpTab} from './help.js';
import {teaching,TERMS} from './teaching.js';
import {tutorialStage,tutorialStages,tutorialIntro,tutorialReview,diceLesson} from './tutorial.js';
import './tutorial.css';
import {createFeedback} from './feedback.js';
import {mountHome} from './home.js';
import {encodeSession,decodeSession} from './session.js';

mountHudPieces(document.querySelector('#app'));
let table;
if(study){
  const fit=document.querySelector('#fit');
  fit.setAttribute('aria-label','Fit whole island');
  phoneControls(document.querySelector('#app'));
  document.querySelector('#map-note').textContent='Tap to explore · Drag to move · Pinch to zoom';
  const controls=document.querySelector('.camera-controls');
  const summary=controls.querySelector('summary');
  controls.id='camera-tray';
  const camera=document.createElement('button');
  camera.id='camera-key';
  camera.className='icon';
  camera.innerHTML=art('camera');
  camera.setAttribute('aria-controls',controls.id);
  camera.setAttribute('aria-label','Camera controls');
  camera.setAttribute('aria-expanded','false');
  camera.addEventListener('click',()=>{controls.open=!controls.open;});
  document.querySelector('#menu').before(camera);
  summary.setAttribute('aria-label','3D view · rotate, tilt or zoom');

  controls.querySelector('div').innerHTML=cameraTray();
  controls.addEventListener('toggle',()=>{
    camera.setAttribute('aria-expanded',String(controls.open));
    camera.setAttribute('aria-label',controls.open?'Close camera':'Camera controls');
    if(controls.open)controls.querySelector('#fit').focus({preventScroll:true});
    else if(controls.contains(document.activeElement)||document.activeElement===document.body)camera.focus({preventScroll:true});
    summary.setAttribute('aria-label',controls.open?'Close camera':'Camera controls');
    if(!controls.open)document.querySelector('#control-panel').scrollTop=0;
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&controls.open)controls.open=false;});
  document.querySelector('#home-title').setAttribute('aria-label','Ember Pact');
  table=mountTable(document.querySelector('#app'),controls);
  const quickFit=controls.querySelector('#fit').cloneNode(true);
  quickFit.id='quick-fit';
  quickFit.setAttribute('aria-label','Fit whole island');
  quickFit.querySelector('small').textContent='Fit';
  controls.after(quickFit);

}
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const preference=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const store=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{/* Preferences are optional. */}};
let state=R.createPractice(),selected=null,poolChoice=null,preview=null,useStart=false,message='',world,rolling=false,trayCollapsed=false,shapeDraft=[],regionDraft=[],recentCells=[];
let tutorialSession=null;
let saveWarning='';const random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
let tips=preference('ember-tips',true),seen=new Set(preference('ember-seen',[])),reduced=preference('ember-reduced',matchMedia('(prefers-reduced-motion: reduce)').matches),ready=false;
const duelKey=review?'ember-a05-review-v1':'ember-duel-v1';
const savedName=preference('ember-name','');
const hasSavedName=typeof savedName==='string'&&savedName.trim().length>0&&savedName.length<=32;
let redName=hasSavedName?savedName:'Red',blueName='Blue';
const routeView=()=>['#practice','#play'].includes(location.hash)?location.hash.slice(1):'home';
let pageView=review&&!location.hash?'practice':routeView();
const params=new URLSearchParams(location.hash.slice(1)),nickname=params.get('arcadeName')?.trim();
if(nickname&&nickname.length<=32&&!hasSavedName)redName=nickname;
if(params.has('arcadeName')){params.delete('arcadeName');history.replaceState(null,'',location.pathname+location.search+(params.size?'#'+params:''));}
try{const raw=localStorage.getItem(duelKey),saved=decodeSession(raw);if(saved){state=saved.state;[redName,blueName]=saved.names;({selected,poolChoice,preview,useStart,shapeDraft}=saved.draft);}else if(raw)saveWarning='The saved duel could not be read. You can start a new duel.';}catch{saveWarning='Saving is unavailable in this browser. Keep this tab open.';}
function persist(){if(room||state.mode!=='duel')return;try{localStorage.setItem(duelKey,encodeSession(state,[redName,blueName],{selected,poolChoice,preview,useStart,shapeDraft}));saveWarning='';}catch{saveWarning='Could not save this duel. Keep this tab open.';}}
const player=p=>p===0?redName:blueName;
const color=p=>p?'blue':'red';
const motionReduced=()=>reduced||matchMedia('(prefers-reduced-motion: reduce)').matches;
let saver=preference('ember-saver',false);
let tactile=preference('ember-tactile',false);
function tick(ms=9){
  if(tactile&&navigator.vibrate)try{navigator.vibrate(ms);}catch{}
}
function toggleTray(){
  trayCollapsed=!trayCollapsed;
  table?.stageChanged();render();tick();
}
bindTraySwipe($('.phase'),()=>trayCollapsed,toggleTray);
function selectPile(i){
  if(poolChoice===i)return;
  poolChoice=i;
  tick();sound.play('pick');render();
}
const feedback=createFeedback({name:player,isReduced:motionReduced});

const label=e=>typeof e.face==='number'?String(e.face):e.face==='crest'?'⚑':e.face==='crate'?'<svg aria-hidden="true" width="29" height="29" viewBox="0 0 32 32" fill="none" stroke="#683502" stroke-width="2.2" stroke-linejoin="round"><path d="M2 8L16 2L30 8V24L16 30L2 24ZM2 8L16 14L30 8M16 14V30M3 10L15 28M29 10L17 28M3 23L15 15M29 23L17 15"/></svg>':'1';
const region=id=>REGIONS.find(r=>r.id===id);
const element=id=>state.elements.find(e=>e.id===id);
function dragMode(enabled){
  $('#orbit-mode').setAttribute('aria-pressed',String(enabled));
  $('#orbit-mode').textContent=enabled?'Drag to pan':'Drag to rotate';
  $('.camera-tip').textContent=enabled?'Drag to rotate and tilt · Pinch to zoom':'Drag to pan · Pinch to zoom · Reset for full map';
  $('.camera-controls summary').innerHTML=art('camera')+(enabled?'Orbit':'Camera');
  world?.setOrbitMode(enabled);
}
let previewView=null;
function clearPreview(){
  const saved=previewView;
  preview=previewView=null;
  shapeDraft=[];
  message='';
  render();
  if(saved){
    dragMode(saved.orbitMode);
    world.restoreView(saved);
  }
}
// Reset and explicit survey actions remain available on every screen.
function fitAfterMove(){
  if(!manualCamera())fitBoard();
}
function fitBoard(){
  if(study)dragMode(false);
  world?.fit();
}
function safeRect(){
  if(pageView!=='practice')return {top:0,bottom:innerHeight};
  if(study)return canvasBounds($('#world'));
  const top=$('#hud-top').getBoundingClientRect(),dock=$('#dock').getBoundingClientRect();
  if(innerHeight<=500&&innerWidth>=600)return {left:top.right+8,right:dock.left-8,top:8,bottom:innerHeight-8};
  if(innerWidth>=950)return {left:20,right:dock.left-20,top:top.bottom+8,bottom:innerHeight-20};
  return {top:top.bottom+8,bottom:dock.top-8};
}
function legal(){
  return placementChoices(context(state),shapeDraft[0]).ids;
}
const music=createScore(preference('ember-music',false));
document.addEventListener('pointerdown',()=>music.unlock(),{passive:true});
const sound=createSound(preference('ember-sound',false));
let room=null;
const remoteSent=Symbol('awaiting room');
function leaveRoom(){
  room?.stop();room=null;history.replaceState(null,'',location.pathname+'#home');location.reload();
}
function onlineSetup(word=''){
  if(!navigator.onLine)return modal('Offline','<p>Reconnect to open a room. You can still play Frost or share this device.</p>');
  if(!isHosted)return modal('Room duel','<p>Open the hosted edition on both phones to play in a private room. This copy supports shared-device duels and practice.</p>');
  const resume=lastSeat();
  modal(word?'Join a duel':'Room duel',`<p>${word?'You’re invited. Confirm your name to join.':'First to two wins. Host a clan or enter a room word.'}</p>
    ${resume&&!word?btn('room-resume','Resume last room','primary'):''}
    <label>Clan name<input id="room-name" maxlength="32" autocomplete="nickname" placeholder="Enter your name" enterkeyhint="next" required value="${esc(redName==='Red'?'':redName)}"></label>
    ${word?'':`<div class="clan-host">${btn('room-create',art('red')+'Host as Red')}${btn('room-blue',art('blue')+'Host as Blue')}</div>`}
    <label>Room word<input id="room-code" value="${esc(word)}" placeholder="EMBER" maxlength="5" enterkeyhint="go" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
    ${btn('room-join','Join room',word?'primary':'text')}
    ${word&&resume?.code===word?btn('room-resume','Resume my seat','text'):''}
    ${word?btn('room-options','Other rooms','text'):''}<p role="status" id="room-error"></p>`);
}
function showMove(revision){
  const last=state.activity?.at(-1);
  const feed=$('#live-move');
  feed.hidden=!last;
  if(last&&feed.dataset.rev!==revision){
    feed.dataset.rev=revision;
    feed.className=last.actor?'azure':'scarlet';
    feed.innerHTML=icon('history')+'<b>'+esc(player(last.actor))+'</b> <span>'+esc(last.text)+'</span><i>›</i>';
    tintRegions(feed);
  }
}
let callTimer;
function clanCall(seat,label,glyph){
  let call=$('#clan-call');
  if(!call){
    call=document.createElement('div');call.id='clan-call';call.setAttribute('role','status');
    document.body.append(call);
  }
  call.className=seat?'blue':'red';
  call.innerHTML=icon(glyph)+'<b>'+esc(player(seat))+'</b><span>'+esc(label)+'</span>';
  call.style.top=($('#hud-top').getBoundingClientRect().bottom+8)+'px';
  call.hidden=false;
  clearTimeout(callTimer);callTimer=setTimeout(()=>call.hidden=true,2000);
}
function onSignal({seat,signal}){
  if(!Object.hasOwn(signals,signal))return;
  const reaction=$('#victory-reaction');
  if(reaction&&$('#sheet').open){reaction.hidden=false;reaction.textContent=player(seat)+' · '+signals[signal];}
  else clanCall(seat,signals[signal],signal==='flame'?'flag':signal);
  sound.play('pick');
}
function toggleInvite(open){
  const button=$('#show-code');
  button.setAttribute('aria-expanded',String(open));
  button.textContent=open?'Hide QR':'Show QR';
  $('#scan-room').hidden=!open;
  $('#sheet .seats').hidden=open;
  $('#room-wait').hidden=open;
}
function lobby(r){
  if(location.hash!=='#room')history.replaceState(null,'','#room');
  if($('#sheet').open&&$('#exit-confirm'))return;
  const joined=Boolean(r.names[1-r.seat]);
  const ready=r.ready?.[r.seat];
  if(!$('#room-wait')||!$('#sheet').open){
    const invite=roomInvite(location.href,r.code);
    const share=navigator.share||navigator.clipboard?.writeText;
    const qr=invite?`<button class="text" id="show-code" aria-expanded="false" aria-controls="scan-room">Show QR</button>`:'';
    const link=share?btn('invite-room',icon('link')+(navigator.share?'Invite':'Copy link'),'text'):'';
    modal('Private room',`<strong class="room-key">${esc(r.code)}</strong>
      <div class="invite-tools">${qr||btn('copy-room','Copy word','text')}${link||(!qr?'':btn('copy-room','Copy word','text'))}</div>
      ${invite?`<figure id="scan-room" hidden><img width="198" height="198" alt="Room ${esc(r.code)} invitation" src="${invite.image}"><figcaption>Scan with the other phone’s camera</figcaption><span>${esc(invite.link)}</span></figure>`:''}
      <section class="seats"></section><p id="room-wait" role="status"></p>
      ${btn('room-ready','Ready','primary')}<button id="room-transfer" hidden>Take over hosting</button>${btn('leave-room','Leave room','text')}`);
  }
  $('.invite-tools').hidden=joined;
  if(joined&&$('#show-code'))toggleInvite(false);
  const seats=$('#sheet .seats');
  const rows=[0,1].map(i=>`<div class="rival-card ${i?'blue':'red'}">${art(i?'blue':'red')}<div>
    <b>${esc(r.names[i]||'Open seat')}</b><small>${i?'Blue':'Red'}${i===r.seat?' · You':''}${r.host===i?' · Host':''} · ${!r.names[i]?'Waiting':i!==r.seat&&!r.online?'Offline':r.ready?.[i]?'✓ Ready':'Joined'}</small></div></div>`).join('');
  if(seats.dataset.rows!==rows){
    if(seats.dataset.rows&&joined&&r.online)sound.play('turn');
    seats.innerHTML=rows;seats.dataset.rows=rows;
  }
  $('#room-wait').textContent=(r.error||(!joined?'Share the word with one friend.':!r.online?'Waiting for your rival to reconnect…':ready?'Waiting for your rival to ready up…':'Both players must be ready. First to two wins.'))+(r.notice&&!r.error?' '+r.notice:'')+(r.saved?'':' Keep this tab open. Seat not saved.');
  const button=$('#room-ready');
  button.hidden=!joined;button.disabled=!r.online||r.busy||ready;
  button.textContent=ready?'Ready ✓':r.busy?'Sending…':'I’m ready';
  updateHostTransfer(r);
}
function updateHostTransfer(r){
  const button=$('#room-transfer');
  if(button){button.hidden=!r.connected||r.online||r.host===r.seat;button.disabled=r.busy;}
  const label=$('#room-host');if(label)label.textContent=player(r.host)+' hosts this room';
}
function roomStatus(r){
  room=r;
  if(!r.subscribed)return lobby(r);
  const activity={reveal:'rolling',split:'sorting dice',choose:'choosing a pile',resolve:'playing',roundEnd:'ending the round'};
  const text=r.error?r.error:r.busy?'Confirming move…':!r.online?'Paused · Rival offline':state.phase==='complete'?(r.votes.includes(r.seat)?'Vote sent':r.votes.length?'Rematch offered':'Match complete'):state.actor===r.seat?'Your turn':player(state.actor)+' · '+activity[state.phase];
  const bar=$('#room-status');
  showMove('room-'+r.code+'-'+r.revision);
  const line=r.code+' · '+(r.seat?'Blue':'Red')+' · '+text+(r.notice&&!r.error&&!r.busy?' · '+r.notice:'')+(r.saved?'':' · Seat not saved');
  bar.hidden=false;
  if(bar.textContent!==line){bar.innerHTML=icon('signal');bar.append(line);}
  const blocked=state.phase!=='complete'&&(r.busy||!r.online||state.actor!==r.seat);
  $('#action-area').inert=blocked;$('#map-actions').inert=blocked;
  $('#app').classList.toggle('waiting',blocked);
  updateHostTransfer(r);
  const choice=$('#sheet').open&&$('#sheet-body').querySelector('[data-project],[data-hex],[data-reward-region],#confirm-regions');
  const notice=$('#room-choice-notice');
  if(choice&&blocked){
    if(!notice)$('#sheet-body').insertAdjacentHTML('afterbegin','<p id="room-choice-notice" role="status"></p>');
    $('#room-choice-notice').textContent=r.error||(!r.online?'Rival offline. Your move is paused.':'Waiting for confirmation.');
  }else notice?.remove();
  for(const b of document.querySelectorAll('[data-signal]'))b.disabled=!r.online||b.dataset.sent==='true';
  const next=victoryAction(r.wins,r);
  for(const b of [$('#rematch'),$('#victory-rematch')])if(b){
    b.disabled=next.disabled;
    const label=b.querySelector('span')??b;
    if(label.textContent!==next.label)label.textContent=next.label;
  }
  const victoryStatus=$('#victory-room-status');if(victoryStatus){victoryStatus.hidden=false;if(victoryStatus.textContent!==next.status)victoryStatus.textContent=next.status;}
}
let rollTimer;
function beginRoll(){
  clearTimeout(rollTimer);
  rolling=!motionReduced();
  if(!rolling)return;
  const game=state;
  rollTimer=setTimeout(()=>{
    if(!rolling)return;
    rolling=false;
    if(game===state&&pageView==='practice'){render();if(room)roomStatus(room);}
  },650);
}
function receiveGame(r,game,names,type){
  const first=!room?.subscribed||!$('#room-status')||$('#room-status').hidden;
  const prior=feedback.capture(state),old=state;
  room=r;state=game;[redName,blueName]=names;
  selected=poolChoice=preview=null;shapeDraft=[];regionDraft=[];moves=[];useStart=false;
  message=saveWarning='';trayCollapsed=false;rolling=false;
  if(!first&&old.phase==='reveal'&&game.phase==='split')beginRoll();
  recentCells=first?[]:Object.keys(game.board).filter(k=>!old.board[k]);
  const holdingVictory=$('#sheet').open&&($('#sheet').classList.contains('victory-sheet')||parents.some(f=>f.nodes.some(n=>n.classList?.contains('victory-page'))))&&old.phase==='complete'&&game.phase==='complete';
  if(!holdingVictory&&(first||!($('#sheet').open&&$('#exit-confirm'))&&(type||state.actor===r.seat||state.phase==='complete')))$('#sheet').close();
  pageView='practice';history.replaceState(null,'','#room');
  render();roomStatus(r);
  if(first){fitBoard();if(state.phase==='complete')showVictory(false);}
  else if(state.phase!==old.phase)fitAfterMove();
  if(!manualCamera()&&!first&&recentCells.length&&state.activity?.at(-1)?.actor!==r.seat)world?.focus(recentCells);
  if(!first&&old.phase==='complete'&&game.phase==='complete')return;
  if(!first){
    if(old.actor!==state.actor&&state.phase!=='complete')clanCall(state.actor,state.actor===r.seat?'Your turn':'Takes the turn','flag');
    feedback.committed(prior,state,world);
    if(old.phase!=='complete'&&state.phase==='complete')showVictory(true);
    sound.play(moveCue(old,state,type||state.activity?.at(-1)?.type||'pick'));
    if(type)tick(state.phase==='complete'?[20,50,35]:state.actor===r.seat&&old.actor!==state.actor?[12,35,12]:9);
  }
  if(!manualCamera()&&type==='selectElement'&&legal().length)world?.focus(legal());

}
function watchDraft(pools){
  if(state.phase!=='split')return;
  // A reconnect may restore a different order after an interrupted tap.
  // Undo records refer to specific pile indices in the previous layout.
  if(pools.every((row,i)=>row.length===state.pools[i].length&&row.every((id,j)=>id===state.pools[i][j])))return;
  moves=[];selected=null;
  const old=motionReduced()?null:measureTrays($('#action-area'));
  state.pools=pools;
  render();
  if(old)settleTrays($('#action-area'),old);
}
let connecting;
function fieldError(input,message){
  const error=$('#room-error')??$('#field-error');
  error.textContent=message;
  input.setAttribute('aria-invalid','true');
  input.setAttribute('aria-describedby',error.id);
  input.focus();
  error.scrollIntoView({block:'nearest'});
}
async function enter(op,clan){
  if(connecting)return;
  const error=$('#room-error'),name=$('#room-name'),code=$('#room-code');
  if(op!=='sync'&&!name.value.trim())return fieldError(name,'Enter your clan name.');
  if(op==='join'&&!/^[A-Z]{5}$/.test(roomWord(code.value)))return fieldError(code,'Enter the five letters shown on the host screen.');
  const controller=new AbortController();
  connecting=controller;
  error.textContent='Connecting… Close to cancel.';
  const controls=[...$('#sheet-body').querySelectorAll('button:enabled,input:enabled')];
  for(const b of controls)b.disabled=true;
  error.scrollIntoView({block:'nearest'});
  try{
    room=await enterRoom(op,name?.value.trim(),roomWord(code?.value??''),receiveGame,roomStatus,watchDraft,onSignal,clan,controller.signal);
  }catch(e){
    if(!controller.signal.aborted&&error.isConnected){
      error.textContent=e.message;
      error.scrollIntoView({block:'nearest'});
    }
  }finally{
    if(connecting===controller)connecting=null;
    for(const b of controls)b.disabled=false;
  }
}

function send(type,...args){
  if(room&&type!=='moveItem'){
    room.send(type,type==='lockSplit'?[state.pools]:args);
    throw remoteSent;
  }

  const actor=state.actor;
  const before={...state};
  playCommand(state,{type,args});
  if(!['moveItem','acceptHandoff','markCrest'].includes(type))recordMove(state,before,{type,args},actor);
  if(actor!==state.bot)tick(state.phase==='complete'?[20,50,35]:['place','lockSplit','commitShape'].includes(type)?18:8);
  sound.play(moveCue(before,state,type));
}
bindTributeDrag($('#app'),()=>!observing()&&pageView==='practice'&&state.phase==='split'&&!rolling&&!$('#sheet').open,moveToPile);
function action(fn){try{const start=state.log.length,before=new Set(Object.keys(state.board)),prior=feedback.capture(state);fn();const added=Object.keys(state.board).filter(id=>!before.has(id));if(added.length)recentCells=added;message=state.log.slice(start).join(' ');preview=null;shapeDraft=[];regionDraft=[];useStart=false;selected=null;render();feedback.committed(prior,state,world);if(prior.phase!=='complete'&&state.mode==='duel'&&state.phase==='complete')showVictory(true);}catch(e){if(e===remoteSent)return;message=e.message;render();}}
// Retain the actual controls so Back preserves drafts, disclosures and focus.
const parents=[];
let sheetOrigin;
function rememberSheet(trigger){
  const sheet=$('#sheet'),body=$('#sheet-body');
  parents.push({trigger,title:$('#sheet-title').textContent,nodes:[...body.childNodes],
    scroll:sheet.scrollTop,inner:body.scrollTop,help:sheet.classList.contains('help-sheet')});
}
function sheetHeader(title,help=false){
  const back=$('#sheet-back'),parent=parents.at(-1);
  back.hidden=!parent;
  back.title='Back to '+(parent?.title??'menu');
  back.setAttribute('aria-label',back.title);
  $('#help-footer').hidden=!help;
  $('#sheet').classList.toggle('help-sheet',help);
  $('#sheet').classList.remove('treasure-sheet','victory-sheet');
  $('#sheet-title').textContent=title;
}
function backSheet(){
  const frame=parents.pop();
  if(!frame)return false;
  sheetHeader(frame.title,frame.help);
  tintRegions($('#sheet-title'));
  $('#sheet-body').replaceChildren(...frame.nodes);
  $('#sheet').classList.toggle('victory-sheet',!!$('#sheet-body .victory-page'));
  for(const [id,value] of [['sound',sound.enabled],['music',music.enabled],['tips',tips]]){
    const input=$('#'+id+'-toggle');
    if(input)input.checked=value;
  }
  $('#sheet').scrollTop=frame.scroll;
  $('#sheet-body').scrollTop=frame.inner;
  frame.trigger.focus({preventScroll:true});
  if(room?.subscribed)roomStatus(room);
  return true;
}
function modal(title,body){
  if(!$('#sheet').open){
    parents.length=0;
    sheetOrigin={url:location.href,state:history.state};
  }
  sheetHeader(title);
  $('#sheet-body').innerHTML=body;
  if($('#duel-red')||$('#nickname')){
    const last=$('#duel-blue')??$('#duel-red')??$('#nickname');
    last.closest('label').insertAdjacentHTML('afterend','<p role="alert" id="field-error"></p>');
  }
  tintRegions($('#sheet'));$('#sheet-body').scrollTop=0;if(!$('#sheet').open)$('#sheet').showModal();$('#sheet').scrollTop=0;$('#coach').hidden=true;clearTeachingTargets();if(room?.subscribed)roomStatus(room);}
$('#sheet').addEventListener('close',()=>{if($('#sheet').open)return;connecting?.abort();parents.length=0;$('#sheet').returnValue='';renderTip();});
const glyphs={'start-solo':'duel','start-duel':'duel','room-join':'enter','room-resume':'history',finish:'flag',rematch:'undo','next-round':'next','return-item':'undo',skip:'skip','final-details':'shield'};
const btn=(id,text,cls='',disabled=false)=>`<button id="${id}" class="${cls}" ${disabled?'disabled':''}>${Object.hasOwn(glyphs,id)?icon(glyphs[id]):''}${text}</button>`;
function details(e){
  if(!e)return;
  const ef=R.elementEffect(e),title=e.id==='tile'?tileById(e.face).name+' decree':`${region(e.region).name} · ${typeof e.face==='number'?e.face:e.face==='crest'?'Clan crest':'Treasure'}`;
  const copy=e.id==='tile'?tileById(e.face).description:ef.type==='crest'?'Fill one of the six shared reward slots with your mark in this die’s region. This raises your potential reward, not strength or earned points.':ef.type==='crate'?'Mark one crate in any unfinished project on your board. The die’s color does not restrict the project. A completed project activates immediately.':`${ef.value===0?'Zero can go in any region.':ef.region?'Place '+ef.value+' in '+region(ef.region).name+'.':'Place 1 in any region.'} It must share an edge with one of your existing numbers, or you may explicitly spend a New start. Zero connects to later placements but adds no strength.`;
  modal(title,`${e.id==='tile'?decreeCard(e.face):'<div class="inspect-model" aria-hidden="true" style="--piece:var(--model-'+e.region+'-'+e.face+')"></div><p>'+esc(copy)+'</p>'+(['split','choose'].includes(state.phase)?'<p>'+esc(draftRead(state,e.id).text)+'</p>':'')}<p>Inspecting an item never moves it, chooses its pool or applies it.</p>${['split','choose'].includes(state.phase)?btn('inspect-items','Back to comparison','text'):''}`);
}
function inspectItems(){
  const advice=state.phase==='split'?'Tap a piece in a tray to switch sides. Keep at least one in each pile, then lock the split.':'Tap a pile and confirm to play it first.';
  const overview=state.pools.map((ids,i)=>{
    const contents=ids.map(id=>{
      const e=element(id),r=region(e.region);
      return `<button data-inspect="${id}" style="--piece:var(--model-${e.region}-${e.face});--accent:${r?.color??'#efc672'}">
        ${icon(id==='tile'?'spark':e.face==='crest'?'flag':e.face==='crate'?'treasure':'dice')}
        <span>${esc(itemName(e))}</span>${icon('next')}</button>`;
    }).join('');
    const seats=[1-state.splitter,state.splitter];
    const options=seats.map(seat=>openingRead(state,ids,seat));
    const shared=options[0]&&options[0].detail===options[1]?.detail;
    const notes=options.map((option,j)=>{
      if(!option||shared&&j)return '';
      const who=shared?'Either clan':esc(player(seats[j]))+(j?' · plays second':' · chooses first');
      return `<p class="scout-note"><b class="${shared?'':seats[j]?'azure':'scarlet'}">${who}</b>${esc(option.detail)}</p>`;
    }).join('');
    return `<section><h2>Pile ${i?'B':'A'} <b>${pileStrength(state,ids)} STR</b></h2>
      <p>${esc(pileRead(state,ids))}</p>
      ${notes}${contents}</section>`;
  }).join('');
  modal('Compare piles',`${btn('dice-lesson','Dice & decree guide','text')}<div class="pile-guide"><p>STR counts numbered dice. Openings use the current board. The first move can change what’s possible.</p>${overview}<p>${advice}</p></div>`);
}
let currentTeaching=null;
function clearTeachingTargets(){document.querySelectorAll('.guide-target').forEach(el=>{el.classList.remove('guide-target');el.removeAttribute('aria-describedby');el.querySelector('.guide-pin')?.remove();});}
function renderTip(){
  clearTeachingTargets();
  currentTeaching=teaching(state,context(state),{selected,poolChoice,preview,useStart,shapeDraft},player);
  const visible=!(state.mode==='duel'&&innerHeight<=740)&&!observing()&&(tutorialSession||!$('#app').classList.contains('paired'))&&pageView==='practice'&&(tutorialSession||tips&&!seen.has(currentTeaching.key))&&!$('#sheet').open&&!trayCollapsed;
  const changed=$('#coach').hidden===visible;$('#coach').hidden=!visible;$('#app').dataset.teaching=String(visible);
  if(changed)requestAnimationFrame(()=>{world?.resize();positionMapActions();});
  if(!visible)return;
  const lesson=tutorialSession?tutorialStage(state):null;
  $('#coach').classList.toggle('tutorial-coach',lesson!==null);
  $('#got-tip').hidden=lesson!==null;
  const strategy=!tutorialSession&&study&&({
    reveal:['Scoring','Lead a region to earn its reward. Relics start paying points at your fourth pickup.'],
    split:selected?['Make an offer','Tap A or B to add the selected item.']:['Weigh both sides','Strength counts the numbers on dice. A crest raises the reward for winning its region.'],
    choose:['First move','Taking a smaller pile can be worth it if you reach a relic first.']
  })[state.phase];
  $('#tip-title').textContent=lesson===null?(strategy?strategy[0]:currentTeaching.title):`LESSON ${lesson+1}/7 · ${tutorialStages[lesson]}`;
  const splitLesson=lesson===1&&!selected&&!context(state).unassigned.length&&state.pools.every(p=>p.length);
  if(splitLesson&&!moves.length)currentTeaching={...currentTeaching,target:'.pool .die:not(:disabled)',text:'Tap a die to move it. Every pile includes whole dice or the extra decree. Blue chooses first.'};
  if(splitLesson&&moves.length)currentTeaching={...currentTeaching,text:'Nice split! Keep adjusting, or tap Lock split to let Blue choose.'};
  if(tutorialSession&&preview&&cellById(preview)?.resource==='relic')currentTeaching={...currentTeaching,text:currentTeaching.text+' Collect this relic automatically to advance your bonus track.'};
  if(tutorialSession&&preview&&cellById(preview)?.resource==='crate')currentTeaching={...currentTeaching,text:currentTeaching.text+' Collect a treasure here to fill a power.'};
  $('#tip-text').textContent=lesson===6?'Round complete! Strength wins territory; relics and powers add points. Compare the projected totals below.':strategy?strategy[1]:currentTeaching.text;
  tintRegions($('#coach'));
  $('#tip-meaning').setAttribute('aria-label',`Explain ${TERMS[currentTeaching.term][0]}`);
  const targets=[...document.querySelectorAll(currentTeaching.target)].filter(el=>!el.disabled);
  const marked=currentTeaching.target.includes(',')?targets:targets.slice(0,1);
  marked.forEach(el=>{el.classList.add('guide-target');el.setAttribute('aria-describedby','tip-text');if(el.matches('button')){const pin=document.createElement('span');pin.className='guide-pin';pin.setAttribute('aria-hidden','true');pin.textContent='↓';el.append(pin);}});
}
function dismissTip(){seen.add(currentTeaching.key);seen=new Set([...seen].slice(-80));store('ember-seen',[...seen]);renderTip();}
$('#got-tip').onclick=dismissTip;
$('#tip-meaning').onclick=()=>{const [title,copy]=TERMS[currentTeaching.term];modal(title,`<p>${esc(copy)}</p><p><b>Right now:</b> ${esc(currentTeaching.text)}</p><form method="dialog"><button class="primary">BACK TO MY MOVE</button></form>`);renderTip();};
function moveToPile(id,pile,origin){
  if(room&&(room.busy||!room.online||state.actor!==room.seat))return;
  const from=origin??document.querySelector(`[data-item="${id}"]`)?.getBoundingClientRect();
  const record=moveRecord(state,id,pile);
  if(study&&!unassigned(state).length&&!record){
    if(!state.pools[pile].includes(id))feedback.announce('Each pile needs an item. Move another piece here first.');
    return;
  }
  const old=motionReduced()?null:measureTrays($('#action-area'));
  action(()=>{send('moveItem',id,pile);if(record)moves.push(record);});
  room?.draft(state.pools);
  const to=document.querySelector(`[data-item="${id}"]`);if(!to||!from)return;
  to.scrollIntoView({block:'nearest',inline:'nearest'});feedback.transfer(to,from);
  if(old)settleTrays($('#action-area'),old,id);
  to.classList.add('just-moved');
}
function die(e,extra=''){
  const r=e.region?region(e.region):null,pile=state.pools.findIndex(p=>p.includes(e.id)),direct=state.phase==='split'&&pile!==-1;
  const name=state.phase==='choose'?`Select pool ${pile?'B':'A'} · ${itemName(e)}`:direct?(selected?`Add ${itemName(element(selected))} to pile ${pile?'B':'A'}`:`Move ${itemName(e)} to pile ${pile?'A':'B'}`):itemName(e);
  const reason=state.phase==='resolve'&&!state.active?blockedReason(state,R.elementEffect(e)):'';
  return `<button data-hud-piece="die"  class="die ${selected===e.id||state.active===e.id?'selected':''} ${e.id==='tile'?'tile':''} ${extra}" id="item-${e.id}" data-item="${e.id}" ${direct?'':`aria-pressed="${state.phase==='choose'?poolChoice===pile:selected===e.id||state.active===e.id}"`} data-face="${e.face}" data-material="${r?.id??'decree'}" style="--piece:var(--model-${r?.id??'tile'}-${e.face});--roll-order:${state.elements.indexOf(e)};--die:${r?.color??'#cab38a'}" aria-label="${esc(name)}${reason?' · Blocked. '+esc(reason):''}" ${reason?'data-blocked="true"':''} ${rolling||state.active&&state.active!==e.id?'disabled':''}><span>${e.id==='tile'?tileById(e.face).short:label(e)}</span><small>${esc(e.id==='tile'?'decree':r.name.split(' ')[0])}</small>${direct?`<small class="move-hint" aria-hidden="true">→ ${selected?'Add here':pile?'A':'B'}</small>`:''}</button>`;
}
const dragonTurn=()=>state.bot===1&&state.actor===1&&state.phase!=='complete';
const observing=()=>dragonTurn()||Boolean(room&&room.seat!==state.actor&&state.phase!=='complete');
const scheduleDragon=rival({
  enabled:s=>s===state&&ready&&pageView==='practice'&&!room&&dragonTurn(),
  paused:()=>rolling||document.hidden||$('#sheet').open||$('.camera-controls').open,
  commit:({type,args})=>{
    const old=type==='lockSplit'&&!motionReduced()?measureTrays($('#action-area')):null;
    action(()=>{
      if(type==='roll'){send('roll',random);dealSplit(state);moves=[];beginRoll();}
      else if(type==='lockSplit'){state.pools=args[0];send(type);}
      else send(type,...args);
      if(state.phase==='handoff')send('acceptHandoff');
      trayCollapsed=false;
    });
    if(old)settleTrays($('#action-area'),old);
    if(['finishPool','lockSplit','nextRound'].includes(type))fitAfterMove();
  }
});
function soloStatus(){
  $('#app').classList.toggle('waiting',dragonTurn());
  $('#action-area').inert=$('#map-actions').inert=dragonTurn();
  $('#room-status').hidden=true;
  if(state.bot===1)showMove('bot-'+state.round+'-'+state.activity?.length+'-'+state.activity?.at(-1)?.text);
  else if(!state.activity?.length||state.mode!=='duel')$('#live-move').hidden=true;
  scheduleDragon(state);
}
function render(){
  if(!room&&state.mode==='duel'&&!state.matchId)state.matchId=matchId();
  if(!preview&&!shapeDraft.length)previewView=null;
  $('#app').classList.toggle('live-tutorial',!!tutorialSession);
  const flow=context(state),opening=placementChoices(flow);
  const choices=shapeDraft.length?placementChoices(flow,shapeDraft[0]):opening;
  // Recompute even on restore so saves from the old switch cannot waste a start.
  useStart=opening.paid.has(shapeDraft[0]??preview);
  persist();renderHome();
  music.scene(pageView!=='practice'||state.phase==='complete'?'quiet':state.firstEnd?'final':'play');
  const focused=document.activeElement?.id;
  const highlighted=state.mode==='duel'&&state.phase==='complete'?R.finalScore(state).winner:state.actor;
  $('#players').innerHTML=[0,1].map(p=>playerCard({seat:p,name:player(p),earned:state.players[p].earned,projected:R.projected(state,p),active:highlighted===p,complete:state.phase==='complete'})).join('');
  $('#regions').innerHTML=REGIONS.map(r=>regionBadge(r,R.regionStats(state,r.id))).join('');
  const p=state.players[state.actor],ef=R.currentEffect(state),track=relicTrack(state,state.actor);
  $('#phase-label').removeAttribute('aria-live');
  $('#phase-label').textContent=`${state.mode==='duel'&&state.phase==='complete'?'FINAL SCORE':player(state.actor)} · ${state.mode==='duel'?'ROUND '+state.round+(saveWarning?' · NOT SAVED':''):(tutorialSession?'TUTORIAL':(state.guided?'GUIDED':'RANDOM')+' PRACTICE')}`;
  $('#instruction').textContent=flow.title;
  $('#flow-markers').innerHTML=['Roll','Split','Choose','Play'].map((name,i)=>`<span ${i+1===flow.step?'aria-current="step"':''}>${i+1<flow.step?'✓':i+1} ${name}</span>`).join('');
  const path=$('#effect-path');path.hidden=!ef;
  path.textContent=ef?`${flow.title} · ${flow.source} · ${flow.queue.length>1?`${flow.queue.length-1} effect(s) waiting`:R.remaining(state).length+' items left'}${flow.queue.length>1?' → '+flow.queue.slice(1).map(x=>x.label).join(' → '):''}`:'';

  $('#turn-context').textContent=state.phase==='split'?(selected?`${itemName(element(selected))} selected · tap pile A or B. Tap it again to cancel.`:'Drag or tap to sort. Tap a piled item to switch sides.'):state.phase==='choose'?(poolChoice===null?'Tap either pile, then confirm. Use Details to inspect effects.':`Pile ${poolChoice?'B':'A'} selected · confirm to play it first. ${player(state.splitter)} gets ${poolChoice?'A':'B'}.`):state.phase==='complete'?flow.instruction:`${flow.source?'Resolving '+flow.source+' · ':''}${flow.instruction}`;
  $('#phase-label').textContent+=(flow.finalRound&&state.phase!=='complete'?' · FINAL ROUND':'');
  if(!study)$('#relics').innerHTML=`<span aria-hidden="true">✧</span> ${track.count}/14 <small>Relics · ${track.next===null?'complete':'next +'+track.next}</small>`;
  if(study)phoneScores($('#app'),state,saveWarning);
  if(study)$('#relics small').textContent=relicProgress(track.count).split(' · ')[1];
  $('#relics').dataset.next=track.next===null?'✓':'+'+track.next;
  $('#relics').title=relicProgress(track.count);
  $('#relics').setAttribute('aria-label',`Relic bonuses: ${player(state.actor)}, ${relicProgress(track.count)}, ${track.earned} points earned`);
  $('#board-summary').textContent=`${p.relics} ${p.relics===1?'relic':'relics'} · starts ${p.starts}/${state.players[1-state.actor].starts}`;
  if($('#app').dataset.phase!==state.phase)trayCollapsed=false;
  $('#app').classList.toggle('map-view',trayCollapsed);
  $('#app').dataset.mode=state.mode;$('#app').dataset.phase=state.phase;$('#app').dataset.effect=ef?.type??'';
  $('#tray-content').hidden=trayCollapsed;$('#tray-toggle').setAttribute('aria-expanded',String(!trayCollapsed));$('#tray-toggle').setAttribute('aria-label',trayCollapsed?'Expand dice tray':'Minimize dice tray');$('#tray-toggle').innerHTML=icon(trayCollapsed?'up':'down')+(trayCollapsed?'<span>Resume</span>':'');
  const area=$('#action-area');
  const stage=[state.round,state.phase,state.actor,state.active,ef?.source,ef?.type,flow.resolved,flow.queue.length].join('|');
  const stageChanged=area.dataset.stage!==stage;
  
  if(stageChanged){
    $('#tray-content').scrollTop=0;
    area.dataset.stage=stage;
    table?.stageChanged();
  }
  $('#phase-info').setAttribute('aria-label','How to play');
  const paired=study&&['split','choose'].includes(state.phase)&&!unassigned(state).length;
  $('#app').classList.toggle('paired',paired);
  if(paired){
    const split=state.phase==='split';
    area.innerHTML=draftMarkup(state,die,poolChoice,rolling,moves.length);
    $('#instruction').textContent=split?'Split the dice':player(state.actor)+' chooses';
    $('#phase-label').textContent=split?'Tap to move · '+player(1-state.splitter)+' picks first':'Choose one pile · '+player(state.splitter)+' gets the other';
    $('#next-picker').textContent=split?player(1-state.splitter)+' chooses first':player(state.actor)+' chooses · '+player(state.splitter)+' gets the other pile';
    if(observing()){
      $('#phase-label').textContent=dragonTurn()?'Frost · Thinking…':'Waiting for '+player(state.actor);
      $('#instruction').textContent=split?'Sorting dice…':'Choosing a pile…';
      area.querySelector('.commit-split')?.remove();
      $('#next-picker').textContent=dragonTurn()?(split?'Weighing both piles':'Comparing your offer'):split?'Live draft · You choose when the piles lock':'You play the remaining pile';
    }
    $('#phase-info').setAttribute('aria-label',split?'Inspect dice and decree':'How to play');
  }else if(state.phase==='reveal')area.innerHTML=`<p class="reveal-copy">${state.mode==='duel'?`Round ${state.round} · ${7-Math.min(7,state.round-1)} opening decrees left` : state.guided?(study?'Drag to pan · Pinch to zoom · Camera to rotate':'One teaching round · Fixed opening dice'):'Random dice · Wild 1 teaching tile'}</p>${btn('roll',rolling?'Revealing…':'ROLL THE TRIBUTE','primary',rolling||!ready)}`;
  else if(state.phase==='split'||state.phase==='choose'){
    const split=state.phase==='split',waiting=unassigned(state);
    area.innerHTML=`${split&&waiting.length?`<div class="assignment-source ${rolling?'rolling':''}"><div class="source-caption">To assign · ${waiting.length} left <small>${selected?'Item selected → tap A or B':'Drag or tap a die or decree'}</small></div><div class="dice" role="group" aria-label="Unassigned dice and decree">${waiting.map(id=>die(element(id))).join('')}${!waiting.length?'<span class="muted">All items assigned</span>':''}</div></div>`:''}<div class="pool-instruction">${split?'Tap a piled item to switch sides':'Choose one whole pool · you play first'}</div><div class="pools ${rolling?'rolling':''}">${state.pools.map((ids,i)=>`<div class="pool ${poolChoice===i&&!split?'chosen':''} ${split&&selected?'destination':''}" data-pile-target="${i}"><button id="pool-${i}" data-pool="${i}" class="pool-tab" ${rolling?'disabled':''} aria-label="${split?'Move selected item to':'Select pool'} ${i?'B':'A'}" aria-pressed="${!split&&poolChoice===i}">${split&&selected?'Add to ':''}${i?'B':'A'}${!split&&poolChoice===i?'<small class="pool-selected">✓ Selected</small>':''}</button><div class="dice" tabindex="0" role="region" aria-label="Pool ${i?'B':'A'} dice">${ids.map(id=>die(element(id))).join('')}${!ids.length?'<span class="muted">Needs an item</span>':''}</div></div>`).join('')}</div><div class="pool-commit">${split?btn('lock','LOCK SPLIT','primary',rolling||!canLock(state)):btn('choose',poolChoice===null?'SELECT A POOL':`PLAY PILE ${poolChoice?'B':'A'}`,'primary',poolChoice===null)}${btn('item-details','Details ⓘ','text',rolling||!state.elements.length)}</div><small class="footer-note">${split?`${waiting.length?'Assign all seven items. ':''}Both piles need an item. Your rival chooses first.`:'The other pool goes to '+esc(player(state.splitter))+'. Tap a pile to select; Details explains its items.'}</small>`;
  }else if(state.phase==='handoff')area.innerHTML=`<div class="handoff"><span class="seal ${color(state.actor)}">${state.actor?'◆':'●'}</span><div><h2>${esc(player(state.actor))}, your turn</h2><p>${state.actor===state.splitter?'Resolve the remaining pool.':'You chose first; resolve your entire pool.'}</p></div></div>${btn('ready',`I’M ${esc(player(state.actor))} · READY`,'primary')}`;
  else if(state.phase==='resolve'){
    const directChoice=['crate','repeat'].includes(ef?.type);
    const back=flow.actions.includes('returnItem')?btn('return-item','Back to pile','text'):'';
    area.innerHTML=directChoice?'':`<div class="dock-title">Your pile · ${flow.resolved}/${flow.total} resolved <span class="muted">${esc(player(1-state.actor))} waits</span></div><div class="dice resolve-dice">${R.remaining(state).map(id=>die(element(id))).join('')}</div>`;
    if(!ef){
      if(!R.remaining(state).length)area.innerHTML+=btn('finish','FINISH POOL','primary');
    }
    else{
      if(ef.type!=='place'&&!directChoice)area.innerHTML+=`<div class="effect-label"><span>${ef.type==='place'?`${ef.value} · ${ef.free?'Free placement':ef.region?region(ef.region).name:'Any region'}`:ef.type==='crest'?region(ef.region).name+' reward':ef.type==='crate'?'Choose a power project':esc(tileById(element(state.active)?.face)?.name??ef.source)}</span>${btn('effect-details','Details ⓘ','text')}</div>`;
      if(['place','shape','blockRelic'].includes(ef.type)){
        const count=choices.ids.length,number=ef.type==='place';
        const rune=number?`<button id="effect-details" class="active-rune" aria-label="Explain active placement value ${ef.value}">${ef.value}</button>`:'';
        const undo=shapeDraft.length?btn('cancel-preview','Cancel'):back;
        area.innerHTML+=`<div class="hex-tools">${rune}${undo}
          <button id="targets" aria-label="Choose hex from list, ${count} available">${count} ${count===1?'hex':'hexes'}</button>
          ${R.canSkipElement(state)?btn('skip',number?'Skip die':'Skip',''):''}</div>`;
      }else if(ef.type==='crests')area.innerHTML+=`${btn('region-pair','CHOOSE TWO REGIONS','primary')}${btn('skip','Skip decree','text')}`;
      else if(ef.type==='repeat')area.innerHTML+=`<p class="choice-hint">Echo a die · its original use stays separate</p>${echoChoices()}<div class="choice-tools">${btn('repeat-die','Compare dice','text')}${btn('skip','Skip decree','text')}</div>`;
      else if(ef.type==='crest')area.innerHTML+=`${btn('crest','ADD MY REWARD MARK','primary',state.slots[ef.region].length>=6)}${btn('skip','Skip item','text')}`;
      else if(ef.type==='crate')area.innerHTML+=`<p class="choice-hint">Treasure fills a power. Complete its track to unlock the reward.</p>${btn('projects','CHOOSE A POWER','primary')}${ef.source===state.active?btn('skip','Skip item','text'):''}`;
      if(back&&!['place','shape','blockRelic'].includes(ef.type)){
        const skip=area.querySelector('#skip');
        if(skip)skip.insertAdjacentHTML('beforebegin',back);
      }
      if(R.impossible(state))area.innerHTML=back+`<p class="blocked-copy">${esc(blockedReason(state,ef))}</p>${btn('ack-impossible','Resolve without effect','primary')}`;
    }
  }else if(state.phase==='roundEnd')area.innerHTML=`<p class="muted">${esc(player(1-state.splitter))} splits next. ${esc(standings(state,player))}</p>${btn('next-round','NEXT ROUND','primary')}`;
  else if(state.mode==='duel')area.innerHTML=resultMarkup();
  else area.innerHTML=`<div class="round-result">${[0,1].map(i=>`<span class="${color(i)}">${esc(player(i))}<b>${R.projected(state,i)}</b><small>${state.players[i].earned} earned + ${R.projected(state,i)-state.players[i].earned} land</small></span>`).join('')}</div>${tutorialSession?'<p class="tutorial-complete">✦ Expedition complete!</p><p class="muted">'+tutorialReview(state).placements+' hexes claimed · '+tutorialReview(state).marks+' reward marks · '+tutorialReview(state).relics+' relics · '+tutorialReview(state).treasures+' treasures</p>':'<p class="muted">Practice complete. '+esc(standings(state,player))+'</p>'}${btn('practice-duel','CHOOSE A DUEL','primary')}${btn('new-practice','PRACTICE AGAIN','text')}`;
  if(!ef&&area.querySelector('[data-blocked]')){
    const hint=document.createElement('small');
    hint.className='blocked-copy';
    hint.textContent='× Blocked for now. Tap to see why.';
    area.querySelector('.resolve-dice')?.after(hint);
  }
  if($('#skip')){
    $('#skip').disabled=!R.canSkipElement(state);
    $('#skip').hidden=Boolean($('#ack-impossible'));
  }
  if(area.querySelector('.hex-tools')){
    $('#effect-path').hidden=flow.queue.length<=1&&ef.source===state.active;
    $('#effect-path').textContent=flow.queue.length>1?flow.source+' · '+(flow.queue.length-1)+' queued':flow.source;
    if(!saveWarning&&!observing()){
      $('#phase-label').textContent=ef.type==='blockRelic'?'Seal a relic · No reward':
        ef.block?(shapeDraft.length?'Choose an adjacent hex':'Block two · No rewards'):
        placementHint(choices,p.starts,shapeDraft[0],useStart);
    }
  }
  $('#status').textContent=state.mode==='duel'&&state.activity?.length&&(!message||message===state.log.slice(-1).join(' '))?'':message||(!['split','choose'].includes(state.phase)&&!ef&&state.log.at(-1)!=='Practice round ready.'?state.log.at(-1):'');
  document.documentElement.classList.toggle('reduced-motion',reduced);
  if(state.active==='tile'&&ef?.source==='tile'&&!R.impossible(state)){
    const tile=tileById(element('tile').face);
    const hint=document.createElement('div');
    hint.className='card-hint';
    const remaining=state.effects.filter(e=>e.source==='tile').length;
    hint.textContent=tile.name+' · '+(tile.id==='crates2'?remaining+' treasures left to assign':tile.description);
    area.prepend(hint);
  }
  $('#decree-info')?.remove();
  if(element('tile')&&(paired||state.phase==='resolve'&&R.remaining(state).includes('tile')&&(!state.active||ef?.source==='tile'&&!R.impossible(state)))){
    const row=document.createElement('div');row.id='decree-info';
    const actions=paired&&area.querySelector('.commit-split');
    row.innerHTML=decreeStrip(element('tile').face,!!actions);
    const tools=area.querySelector('.hex-tools');
    if(actions)actions.insertBefore(row,actions.lastElementChild);
    else if(tools){
      const key=row.firstElementChild;
      key.replaceChildren(key.querySelector('i'));
      tools.querySelector('#effect-details')?.remove();
      tools.prepend(row);
    }
    else area.before(row);
  }
  if(study&&ef?.type==='crests'&&area.querySelector('#region-pair')&&!observing()){
    $('#effect-path').hidden=true;
    $('#turn-context').textContent='';
    area.querySelectorAll('.resolve-dice,.dock-title,.effect-label,.card-hint').forEach(node=>node.remove());
    $('#instruction').textContent='Raise two rewards';
    $('#region-pair').textContent='Choose regions';
    area.classList.add('two-rewards');
  }else area.classList.remove('two-rewards');
  if(paired){
    const choosing=state.phase==='choose'&&poolChoice!==null&&!observing();
    const opening=choosing?openingRead(state,state.pools[poolChoice]):null;
    world?.highlightRegion(opening?.region??null);
    if(choosing){
      $('#instruction').textContent=player(state.actor)+' · Pile '+(poolChoice?'B':'A')+' selected';
      $('#phase-label').textContent=opening?(opening.start?'Opening · 1 start · ':'Opening · ')+opening.text:player(state.splitter)+' gets the other pile';
      $('#phase-label').setAttribute('aria-live','polite');
      if(opening){
        $('#item-'+opening.id)?.classList.add('scout-piece');
        if(opening.region)document.querySelector('#regions [data-region="'+opening.region+'"]')?.classList.add('scouted');
      }
    }
  }
  if(study&&!paired)showDecision(state,selected,world,rolling,player);
  const watching=observing();
  if(study&&!watching&&state.mode==='duel'&&state.phase==='resolve'&&!ef&&!saveWarning){
    $('#phase-label').textContent=(flow.finalRound?'Final round':'Your pile')+' · '+flow.resolved+'/'+flow.total+' resolved';
    area.querySelector('.dock-title')?.remove();
    if(!flow.finalRound)$('#turn-context').textContent='';
  }
  if(study&&!watching&&state.mode==='duel'&&state.phase==='reveal'){
    $('#instruction').textContent=player(state.splitter)+' splits';
    if(!saveWarning&&!flow.finalRound)$('#phase-label').textContent=player(1-state.splitter)+' picks first';
    $('#turn-context').textContent='';
    if($('#status').textContent==='Duel ready.')$('#status').textContent='';
  }
  if(watching&&!paired){
    const actor=player(state.actor);
    $('#instruction').textContent=state.phase==='reveal'?'Waiting for the roll':state.phase==='roundEnd'?'Round complete':flow.source||actor+' is playing';
    if(dragonTurn())$('#phase-label').textContent='Frost · Thinking…';
    $('#turn-context').textContent=state.phase==='resolve'?actor+' · '+flow.resolved+'/'+flow.total+' resolved':'';
    area.innerHTML=state.phase==='resolve'?'<div class="dice resolve-dice">'+R.remaining(state).map(id=>die(element(id))).join('')+'</div>':'';
  }
  world?.update(state,watching?[]:choices.ids,preview,shapeDraft,recentCells,choices.paid);renderMapActions();renderTip();feedback.sync(state,{selected,poolChoice,rolling,preview:preview??shapeDraft.join(','),trayCollapsed});requestAnimationFrame(()=>{world?.resize();const r=safeRect();document.documentElement.style.setProperty('--tip-top',(r.top+8)+'px');document.documentElement.style.setProperty('--dock-height',(innerHeight-$('#dock').getBoundingClientRect().top)+'px');});
  tintRegions($('#dock'));tintRegions($('#map-actions'));
  if(stageChanged&&pageView==='practice'&&ef?.type==='crate'&&!R.impossible(state)&&!$('#sheet').open&&!observing()&&!dragonTurn())projectsSheet();
  if(room?.subscribed)roomStatus(room);else soloStatus();
  if(!room&&state.mode==='duel'&&!state.bot&&state.activity?.length)showMove('shared-'+state.activity.length+'-'+state.activity.at(-1).text);
  if(focused&&document.getElementById(focused)&&!document.getElementById(focused).disabled)document.getElementById(focused).focus({preventScroll:true});
  else if(focused?.startsWith('map-')||focused?.startsWith('echo-')||focused?.startsWith('project-'))document.querySelector('.direct-choices button:not(:disabled),#targets,#finish,.resolve-dice .die:not(:disabled)')?.focus({preventScroll:true});
}
function renderMapActions(){
  const el=$('#map-actions'),ef=R.currentEffect(state),ids=ef?.type==='shape'?shapeDraft:preview?[preview]:[];
  const complete=ef?.type==='shape'?ids.length===2:ids.length===1;
  const hide=pageView!=='practice'||state.phase!=='resolve'||!complete;
  if(table&&el.hidden!==hide)table.stageChanged();
  el.hidden=hide;
  if(el.hidden)return;
  const p=state.players[state.actor],resources=ids.map(id=>cellById(id).resource),blocked=ef.type==='blockRelic'||ef.block;
  const label=ef.type==='shape'?(ef.block?'Block pair':'Place linked zeros'):ef.type==='blockRelic'?'Seal relic':`Place ${ef.value}`;
  const swing=scoreSwing(state,preview);
  const contest=regionalPreview(state,preview);
  const relics=resources.filter(x=>x==='relic').length;
  const payout=RELIC_REWARDS.slice(p.relics,p.relics+relics).reduce((a,b)=>a+b,0);
  const relicHint=payout ? 'Relics +'+payout+' pts' : 'Relics '+(p.relics+relics)+'/'+(RELIC_REWARDS.findIndex(n=>n>0)+1)+' to first payout';
  const notes=[useStart?'Spends 1 New start · '+(p.starts-1)+' left':!blocked?'Free':'',
    swing?contest.split(' · ')[0]:contest,swing,
    blocked?'No resource rewards':resources.includes('crate')?'Treasure → choose a project':'',
    !blocked&&relics?relicHint:''].filter(Boolean);
  const destination=[...new Set(ids.map(id=>region(cellById(id).region).name))].join(' + ');
  el.innerHTML=`<b>${esc(destination)}</b>${notes.length?`<small>${esc(notes.join(' · '))}</small>`:''}<div class="hex-prompt"><button id="map-cancel" aria-label="Cancel map preview">${icon('close')}</button><button id="map-confirm"  class="primary" aria-label="Confirm ${esc(label)}${useStart?', spend one New start':''}">${icon('check')}${esc(label)}</button><button id="map-refocus" hidden>Find selection</button></div>`;
  positionMapActions();
}
function positionMapActions(){
  const el=$('#map-actions');if(!world||el.hidden)return;
  const ids=shapeDraft.length===2?shapeDraft:preview?[preview]:[];
  anchorPrompt(el.querySelector('.hex-prompt'),world,ids,canvasBounds($('#world')));
}
function projectedLabel(p){return `${R.projected(state,p)} projected`;}
function exploreRegion(regionId,id){
  const cells=CELLS.filter(c=>c.region===regionId);
  const stats=R.regionStats(state,regionId);
  if(!id||!manualCamera())world?.focus(cells.map(c=>c.id));
  world?.illuminate(id);
  const cell=id&&cellById(id),mark=state.board[id];
  const detail=mark?.blocked?'Sealed':mark?player(mark.owner)+' · '+mark.value:
    cell?.resource==='relic'?'Unclaimed relic':cell?.resource==='crate'?'Treasure':stats.open+' open hexes';
  feedback.announce(region(regionId).name+' · '+detail+' · Red '+stats.strength[0]+' / Blue '+stats.strength[1]);
}
function selectHex(id){
  if(study&&$('.camera-controls').open)return;
  if(pageView!=='practice'||dragonTurn()||room&&(room.busy||!room.online||state.actor!==room.seat))return;
  const effect=R.currentEffect(state);
  if(study&&!['shape','blockRelic','place'].includes(effect?.type)){
    exploreRegion(cellById(id).region,id);
    return;
  }
  if(study&&!manualCamera()&&legal().includes(id))previewView??=world?.captureView();
  if(state.phase==='resolve'&&['shape','blockRelic'].includes(effect?.type)){
    if(!legal().includes(id)){message='Choose an outlined hex for this effect.';feedback.announce(message);return;}
    if(effect.type==='shape'){shapeDraft=shapeDraft.length===2?[shapeDraft[0],id]:[...shapeDraft,id];message='';}else{preview=id;message='Preview only. Confirm seals this relic without a reward.';}
    render();if(!manualCamera()&&effect.type==='shape'&&shapeDraft.length===1)world?.focus([id,...legal()]);return;
  }
  if(state.phase!=='resolve'||R.currentEffect(state)?.type!=='place'){message='Select a placement die during your resolution turn to see legal hexes.';render();return;}
  if(!legal().includes(id)){const c=cellById(id),ef=R.currentEffect(state);message=state.board[id]?'This hex is already occupied.':ef.region&&c.region!==ef.region?'This die must stay in its matching region.':'No New starts left. Connect to your marker.';feedback.announce(message);return;}
  tick();sound.play('pick');preview=id;message='Preview only. Tap the checkmark beside the hex to place.';render();if(manualCamera())return;const p=world?.project(id),r=safeRect();if(p&&(p.x<(r.left??0)+25||p.x>(r.right??innerWidth)-25||p.y<r.top+25||p.y>r.bottom-25))world.focus([id]);
}
function regionSheet(id){const r=region(id),st=R.regionStats(state,id);modal(r.name,`${parents.length?'':state.mode==='duel'&&state.phase==='complete'?btn('final-details','View final scores','text'):btn('expedition-back','View expedition','text')}${study?`<button class="primary" data-survey="${id}">Show on island</button>`:''}<p>Strength: <b>Red ${st.strength[0]} · Blue ${st.strength[1]}</b></p><p>Potential reward: <b>Red ${st.reward[0]} · Blue ${st.reward[1]}</b></p><p>${6-st.slots.length} shared slots unclaimed · ${st.open} of 14 hexes available.</p><p>Each player starts with 2 fixed reward marks. The six white slots are shared; a crest claims one for its owner. Higher number sum wins the region and receives <strong>only their own marks</strong>. A tie pays neither.</p><p>Filling all six shared slots or using all this region’s hexes triggers the final round. Finish both pools.</p>`);}
const journalSeat=()=>room?.seat??(state.bot===1?0:state.actor);
function boardSheet(p=journalSeat(),tab='powers'){
  modal(tab==='powers'?'Tracks & powers':'Relic track',journalTabs(tab,p)+clanBook(state,p,player,tab));
}
function relicSheet(p){boardSheet(p,'relics');}
function projectChoices(){
  const p=state.players[state.actor],available=context(state).projects;
  return `<div class="direct-choices project-choices" role="group" aria-label="Choose a treasure project">${PROJECTS.map((project,i)=>`<button id="project-${i}" class="${p.projects[i]+1===project.cost?'almost':''}" data-project="${i}" ${available.includes(i)?'':'disabled'} aria-label="Assign one treasure to ${project.name}, ${p.projects[i]} of ${project.cost}. ${project.description}">${powerCard(project,i,p.projects[i])}</button>`).join('')}</div>`;
}
function echoChoices(){
  return `<div class="direct-choices echo-choices" role="group" aria-label="Choose an own die to Echo">${context(state).repeatDice.map(id=>{const e=element(id),r=region(e.region);return `<button id="echo-${id}" data-echo="${id}" class="die" style="--die:${r.color};--piece:var(--model-${r.id}-${e.face})" aria-label="Echo ${itemName(e)}, original ${state.used.includes(id)?'already used':'still available'}"><span>${label(e)}</span><small>${esc(r.name)}</small><small>${state.used.includes(id)?'Original used':'Original ready'}</small></button>`;}).join('')}</div>`;
}
function projectsSheet(){
  if(observing()||dragonTurn()||room&&(!room.online||room.busy)||R.currentEffect(state)?.type!=='crate')return;
  modal('Spend treasure',`<div class="treasure-lesson">${art('boards')}<p>Choose one unfinished power. Each treasure fills one space. Fill the last space to trigger its reward immediately.</p></div>${projectChoices()}`);
  $('#sheet').classList.add('treasure-sheet');
}
let replayTimer;
function showReplay(move){
  const label=$('#dock .triumph small');
  if(!label)return feedback.announce('Round '+move.round+' · '+player(move.actor)+' '+move.text);
  // The normal feedback strip is hidden on the victory screen.
  clearTimeout(replayTimer);
  label.dataset.original??=label.textContent;
  label.setAttribute('aria-live','polite');
  const deltas=Array.isArray(move.change)?move.change.map((n,i)=>n&&Number.isFinite(n)?
    (i?'Blue ':'Red ')+(n>0?'+':'−')+Math.abs(n):'').filter(Boolean):[];
  label.textContent=['R'+move.round,...(deltas.length?deltas:[move.actor?'Blue':'Red'])].join(' · ');
  replayTimer=setTimeout(()=>{label.textContent=label.dataset.original;},4200);
}
function historyRow(m,index){
  const change=Array.isArray(m.change)&&m.change.length===2?m.change.map((n,i)=>n&&Number.isFinite(n)?
    `<i class="${i?'azure':'scarlet'}">${i?'Blue':'Red'} ${n>0?'+':''}${n}</i>`:'').join(''):'';
  const locatable=m.cells.length>0,tag=locatable?'button':'div';
  return `<${tag} class="move-row ${m.actor?'azure':'scarlet'}${locatable?'':' static-move'}" ${locatable?'data-replay="'+index+'"':''}>
    <small>R${m.round}</small><span><b>${esc(player(m.actor))}</b> ${esc(m.text)}
    ${change?'<span class="swing-line">'+change+' projected</span>':''}</span>${locatable?'◎':''}</${tag}>`;
}
function historySheet(p=journalSeat()){
  const entries=(state.activity||[]).map(historyRow).reverse().join('');
  return modal('Table history',journalTabs('history',p)+(entries
    ?'<p>Tap a move marked ◎ to find it on the island.</p>'+entries
    :'<p>Roll the dice to begin. Both clans’ moves will appear here.</p>'+btn('resume-game','Back to island','primary')));
}
function progressSheet(p=journalSeat()){modal('Expedition progress',journalTabs('progress',p)+expedition(state,player));}
function openGuide(inGame){
  modal('How to Play',helpMarkup({state,flow:context(state),player,tips,inGame,draft:{preview,useStart,shapeDraft}}));
  $('#sheet').classList.add('help-sheet');$('#help-footer').hidden=false;
  $('#help-return').textContent=inGame?(state.phase==='complete'?'BACK TO RESULTS':'BACK TO MY TURN'):'GOT IT';$('#sheet-body').scrollTop=0;selectHelpTab($('#sheet'),0);
}
function help(){openGuide(pageView==='practice');}
function option(id,label,glyph,checked){
  return `<label class="audio-switch">${icon(glyph)} ${label}<input type="checkbox" id="${id}-toggle" ${checked?'checked':''}></label>`;
}
function settings(){
  modal('Settings',`<label>${state.mode==='duel'?'Red clan nickname':'Your nickname'}<input id="nickname" enterkeyhint="done" maxlength="32" value="${esc(redName)}"></label>
    ${btn('save-name','Save nickname')}
    ${btn('app-info',icon('settings')+' Install & offline play','text')}
    ${audioSwitch()}
    ${navigator.vibrate?option('tactile','Touch vibration','signal',tactile):''}
    ${option('saver','Battery saver','shield',saver)}
    ${option('reduced','Reduced motion','settings',reduced)}
    ${option('tips','Show first-time hints','book',tips)}
    ${btn('replay-tips','Replay in-game hints')}
    <p>Your preferences stay on this device.</p>`);
}
function showDiceLesson(){
  modal('Meet your dice','<div class="dice-lesson-scroll">'+diceLesson(state)+'</div>'+btn('resume-game',state.phase==='split'?'START SPLITTING':'BACK TO PILES','primary'));
}
function learn(){modal('Learn to play',tutorialIntro(ready));}
function startTutorial(){
  if(!ready||room)return;
  if(!tutorialSession)tutorialSession={state,selected,poolChoice,preview,useStart,shapeDraft,regionDraft,recentCells,moves,message,trayCollapsed,rolling,redName,blueName,saveWarning};
  clearTimeout(rollTimer);
  rolling=false;
  redName='Red';blueName='Blue';
  state=R.createPractice(true);
  selected=poolChoice=preview=previewView=null;
  shapeDraft=[];regionDraft=[];recentCells=[];moves=[];
  useStart=trayCollapsed=false;message='';
  store('ember-tour-v1',true);
  showView('practice');
  fitBoard();
}
function leaveTutorial(){
  if(!tutorialSession)return;
  clearTimeout(rollTimer);
  ({state,selected,poolChoice,preview,useStart,shapeDraft,regionDraft,recentCells,moves,message,trayCollapsed,redName,blueName,saveWarning}=tutorialSession);
  tutorialSession=null;rolling=false;previewView=null;
}

function challenge(rematch=false){
  modal('Challenge Frost',`<section class="rival-card">${art('blue')}<div><b>Frost</b><small>Expert · Blue clan</small></div></section><p>You play Red. Frost tests both piles and can block your last route into a region. The first splitter is random.</p>
    <label>Your clan<input id="duel-red" enterkeyhint="go" maxlength="32" value="${esc(redName==='Red'?'':redName)}" placeholder="Red" autocomplete="off"></label>
    ${inProgress()||saveWarning?'<p class="replace-warning">Starting replaces the saved local duel.</p>':''}
    ${rematch?seriesScore():''}${btn('start-solo',rematch?'Play again':'Face Frost','primary')}`);
  $('#start-solo').dataset.rematch=String(rematch);
}
function setupDuel(rematch=false){
  modal('Shared-device duel',`<p>Two players · Front island and power board · Random first splitter.</p>${inProgress()||saveWarning?'<p class="replace-warning">Starting replaces your current session and any saved duel.</p>':''}<label>Red clan<input id="duel-red" enterkeyhint="next" maxlength="32" value="${esc(redName)}" autocomplete="off"></label><label>Blue clan<input id="duel-blue" enterkeyhint="go" maxlength="32" value="${esc(state.bot===1?'Blue':blueName)}" autocomplete="off"></label><p>Seven shuffled decrees, then recurring relic removal. Finish both pools after the final-round trigger.</p>${rematch?seriesScore()+'<p>Keep both names to continue. Changing a name starts a fresh series.</p>':''}${btn('start-duel','BEGIN DUEL','primary')}`);
  $('#start-duel').dataset.rematch=String(rematch);
}
function startDuel(solo=false){
  const red=$('#duel-red').value.trim().slice(0,32)||(solo?'Red':''),blue=solo?'Frost':$('#duel-blue').value.trim().slice(0,32);
  if(!red||!blue)return fieldError(!red?$('#duel-red'):$('#duel-blue'),'Enter a clan nickname.');
  if(sameClan(red,blue))return fieldError(solo?$('#duel-red'):$('#duel-blue'),solo?'Frost is your rival. Choose another name.':'Use different names so both players can recognise their turns.');
  const continuing=$(solo?'#start-solo':'#start-duel').dataset.rematch==='true'&&red===redName&&blue===blueName;
  const series=continuing?nextSeries(state):[0,0];
  launchDuel(red,blue,solo,series);
}
function launchDuel(red,blue,solo,series){
  [redName,blueName]=[red,blue];state=R.createDuel(random);state.matchId=matchId();state.series=series;if(solo)state.bot=1;moves=[];recentCells=[];selected=poolChoice=preview=null;useStart=false;shapeDraft=[];regionDraft=[];trayCollapsed=false;message='';$('#sheet').close();fitBoard();showView('practice');
}
function regionPairSheet(){
  modal('Two region rewards',`<p id="pair-count" role="status"></p><div class="reward-choices">${REGIONS.map(r=>`<button data-reward-region="${r.id}">${r.glyph} ${r.name}<small></small></button>`).join('')}</div>${btn('confirm-regions','Add both marks','primary',true)}`);
  updateRegionPair();
}
function updateRegionPair(){
  const done=regionDraft.length===2;
  $('#pair-count').textContent=done?'2/2 selected · Tap a marked region to change it.':regionDraft.length+'/2 selected · Each mark raises your reward by 1.';
  for(const button of document.querySelectorAll('[data-reward-region]')){
    const id=button.dataset.rewardRegion,chosen=regionDraft.includes(id);
    const stats=R.regionStats(state,id),reward=stats.reward[state.actor],full=stats.slots.length===6;
    button.disabled=full||done&&!chosen;
    button.setAttribute('aria-pressed',String(chosen));
    button.querySelector('small').textContent=full?'Full':chosen?'✓ '+reward+' → '+(reward+1):reward+' → '+(reward+1);
  }
  $('#confirm-regions').disabled=!done;
}
function repeatSheet(){modal(`${player(state.actor)} · Echo an own die`,`<p>The face stays the same. This adds one use; the die’s original use stays separate.</p><div class="echo-choices">${state.pools[R.ownPool(state)].filter(id=>id!=='tile').map(id=>{const e=element(id);return `<button data-echo="${id}">${esc(region(e.region).name)} · ${label(e)} · ${state.used.includes(id)?'original already used':'original still available'}</button>`;}).join('')}</div>`);}
function seriesScore(){
  const [red,blue]=room?room.wins:seriesTally(state);
  const title=seriesOver([red,blue])?esc(player(red>blue?0:1))+' wins the series':'First to two';
  return `<div class="series"><b>${title}</b><span>Red ${red} &nbsp;·&nbsp; ${blue} Blue</span></div>`;
}
function resultMarkup(){return laurels(state,player)+seriesScore()+btn('final-details','View victory & scores','primary')+btn('rematch',victoryAction(room?room.wins:seriesTally(state),room,state.bot===1).label,'text')+btn('results-home',room?'Leave room':'Home','text');}
function showVictory(animate=false){
  if(state.mode!=='duel'||state.phase!=='complete')return;
  const viewer=room?room.seat:state.bot===1?0:null;
  const best=highlights(state.activity),moves=best.length?'<p class="victory-verdict">Tap a move with a location marker to revisit it on the island.</p>'+best.map(({move,index})=>historyRow(move,index)).join(''):'';
  modal('Duel complete',victoryMarkup(state,player,{viewer,wins:room?room.wins:seriesTally(state),room,animate:animate&&!motionReduced(),moves}));
  $('#sheet').classList.add('victory-sheet');
  if(room)roomStatus(room);
}
function resultDetails(){
  const best=highlights(state.activity);
  return chronicle(state,player)+(best.length?`<section class="highlights"><h2>Biggest score swings</h2>
    <p>How the projected scores changed. Tap ◎ to revisit a hex.</p>
    ${best.map(({move,index})=>historyRow(move,index)).join('')}</section>`:'');
}
let tourStep=0,swapped=false,claimed=false;
function tour(step=0){
  if(!step){swapped=false;claimed=false;}
  tourStep=step;
  modal('Your first expedition',lesson(step,swapped,claimed)+(step===0?audioSwitch():''));
}
function audioSwitch(){
  return option('sound','Game sounds','sound',sound.enabled)+option('music','Island music','spark',music.enabled);
}
function firstPlay(){
  if(state.mode==='duel'&&state.phase==='complete'){showView('practice');return showVictory(false);}
  if(inProgress())return beginPractice();
  if(!preference('ember-tour-v1',false)&&state.mode==='practice'&&state.phase==='reveal')return learn();
  showView('play');
}
function askExit(){
  const text=tutorialSession?'Leave this lesson? Your original game will be restored.':room?(room.saved?'You can resume from this browser while the room is available. Your seat will be offline.':'This browser could not save your seat. Leaving may prevent you from rejoining.'):state.mode==='duel'?(saveWarning?'Saving failed. Stay in this tab to keep your current game.':'Your duel is saved on this device. Choose Resume duel to continue.'):'Practice stays in this tab. Reloading or closing it clears the round.';
  modal(room?'Leave the room?':'Return home?',`<section class="exit-panel">${icon('exit')}<p>${text}</p>
    <button class="book-primary" id="exit-stay">${icon('undo')} ${room&&!room.subscribed?'Stay in room':'Keep playing'}</button>
    <button class="quiet" id="exit-confirm">${icon('home')} ${room?'Leave room':'Return home'}</button></section>`);
}
function menu(){
  parents.length=0;
  if(study)$('.camera-controls').open=false;
  const tile=(id,label,key)=>`<button id="${id}">${icon(key)}<span>${label}</span></button>`;
  modal(room?'Room '+room.code:state.mode==='duel'?'Duel menu':'Practice menu',`
    <section class="journey">
    <button class="book-primary" id="resume-game">${icon('undo')} Back to island</button>
    <div class="journey-grid">${tile('open-help','How to play','book')}
    ${tile('menu-history','History','history')}
    ${!room?tile('open-settings','Settings','settings')+tile('back-home','Return home','home'):tile('leave-room','Leave room','exit')}</div>
    ${room?'<p id="room-host">'+esc(player(room.host))+' hosts this room</p><button id="room-transfer" '+(room.connected&&!room.online&&room.host!==room.seat?'':'hidden')+'>Take over hosting</button>'+seriesScore()+'<div class="journey-grid signals">'+Object.entries(signals).map(([key,label])=>`<button data-signal="${key}" ${room.online?'':'disabled'}>${icon(key==='flame'?'flag':key)}${label}</button>`).join('')+'</div>':''}
    ${audioSwitch()}
    ${!room&&state.mode==='practice'&&!tutorialSession?'<details><summary>Restart practice</summary>'+btn('restart-guided','Guided round')+btn('restart-random','Random dice')+'</details>':''}</section>`);
}
function inProgress(){return state.mode==='duel'?state.phase!=='complete':!['reveal','complete'].includes(state.phase);}
for(const [id,key] of [['practice','progress'],['local','red'],['online','boards'],['bot','blue']]){
  $('#play-'+id).insertAdjacentHTML('afterbegin',art(key));
}
function renderHome(){
  table?.sync(pageView==='practice',()=>world?.resize());
  $('#home-shell').setAttribute('aria-busy',String(!ready&&$('#load-error').hidden));
  const home=pageView==='home';$('#home-shell').hidden=!home;$('#play-shell').hidden=pageView!=='play';$('#app').hidden=pageView!=='practice';document.body.classList.toggle('on-home',pageView!=='practice');
  document.title=pageView==='play'?'Choose your pact · Ember Pact':pageView==='practice'?(state.mode==='duel'?'Duel · Ember Pact':'Practice · Ember Pact'):'Ember Pact';
  $('#play-bot').disabled=$('#play-local').disabled=$('#play-online').disabled=!ready;
  $('#play-practice').disabled=!ready;
  $('#home-learn').disabled=!ready;
  $('#play-practice b').textContent=!ready?'Preparing island…':'Guided tutorial';
  $('#play-session-note').hidden=!inProgress();
  $('#play-session-note').textContent=state.mode==='duel'?'A duel is in progress. The tutorial keeps your duel safe.':'An unfinished round is kept in this tab. Starting fresh asks you first; Home lets you resume.';
  updateHome({inProgress:inProgress(),ready,nickname:redName,duel:state.mode==='duel',hasResult:state.mode==='duel'&&state.phase==='complete',saveWarning,failed:!$('#load-error').hidden});
  if(state.bot===1){
    $('#home-note').textContent=saveWarning||'Solo duel · Saved on this device';
    if(inProgress())$('#home-play-caption').textContent='Continue against Frost';
  }
}
function showView(view,push=true){
  if(view!=='practice')leaveTutorial();
  if($('#sheet').open)$('#sheet').close();const from=pageView;pageView=view;
  if(study&&view==='practice'){table.stageChanged();if(from!=='practice')requestAnimationFrame(()=>{fitBoard();world?.illuminate();});}
  if(push&&location.hash!=='#'+view)history.pushState({emberView:view,from},'','#'+view);
  render();
  if(view!==from&&!motionReduced()){
    const surface=$(view==='home'?'#home-shell':view==='play'?'#play-shell':'#world');
    surface.animate([{opacity:.3,filter:'brightness(1.45)'},{opacity:1,filter:'brightness(1)'}],{duration:330,easing:'ease-out'});
  }
  requestAnimationFrame(()=>{if(view==='home')$('#home-play').focus({preventScroll:true});else if(view==='play')$('#play-title').focus({preventScroll:true});else{const target=$('#roll')??$('#instruction');target.tabIndex=target.tabIndex<0?-1:target.tabIndex;target.focus({preventScroll:true});}});
}
function beginPractice(){if(state.phase==='complete'&&state.mode!=='duel')restart(true);showView('practice');}
function requestRestart(guided){
  if(!inProgress()){restart(guided);showView('practice');return;}
  modal(state.mode==='duel'?'Replace this duel?':'Replace this practice round?',`<p>Your current round and its unfinished choices will be replaced. You can keep it and resume instead.</p><div class="menu-actions">${btn('keep-practice','KEEP MY ROUND','primary')}<button id="confirm-new" data-guided="${guided?'true':'false'}">Start a new round</button></div>`);
}
$('#sheet').addEventListener('keydown',e=>{
  if(e.target.matches('[data-victory-tab]')&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    const tabs=[...$('#sheet').querySelectorAll('[data-victory-tab]')],i=tabs.indexOf(e.target),n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length;
    e.preventDefault();return selectVictoryTab($('#sheet-body'),tabs[n].dataset.victoryTab);
  }
  if(e.key!=='Enter'||e.isComposing||e.repeat||!e.target.matches('input:not([type=checkbox])'))return;
  e.preventDefault();
  switch(e.target.id){
    case 'nickname':return $('#save-name').click();
    case 'room-name':return $('#room-code').focus();
    case 'room-code':return $('#room-join').click();
    case 'duel-red':if($('#duel-blue')){$('#duel-blue').select();return;}return $('#start-solo').click();
    case 'duel-blue':return $('#start-duel').click();
  }
});
$('#sheet').addEventListener('cancel',e=>{if((room&&!room.subscribed)||backSheet())e.preventDefault();});
$('#sheet').addEventListener('close',()=>{if(room&&!room.subscribed)roomStatus(room);});
$('#home-learn span').innerHTML=icon('book');
$('#home-install span').innerHTML=icon('install');
$('#home-settings span').innerHTML=icon('settings');
$('#sheet-back').innerHTML=icon('next');
$('#sheet').addEventListener('click',e=>{
  if(e.target.closest('.sheet-head form')&&room&&!room.subscribed){e.preventDefault();if($('#exit-stay')) $('#exit-stay').click(); else askExit();}
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button,summary');
  if(!b||b.disabled)return;
  const id=b.id;
  if(id==='learn-place')return sound.play('relic');
  if(id==='learn-swap')return sound.play('moveItem');
  if(b.matches('[data-board],[data-book],[data-help-tab],[data-victory-tab],summary')||/^(help-|lesson-|menu-)/.test(id))return sound.play('tab');
  if(/^(zoom-|turn-|orbit-mode|overhead|angled|focus|fit|quick-fit)/.test(id))return sound.play('camera');
  if(b.closest('.sheet-head')||['resume-game','exit-stay','exit-confirm','help-return'].includes(id))return sound.play('close');
  if(b.matches('[data-region],[data-score],[data-inspect]')||/^(home-|play-|open-|start-|menu$|boards|relics|progress|live-move|phase-info|room-|back-home|leave-room)/.test(id))sound.play('open');
},true);
document.addEventListener('visibilitychange',()=>{sound.pause(document.hidden);music.pause(document.hidden);if(document.hidden)feedback.stop();});
const updateHome=mountHome({play:firstPlay,newPractice:()=>showView('play'),learn,settings,about:()=>modal('About Ember Pact','<p>A game of tempting choices and rival dragon clans, made for Decadence INC.</p><p>Play against Frost, share a device or join a friend in a five-letter room. Room duels require a connection.</p><p>No account is needed. Duels save in this browser. Practice stays in this tab.</p><details class="type-notices"><summary>Font credits &amp; licences</summary>'+
  [grenzeNotice,lilitaNotice,nunitoNotice].map(text=>'<p>'+esc(text)+'</p>').join('')+'</details>')});
window.addEventListener('popstate',()=>{
  if($('#sheet').open&&!room&&!invitedWord(location.hash)){
    history.pushState(sheetOrigin.state,'',sheetOrigin.url);
    if(!backSheet())$('#sheet').close();
    return;
  }
  if(pageView==='practice'&&(room||inProgress()||$('.camera-controls').open)){
    history.pushState({emberView:'practice'},'',room?'#room':'#practice');
    if($('#sheet').open){if(!backSheet())$('#sheet').close();return;}
    if($('.camera-controls').open){$('.camera-controls').open=false;return;}
    return askExit();
  }
  if(room){history.pushState({},'','#room');return askExit();}
  if(ready&&invitedWord(location.hash)){
    showView('play',false);
    return onlineSetup(invitedWord(location.hash));
  }
  showView(review&&!location.hash?'practice':routeView(),false);
});

function restart(guided){if(state.mode==='duel')try{localStorage.removeItem(duelKey);}catch{}shapeDraft=[];regionDraft=[];trayCollapsed=false;state=R.createPractice(guided);recentCells=[];selected=null;poolChoice=null;preview=null;useStart=false;message='';$('#sheet').close();fitBoard();render();}
$('#sheet').addEventListener('input',e=>{
  if(!e.target.matches('input:not([type=checkbox])'))return;
  const error=$('#field-error')??$('#room-error');
  if(error)error.textContent='';
  for(const field of $('#sheet').querySelectorAll('input[aria-invalid]')){
    field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby');
  }
});
$('#sheet').addEventListener('paste',e=>{
  if(e.target.id!=='room-code'||!e.clipboardData)return;
  const word=roomWord(e.clipboardData.getData('text/plain'));
  if(!/^[A-Z]{5}$/.test(word))return;
  e.preventDefault();e.target.value=word;e.target.dispatchEvent(new Event('input',{bubbles:true}));
});
document.addEventListener('change',e=>{
  if(e.target.id==='saver-toggle'){
    saver=e.target.checked;store('ember-saver',saver);world?.setSaver(saver);
  }
  if(e.target.id==='tips-toggle'){tips=e.target.checked;store('ember-tips',tips);renderTip();}
  if(e.target.id==='tactile-toggle'){tactile=e.target.checked;store('ember-tactile',tactile);tick();}
  if(e.target.id==='music-toggle'){music.enabled=e.target.checked;store('ember-music',music.enabled);}
  if(e.target.id==='sound-toggle'){sound.enabled=e.target.checked;store('ember-sound',sound.enabled);}
  if(e.target.id==='reduced-toggle'){reduced=e.target.checked;if(reduced)feedback.stop();store('ember-reduced',reduced);document.documentElement.classList.toggle('reduced-motion',reduced);world?.refreshMotion();}
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b){const bay=e.target.closest('[data-pile-target]');if(bay&&!rolling){if(state.phase==='split'&&selected)moveToPile(selected,+bay.dataset.pileTarget);else if(state.phase==='choose'){selectPile(+bay.dataset.pileTarget);}}return;}if(b.disabled)return;
  const data=b.dataset,id=b.id;
  if(data.victoryTab)return selectVictoryTab($('#sheet-body'),data.victoryTab);
  if(b.closest('#sheet')&&b.matches([
    '#boards','#relics','#progress','#menu-history','#open-help','#open-settings',
    '#back-home','#leave-room','#restart-guided','#restart-random',
    '#app-info','#replay-tour','[data-inspect]','[data-region]'
  ].join(',')))rememberSheet(b);
  if(id==='exit-confirm')return room?leaveRoom():showView('home');
  if(id==='exit-stay'&&room&&!room.subscribed){$('#exit-confirm').remove();return roomStatus(room);}
  if(id==='exit-stay'&&parents.length)return backSheet();
  if(id==='resume-game'||id==='exit-stay')return $('#sheet').close();
  if(id==='menu-history')return historySheet();
  if(id==='replay-tour')return tour();
  if(id==='learn-swap'){swapped=!swapped;return tour(1);}
  if(id==='learn-place'){claimed=true;return tour(2);}
  if(id==='lesson-next')return tour(tourStep+1);
  if(id==='lesson-prev')return tour(tourStep-1);
  if(id==='lesson-skip'||id==='lesson-play'){
    store('ember-tour-v1',true);
    $('#sheet').close();
    return id==='lesson-skip'?showView('play'):startTutorial();
  }
  if(study){
    if(id==='camera-done'){$('.camera-controls').open=false;return;}
    if(id==='angled'||id==='overhead'){
      dragMode(false);
      world?.preset(id==='overhead');$('.camera-controls').open=false;return;
    }
    if(id==='orbit-mode'){
      const enabled=b.getAttribute('aria-pressed')!=='true';
      dragMode(enabled);
      $('.camera-controls').open=false;
      feedback.announce(enabled?'Orbit on · Drag to rotate and tilt. Reset restores the view.':'Pan on · Drag to move the island.');
      return;
    }
    if(id==='turn-left'||id==='turn-right')return world?.orbit(id==='turn-left'?-.52:.52,0);

  }
  if(data.helpTab!==undefined)return selectHelpTab($('#sheet'),+data.helpTab);
  if(id==='help-back'||id==='help-next'){const current=+$('#sheet [aria-selected="true"]').dataset.helpTab;return selectHelpTab($('#sheet'),current+(id==='help-next'?1:-1),{focus:true});}
  if(data.rewardRegion){
    regionDraft=toggleReward(regionDraft,data.rewardRegion);
    tick();return updateRegionPair();
  }
  if(data.echo)return action(()=>{send('repeatDie',data.echo);$('#sheet').close();});
  if(study&&data.survey){$('#sheet').close();exploreRegion(data.survey);return;}
  if(data.region)return regionSheet(data.region);
  if(data.score!==undefined){
    const p=+data.score,total=R.projected(state,p),earned=state.players[p].earned,done=state.phase==='complete';
    return modal(`${player(p)} · Score breakdown`,`<p><b>${total} ${done?'final':'projected'} points</b></p>
      <p>${earned} secured from relics and powers + ${total-earned} from territory.</p>
      <p>${done?'Tied regions paid neither clan.':'Projected points show your total if play stopped now. Tied regions pay neither clan.'}</p>
      ${REGIONS.map(r=>{const st=R.regionStats(state,r.id);return `<p>${r.name} · ${st.strength[p]}–${st.strength[1-p]} strength · ${st.award[p]} pts</p>`;}).join('')}`);
  }
  if(data.relicBoard!==undefined)return relicSheet(+data.relicBoard);
  if(data.board!==undefined||data.book){
    const selector=data.book?'[data-book="'+data.book+'"]':'[data-board="'+data.board+'"]';
    if(b.getAttribute('aria-pressed')==='true')return;
    const seat=+(data.seat??data.board);
    if(data.book==='history')historySheet(seat);
    else if(data.book==='progress')progressSheet(seat);
    else boardSheet(seat,data.book??data.section);
    $('#sheet-body').querySelector(selector)?.focus({preventScroll:true});return;
  }
  if(room&&['project','hex','rewardRegion','echo','item','pool'].some(k=>data[k]!==undefined)&&(room.busy||!room.online||state.actor!==room.seat))return;
  if(room&&['confirm-regions','map-confirm','crest','skip','discard-item','ack-impossible','finish','return-item','projects'].includes(id)&&(room.busy||!room.online||state.actor!==room.seat))return;
  if(data.project!==undefined&&observing())return;
  if(data.project!==undefined){if(!$('#sheet').classList.contains('treasure-sheet')||R.currentEffect(state)?.type!=='crate')return;$('#sheet').close();return action(()=>send('markCrate',+data.project));}
  if(data.hex){$('#sheet').close();selectHex(data.hex);if(preview===data.hex)world?.focus([preview]);return;}
  if(data.inspect)return details(element(data.inspect));
  if(data.item){
    if(rolling)return;
    if(state.phase==='split'){
      const pile=state.pools.findIndex(p=>p.includes(data.item));
      if(pile!==-1)return moveToPile(selected??data.item,selected?pile:1-pile);
      selected=selected===data.item?null:data.item;message='';render();return;
    }
    if(state.phase==='choose'){selected=null;selectPile(state.pools.findIndex(p=>p.includes(data.item)));return;}
    if(state.phase==='resolve'){
      if(state.active===data.item)return details(element(data.item));
      action(()=>send('selectElement',data.item));
      const effect=R.currentEffect(state);
      if(!manualCamera()&&['place','shape','blockRelic'].includes(effect?.type)){
        const targets=legal();
        if(targets.length)world?.focus(targets);
        else if(effect.region)world?.focus(CELLS.filter(c=>c.region===effect.region).map(c=>c.id));
        else fitBoard();
      }
    }
    else{selected=data.item;render();}return;
  }
  if(id==='phase-info'&&state.phase==='split'&&!unassigned(state).length)return inspectItems();
  if(id==='undo-split'&&state.phase==='split'&&moves.length&&!rolling){
    const old=motionReduced()?null:measureTrays($('#action-area'));
    const record=moves.at(-1),from=$('#item-'+record.id).getBoundingClientRect();
    action(()=>{send('moveItem',record.id,record.from);restoreOrder(state,record);moves.pop();});
    room?.draft(state.pools);
    feedback.transfer($('#item-'+record.id),from);
    if(old)settleTrays($('#action-area'),old,record.id);return;
  }
  if(data.pool!==undefined){
    if(study&&state.phase==='split'&&!unassigned(state).length)return inspectItems();
    if(rolling)return;
    if(state.phase==='split'){if(!selected){message='Tap an unassigned item first. Piled items move with one tap.';render();}else moveToPile(selected,+data.pool);}else{selectPile(+data.pool);}return;}
  if(['help','phase-info','open-help'].includes(id))return help();
  if(id==='sheet-back')return backSheet();
  if(id==='menu')return menu();
  if(id==='tray-toggle')return toggleTray();
  if(id==='back-home')return askExit();
  if(id==='play-back'){if(history.state?.emberView==='play'&&history.state?.from==='home')history.back();else showView('home');return;}
  if(id==='room-options'){
    const name=$('#room-name').value;
    history.replaceState(null,'','#play');onlineSetup();$('#room-name').value=name;return;
  }
  if(id==='play-online')return onlineSetup(invitedWord(location.hash));
  if(id==='show-code'&&room)return toggleInvite($('#scan-room').hidden);
  if(id==='invite-room'&&room){
    const url=inviteLink(location.href,room.code);
    const fallback=()=>{if($('#room-wait'))$('#room-wait').textContent='Share this word with your friend · '+room.code;};
    if(navigator.share)navigator.share({title:'Ember Pact',text:'Join my duel · '+room.code,url}).catch(e=>{if(e.name!=='AbortError')fallback();});
    else if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>b.textContent='Copied',fallback);
    else fallback();
    return;
  }
  if(id==='copy-room'){
    const copy=$('#copy-room');
    navigator.clipboard?.writeText?.(room.code).then(()=>copy.textContent='Copied',()=>copy.textContent='Select the code above to copy');
    if(!navigator.clipboard?.writeText){
      const selection=window.getSelection(),range=document.createRange();
      range.selectNodeContents($('.room-key'));selection.removeAllRanges();selection.addRange(range);
      copy.textContent='Word selected';
    }
    return;
  }
  if(id==='live-move')return historySheet();
  if(data.replay!==undefined){
    const move=state.activity[+data.replay],ids=move.cells;
    $('#sheet').close();world?.focus(ids);world?.popCells(ids);
    showReplay(move);
    return;
  }
  if(id==='room-resume')return enter('sync');
  if(id==='room-join')return enter('join');
  if(id==='room-create'||id==='room-blue')return enter('create',id==='room-blue'?'blue':'red');
  if(id==='room-ready')return room.send('ready');
  if(id==='room-transfer')return room.send('transferHost');
  if(data.signal&&room){room.signal(data.signal);if(id==='victory-gg'){b.dataset.sent='true';b.disabled=true;b.textContent='Good game sent!';return;}$('#sheet').close();return;}
  if(id==='leave-room'||room&&id==='results-home')return askExit();
  if(room&&id==='rematch')return room.send('rematch');
  if(id==='play-practice'||id==='begin-tutorial')return startTutorial();
  if(id==='tutorial-rules'){rememberSheet(b);return openGuide(false);}
  if(id==='play-bot')return challenge();
  if(id==='start-solo')return startDuel(true);
  if(id==='practice-duel')return showView('play');
  if(id==='play-local')return setupDuel();
  if(id==='start-duel')return startDuel();
  if(id==='next-round')return action(()=>{send('nextRound');trayCollapsed=false;fitAfterMove();});
  if(id==='final-details')return showVictory(false);
  if(id==='victory-chronicle'){$('#sheet-body .victory-page').classList.remove('victory-animate');rememberSheet(b);return modal('Chronicle of the pact',resultDetails());}
  if(id==='victory-island')return $('#sheet').close();
  if(id==='victory-rematch'||id==='rematch'){if(state.phase!=='complete')return; if(room)return room.send('rematch');return launchDuel(redName,blueName,state.bot===1,nextSeries(state));}
  if(id==='victory-modes'&&!room)return showView('play');
  if(id==='victory-home'){if(room){rememberSheet(b);return askExit();}return showView('home');}
  if(id==='results-home')return showView('home');
  if(id==='region-pair')return regionPairSheet();
  if(id==='confirm-regions')return action(()=>{send('markRegions',regionDraft);$('#sheet').close();});
  if(id==='repeat-die')return repeatSheet();
  if(id==='ack-impossible')return action(()=>send('acknowledgeImpossible'));
  if(id==='home-install'){
    return installGame().then(opened=>{if(!opened)installSheet(modal,btn);});
  }
  if(id==='app-info')return installSheet(modal,btn);
  if(id==='install-game')return installGame();
  if(id==='check-build')return checkBuild();
  if(id==='open-settings')return settings();
  if(id==='start-learning')return startTutorial();
  if(id==='keep-practice')return $('#sheet').close();
  if(id==='confirm-new'){restart(b.dataset.guided==='true');return showView('practice');}
  if(id==='boards')return boardSheet();
  if(id==='relics')return relicSheet();
  if(id==='progress'||id==='expedition-back')return progressSheet();
  if(id==='fit'||id==='quick-fit'){if(study)$('.camera-controls').open=false;return fitBoard();}if(id==='focus'&&study)$('.camera-controls').open=false;
  if(id==='focus'){
    const targets=preview?[preview]:shapeDraft.length?shapeDraft:legal().length?legal():recentCells;
    if(targets.length)return world?.focus(targets);
    feedback.announce('Choose a die or preview a hex to focus on it.');return;
  }
  if(id==='zoom-in')return world?.zoom(1.3);if(id==='zoom-out')return world?.zoom(1/1.3);
  if(id==='inspect-items'&&backSheet())return;
  if(id==='item-details'||id==='inspect-items')return inspectItems();
  if(id==='effect-details'){const ef=R.currentEffect(state);if(ef.source.startsWith('Echo: '))return details(element(ef.source.slice(6)));return ef.source===state.active?details(element(state.active)):modal(ef.source,PROJECTS.find(p=>p.name===ef.source)?.description??'Finish this treasure effect before returning to your current item.');}
  if(id==='roll'){if(rolling)return;if(room)return room.send('roll');if(study)world?.illuminate();send('roll',random);moves=[];if(study)dealSplit(state);beginRoll();render();if(tutorialSession)showDiceLesson();return;}
  if(id==='dice-lesson')return showDiceLesson();
  if(id==='lock'){
    action(()=>{send('lockSplit');poolChoice=null;fitAfterMove();});
    if(!room&&!dragonTurn()&&state.phase==='choose'){
      modal('Pass the turn',`<section class="chooser-handoff">${art(state.actor?'blue':'red')}<h2>${esc(player(state.actor))}, your choice</h2><p>${esc(player(state.splitter))} has locked the split. ${esc(player(state.actor))} chooses a whole pile and resolves it first. The splitter gets the other pile.</p>${btn('accept-choice',tutorialSession?'PLAY AS '+esc(player(state.actor)).toUpperCase():'READY TO CHOOSE','primary')}</section>`);
    }
    return;
  }
  if(id==='accept-choice')return $('#sheet').close();
  if(id==='choose')return action(()=>{send('choosePool',poolChoice);send('acceptHandoff');});
  if(id==='ready')return action(()=>{send('acceptHandoff');fitAfterMove();});
  if(id==='map-refocus')return world?.focus(shapeDraft.length?shapeDraft:[preview]);
  if(id==='map-confirm')return action(()=>{const ef=R.currentEffect(state);if(ef.type==='shape')send('commitShape',shapeDraft,useStart);else if(ef.type==='blockRelic')send('blockRelic',preview);else send('place',preview,useStart);seen.add('place');store('ember-seen',[...seen]);});
  if(id==='map-cancel'||id==='cancel-preview')return clearPreview();
  if(id==='return-item'){
    const active=state.active;
    action(()=>send('returnItem'));
    fitAfterMove();
    document.getElementById('item-'+active)?.focus({preventScroll:true});
    return;
  }
  if(id==='skip'&&R.canSkipElement(state)){
    if(R.impossible(state))return action(()=>send('acknowledgeImpossible'));
    const name=itemName(element(state.active));
    modal('Skip this item?',`<section class="exit-panel">${icon('skip')}
      <p><b>${esc(name)}</b> is still playable. Skipping uses it up for this round.</p>
      <button class="book-primary" id="keep-item">${icon('undo')} Keep playing</button>
      <button class="quiet" id="discard-item" data-item-id="${esc(state.active)}">Skip ${esc(name)}</button></section>`);
    $('#keep-item').focus({preventScroll:true});
    return;
  }
  if(id==='keep-item'||id==='discard-item'){
    $('#sheet').close();
    if(id==='discard-item'&&data.itemId===state.active&&R.canSkipElement(state)&&!observing())return action(()=>send('skipElement'));
    return $('#skip')?.focus({preventScroll:true});
  }
  if(id==='finish')return action(()=>{send('finishPool');if(state.bot===1&&state.phase==='handoff')send('acceptHandoff');if(state.phase==='complete'){trayCollapsed=false;fitAfterMove();}});
  if(id==='crest')return action(()=>send('markCrest'));
  if(id==='projects')return projectsSheet();
  if(id==='targets'){
    const {ids,paid}=placementChoices(context(state),shapeDraft[0]);
    const empty='No legal targets remain. Return to the tray to continue.';
    const groups=targetGroups(state,ids);
    const list=groups.map(g=>`<h3>${esc(g.title)} · ${g.cells.length}</h3><div class="target-list">${g.cells.map(c=>`<button data-hex="${c.id}" aria-pressed="${preview===c.id||shapeDraft.includes(c.id)}"><b>${region(c.region).name} · ${c.id}</b><small>${esc([paid.has(c.id)||shapeDraft.length&&useStart?'1 New start':paid.size?'Free':'',regionalPreview(state,c.id)].filter(Boolean).join(' · '))}</small></button>`).join('')}</div>`).join('');
    return modal(`${player(state.actor)} · Available hexes`,ids.length?`<p>Tap to preview. ${paid.size?'Only confirmation spends a New start.':''}</p>${list}`:`<p>${empty}</p>`);
  }
  if(id==='replay-tips'){seen.clear();store('ember-seen',[]);tips=true;store('ember-tips',true);$('#sheet').close();renderTip();}
  if(id==='save-name'){
    const next=$('#nickname').value.trim()||'Red';
    if(sameClan(next,blueName))return fieldError($('#nickname'),'Choose a name different from the Blue clan.');
    const previous=redName;redName=next;if(previous!==redName&&state.mode==='duel')state.series=[0,0];store('ember-name',redName);$('#sheet').close();render();}
  if(id==='new-practice')return tutorialSession?startTutorial():restart(state.guided);if(id==='restart-guided')return requestRestart(true);if(id==='restart-random')return requestRestart(false);
});
window.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'&&!['INPUT','TEXTAREA'].includes(e.target.tagName)){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});}});
window.render_game_to_text=()=>JSON.stringify({view:pageView,trayCollapsed,mapViewport:safeRect(),context:context(state),selected,poolChoice,unassigned:unassigned(state),bonuses:[0,1].map(p=>relicTrack(state,p)),phase:state.phase,actor:player(state.actor),practice:state.mode==='practice',mode:state.mode,round:state.round,deck:state.deck,shapeDraft,score:state.mode==='duel'&&state.phase==='complete'?R.finalScore(state):null,saveWarning,guided:state.guided,pools:state.pools,elements:state.elements,remaining:R.remaining(state),active:state.active,effect:R.currentEffect(state),legal:legal(),preview,useStart,players:state.players,regions:REGIONS.map(r=>({id:r.id,...R.regionStats(state,r.id)})),board:state.board,message,world:world?.stats(),coordinates:'cell IDs row:column; world X right, Z south; screen pixels origin top-left',targets:legal().map(id=>({id,...world?.project(id)}))});
window.advanceTime=()=>{world?.draw();};
render();
// Canvas textures are baked once. Load their numerals before photographing dice.
if(document.fonts)await document.fonts.load('155px PactAction','0123456').catch(()=>{});
prepareTable();
try{world=await createWorld($('#world'),selectHex,safeRect,positionMapActions,motionReduced,saver);ready=true;world.setSaver(saver);render();fitBoard();if(isHosted&&location.hash==='#room'&&lastSeat()){onlineSetup();if(navigator.onLine)enter('sync');}if(study)world.illuminate();}catch(e){$('#load-error').hidden=false;$('#load-error').textContent='The 3D map could not load. Enable WebGL and reload. You can still inspect help and boards. '+e.message;message='3D map unavailable; practice cannot start.';render();}

if(ready&&invitedWord(location.hash)){
  const word=invitedWord(location.hash);
  showView('play',false);
  onlineSetup(word);
  if(!$('#room-name')?.value)$('#room-name')?.focus();
}

document.addEventListener('keydown',e=>{if(!e.target.matches('[data-help-tab]'))return;const keys=['ArrowLeft','ArrowRight','Home','End'];if(!keys.includes(e.key))return;e.preventDefault();const tabs=[...$('#sheet').querySelectorAll('[data-help-tab]')],i=tabs.indexOf(e.target),n=tabs.length;selectHelpTab($('#sheet'),e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowRight'?1:-1)+n)%n,{focus:true});});

prepareOffline();
