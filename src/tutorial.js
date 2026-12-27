import {REGIONS,DIE_REGIONS,GUIDED} from './data.js';
// The lesson follows committed rules-engine phases, not page visits.
// Both clans are controlled by the learner in this one-round sandbox.
export const tutorialStages=['Roll','Split','Choose','Resolve','Handoff','Resolve','Score'];
export function tutorialStage(s){
  switch(s.phase){
    case 'reveal':return 0;
    case 'split':return 1;
    case 'choose':return 2;
    case 'resolve':return s.actor===s.splitter?5:3;
    case 'handoff':return 4;
    case 'complete':return 6;
    default:return 6;
  }
}
export function tutorialIntro(ready){
  return `<section class="lesson live-lesson">
    <div class="rivals"><span>✦</span><span>⬡</span><span>✦</span></div>
    <h2>Your first expedition</h2>
    <p>Play a short round on the island with fixed dice. You control both clans, and the guide shows your next move.</p>
    <ol class="tutorial-route"><li>Roll and divide the tribute</li><li>Choose a pile for the rival</li><li>Claim hexes, relics and treasure</li><li>Finish both piles and compare scores</li></ol>
    <p class="book-copy">No timer. Your existing duel stays safe.</p>
    <button class="book-primary" id="begin-tutorial" ${ready?'':'disabled'}>${ready?'START TUTORIAL':'PREPARING ISLAND…'}</button>
    <button id="tutorial-rules" class="quiet">Read the rules</button>
    <button id="lesson-skip" class="quiet">Choose a game instead</button>
  </section>`;
}
export function tutorialReview(s){
  const marks=Object.values(s.slots).reduce((n,a)=>n+a.length,0);
  const placements=Object.values(s.board).filter(x=>x.owner===0||x.owner===1).length;
  return {placements,marks,relics:s.players.reduce((n,p)=>n+p.relics,0),
    treasures:s.players.reduce((n,p)=>n+p.projects.reduce((a,b)=>a+b,0),0)};
}

export function diceLesson(state){
  const faces={
    0:['Wild zero','Any region. Adds no strength, but connects future placements and collects resources.'],
    1:['Number 1','Adds 1 strength in its own region.'],
    2:['Number 2','Adds 2 strength in its own region.'],
    3:['Number 3','Adds 3 strength in its own region.'],
    crest:['Clan crest','Claims a reward mark in its own region. More points if you win that region.'],
    crate:['Treasure','Spend it on any unfinished power. Complete the treasure track to trigger the reward.']
  };
  const rolled=state?.elements?.filter(e=>e.region)??[];
  const dice=rolled.length?rolled:DIE_REGIONS.map((region,i)=>({region,face:GUIDED[i]}));
  return `<p>Six coloured dice, one per region. Each die has six possible faces: 0, 1, 2, 3, crest and treasure. A normal placement must connect to your clan or spend a New start.</p><div class="dice-lesson-grid">${dice.map(({region,face})=>{const r=REGIONS.find(r=>r.id===region),[title,copy]=faces[face];return `<article><span class="lesson-die" aria-hidden="true" style="--piece:var(--model-${region}-${face})"></span><small style="color:${r.color}">${r.name}</small><b>${title}</b><p>${copy}</p></article>`;}).join('')}</div>
  <div class="lesson-resource"><b>Read the island</b><p>Each region’s shore marker shows Red and Blue strength on top, and projected victory points (VP) below. A tie awards neither clan points.</p></div>
  <div class="lesson-resource"><b>Relics on the island</b><p>Place on a relic to collect it automatically. It advances your personal relic track; point-bearing spaces award permanent points automatically. Treasure chests on hexes fill a power just like a treasure die. Tap Relics to see your progress.</p></div>
  <div class="lesson-resource"><b>One bonus decree every round</b><p>Split six dice and one bonus decree together. The player who takes it uses its special effect. After the seven opening decrees, each round includes the mandatory relic-removal decree.</p></div>`;
}
