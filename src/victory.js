import {REGIONS} from './data.js';
import {finalScore} from './rules.js';
import {relicTrack} from './engine.js';
import {art} from './phone.js';
import {icon} from './controls.js';
import {victorySummary} from './turn-summary.js';
import {seriesOver} from './game-night.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clan=p=>p?'azure':'scarlet';
export function victoryModel(s){
  const score=finalScore(s),winner=score.winner,other=1-winner;
  return {score,winner,other,margin:score.totals[winner]-score.totals[other],
    rows:[{label:'Territory',glyph:'flag',values:score.totals.map((total,p)=>total-score.earned[p])},
      {label:'Relics',glyph:'gem',values:[0,1].map(p=>relicTrack(s,p).earned)},
      {label:'Powers',glyph:'spark',values:[0,1].map(p=>relicTrack(s,p).powerPoints)}],
    lands:score.regions.filter(r=>r.winner===winner).length};
}
// One action model for the dock and the ceremony, including both series stages.
export function victoryAction(wins,room=null,solo=false){
  const finished=seriesOver(wins),next=finished?'New series':'Next duel';
  if(!room)return {label:finished?'Start new series':solo?'Face Frost again':'Play next duel',disabled:false,status:''};
  if(room.busy)return {label:'Confirming…',disabled:true,status:'Waiting for confirmation'};
  if(!room.online)return {label:next,disabled:true,status:room.error||'Rival offline · waiting to reconnect'};
  if(room.votes.includes(room.seat))return {label:'Waiting for rival…',disabled:true,status:'Your vote is in. Both players must agree.'};
  if(room.votes.length)return {label:'Accept '+next.toLowerCase(),disabled:false,status:'Your rival is ready to play again.'};
  return {label:'Request '+next.toLowerCase(),disabled:false,status:'Both players must agree to play again.'};
}
function seriesPanel(wins,player){
  const complete=seriesOver(wins);
  const medals=p=>Array.from({length:2},(_,i)=>`<i class="${i<wins[p]?'earned':''}">${icon('crown')}</i>`).join('');
  return `<section class="victory-series"><div class="series-medals scarlet" aria-label="${esc(player(0))}: ${wins[0]} of 2 wins">${medals(0)}</div><div><b>${complete?'Series complete':'First to two'}</b><small>${complete?esc(player(wins[0]>wins[1]?0:1))+' wins the series':wins[0]+' – '+wins[1]+' wins'}</small></div><div class="series-medals azure" aria-label="${esc(player(1))}: ${wins[1]} of 2 wins">${medals(1)}</div></section>`;
}
export function victoryMarkup(s,player,{viewer=null,wins=[0,0],room=null,animate=false,moves=''}={}){
  const {score,winner:w,other:l,margin,rows,lands}=victoryModel(s);
  const defeated=viewer!==null&&viewer!==w,seriesWon=seriesOver(wins);
  const salute=viewer===null?'Champion of the island':viewer===w?'You claimed the island!':'A worthy rival has prevailed';
  const action=victoryAction(wins,room,s.bot===1);
  const particles=Array.from({length:42},(_,i)=>{
    const x=(i*73)%100,y=(i*47)%100,dx=(i%2?1:-1)*(12+(i*29)%65),dy=-(30+(i*17)%95);
    return `<i style="--x:${x}%;--y:${y}%;--dx:${dx}px;--dy:${dy}px;--delay:${(i%9)*65}ms;--spin:${i%2?240:-240}deg"></i>`;
  }).join('');
  const column=p=>`<div class="victor-stat ${clan(p)} ${p===w?'champion':''}">${art(p?'blue':'red')}<span>${esc(player(p))}</span><strong>${score.totals[p]}</strong><small>${p===w?'Winner':'Rival'}</small></div>`;
  const cells=values=>[w,l].map(p=>`<b class="${clan(p)}">${values[p]}</b>`).join('');
  const territory=REGIONS.map(r=>{const st=score.regions.find(x=>x.id===r.id);return `<span class="victory-region-medal ${st.winner===w?'held':''}" style="--tint:${r.color}" title="${r.name}: ${st.winner===w?'won':'not won'}">${art(r.id==='blue'?'blueSea':r.id)}${st.winner===w?'<i>✓</i>':''}</span>`;}).join('');
  const tabs=[['overview','crown',defeated?'Result':'Victory'],['scores','shield','Scores'],['moves','history','Key moves']].map(([key,glyph,label],i)=>`<button id="victory-tab-${key}" data-victory-tab="${key}" role="tab" aria-controls="victory-panel-${key}" aria-selected="${!i}" tabindex="${i?-1:0}">${icon(glyph)}<span>${label}</span></button>`).join('');
  return `<div class="victory-page ${clan(w)} ${defeated?'defeated':''} ${animate?'victory-animate':''}">
    <nav class="victory-tabs" role="tablist" aria-label="Duel results">${tabs}</nav>
    <div class="victory-scroll" tabindex="0" aria-label="Duel results">
      <section id="victory-panel-overview" class="victory-view" role="tabpanel" aria-labelledby="victory-tab-overview">
        <section class="victory-hero">
          <div class="victory-rays" aria-hidden="true"></div><div class="victory-confetti" aria-hidden="true">${particles}</div>
          <div class="victory-banner left" aria-hidden="true"><i></i></div><div class="victory-banner right" aria-hidden="true"><i></i></div>
          <p class="victory-kicker">${defeated?'Well fought!':seriesWon?'Series champion':'Victory!'}</p>
          <div class="victory-medallion" aria-hidden="true"><div class="medal-ring"></div><div class="medal-dragon">${art(w?'blue':'red')}</div><div class="medal-crown">${icon('crown')}</div><span class="medal-star left">✦</span><span class="medal-star right">✦</span><div class="medal-pedestal"></div></div>
          <h2>${esc(player(w))} wins!</h2><p class="victory-salute">${salute}</p>
          <div class="victor-scoreboard" aria-label="Final scores">${column(w)}<div class="victor-versus">VS</div>${column(l)}</div>
          <div class="victory-ribbon">${margin?'Won by '+margin+' point'+(margin===1?'':'s'):score.reason==='more relics'?'Relic tiebreak':'Final-round tiebreak'}</div>
        </section>
        <div class="victory-territories" aria-label="Regions conquered by ${esc(player(w))}: ${lands} of 6">${territory}</div>
        <div class="victory-achievements"><div>${icon('flag')}<b>${lands}/6</b><small>Regions won</small></div><div>${icon('gem')}<b>${score.relics[w]}</b><small>Relics collected</small></div><div>${icon('spark')}<b>${s.round}</b><small>Rounds fought</small></div></div>
        ${seriesPanel(wins,player)}
        ${room?'<button id="victory-gg" data-signal="crown">'+icon('crown')+'Good game!</button><p id="victory-reaction" role="status" hidden></p>':''}
      </section>
      <section id="victory-panel-scores" class="victory-view" role="tabpanel" aria-labelledby="victory-tab-scores" hidden>
        <section class="victory-ledger"><h3>Glory earned</h3><div class="victory-line victory-names"><span></span><b class="${clan(w)}">${esc(player(w))}</b><b class="${clan(l)}">${esc(player(l))}</b></div>
        ${rows.map((r,i)=>`<div class="victory-line" style="--row:${i}"><span>${icon(r.glyph)}${r.label}</span>${cells(r.values)}</div>`).join('')}
        <div class="victory-line victory-total"><span>Total</span>${cells(score.totals)}</div>
        <p class="victory-verdict">${esc(victorySummary(score))}</p></section>
        <section class="victory-ledger victory-lands"><h3>Fate of the island</h3><div class="victory-line victory-names"><span>Region points</span><b class="${clan(w)}">${esc(player(w))}</b><b class="${clan(l)}">${esc(player(l))}</b></div>
        ${REGIONS.map((r,i)=>{const st=score.regions.find(x=>x.id===r.id);return `<div class="victory-line" style="--row:${i};--tint:${r.color}"><span class="victory-region"><i style="background:${r.color}"></i><span><b>${r.name}</b><small>Strength ${st.strength[w]}–${st.strength[l]}${st.winner===null?' · tied':''}</small></span></span>${cells(st.award)}</div>`;}).join('')}
        <p class="victory-verdict">${esc(player(s.firstEnd.actor))} triggered the final round · ${esc(s.firstEnd.reason)}.</p></section>
      </section>
      <section id="victory-panel-moves" class="victory-view" role="tabpanel" aria-labelledby="victory-tab-moves" hidden><section class="victory-ledger"><h3>Turning points</h3>${moves||'<p class="victory-verdict">No recorded score swings in this duel.</p>'}<button id="victory-chronicle" class="text">${icon('book')} Full match chronicle</button></section></section>
    </div>
    <footer class="victory-actions"><p id="victory-room-status" role="status" ${room?'':'hidden'}>${esc(action.status)}</p><button id="victory-rematch" class="primary" ${action.disabled?'disabled':''}>${icon('duel')}<span>${esc(action.label)}</span>${icon('next')}</button><div class="${room?'room-actions':''}"><button id="victory-island">${icon('hex')}Island</button>${room?'':'<button id="victory-modes">'+icon('dice')+'Modes</button>'}<button id="victory-home">${icon(room?'exit':'home')}${room?'Leave room':'Home'}</button></div></footer>
    </div>`;
}
export function selectVictoryTab(root,key,focus=true){
  const tab=root.querySelector('[data-victory-tab="'+key+'"]');
  if(!tab)return false;
  root.querySelector('.victory-page')?.classList.remove('victory-animate');
  for(const b of root.querySelectorAll('[data-victory-tab]')){
    const active=b===tab;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;
    const panel=root.querySelector('#'+b.getAttribute('aria-controls'));panel.hidden=!active;
  }
  root.querySelector('.victory-scroll').scrollTop=0;
  if(focus)tab.focus({preventScroll:true});return true;
}
