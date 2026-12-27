import {art} from './phone.js';
import {icon} from './controls.js';
import {PROJECTS} from './data.js';
import {projectReward,trackView} from './expedition.js';

const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clan=i=>art(i?'blue':'red');
export function journalTabs(tab,p){
  const section=(id,label,glyph)=>`<button data-book="${id}" data-seat="${p}" aria-pressed="${id===tab}">${id==='history'?art('boards'):icon(glyph)}${label}</button>`;
  return `<nav class="journal-tabs" aria-label="Expedition journal">
    ${section('powers','Powers','spark')}${section('relics','Relics','gem')}
    ${section('progress','Progress','flag')}${section('history','History','history')}
  </nav>`;
}

export function clanBook(state,p,player,tab='powers'){
  const stats=state.players[p],finished=PROJECTS.filter((a,i)=>stats.projects[i]===a.cost).length;
  const projects=PROJECTS.map((a,i)=>{
    const n=stats.projects[i],done=n===a.cost;
    const glyph=a.effect.type==='relic'?'gem':a.effect.type==='points'?'crown':a.effect.free?'spark':'hex';
    return `<details class="spell ${done?'learned':''}" data-glyph="${glyph}">
      <summary><span class="seal-icon">${icon(glyph)}</span>
      <span class="spell-name"><b>${a.name}</b><small>${projectReward(a)}</small></span>
      <span class="cost"><b>${done?'✓ ':''}${n}/${a.cost}</b><span aria-hidden="true">${Array.from({length:a.cost},(_,j)=>`<i class="${j<n?'lit':''}"></i>`).join('')}</span></span>
      ${icon('down')}</summary>
      <p>${done?'Triggered when completed.':(a.cost-n)+' more '+(a.cost-n===1?'treasure':'treasures')+' to unlock.'} ${a.description}</p>
    </details>`;
  }).join('');
  return `<div class="clan-book">
    <div class="clan-tabs" role="group" aria-label="Choose clan">${[0,1].map(i=>`<button class="${i?'azure':'scarlet'}" data-board="${i}" data-section="${tab}" aria-pressed="${i===p}">${clan(i)}<b>${escape(player(i))}</b></button>`).join('')}</div>
    <div class="book-stats">${[['flag',stats.starts+'/2','Starts'],['gem',stats.relics+'/14','Relics'],['crown',stats.earned,'Earned']].map(([glyph,n,name])=>`<div>${icon(glyph)}<b>${n}</b><small>${name}</small></div>`).join('')}</div>
    ${tab==='powers'?`<div class="book-copy"><b>${finished}/7 unlocked</b> · Tap a power for details.</div><div class="power-grid">${projects}</div><p class="book-copy">Assign treasures during your turn. Each power triggers once, as soon as its track fills.</p>`:trackView(state,p)}
    </div>`;
}

export function lesson(step,moved,placed){
  const die=(face,color,material)=>`<span class="mini-die" ${material?'data-mini="'+material+'"':''} style="--face:${color};--piece:var(--model-${material}-${face})">${face}</span>`;
  const three=`<button id="learn-swap" aria-label="Move the orange three">${die(3,'#ed7a38','orange')}</button>`;
  const intro=`<div class="rivals">${clan(0)}${icon('duel')}${clan(1)}</div>
    <h2>Claim the island</h2><p>Lead a region to win its reward. Collect relics and unlock powers for extra points. The clan with the most points wins.</p>
    <div class="steps-key">${icon('dice')} Split ${icon('next')} ${icon('pickPile')} Choose ${icon('next')} ${icon('hex')} Place</div>`;
  const split=`<h2>Make a fair offer</h2><p>You split six dice and one decree into two piles. Your rival chooses first and plays the whole pile. You get the other one.</p>
    <div class="learn-row">A ${die(1,'#519d32','green')}${die(2,'#9749b5','pink')}${die(2,'#2879ab','blue')}${moved?'':three}</div>
    <div class="learn-row">B ${die(1,'#97743e','white')}${die(0,'#bc871e','yellow')}${die('✦','#304167')}${moved?three:''}</div>
    <p role="status">${moved?'A has 5 strength. B has 4 and a decree. Your rival picks first.':'Tap the orange 3 to switch piles.'}</p>`;
  const place=`<h2>Take the lead</h2><p>You have 2 strength in Emberlands. Blue has 4. Place the orange 3 beside your 2 to take the lead.</p>
    <div class="mini-board"><span><b>2</b></span><button aria-label="Place three on highlighted hex" id="learn-place" ${placed?'disabled':''}>${placed?'<b>3</b>':' + '}</button><span><i>3</i></span><span><i>1</i></span></div>
    <p role="status">${placed?'5 beats 4! With two reward marks you would score 2 points if you still lead at the end.':'Tap the cyan hex. In a match, confirm your preview to place.'}</p>`;
  const end=`<h2>Ready for a round?</h2><div class="lesson-tips">
    <p>${icon('flag')}<span><b>Two New starts</b>Use one for your first connected path. Save the other for a distant region.</span></p>
    <p>${icon('gem')}<span><b>Relics</b>Your fourth pickup earns your first relic point.</span></p>
    <p>${icon('spark')}<span><b>Treasures</b>Fill a project to activate its power immediately.</span></p>
    <p>${icon('crown')}<span><b>Final round</b>Fill a region, fill its six shared reward slots or use the last map relic. Finish both piles, then score.</span></p></div>`;
  return `<section class="lesson"><div class="steps-key" aria-label="Lesson ${step+1} of 4">${[0,1,2,3].map(i=>`<i class="${i<=step?'lit':''}"></i>`).join('')}</div>
    ${[intro,split,place,end][step]}
    <div class="lesson-nav">${step?`<button id="lesson-prev" aria-label="Previous lesson">${icon('undo')}</button>`:''}
    <button id="${step===3?'lesson-play':'lesson-next'}" class="book-primary" ${(step===1&&!moved||step===2&&!placed)?'disabled':''}>${['Try a split','Try placing','See how to win','Guided round'][step]} ${icon('next')}</button></div>
    <button id="lesson-skip" class="quiet">${step===3?'Choose a game':'Skip tour'}</button></section>`;
}
