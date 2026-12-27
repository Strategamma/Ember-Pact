import * as R from './rules.js';
import {CELLS,REGIONS,PROJECTS,RELIC_REWARDS,tileById} from './data.js';

export const unassigned=s=>s.elements.filter(e=>!s.pools.flat().includes(e.id)).map(e=>e.id);
export const canLock=s=>s.phase==='split'&&!unassigned(s).length&&s.pools.every(p=>p.length>0)&&new Set(s.pools.flat()).size===7&&s.pools.flat().length===7;
export function relicTrack(s,seat){
  const p=s.players[seat],earned=RELIC_REWARDS.slice(0,p.relics).reduce((n,v)=>n+v,0);
  return {count:p.relics,earned,next:RELIC_REWARDS[p.relics]??null,powerPoints:p.earned-earned,
    spaces:RELIC_REWARDS.map((reward,i)=>({number:i+1,reward,collected:i<p.relics,next:i===p.relics}))};
}
const regionName=id=>REGIONS.find(r=>r.id===id)?.name??'any region';
export function context(s){
  const e=R.currentEffect(s),left=R.remaining(s),free=unassigned(s),actions=[];
  let title='',instruction='',next='',step=1;
  if(s.phase==='reveal'){actions.push('roll');title='Roll the tribute';instruction='Reveal six dice and one decree once.';next='Split the seven items into two piles.';}
  if(s.phase==='split'){step=2;actions.push('moveItem');if(canLock(s))actions.push('lockSplit');title='Build two piles';instruction=free.length?`${free.length} to assign · select an item, then A or B.`:'All assigned · rearrange or lock two nonempty piles.';next='Your rival chooses a whole pile and plays first.';}
  if(s.phase==='choose'){step=3;actions.push('choosePool');title='Choose a whole pile';instruction='Tap a whole pile, then Play pile to start your turn. Details inspects effects.';next='You resolve first; your rival gets the other pile.';}
  if(s.phase==='handoff'){step=4;actions.push('acceptHandoff');title='Pass the device';instruction=s.actor===s.splitter?'The chooser finished. Resolve the remaining pile.':'You chose this pile. Resolve every item before your rival.';next='Choose an item when ready.';}
  if(s.phase==='resolve'){
    step=4;title='Choose an item';instruction=`${left.length} item${left.length===1?'':'s'} left in your pile.`;next=s.actor===s.splitter?'Finish this pile to end the round.':'Your rival resolves the remaining pile next.';
    if(!e){if(left.length)actions.push('selectElement');else{actions.push('finishPool');title='Pile complete';instruction='Finish your pile to hand over or end the round.';}}
    else{
      const names={place:`Place ${e.value} · ${regionName(e.region)}`,crate:'Assign one treasure',crest:`Add a reward · ${regionName(e.region)}`,crests:'Choose two different regions',repeat:'Echo one of your dice',shape:e.block?'Block two adjacent hexes':'Place two linked zeros',blockRelic:'Seal one unclaimed relic'};
      title=names[e.type]??'Resolve the effect';
      instruction={place:e.free?'Free placement · no connection or start needed.':'Connect to your number, or explicitly spend a New start.',crate:'Complete a project to resolve its power immediately.',crest:'Claim one blank reward slot; no strength or immediate points.',crests:'Both regions need a blank slot. Confirm them together.',repeat:'Own die only · same face · one additional use.',shape:'Select both outlined hexes, then tap the checkmark beside the second hex.',blockRelic:'Select an outlined relic, then seal with its checkmark. No bonus.'}[e.type]??'';
      const methods={place:'place',crate:'markCrate',crest:'markCrest',crests:'markRegions',repeat:'repeatDie',shape:'commitShape',blockRelic:'blockRelic'};
      if(!R.impossible(s))actions.push(methods[e.type]);else actions.push('acknowledgeImpossible');
      if(R.canSkipElement(s))actions.push('skipElement');
      if(R.canReturnItem(s))actions.push('returnItem');
      next=s.effects.length>1?'Finish this effect, then resume the queued effect.':`Finish this effect, then ${left.length>1?'choose your next item':'finish your pile'}.`;
    }
  }
  if(s.phase==='roundEnd'){step=4;actions.push('nextRound');title='Round complete';instruction='Both piles are finished. Territory and progress carry forward.';next='The other player rolls and splits next.';}
  if(s.phase==='complete'){step=4;title=s.mode==='duel'?'Final score':'Practice complete';instruction=s.mode==='duel'?'Both piles finished. Earned points and region awards are tallied.':'This teaching round is complete.';next='Review scores or start again.';}
  const active=s.elements.find(x=>x.id===s.active);
  const source=e?(e.source===s.active?(active?.id==='tile'?tileById(active.face).name:regionName(active?.region)+' die'):e.source):null;
  return {phase:s.phase,actor:s.actor,waiting:s.phase==='complete'?null:1-s.actor,step,title,instruction,next,source,
    resolved:s.chosen===null?0:s.pools[R.ownPool(s)].filter(id=>s.used.includes(id)).length,total:s.chosen===null?0:s.pools[R.ownPool(s)].length,
    finalRound:s.firstEnd?.reason??null,actions,unassigned:free,remaining:left,
    queue:s.effects.map((x,i)=>({type:x.type,source:x.source,current:i===0,label:({place:'placement',crate:'treasure project',crest:'region reward',crests:'two region rewards',repeat:'Echo die',shape:x.block?'blocked pair':'linked zeros',blockRelic:'relic seal',points:'bonus points',relic:'relic bonus'})[x.type]??x.type})),
    targets:e?.type==='place'?R.legalCells(s):e?.type==='blockRelic'?R.legalRelics(s):[],
    startTargets:e?.type==='place'&&!e.free?R.legalCells(s,true):[],
    pairs:e?.type==='shape'?R.shapeOptions(s):[],
    startPairs:e?.type==='shape'&&e.connection?R.shapeOptions(s,true):[],
    repeatDice:e?.type==='repeat'?s.pools[R.ownPool(s)].filter(id=>id!=='tile'):[],
    projects:e?.type==='crate'?PROJECTS.flatMap((p,i)=>s.players[s.actor].projects[i]<p.cost?[i]:[]):[],
    regions:e?.type==='crests'?REGIONS.filter(r=>s.slots[r.id].length<6).map(r=>r.id):[],
    mapRelicsLeft:CELLS.filter(c=>c.resource==='relic'&&!s.board[c.id]).length};
}

// Reject stale/wrong-phase commands without leaving partially mutated state.
// This is local turn enforcement, not online seat authentication.
export function execute(s,{type,args=[]},seat=s.actor){
  if(seat!==s.actor)throw new Error('Wait for the named player’s turn.');
  if(!context(s).actions.includes(type))throw new Error('That action is not available in this phase.');
  const draft=structuredClone(s),start=draft.log.length;
  R[type](draft,...args);
  Object.assign(s,draft);
  return s.log.slice(start);
}

// Only the regional contest is projected. Resource effects still require a commit.
export function regionalPreview(s,id){
  const effect=R.currentEffect(s);
  if(effect?.type!=='place'||s.board[id])return '';
  const region=CELLS.find(c=>c.id===id)?.region;
  if(!region)return '';
  const board={...s.board,[id]:{owner:s.actor,value:effect.value}};
  const {winner,award,strength}=R.regionStats({...s,board},region);
  const contest=strength[s.actor]+'–'+strength[1-s.actor];
  if(winner===null)return 'Region tied '+contest+' · 0 pts';
  return (winner===s.actor?'You lead ':'Rival leads ')+contest+' · '+award[winner]+' pts';
}

// Shared by the local controller and room authority. No extra tap is needed
// for an unambiguous reward. Twin Banners still requires two chosen regions.
export function playCommand(state,command,seat=state.actor){
  const start=state.log.length;
  execute(state,command,seat);
  const e=R.currentEffect(state);
  if(e?.type==='crest'&&!R.impossible(state))execute(state,{type:'markCrest'},seat);
  return state.log.slice(start);
}

// Inspect a hypothetical effect without resolving it, spending anything or
// auto-claiming a crest. The result only applies to the current position.
export function blockedReason(s,e){
  const probe={...s,effects:[e]};
  if(!R.impossible(probe))return '';
  switch(e.type){
    case 'place':
      if(!CELLS.some(c=>!s.board[c.id]&&(!e.region||c.region===e.region)))return 'No empty hex remains in this area.';
      return 'No connection or starts left. Try extending your line with another piece first.';
    case 'crest':return 'All six reward slots in this region are full.';
    case 'crests':return 'Fewer than two regions have an open reward slot.';
    case 'crate':return 'All powers are already unlocked.';
    case 'repeat':return 'Your pile has no die to copy.';
    case 'shape':return e.connection?'No legal pair. Try extending your line first.':'No two empty neighbours remain.';
    case 'blockRelic':return 'No map relic remains to seal.';
    default:return 'No legal target remains.';
  }
}

export function scoreSwing(s,id){
  const e=R.currentEffect(s),c=CELLS.find(cell=>cell.id===id);
  if(!c||e?.type!=='place'||s.board[id])return '';
  const p=s.actor,st=R.regionStats(s,c.region);
  const margin=st.strength[p]+e.value-st.strength[1-p];
  const own=(margin>0?st.reward[p]:0)-st.award[p];
  const rival=(margin<0?st.reward[1-p]:0)-st.award[1-p];
  return [own?'You +'+own:'',rival?'Rival −'+Math.abs(rival):''].filter(Boolean).join(' · ');
}

export function relicProgress(count){
  const distance=RELIC_REWARDS.slice(count).findIndex(value=>value>0);
  const next=distance<0?'Track complete':distance===0?'Next +'+RELIC_REWARDS[count]:
    (distance+1)+' more for +'+RELIC_REWARDS[count+distance];
  return count+'/'+RELIC_REWARDS.length+' relics · '+next;
}
