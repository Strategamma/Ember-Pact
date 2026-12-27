import {REGIONS,PROJECTS,CELLS} from './data.js';
import {regionStats,finalScore} from './rules.js';
import {relicTrack} from './engine.js';
import {art} from './phone.js';
import {icon} from './controls.js';
import {victorySummary} from './turn-summary.js';

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names=new Map(REGIONS.map(r=>[r.name,r.color]));
const pattern=new RegExp('('+[...names.keys()].join('|')+')','g');
export function tintRegions(root){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),pending=[];
  while(walker.nextNode()){
    const n=walker.currentNode;
    if(!n.parentElement.closest('.territory-name,svg,textarea,#players')&&n.data.search(pattern)!==-1)pending.push(n);
  }
  for(const n of pending)n.replaceWith(...n.data.split(pattern).map(word=>{
    if(!names.has(word))return word;
    const label=document.createElement('span');label.textContent=word;label.className='territory-name';
    label.style.setProperty('--tint',names.get(word));return label;
  }));
}
const side=i=>i===0?'scarlet':i===1?'azure':'neutral';
const metric=(label,value)=>`<div><strong>${value}</strong><small>${label}</small></div>`;
export function trackView(s,i){
  const t=relicTrack(s,i),next=t.spaces.find(x=>!x.collected&&x.reward>0);
  return `<section class="vault ${side(i)}"><header>${art('relics')}<div><strong>${t.count} / 14 relics</strong><small>${t.next===null?'Track complete':t.next?'Next pickup earns +'+t.next+' points':next?'First point at relic '+next.number:'No reward remaining'}</small></div><b>+${t.earned} pts</b></header>
    <div class="gems" role="list" aria-label="Relic bonuses">${t.spaces.map(x=>`<span role="listitem" class="${x.collected?'taken':x.next?'upcoming':''}" ${x.next?'aria-current="step"':''} aria-label="Relic ${x.number}, ${x.reward} points${x.collected?', collected':x.next?', next':''}"><small>${x.number}</small><i>♦</i><b>+${x.reward}</b></span>`).join('')}</div>
    <p>${t.next===null?'All rewards collected.':'The outlined gem is next. Each pickup pays only the value shown beneath it.'} Sealed relics earn nothing.</p></section>`;
}
export const projectReward=p=>{
  const e=p.effect;
  if(e.type==='relic')return '2 relics';
  if(e.type==='points')return '+'+e.value+' points';
  return e.free?'Free '+e.value+' anywhere':'Wild '+e.value+' · connect or start';
};
export function powerCard(p,i,count){
  const complete=count===p.cost;
  const glyph=p.effect.type==='relic'?'gem':p.effect.type==='points'?'crown':p.effect.free?'spark':'hex';
  return `<div class="power-card ${complete?'unlocked':''}"><div><span class="seal-icon" data-glyph="${glyph}">${icon(glyph)}</span><b>${p.name}</b></div>
    <strong>${projectReward(p)}</strong><div class="crates">${Array.from({length:p.cost},(_,k)=>`<i class="${k<count?'filled':''}">☒</i>`).join('')} <small>${count}/${p.cost}</small></div>
    <small>${complete?'✓ Unlocked':count+1===p.cost?'Unlock now':(p.cost-count)+' treasures left'}</small></div>`;
}
function ledger(s,player,final){
  return REGIONS.map(r=>{
    const st=regionStats(s,r.id),w=st.winner;
    return `<button class="land-line ${side(w)}" data-region="${r.id}" style="--tint:${r.color}">
      ${art(r.id==='blue'?'blueSea':r.id)}
      <span><b>${r.name}</b><small>${final?'Strength '+st.strength.join(' – '):st.open+' open · '+(6-st.slots.length)+' marks left'}</small></span>
      <span><b>${w===null?'Tied':esc(player(w))}</b><small>${w===null?'0 points':'+'+st.award[w]+' pts'}</small></span></button>`;
  }).join('');
}
export function expedition(s,player){
  const left=CELLS.filter(c=>c.resource==='relic'&&!s.board[c.id]).length;
  const score=finalScore(s);
  const practice=s.mode==='practice',done=s.phase==='complete';
  const progress=practice
    ? (done?'Practice complete. Try a full duel to play more rounds.':s.chosen==null?'Practice lasts one round. Play both piles to finish.':
      s.pools.map((pile,i)=>'Pile '+(i?'B':'A')+' · '+pile.filter(id=>s.used.includes(id)).length+'/'+pile.length+' resolved').join('  /  '))
    : s.firstEnd?esc(s.firstEnd.reason)+(done?' · Expedition complete':' · Final round, finish both piles'):'A full region, six reward marks in one region or the last map relic starts the final round.';
  return `<section class="voyage"><div class="metrics">${metric('Round',s.round)}${metric('Relics left',left+'/12')}${practice?metric('Practice','1 round'):metric('Decrees left',Math.max(0,7-s.round+(s.phase==='reveal'?1:0)))}</div>
    <p>${progress}</p>
    <h2>${done?'Final':'Projected'} scores</h2>${[0,1].map(i=>`<div class="standing ${side(i)}"><b>${esc(player(i))}</b><small>${score.earned[i]} earned + ${score.totals[i]-score.earned[i]} land</small><strong>${score.totals[i]}</strong></div>`).join('')}
    <h2>Region leaders</h2>${ledger(s,player,false)}
    <details><summary>Expedition log</summary><ol>${s.log.slice(-15).reverse().map(x=>`<li>${esc(x)}</li>`).join('')}</ol></details></section>`;
}
export function laurels(s,player){
  const score=finalScore(s),w=score.winner;
  return `<div class="duel-victory triumph ${side(w)}"><div class="standard">${art(w?'blue':'red')}</div><div><small>♛ &nbsp; VICTORY</small><h2>${esc(player(w))} wins</h2><strong class="victory-score" aria-label="${esc(player(w))} ${score.totals[w]}, ${esc(player(1-w))} ${score.totals[1-w]}"><span>${score.totals[w]}</span><i aria-hidden="true"></i><span class="${side(1-w)}">${score.totals[1-w]}</span></strong><i class="glint" aria-hidden="true"></i></div><p>${esc(victorySummary(score))}</p></div>`;
}
export function chronicle(s,player){
  const score=finalScore(s),pair=(title,fn)=>`<div class="tally"><span>${title}</span>${[0,1].map(i=>`<b class="${side(i)}">${esc(fn(i))}</b>`).join('')}</div>`;
  return `<section class="voyage">${laurels(s,player)}
    ${pair('Clan',player)}${pair('♦ Relics',i=>relicTrack(s,i).earned)}${pair('✦ Powers',i=>relicTrack(s,i).powerPoints)}${pair('⚑ Territory',i=>score.totals[i]-score.earned[i])}${pair('Total',i=>score.totals[i])}
    <h2>Conquered lands</h2>${ledger(s,player,true)}
    <p>${esc(player(s.firstEnd.actor))} triggered the final round · ${esc(s.firstEnd.reason)}. Decided by ${esc(score.reason)}.</p></section>`;
}
