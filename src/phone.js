import {regionStats} from './rules.js';
import {icon} from './controls.js';
import {pileRead,pileStrength} from './draft-read.js';
import {canLock} from './engine.js';

// A provisional deal only. The other player still chooses after lock.
export function dealSplit(state){
  if(state.phase!=='split'||state.pools.flat().length)return;
  const ids=state.elements.map(e=>e.id);
  state.pools=[[ids[3],ids[2],ids[1]],[ids[5],ids[0],ids[4],ids[6]]];
}

export function moveRecord(state,id,to){
  const from=1-to;
  const index=state.pools[from]?.indexOf(id);
  return state.phase==='split'&&index>=0&&state.pools[from].length>1?{id,from,index}:null;
}

export function restoreOrder(state,{id,from,index}){
  const row=state.pools[from];
  row.splice(row.indexOf(id),1);
  row.splice(index,0,id);
}

// Sprite viewports on the original portrait artwork. All values and hit
// targets are native elements, independent of the illustration.
const atlas={
  red:[0,0,119,88],blue:[728,0,100,88],
  white:[61,111,48,54],green:[202,110,59,56],orange:[349,110,47,56],
  yellow:[484,111,73,54],blueSea:[626,111,71,55],pink:[777,110,53,56],
  boards:[55,1603,131,100],relics:[276,1603,124,100],progress:[493,1601,123,103],camera:[720,1601,120,103]
};
export function art(key){
  const [x,y,w,h]=atlas[key];
  return `<i aria-hidden="true" class="art" data-prop="${key}" style="aspect-ratio:${w}/${h};background-size:${88700/w}% ${177400/h}%;background-position:${100*x/(887-w)}% ${100*y/(1774-h)}%"></i>`;
}

export function phoneControls(root){
  const get=s=>root.querySelector(s);
  get('#hud-top').insertAdjacentHTML('beforeend','<div id="room-status" role="status" hidden></div><button id="live-move" aria-label="Table history" aria-live="polite" hidden></button>');
  const ribbon=document.createElement('div');
  ribbon.className='move-ribbon';
  const regions=document.createElement('button');
  regions.id='region-key';
  regions.setAttribute('aria-controls','regions');
  regions.setAttribute('aria-expanded','false');
  regions.innerHTML=icon('flag')+'Regions'+icon('down');
  regions.onclick=()=>regions.setAttribute('aria-expanded',String(regions.getAttribute('aria-expanded')!=='true'));
  ribbon.append(regions,get('#live-move'));
  get('#hud-top').append(ribbon);
  const round=document.createElement('div');round.id='round-number';
  get('.hud').prepend(round);
  get('#menu').innerHTML=icon('menu');
  get('#menu').setAttribute('aria-haspopup','dialog');
  get('#menu').title='Game menu · Boards, Relics and Progress';
  get('#boards').innerHTML=art('boards')+'Boards<small>Tracks &amp; powers</small><span id="board-summary" class="sr-only"></span>';
  get('#progress').innerHTML=art('progress')+'Progress<small>Expedition</small>';
  get('#relics').innerHTML=art('relics')+'Relics<small></small>';
  get('.camera-controls summary').innerHTML=art('camera')+'Camera';
  get('#phase-info').innerHTML=icon('help');
}

export function phoneScores(root,state,warning){
  const get=s=>root.querySelector(s);
  get('#round-number').innerHTML=`<span>Round</span><b>${state.round}</b>${warning&&state.mode==='duel'?'<small>Not saved</small>':''}`;
  for(const button of root.querySelectorAll('#players .player')){
    const p=+button.dataset.score;
    const name=button.querySelector('b'),score=button.querySelector('em');
    name.querySelector('.turn-dot')?.remove();
    button.innerHTML=art(p?'blue':'red');
    score.classList.add('live-total');
    if(state.phase!=='complete')score.dataset.caption='Total';
    button.title=state.players[p].earned+' earned + '+(Number(score.textContent)-state.players[p].earned)+' region points';
    if(p===state.actor&&state.phase!=='complete'){
      const turn=document.createElement('small');turn.className='turn-tag';turn.textContent='TURN';
      name.append(turn);
    }
    button.append(name,score);
  }
  for(const button of root.querySelectorAll('#regions .region')){
    const r=button.dataset.region;
    const {winner}=regionStats(state,r);
    button.dataset.leader=winner===null?'tie':winner?'blue':'red';
    button.setAttribute('aria-label',button.getAttribute('aria-label')+(winner===null?' Tied.':winner?' Blue leads.':' Red leads.'));
    const face=button.querySelector('.region-face');
    face.querySelector('.biome').outerHTML=art(r==='blue'?'blueSea':r);
    for(const line of face.querySelectorAll('small')){
      const [a,b]=line.textContent.split(':');
      line.innerHTML=`<span>${a}</span>–<span>${b}</span>`;
    }
  }
}

export function draftMarkup(state,die,choice,rolling,undo){
  const split=state.phase==='split';
  const rows=state.pools.map((ids,i)=>{
    const letter=i?'B':'A',picked=!split&&choice===i;
    return `<div class="pool ${picked?'chosen':''}" data-pile-target="${i}">
      <button id="pool-${i}" data-pool="${i}" class="pool-tab" aria-label="${split?'Inspect':'Select'} pile ${letter}, ${pileRead(state,ids)}" ${split?'':'aria-pressed="'+picked+'"'}><span>${letter}<b class="pile-strength">${pileStrength(state,ids)} STR</b></span>${picked?icon('check'):''}</button>
      <div class="dice" data-count="${ids.length}">${ids.map(id=>die(state.elements.find(e=>e.id===id))).join('')}</div>
    </div>`;
  }).join('');
  const disabled=rolling||(split?!canLock(state):choice===null);
  return `<div class="pools ${rolling?'rolling':''}">${rows}</div>
    <div class="commit-split">
    ${split?`<button id="undo-split" aria-label="Undo last move" ${!undo||rolling?'disabled':''}>${icon('undo')}</button>`:`<button id="item-details" aria-label="Inspect dice and decree">${icon('info')}</button>`}
    <button id="${split?'lock':'choose'}" class="primary" ${disabled?'disabled':''}>${disabled?'':icon(split?'lock':'check')}${split?'Lock split':choice===null?'Select a pile':'Play pile '+(choice?'B':'A')}</button></div><small id="next-picker"></small>`;
}
