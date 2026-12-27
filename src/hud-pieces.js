import {study} from './study-flag.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const color=p=>p?'blue':'red';
export const clanCrest=p=>`<span class="seal" aria-hidden="true"><img src="${import.meta.env?.BASE_URL??'/'}assets/hud/clan-${p?'blue':'red'}.svg" alt="" width="32" height="36"><i>${p?'◆':'●'}</i></span>`;
export function playerCard({seat:p,name,earned,projected,active,complete=false}){
  const heading=`<b>${active&&!complete?'<i class="turn-dot" aria-label="Active player">▶</i> ':''}${esc(name)}</b>`;
  const totals=study?`<small class="score-totals"><em data-caption="${complete?'Final':'Proj.'}">${projected}</em> <span>${earned} earned</span></small>`:`<small class="score-totals"><em>${earned}</em> pts <i>·</i> <em>${projected}</em> proj.</small>`;
  const content=p&&!study?`${clanCrest(p)}<span>${heading}${totals}</span>`:`<span class="score-illustration">${p?'<span class="blue-art"></span>':`<img src="${import.meta.env?.BASE_URL??'/'}assets/hud/red-clan-score-v1.png" alt="" width="648" height="216">`}<span class="score-label">${heading}</span></span>${totals}`;
  return `<button data-score="${p}" aria-label="${esc(name)}: ${earned} earned, ${projected} ${complete?'final':'projected'} points. Open score breakdown" data-hud-piece="player-score" class="player stone ${color(p)} ${p&&!study?'':'player-illustrated'} ${active?'active':''}">${content}</button>`;
}
export function regionBadge(r,st){return `<button data-hud-piece="region-badge" class="region" data-region="${r.id}" style="--region:${r.color}" aria-label="${r.name}. Strength red ${st.strength[0]}, blue ${st.strength[1]}. Rewards ${st.reward.join(' and ')}. ${6-st.slots.length} blank slots."><div class="region-face"><span class="biome" aria-hidden="true">${r.glyph}</span><small class="region-strength" aria-label="Strength">${st.strength[0]}<i>:</i>${st.strength[1]}</small><small class="region-reward" aria-label="Reward">${st.reward[0]}<i>:</i>${st.reward[1]}</small></div><div class="sockets">${Array.from({length:6},(_,i)=>`<i class="socket ${st.slots[i]===0?'red':st.slots[i]===1?'blue':''}">${st.slots[i]===0?'●':st.slots[i]===1?'◆':''}</i>`).join('')}</div></button>`;}

export const HUD_PIECES=[
  {
    "id": "player-score",
    "name": "Clan score",
    "asset": "player-frame.svg",
    "content": "Red/blue ownership; earned/projected score; active player",
    "anchor": "top"
  },
  {
    "id": "region-badge",
    "name": "Region badge",
    "asset": "region-frame.svg",
    "content": "Region colour, both strengths/rewards,6shared slots",
    "anchor": "top"
  },
  {
    "id": "turn-banner",
    "name": "Turn banner",
    "asset": "turn-frame.svg",
    "content": "Active clan, round, phase, help/collapse",
    "anchor": "bottom"
  },
  {
    "id": "learning-hint",
    "name": "Learning hint",
    "asset": "hint-frame.svg",
    "content": "Current action, term explanation, dismissal",
    "anchor": "bottom"
  },
  {
    "id": "dice-tray",
    "name": "Dice/action tray",
    "asset": "tray-frame.svg",
    "content": "Dice, A/B piles, current effect and phase controls",
    "anchor": "bottom"
  },
  {
    "id": "reference-tools",
    "name": "Reference tools",
    "asset": "tool-frame.svg",
    "content": "Boards, relic track and progress",
    "anchor": "bottom-left"
  },
  {
    "id": "map-tools",
    "name": "Map tools",
    "asset": "tool-frame.svg",
    "content": "Fit, focus and zoom",
    "anchor": "bottom-right"
  },
  {
    "id": "map-confirmation",
    "name": "Map confirmation",
    "asset": "preview-frame.svg",
    "content": "Preview, resource/start cost, confirm/cancel",
    "anchor": "map-target"
  },
  {
    "id": "die",
    "name": "Die",
    "asset": "die-frame.svg",
    "content": "Matching region colour, current face, ready/selected/used states",
    "anchor": "tray"
  },
  {
    "id": "primary-action",
    "name": "Action button",
    "asset": "action-frame.svg",
    "content": "Native label, enabled/disabled/pressed/focus states",
    "anchor": "tray"
  },
  {
    "id": "ability-card",
    "name": "Ability card",
    "asset": "card-frame.svg",
    "content": "Project cost, effect, progress and unlock",
    "anchor": "tray"
  }
];

export function mountHudPieces(root){root.innerHTML=`
    <div id="hud-top">
      <header class="hud" data-hud-group="players"><button id="menu" class="icon" aria-label="Game menu">☰</button><section class="scores" aria-label="Player scores" id="players"></section><button id="help" class="icon" aria-label="Help for the current action">?</button></header>
    <section class="region-panel stone" data-hud-group="regions"><div class="region-heading"><span>REGIONS <small>strength / reward</small></span><span class="clan-order">● Red : ◆ Blue</span></div><div id="regions"></div></section>
    </div>

    <details class="camera-controls" data-hud-piece="map-tools"><summary aria-label="Map controls" title="Map controls">⌖</summary><div><button id="fit" title="Fit whole island">Fit</button><button id="focus" title="Focus on current targets">Focus</button><button id="zoom-in" aria-label="Zoom in">+</button><button id="zoom-out" aria-label="Zoom out">−</button></div></details>
    <div id="game-fx" aria-hidden="true"></div>
    <div id="game-feedback" class="stone" role="status" aria-live="polite" hidden></div>
    <div data-hud-piece="map-confirmation" id="map-actions" class="stone" role="group" aria-label="Selected map action" hidden></div>
    <div id="map-note" class="map-note">Drag to explore · Pinch to zoom</div>
    <nav class="board-strip" data-hud-piece="reference-tools" aria-label="Game references"><button id="boards"><span aria-hidden="true">✧</span> Boards <span id="board-summary" class="sr-only"></span></button><button id="relics" aria-label="Relic bonuses">✧ Relic bonuses</button><button id="progress"><span aria-hidden="true">⚑</span> Progress</button></nav>
    <footer id="dock" class="stone">
      <div class="phase" data-hud-piece="turn-banner"><div><span id="phase-label" class="eyebrow"></span><strong id="instruction"></strong></div><button id="phase-info" class="icon" aria-label="Explain this phase">ⓘ</button><button id="tray-toggle" class="icon" aria-label="Minimize dice tray" aria-controls="tray-content" aria-expanded="true">⌄</button></div>
    <aside data-hud-piece="learning-hint" id="coach" class="coach stone" aria-label="Next action hint" hidden><div class="guide-copy"><b id="tip-title"></b><p id="tip-text" aria-live="polite"></p></div><button id="tip-meaning" aria-label="Explain this term">?</button><button id="got-tip" aria-label="Hide this hint">×</button></aside>
      <div data-hud-piece="dice-tray" id="tray-content" tabindex="0" role="region" aria-label="Dice and actions, scroll for more">

        <div id="flow-markers" aria-label="Round progress"></div><p id="effect-path" class="effect-path" hidden></p><p id="turn-context" class="turn-context"></p><div id="action-area"></div><p id="status" role="status" aria-live="polite"></p>
      </div>
    </footer>
  `;}
