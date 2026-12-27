import {icon} from './controls.js';
import {tileById} from './data.js';
const faces={
  crates2:['▣ + ▣','Assign two treasures','Spend one at a time','Finish any unlocked power before the second treasure.'],
  crests2:['⚑ + ⚑','Raise two rewards','Choose two different regions','Win a marked region to score its increased reward.'],
  wild1:['✦ 1','Connect or spend a start','Place 1 in any region. Connect to your clan or use a New start.','Adds one strength and collects the resource on landing.'],
  linked0:['0 — 0','Link adjacent zeros','Connect the first or spend a start','Confirm the pair together. Collect resources in placement order.'],
  free0:['◇ 0','Place a free zero','Any empty hex','Collect its resource and extend your network without spending a start.'],
  block2:['× — ×','Seal adjacent hexes','Choose two empty neighbours','Both resources are lost. Neither clan can build there.'],
  repeat:['↻','Copy a die','Pick a die from your pile','Resolve its face again. The original use stays separate.'],
  remove:['× ♦','Seal a relic','Choose an unclaimed relic','Mandatory when possible. Neither clan earns the relic.']
};
const compactHints={
  crates2:'Assign 2 treasures',crests2:'Raise 2 rewards',wild1:'Connect or start',
  linked0:'Link two zeros',free0:'Place a free zero',block2:'Seal two hexes',
  repeat:'Copy a die',remove:'Seal a relic'
};
export function decreeStrip(id,compact=false){
  const [sigil,hint]=faces[id];
  return `<button class="decree-strip" data-inspect="tile" aria-label="Explain ${tileById(id).name}"><i>${sigil}</i><b>${tileById(id).name}</b><span>${compact?compactHints[id]:hint}</span><strong>ⓘ</strong></button>`;
}
const illustrations={
  crates2:['treasure','next','spark'],crests2:['flag','next','crown'],
  wild1:['dice','next','hex'],linked0:['hex','link','hex'],
  free0:['spark','next','hex'],block2:['hex','ban','hex'],
  repeat:['dice','history','dice'],remove:['gem','next','ban']
};
export function decreeCard(id){
  const [sigil,hint,need,result]=faces[id];
  const symbols=illustrations[id].map(icon).join('');
  return `<article class="decree-face"><small>${tileById(id).name} · Island decree</small>
    <div class="effect-diagram" aria-hidden="true">${symbols}</div>
    <h2>${id==='wild1'?'Wild 1':hint}</h2><p>${need}</p>
    <section><b>${sigil} &nbsp; After playing</b><p>${result}</p></section></article>`;
}
const cameraIcons={
  fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  focus:'M12 2v5m0 10v5M2 12h5m10 0h5M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0',
  overhead:'m12 2 9 5v10l-9 5-9-5V7z',
  angled:'m12 3 10 6-10 6L2 9zM2 14l10 6 10-6',
  'turn-left':'M3 4v7h7M4 10a9 9 0 1 1 2 9',
  'turn-right':'M21 4v7h-7m6-1a9 9 0 1 0-2 9',
  'zoom-out':'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6M7 10h6',
  'zoom-in':'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6M7 10h6m-3-3v6'
};
export function cameraTray(){
  const names=['Reset','Focus','Top view','3D view','Left','Right','Out','In'];
  return '<div class="camera-tip">Drag to pan · Pinch to zoom · Reset for full map</div>'+
    Object.entries(cameraIcons).map(([id,path],i)=>`<button id="${id}" aria-label="${['Reset view','Focus on move','Top view','3D view','Rotate left','Rotate right','Zoom out','Zoom in'][i]}"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg><small>${names[i]}</small></button>`).join('')+
    '<button id="orbit-mode" aria-pressed="false">Drag to rotate</button><button id="camera-done">Done</button>';
}
