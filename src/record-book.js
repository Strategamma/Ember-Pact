import {art} from './phone.js';
import {icon} from './controls.js';
import {rivalry} from './records.js';

export function recordBook(rows,totals,esc){
  const {games,wins,best,feats,soloGames,soloWins}=totals;
  const seals=feats.map(([title,detail,count,goal,key])=>{
    const done=count>=goal;
    return `<div class="feat ${done?'earned':''}">${art(key)}
      <div><b>${title}</b><small>${detail}</small>
      <progress max="${goal}" value="${Math.min(goal,count)}" aria-label="${title}"></progress></div>
      <strong>${done?'✓':count+'/'+goal}</strong></div>`;
  }).join('');
  const history=rows.map(m=>{
    const tally=rivalry(rows,m);
    return `<details class="duel-entry"><summary>
    ${art(m.winner?'blue':'red')}<div><b>${esc(m.names[m.winner])} won</b>
    <small>${m.mode} · ${m.round} rounds</small></div>
    <strong>${m.totals[m.winner]} – ${m.totals[1-m.winner]}</strong></summary>
    <p>${esc(m.names[0])} (Red) ${m.totals[0]} · ${esc(m.names[1])} (Blue) ${m.totals[1]}<br>
    Decided by ${esc(m.reason)}.</p>
    ${tally?`<p>Head to head · ${esc(m.names[0])} ${tally[0]} – ${tally[1]} ${esc(m.names[1])}</p>`:''}</details>`;
  }).join('');
  return `<section class="record-book">
    <div class="record-totals">${[[games,'Played'],[wins,'Won'],[best,'Best score']].map(([n,t])=>`<div><b>${n}</b><small>${t}</small></div>`).join('')}</div>
    <p>Frost and room games on this device. Shared duels count toward history only.</p>
    <h2>${icon('crown')} Frost challenges</h2>
    <p>${soloWins} ${soloWins===1?"win":"wins"} in ${soloGames} ${soloGames===1?"duel":"duels"} · ${feats.filter(f=>f[2]>=f[3]).length} of 4 earned</p>
    ${seals}
    <h2>${icon('history')} Duel history</h2>
    ${history||'<p>Finish a duel to add the first entry.</p>'}
    <small>Last 50 duels in this browser. Head to head groups matching nicknames in the same mode.</small>
  </section>`;
}
