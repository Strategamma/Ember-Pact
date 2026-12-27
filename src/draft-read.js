import {REGIONS,tileById,PROJECTS,cellById,RELIC_REWARDS} from './data.js';
import {regionStats,elementEffect,legalCells} from './rules.js';

// Compare printed faces, never promise a legal placement or a score.
export function pileRead(s,ids){
  const dice=s.elements.filter(e=>ids.includes(e.id));
  if(!dice.length)return 'Empty';
  const bits=[],numbers=dice.filter(e=>typeof e.face==='number');
  const sum=pileStrength(s,ids);
  if(sum)bits.push(sum+' strength');
  const zeros=numbers.filter(e=>e.face===0).length;
  if(zeros)bits.push(zeros+' wild 0');
  for(const [face,label] of [['crate','treasure'],['crest','crest']]){
    const n=dice.filter(e=>e.face===face).length;
    if(n)bits.push(n+' '+label+(n>1?'s':''));
  }
  const decree=dice.find(e=>e.id==='tile');
  if(decree)bits.push(tileById(decree.face).name);
  return bits.join(' · ');
}

export function draftRead(s,id){
  const die=s.elements.find(e=>e.id===id);
  if(!die)return null;
  if(id==='tile'){
    const tile=tileById(die.face);
    return {text:tile.name+' · '+tile.description,region:null};
  }
  if(die.face==='crate')return {text:'Treasure · Advance any unfinished power by one step.',region:null};
  if(die.face===0)return {text:'Wild 0 · Reach a resource or extend your line in any region.',region:null};
  const region=REGIONS.find(r=>r.id===die.region),st=regionStats(s,die.region);
  const [red,blue]=st.strength,gap=Math.abs(red-blue);
  let note;
  if(die.face==='crest')note=st.slots.length===6?'No reward slots left':'Raises your reward by 1 if you win here';
  else if(!st.open)note='No open hexes';
  else if(!gap)note='Tied · A '+die.face+' can take the lead';
  else {
    const behind=red<blue?'Red':'Blue';
    note=behind+(die.face>gap?' can take the lead':die.face===gap?' can tie':' would still trail by '+(gap-die.face));
  }
  return {text:region.name+' '+red+'–'+blue+' · '+note,region:die.region};
}

// Keep the decree separate even when it places a numbered piece.
export function pileStrength(s,ids){
  return s.elements.reduce((sum,e)=>sum+(ids.includes(e.id)&&e.id!=='tile'&&typeof e.face==='number'?e.face:0),0);
}

// One immediate option, not a forecast for the entire pile. In particular,
// a New start used for one die cannot be assumed available for the next.
export function openingRead(s,ids,seat=s.actor){
  const options=[];
  for(const e of s.elements){
    if(!ids.includes(e.id))continue;
    const effect=elementEffect(e);
    if(effect.type==='crate'){
      const projects=PROJECTS.filter((project,i)=>project.cost-s.players[seat].projects[i]===1);
      if(projects.length)options.push({id:e.id,rank:1.5,text:'Unlock '+projects[0].name,detail:'Assign a treasure to '+projects[0].name+' to unlock it.'});
    }
    if(effect.type==='crest'){
      const r=REGIONS.find(r=>r.id===effect.region),st=regionStats(s,r.id);
      if(st.slots.length<6&&st.winner===seat)options.push({id:e.id,region:r.id,rank:1,text:r.name+' · +1 reward',detail:'A crest raises your lead reward in '+r.name+' by 1.'});
    }
    if(effect.type!=='place')continue;
    const view={...s,phase:'resolve',actor:seat,effects:[effect]};
    const linked=legalCells(view);
    const start=!linked.length;
    const reachable=start?legalCells(view,true):linked;
    if(!reachable.length)continue;
    if(!effect.region||!effect.value){
      const cells=reachable.map(cellById);
      const prize=RELIC_REWARDS[s.players[seat].relics];
      const relic=prize!==undefined&&cells.find(c=>c.resource==='relic');
      const cache=cells.find(c=>c.resource==='crate');
      const target=prize&&relic||cache||relic;
      if(target){
        const r=REGIONS.find(r=>r.id===target.region);
        const reward=target===cache?'Treasure':prize?'Relic +'+prize:'Relic';
        options.push({id:e.id,region:r.id,start,rank:(target===cache?1:prize||0.5)-(start?0.25:0),
          text:r.name+' · '+reward,detail:reward+' in '+r.name+' with '+(e.id==='tile'?tileById(e.face).name:'Wild 0')+(start?' · Costs 1 New start':effect.free?' · Free placement':' · Connected')});
      }
      continue;
    }
    const r=REGIONS.find(r=>r.id===effect.region),st=regionStats(s,r.id);
    const gap=st.strength[1-seat]-st.strength[seat];
    if(gap<0||gap>effect.value)continue;
    const gain=gap===effect.value?0:st.reward[seat],loss=st.award[1-seat];
    const change=[gain?'+'+gain:'',loss?'rival −'+loss:''].filter(Boolean).join(' · ');
    const outcome=gap===effect.value?'Tie':gap?'Capture':'Lead';
    options.push({id:e.id,region:r.id,start,rank:gain+loss-(start?0.25:0),
      text:r.name+' · '+change,
      detail:outcome+' '+r.name+' with the '+effect.value+' · '+change+' projected'+(start?' · Costs 1 New start':' · Connected')});
  }
  return options.sort((a,b)=>b.rank-a.rank)[0]??null;
}
