import {CELLS, REGIONS, PROJECTS, RELIC_REWARDS, GUIDED, DIE_REGIONS, FACES, adjacent, cellById, CONTENT_ID, TILES, tileById, itemName} from './data.js';

const neighbors=new Map(CELLS.map(c=>[c.id,CELLS.filter(n=>adjacent(c,n))]));
const connected=(s,c)=>neighbors.get(c.id).some(n=>s.board[n.id]?.owner===s.actor);
const assert=(ok,message)=>{if(!ok)throw new Error(message);};
export function createPractice(guided=true){
  return {version:1,content:CONTENT_ID,mode:'practice',round:1,guided,phase:'reveal',splitter:0,actor:0,pools:[[],[]],elements:[],chosen:null,
    players:[0,1].map(()=>({earned:0,relics:0,starts:2,projects:PROJECTS.map(()=>0)})),
    slots:Object.fromEntries(REGIONS.map(r=>[r.id,[]])),board:{},used:[],active:null,effects:[],firstEnd:null,log:['Practice round ready.']};
}
const shuffle=(items,random)=>{const deck=[...items];for(let i=deck.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;};
export function createDuel(random=Math.random){
  const s=createPractice(false);s.mode='duel';s.deck=shuffle(TILES.filter(t=>t.id!=='remove').map(t=>t.id),random);s.splitter=s.actor=Math.floor(random()*2);s.log=['Duel ready.'];return s;
}
export function nextRound(s){
  assert(s.mode==='duel'&&s.phase==='roundEnd'&&!s.firstEnd,'Finish both pools before the next round.');
  s.round++;s.splitter=1-s.splitter;s.actor=s.splitter;s.phase='reveal';s.pools=[[],[]];s.elements=[];s.used=[];s.active=null;s.effects=[];s.chosen=null;s.log.push(`Round ${s.round}: ${s.splitter?'Blue':'Red'} splits.`);
}
export function finalScore(s){
  const regions=REGIONS.map(r=>({id:r.id,...regionStats(s,r.id)})),totals=[0,1].map(p=>s.players[p].earned+regions.reduce((n,r)=>n+r.award[p],0));
  let winner,reason;
  if(totals[0]!==totals[1]){winner=totals[0]>totals[1]?0:1;reason='total points';}
  else if(s.players[0].relics!==s.players[1].relics){winner=s.players[0].relics>s.players[1].relics?0:1;reason='more relics';}
  else {winner=s.firstEnd?.actor??null;reason=winner===null?'tied':'triggered the final round';}
  return {totals,regions,winner,reason,earned:s.players.map(p=>p.earned),relics:s.players.map(p=>p.relics)};
}
export function roll(s,random=Math.random){
  assert(s.phase==='reveal','This round has already been revealed.');
  s.elements=DIE_REGIONS.map((region,i)=>({id:`d${i}`,region,face:s.guided?GUIDED[i]:FACES[Math.floor(random()*6)]}));
  const tile=s.mode==='duel'?(s.deck[s.round-1]??'remove'):'wild1';
  s.elements.push({id:'tile',region:null,face:tile});
  s.pools=[[],[]];
  s.phase='split';s.log.push(`Six dice and ${tileById(tile).name} revealed. No rerolls.`);
}
export function moveItem(s,id,pool){
  assert(s.phase==='split','The split is locked.');assert(pool===0||pool===1,'Choose pool A or B.');
  assert(s.elements.some(e=>e.id===id),'Unknown item.');
  s.pools=s.pools.map(p=>p.filter(x=>x!==id));s.pools[pool].push(id);
  const item=s.elements.find(e=>e.id===id);
  s.log.push(`${id==='tile'?tileById(item.face).name:REGIONS.find(r=>r.id===item.region).name+' die'} moved to pile ${pool?'B':'A'}.`);
}
export function lockSplit(s){
  assert(s.phase==='split','Not splitting.');
  const ids=s.pools.flat();assert(s.pools.every(p=>p.length),'Each pool needs at least one item.');
  assert(ids.length===7&&new Set(ids).size===7&&s.elements.every(e=>ids.includes(e.id)),'Assign all six dice and the tile exactly once.');
  s.phase='choose';s.actor=1-s.splitter;
}
export function choosePool(s,pool){
  assert(s.phase==='choose','Not choosing.');assert(pool===0||pool===1,'Choose a whole pool.');
  s.chosen=pool;s.phase='handoff';s.actor=1-s.splitter;s.log.push(`${s.actor?'Blue':'Red'} chose ${pool?'B':'A'} and resolves first.`);
}
export function acceptHandoff(s){assert(s.phase==='handoff','No handover pending.');s.phase='resolve';}
export function ownPool(s){return s.actor===s.splitter?1-s.chosen:s.chosen;}
export function remaining(s){return s.chosen===null?[]:s.pools[ownPool(s)].filter(id=>!s.used.includes(id));}
export function elementEffect(e){
  if(typeof e.face==='number')return {type:'place',value:e.face,region:e.face===0?null:e.region};
  if(e.face==='crest')return {type:'crest',region:e.region};
  if(e.face==='crate')return {type:'crate'};
  const tile=tileById(e.face);assert(tile,'Unknown decree.');return {...tile.effect};
}
export function selectElement(s,id){
  assert(s.phase==='resolve','Wait for your resolution turn.');assert(!s.active,'Finish or skip the current item first.');
  assert(remaining(s).includes(id),'This item is not available in your pool.');
  s.active=id;const effect={...elementEffect(s.elements.find(e=>e.id===id)),source:id};
  s.effects=effect.type==='crate'&&effect.count===2?[{type:'crate',source:id},{type:'crate',source:id}]:[effect];settle(s);
}
export function currentEffect(s){return s.effects[0]??null;}
export function legalCells(s,useStart=false){
  const e=currentEffect(s);if(s.phase!=='resolve'||e?.type!=='place')return [];
  if(useStart&&!e.free&&s.players[s.actor].starts===0)return [];
  return CELLS.filter(c=>!s.board[c.id]&&(!e.region||c.region===e.region)&&(e.free||useStart||connected(s,c))).map(c=>c.id);
}
function triggerEnd(s){
  if(s.firstEnd)return;
  const full=REGIONS.find(r=>CELLS.filter(c=>c.region===r.id).every(c=>s.board[c.id]));
  const leaf=REGIONS.find(r=>s.slots[r.id].length===6);
  const relicsGone=CELLS.filter(c=>c.resource==='relic').every(c=>s.board[c.id]);
  if(full||leaf||relicsGone)s.firstEnd={actor:s.actor,reason:full?`${full.name} is full`:leaf?`${leaf.name} reward slots are full`:'All map relics used'};
}
function addRelics(s,count){
  const p=s.players[s.actor];assert(p.relics+count<=RELIC_REWARDS.length,'No relic track spaces remain.');
  for(let i=0;i<count;i++){const points=RELIC_REWARDS[p.relics++];p.earned+=points;s.log.push(`Relic ${p.relics}: +${points} earned.`);}
}
function settle(s){
  while(s.effects[0]&&['points','relic'].includes(s.effects[0].type)){
    const e=s.effects.shift();if(e.type==='points'){s.players[s.actor].earned+=e.value;s.log.push(`Power: +${e.value} earned.`);}else addRelics(s,e.count);
  }
  if(s.active&&!s.effects.length){s.used.push(s.active);s.active=null;}
}
export function place(s,id,useStart=false){
  assert(legalCells(s,useStart).includes(id),'Choose an available highlighted hex.');
  const e=currentEffect(s),c=cellById(id),p=s.players[s.actor];
  if(useStart&&!e.free)p.starts--;
  s.board[id]={owner:s.actor,value:e.value};s.effects.shift();
  s.log.push(`${s.actor?'Blue':'Red'} placed ${e.value} in ${REGIONS.find(r=>r.id===c.region).name}${useStart&&!e.free?' (spent New start)':''}.`);
  if(c.resource==='relic')addRelics(s,1);
  if(c.resource==='crate')s.effects.unshift({type:'crate',source:'Treasure cache'});
  triggerEnd(s);settle(s);
}
export function markCrest(s){
  const e=currentEffect(s);assert(s.phase==='resolve'&&e?.type==='crest','No clan crest selected.');
  assert(s.slots[e.region].length<6,'This region has no empty reward slots.');
  s.slots[e.region].push(s.actor);s.effects.shift();s.log.push(`Added a ${s.actor?'blue':'red'} reward mark to ${REGIONS.find(r=>r.id===e.region).name}.`);triggerEnd(s);settle(s);
}
export function markRegions(s,ids){
  const e=currentEffect(s);assert(s.phase==='resolve'&&e?.type==='crests','No region pair selected.');
  assert(ids.length===2&&new Set(ids).size===2&&ids.every(id=>REGIONS.some(r=>r.id===id)&&s.slots[id].length<6),'Choose two different regions with empty slots.');
  for(const id of ids)s.slots[id].push(s.actor);s.log.push('Twin Banners · '+ids.map(id=>REGIONS.find(r=>r.id===id).name).join(' + '));s.effects.shift();triggerEnd(s);settle(s);
}
export function repeatDie(s,id){
  const e=currentEffect(s);assert(s.phase==='resolve'&&e?.type==='repeat','No echo selected.');
  assert(s.pools[ownPool(s)].includes(id)&&id!=='tile','Echo must use a die in your own pool.');
  const die=s.elements.find(x=>x.id===id);s.effects.shift();s.effects.unshift({...elementEffect(die),source:'Echo: '+id,forced:true});s.log.push(`Echo uses ${id} once more.`);settle(s);
}
export function blockRelic(s,id){
  assert(s.phase==='resolve'&&currentEffect(s)?.type==='blockRelic','No relic removal pending.');
  assert(cellById(id)?.resource==='relic'&&!s.board[id],'Choose an unclaimed relic.');
  s.board[id]={blocked:true,owner:null,value:0};s.effects.shift();s.log.push(`Relic ${id} sealed; no reward.`);triggerEnd(s);settle(s);
}
export function legalRelics(s){return s.phase==='resolve'&&currentEffect(s)?.type==='blockRelic'?CELLS.filter(c=>c.resource==='relic'&&!s.board[c.id]).map(c=>c.id):[];}
export function markCrate(s,index){
  const e=currentEffect(s),project=PROJECTS[index],p=s.players[s.actor];
  assert(s.phase==='resolve'&&e?.type==='crate','No crate to assign.');assert(project&&p.projects[index]<project.cost,'Choose an unfinished project.');
  p.projects[index]++;s.effects.shift();
  if(e.source===s.active)for(const pending of s.effects)if(pending.source===s.active)pending.started=true;
  s.log.push(`Treasure → ${project.name} (${p.projects[index]}/${project.cost}).`);
  if(p.projects[index]===project.cost){s.effects.unshift({...project.effect,source:project.name,forced:true});s.log.push(`${project.name} unlocked. Resolve it now.`);}
  settle(s);
}
export function shapeOptions(s,useStart=false){
  const e=currentEffect(s);if(s.phase!=='resolve'||e?.type!=='shape')return [];
  if(useStart&&e.connection&&!s.players[s.actor].starts)return [];
  const open=CELLS.filter(c=>!s.board[c.id]);
  const first=open.filter(c=>!e.connection||useStart||connected(s,c));
  return first.flatMap(a=>neighbors.get(a.id).filter(b=>!s.board[b.id]).map(b=>[a.id,b.id]));
}
export function commitShape(s,ids,useStart=false){
  assert(Array.isArray(ids)&&ids.length===2&&shapeOptions(s,useStart).some(pair=>pair.every((id,i)=>id===ids[i])),'Preview a complete legal adjacent pair.');
  const e=currentEffect(s);s.effects.shift();if(e.connection&&useStart)s.players[s.actor].starts--;
  // Confirm the whole shape before resolving resources, per the approved digital rule.
  for(const id of ids){s.board[id]=e.block?{blocked:true,owner:null,value:0}:{owner:s.actor,value:e.value};triggerEnd(s);}
  if(!e.block){const resources=ids.map(cellById).filter(c=>c.resource).map(c=>c.resource==='crate'?{type:'crate',source:'Treasure cache'}:{type:'relic',count:1,source:'Map relic'});s.effects.unshift(...resources);}
  s.log.push(`${e.block?'Sealed':'Linked zeros'}: ${ids.join(' → ')}.`);settle(s);
}
export function impossible(s){
  const e=currentEffect(s);if(!e)return false;
  if(e.type==='place')return !legalCells(s).length&&!legalCells(s,true).length;
  if(e.type==='crate')return s.players[s.actor].projects.every((n,i)=>n===PROJECTS[i].cost);
  if(e.type==='crest')return s.slots[e.region].length===6;
  if(e.type==='crests')return REGIONS.filter(r=>s.slots[r.id].length<6).length<2;
  if(e.type==='blockRelic')return !legalRelics(s).length;
  if(e.type==='shape')return !shapeOptions(s).length&&!shapeOptions(s,true).length;
  if(e.type==='repeat')return !s.pools[ownPool(s)].some(id=>id!=='tile');
  return false;
}
export function acknowledgeImpossible(s){
  assert(s.phase==='resolve'&&impossible(s),'This effect still has a legal resolution.');
  s.log.push(`${currentEffect(s).source}: no legal resolution.`);s.effects.shift();settle(s);
}
export function canSkipElement(s){return s.phase==='resolve'&&Boolean(s.active)&&s.effects.length>0&&s.effects.every(e=>e.source===s.active&&!e.forced&&!e.mandatory&&!e.started);}
export function skipElement(s){
  assert(s.phase==='resolve'&&s.active,'Select an item to skip.');
  assert(canSkipElement(s),'Finish this triggered or mandatory effect first.');
  s.log.push(`Skipped ${itemName(s.elements.find(e=>e.id===s.active))}.`);s.effects=[];settle(s);
}
export function finishPool(s){
  assert(s.phase==='resolve'&&!s.active&&!remaining(s).length,'Resolve or explicitly skip every remaining item.');
  if(s.actor!==s.splitter){s.actor=s.splitter;s.phase='handoff';}else{s.phase=s.mode==='duel'?(s.firstEnd?'complete':'roundEnd'):'complete';s.log.push(s.mode==='duel'?(s.firstEnd?'Final round finished.':'Both pools complete.'): 'Both pools complete. Practice round finished.');}
}
export function regionStats(s,id){
  const strength=[0,0];for(const c of CELLS.filter(c=>c.region===id)){const m=s.board[c.id];if(m?.owner===0||m?.owner===1)strength[m.owner]+=m.value;}
  const reward=[0,1].map(p=>2+s.slots[id].filter(x=>x===p).length);
  const winner=strength[0]===strength[1]?null:strength[0]>strength[1]?0:1;
  return {strength,reward,winner,award:[0,1].map(p=>winner===p?reward[p]:0),open:CELLS.filter(c=>c.region===id&&!s.board[c.id]).length,slots:s.slots[id]};
}
export function projected(s,p){return s.players[p].earned+REGIONS.reduce((sum,r)=>sum+regionStats(s,r.id).award[p],0);}

// Only an untouched choice can be returned. A double treasure may already
// have consumed its first assignment, even if it had no legal target.
export function canReturnItem(s){
  if(!canSkipElement(s)||remaining(s).length<2)return false;
  const item=s.elements.find(e=>e.id===s.active);
  if(!item)return false;
  const effect=elementEffect(item);
  return s.effects.length===(effect.type==='crate'?effect.count??1:1);
}
export function returnItem(s){
  assert(canReturnItem(s),'Finish the current effect before choosing again.');
  s.active=null;
  s.effects=[];
}
