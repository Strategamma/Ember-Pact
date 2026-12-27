// Deterministic sparring against a simple opponent that grabs resources first.
import {pathToFileURL} from 'node:url';
import * as R from '../src/rules.js';
import {PROJECTS,cellById} from '../src/data.js';
import {dragonPlan} from '../src/dragon.js';
import {playCommand} from '../src/engine.js';
import {dealSplit} from '../src/phone.js';
function greedy(s){
  const action=(type,...args)=>[{type,args}];
  const value=id=>{
    const face=s.elements.find(e=>e.id===id).face;
    return typeof face==='number'?face+.4:face==='crest'?1:1.7;
  };
  const worth=row=>row.reduce((v,id)=>v+value(id),0);
  if(s.phase==='split'){
    const piles=[[],[]];
    for(const id of s.elements.map(e=>e.id).sort((a,b)=>value(b)-value(a)))
      piles[worth(piles[0])>worth(piles[1])?1:0].push(id);
    return action('lockSplit',piles);
  }
  if(s.phase==='choose')return action('choosePool',worth(s.pools[0])>=worth(s.pools[1])?0:1);
  const e=R.currentEffect(s);
  if(!e&&R.remaining(s).length&&s.phase==='resolve')return action('selectElement',R.remaining(s).sort((a,b)=>value(b)-value(a))[0]);
  if(!e)return dragonPlan(s);
  if(R.impossible(s))return action('acknowledgeImpossible');
  if(e.type==='place'||e.type==='shape'){
    const legal=e.type==='place'?R.legalCells:R.shapeOptions,start=!legal(s).length;
    const reward=id=>[id].flat().reduce((v,i)=>v+({relic:2,crate:1}[cellById(i).resource]||0),0);
    return action(e.type==='place'?'place':'commitShape',legal(s,start).sort((a,b)=>reward(b)-reward(a))[0],start);
  }
  if(e.type==='crests')return action('markRegions',Object.keys(s.slots).filter(id=>s.slots[id].length<6).sort((a,b)=>R.regionStats(s,b).award[s.actor]-R.regionStats(s,a).award[s.actor]).slice(0,2));
  if(e.type==='blockRelic')return action('blockRelic',R.legalRelics(s)[0]);
  if(e.type==='repeat')return action('repeatDie',s.pools[R.ownPool(s)].filter(id=>id!=='tile').sort((a,b)=>value(b)-value(a))[0]);
  if(e.type==='crate')return action('markCrate',[6,5,2,4,0,1,3].find(i=>s.players[s.actor].projects[i]<PROJECTS[i].cost));
  throw Error(e.type);
}
// Pass a local previous version as the second argument for paired comparisons.
const opponent=process.argv[3]?(await import(pathToFileURL(process.argv[3]))).dragonPlan:greedy;
const timings=[];
let wins=0,games=0;
const first=Number(process.argv[4]||1);
for(let seed=first;seed<first+Number(process.argv[2]||5);seed++)for(const seat of [0,1]){
  let n=seed;
  const rng=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  const s=R.createDuel(rng);
  for(let t=0;s.phase!=='complete'&&t<700;t++){
    const {deck,activity,log,...visible}=s;
    const start=performance.now();
    const plan=(s.actor===seat?dragonPlan:opponent)({...visible,log:[]});
    if(s.actor===seat&&['split','choose','resolve'].includes(s.phase))timings.push(performance.now()-start);
    for(const m of plan){
      if(m.type==='lockSplit'){s.pools=m.args[0];m.args=[];}
      if(m.type==='roll')m.args=[rng];
      playCommand(s,m);
      if(m.type==='roll')dealSplit(s);
    }
  }
  if(s.phase!=='complete')throw Error('Match stalled');
  const f=R.finalScore(s);
  wins+=Number(f.winner===seat);games++;
  console.log({seed,seat,rounds:s.round,frost:f.totals[seat],opponent:f.totals[1-seat],relics:[s.players[seat].relics,s.players[1-seat].relics],wins,games});
}

timings.sort((a,b)=>a-b);
const percentile=q=>Math.round(timings[Math.floor(q*(timings.length-1))]);
console.log({wins,games,decisions:timings.length,medianMs:percentile(.5),p95Ms:percentile(.95),maxMs:percentile(1)});
