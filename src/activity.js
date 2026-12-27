import {cellById,REGIONS,PROJECTS,itemName} from './data.js';
import {regionStats,projected} from './rules.js';
const item=(s,id)=>itemName(s.elements.find(e=>e.id===id));
const land=id=>REGIONS.find(r=>r.id===id)?.name;
export function recordMove(s,before,{type,args},actor){
  const a=args[0],p=s.players[actor],old=before.players[actor];
  const cells=Object.keys(s.board).filter(id=>!before.board[id]);
  const lands=[...new Set(cells.map(id=>land(cellById(id).region)))].join(' + ');
  const descriptions={
    roll:()=> 'rolled six dice · '+item(s,'tile'),
    lockSplit:()=> 'locked piles A and B',
    choosePool:()=> 'chose pile '+(a?'B':'A'),
    selectElement:()=> 'picked '+item(s,a),
    place:()=> 'placed '+s.board[a].value+' in '+lands,
    commitShape:()=> (s.board[cells[0]].blocked?'sealed two hexes':'linked two zeros')+' · '+lands,
    blockRelic:()=> 'sealed a relic in '+lands,
    markCrate:()=>{const project=PROJECTS[a],n=p.projects[a];return (n===project.cost?'unlocked ':'advanced ')+project.name+' · '+n+'/'+project.cost;},
    markRegions:()=> 'raised banners in '+a.map(land).join(' + '),
    repeatDie:()=> 'echoed '+item(s,a),
    returnItem:()=> 'returned '+item(before,before.active),
    skipElement:()=> 'skipped '+item(before,before.active),
    acknowledgeImpossible:()=> 'cleared an impossible effect',
    finishPool:()=> 'finished their pile',
    nextRound:()=> 'opened round '+s.round
  };
  let text=descriptions[type]();
  if(type==='place'&&s.board[a].value>0){
    const region=cellById(a).region;
    const previous=regionStats(before,region).winner;
    const {winner,award}=regionStats(s,region);
    if(previous!==winner){
      text+=winner===null?' · tied the region':` · took the lead (${award[actor]} projected pts)`;
    }
  }
  if(type!=='markRegions'&&REGIONS.some(r=>s.slots[r.id].length>before.slots[r.id].length))text+=' · +1 reward mark';
  if(p.relics>old.relics)text+=' · +'+(p.relics-old.relics)+' relic'+(p.relics-old.relics===1?'':'s');
  if(p.earned>old.earned)text+=' · +'+(p.earned-old.earned)+' pts';
  const event={actor,text,cells,round:s.round,type};
  if(cells.length||p.earned!==old.earned||REGIONS.some(r=>s.slots[r.id].length!==before.slots[r.id].length)){
    const change=[0,1].map(i=>projected(s,i)-projected(before,i));
    if(change.some(Boolean))event.change=change;
  }
  s.activity=[...(before.activity||[]),event];
}

// Only recorded score changes count. Old saves may have no deltas.
export function highlights(activity=[]){
  const entries=activity.map((m,index)=>{
    const [own,other]=m.change?.length===2?[m.change[m.actor],m.change[1-m.actor]]:[0,0];
    return {index,move:m,swing:own-other};
  });
  return entries.filter(h=>h.swing>0&&Number.isFinite(h.swing))
    .sort((a,b)=>b.swing-a.swing||a.index-b.index).slice(0,3);
}
