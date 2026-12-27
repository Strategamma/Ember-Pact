// A public-information opponent. Only current dice and visible board state enter the search.
import * as R from './rules.js';
import {CELLS,REGIONS,PROJECTS,RELIC_REWARDS,adjacent,cellById} from './data.js';
const neighbors=new Map(CELLS.map(c=>[c.id,CELLS.filter(n=>adjacent(c,n))]));
const index=Object.fromEntries(REGIONS.map((r,i)=>[r.id,i]));
const cmd=(type,...args)=>({type,args});
const clone=s=>({...s,board:{...s.board},used:[...s.used],log:[],
  players:s.players.map(p=>({...p,projects:[...p.projects]})),
  effects:s.effects.map(e=>({...e})),slots:Object.fromEntries(REGIONS.map(r=>[r.id,[...s.slots[r.id]]]))});
function tryMove(s,move){
  const next=clone(s);
  R[move.type](next,...move.args);
  if(R.currentEffect(next)?.type==='crest'&&!R.impossible(next))R.markCrest(next);
  return next;
}
function outcome(f,seat){
  return (f.winner===seat?1000:-1000)+f.totals[seat]-f.totals[1-seat];
}
function evaluate(s,seat){
  const rival=1-seat;
  if(s.firstEnd){
    const f=R.finalScore(s);
    const margin=f.totals[seat]-f.totals[rival];
    if(s.actor===s.splitter&&!s.active&&!R.remaining(s).length)return outcome(f,seat);
    return margin+(f.winner===seat?.45:-.45);
  }
  const count=[0,0],access=[0,0],strength=[0,0,0,0,0,0],open=[0,0,0,0,0,0];
  let left=0;
  const prize=s.players.map(p=>RELIC_REWARDS[p.relics]??0);
  const cache=s.players.map(p=>PROJECTS.some((a,i)=>p.projects[i]===a.cost-1));
  for(const c of CELLS){
    const m=s.board[c.id],i=index[c.region];
    if(m){if(!m.blocked)strength[i]+=(m.owner===seat?1:-1)*m.value;continue;}
    open[i]++;
    if(c.resource==='relic')left++;
    let mask=0;
    for(const n of neighbors.get(c.id)){
      const owner=s.board[n.id]?.owner;
      if(owner===0||owner===1)mask|=1<<owner;
    }
    for(let p=0;p<2;p++)if(mask&(1<<p)){
      access[p]|=1<<i;
      const value=c.resource==='relic'?.29+.16*prize[p]:c.resource==='crate'?(cache[p]?.44:.24):.024;
      count[p]+=value*(mask===3?.55:1);
    }
  }
  const future=Math.min(1,left/4,Math.min(...open)/4,...Object.values(s.slots).map(row=>(6-row.length)/2));
  const value=p=>{
    const player=s.players[p];
    let score=player.earned;
    // Starts are scarce insurance. Early relics unlock the paying section
    // of the track and take a limited pickup away from the other clan.
    let potential=count[p]+player.starts*.82+Math.min(player.relics,6)*.84;
    for(const [i,r] of REGIONS.entries()){
      const d=strength[i]*(seat===p?1:-1),marks=2+s.slots[r.id].filter(v=>v===p).length;
      const reach=access[p]&(1<<i);
      const challenged=(access[1-p]&(1<<i))||s.players[1-p].starts;
      // One ordinary die cannot overturn a four-point lead. Discount
      // marginal leads while there is still time to contest the region.
      if(d>0)score+=marks*(1-future*(challenged?.64:.28));
      potential+=marks*(.21+.27*Math.tanh(d/3))+(reach?.33:0);
      if(reach&&!challenged&&d<=0)potential+=.22;
    }
    player.projects.forEach((n,i)=>{
      const {cost,effect}=PROJECTS[i];
      if(n&&n<cost)potential+=(effect.type==='points'?effect.value:effect.type==='relic'?2.4+prize[p]*1.4:1.2+effect.value*.7)*Math.pow(n/cost,1.55);
    });
    return score+potential*future;
  };
  return value(seat)-value(rival);
}
function choices(s){
  const e=R.currentEffect(s),moves=[];
  if(!e)return R.remaining(s).map(id=>cmd('selectElement',id));
  if(e.type==='place'||e.type==='shape'){
    const shape=e.type==='shape',legal=shape?R.shapeOptions:R.legalCells;
    const connected=legal(s),free=new Set(connected.map(id=>shape?id[0]:id));
    const all=!e.free&&(!shape||e.connection)&&s.players[s.actor].starts?legal(s,true):connected;
    const seen=new Set();
    for(const id of all){
      const start=!free.has(shape?id[0]:id);
      if(shape){
        if(start&&free.has(id[1]))continue;
        // Sealing is symmetric. For linked resources the first reward
        // can unlock a power before the second, so keep both orders.
        const ordered=!e.block&&id.every(k=>cellById(k).resource);
        const key=(ordered?id:[...id].sort()).join('|');
        if(seen.has(key))continue;
        seen.add(key);
      }
      moves.push(cmd(shape?'commitShape':'place',id,start));
    }
  }else if(e.type==='crate'){
    PROJECTS.forEach((p,i)=>{if(s.players[s.actor].projects[i]<p.cost)moves.push(cmd('markCrate',i));});
  }else if(e.type==='crests'){
    const ids=REGIONS.map(r=>r.id).filter(id=>s.slots[id].length<6);
    ids.forEach((a,i)=>ids.slice(i+1).forEach(b=>moves.push(cmd('markRegions',[a,b]))));
  }else if(e.type==='repeat'){
    for(const id of s.pools[R.ownPool(s)])if(id!=='tile')moves.push(cmd('repeatDie',id));
  }else if(e.type==='blockRelic'){
    for(const id of R.legalRelics(s))moves.push(cmd('blockRelic',id));
  }else if(e.type==='crest'&&!R.impossible(s))moves.push(cmd('markCrest'));
  if(!moves.length)return [cmd('acknowledgeImpossible')];
  if(R.canSkipElement(s))moves.push(cmd('skipElement'));
  return moves;
}
// A zero can deny an entire die. When the splitter has no fresh starts,
// keep their sole landing hex in the search even on a resource-rich map.
function bottlenecks(s){
  const targets=new Map();
  if(s.actor===s.splitter||s.players[s.splitter].starts)return targets;
  for(const id of s.pools[1-s.chosen]){
    const die=s.elements.find(e=>e.id===id);
    if(typeof die.face!=='number'||die.face===0)continue;
    const legal=CELLS.filter(c=>c.region===die.region&&!s.board[c.id]&&
      neighbors.get(c.id).some(n=>s.board[n.id]?.owner===s.splitter));
    if(legal.length!==1)continue;
    const stats=R.regionStats(s,die.region);
    const deficit=stats.strength[s.actor]-stats.strength[s.splitter];
    const swing=deficit<0||deficit>die.face?0:
      (deficit>0?stats.reward[s.actor]:0)+(deficit<die.face?stats.reward[s.splitter]:0);
    targets.set(legal[0].id,.2+swing*.6);
  }
  return targets;
}
function priority(s,m,targets){
  const [id,start]=m.args;
  const cellScore=id=>{
    const c=cellById(id),blocked=R.currentEffect(s)?.block;
    const near=neighbors.get(id);
    const resource=c.resource==='relic'?4:c.resource==='crate'?2:0;
    return resource+(targets.get(id)??0)*5+near.reduce((v,n)=>{
      const piece=s.board[n.id];
      return v+(piece?(piece.owner===1-s.actor?.35:0):!blocked&&n.resource?1:.05);
    },0);
  };
  if(m.type==='place')return cellScore(id)-(start?.9:0);
  if(m.type==='commitShape')return cellScore(id[0])+cellScore(id[1])-(start?.9:0);
  return 0;
}
// Order broad placement branches, retaining each region and every scoring resource.
function candidates(s,width,targets){
  const moves=choices(s);
  if(moves.length<=16)return moves;
  const covered=new Set();
  return moves.map(m=>({m,v:priority(s,m,targets)})).sort((a,b)=>b.v-a.v).filter(({m},i)=>{
    if(m.type==='skipElement')return true;
    const ids=[m.args[0]].flat(),key=ids.map(id=>cellById(id).region).sort().join('/');
    const fresh=!covered.has(key);covered.add(key);
    return fresh||i<width||(m.type==='place'&&cellById(ids[0]).resource);
  }).map(x=>x.m);
}
function best(nodes,width){
  const seen=new Set(),out=[],reserve=[],families=new Set();
  for(const node of nodes.sort((a,b)=>b.value-a.value)){
    const s=node.s;
    const key=JSON.stringify([s.used.slice().sort(),s.active,s.effects,s.players,s.slots,Object.keys(s.board).sort().map(id=>[id,s.board[id]])]);
    if(seen.has(key))continue;
    seen.add(key);
    // Avoid spending every slot on equivalent placements of the same die.
    // Reserve half the beam for other item orders and power chains.
    const family=s.used.slice().sort().join('/')+'|'+s.active+'|'+s.effects[0]?.source;
    if(out.length<Math.ceil(width/2)||!families.has(family)){
      families.add(family);out.push(node);
    }else reserve.push(node);
    if(out.length===width)break;
  }
  return out.concat(reserve.slice(0,width-out.length)).sort((a,b)=>b.value-a.value);
}
// Complete an entire item before ranking branches, including Echo and treasure chains.
function rankPosition(s,targets){
  let value=evaluate(s,s.actor);
  for(const [id,bonus] of targets)if(s.board[id])value+=bonus;
  return value;
}
function expand(node,width,targets){
  let queue=[node],done=[];
  while(queue.length){
    const pending=[];
    for(const n of queue){
      for(const m of candidates(n.s,width+5,targets)){
        const s=tryMove(n.s,m);
        const child={s,moves:[...n.moves,m],value:rankPosition(s,targets)};
        (s.active?pending:done).push(child);
      }
    }
    queue=best(pending,Math.max(3,width));
  }
  return best(done,width);
}
function search(s,width,depth=7){
  const targets=bottlenecks(s);
  let beam=[{s,moves:[],value:evaluate(s,s.actor)}];
  while(depth-->0&&R.remaining(beam[0].s).length){
    const next=[];
    for(const node of beam){
      if(node.s.active)next.push(...expand(node,width,targets));
      else for(const m of choices(node.s)){
        const after=tryMove(node.s,m);
        const start={s:after,moves:[...node.moves,m],value:after.active?node.value:rankPosition(after,targets)};
        next.push(...(after.active?expand(start,width,targets):[start]));
      }
    }
    beam=best(next,width);
  }
  return beam;
}
function second(s){
  const after=tryMove(s,cmd('finishPool'));
  R.acceptHandoff(after);
  return after;
}
// Score every legal continuation in a small ending, switching perspective
// only at the handoff. Never put a simulated rival command in Frost's plan.
// Abort the whole attempt at the node limit, so a partial line never counts
// as a proven win. Skip and impossible actions use the normal rules.
function solveEnding(root,budget){
  const seat=root.actor;
  function visit(s,alpha,beta){
    if(--budget<0)return null;
    const own=s.actor===seat;
    if(!s.active&&!R.remaining(s).length){
      if(s.actor!==s.splitter)return visit(second(s),alpha,beta);
      return {value:outcome(R.finalScore(s),seat),moves:[]};
    }
    let bestLine=null;
    for(const move of choices(s)){
      const line=visit(tryMove(s,move),alpha,beta);
      if(!line)return null;
      if(!bestLine||(own?line.value>bestLine.value:line.value<bestLine.value)){
        bestLine={value:line.value,moves:own?[move,...line.moves]:[]};
      }
      if(own)alpha=Math.max(alpha,line.value);
      else beta=Math.min(beta,line.value);
      if(alpha>=beta)break;
    }
    return bestLine;
  }
  return visit(root,-Infinity,Infinity);
}
function withReply(s,width){
  if(s.firstEnd&&s.elements.length-s.used.length<=4){
    const exact=solveEnding(s,4000);
    if(exact)return exact;
  }
  const beam=search(s,width);
  if(s.actor===s.splitter)return beam[0];
  const top=beam.slice(0,width>2?(s.firstEnd?width:4):width);
  for(const n of top){
    const reply=second(n.s);
    const exact=width>2&&reply.firstEnd&&R.remaining(reply).length<=2?solveEnding(reply,700):null;
    const response=exact??search(reply,Math.max(1,Math.ceil(width/2)))[0];
    n.value=-response.value;
  }
  return top.sort((a,b)=>b.value-a.value)[0];
}
function asChooser(s,pools,i){
  const next=clone(s);next.pools=pools;next.phase='choose';next.actor=1-next.splitter;
  R.choosePool(next,i);R.acceptHandoff(next);return next;
}
export function splits(ids){
  const out=[];
  for(let mask=1;mask<64;mask++){
    const rows=[[],[]];ids.forEach((id,i)=>rows[(mask>>i)&1].push(id));out.push(rows);
  }
  return out;
}
function divide(s){
  const ids=s.elements.map(e=>e.id);
  // Estimate each side's marginal value for every face, then simulate both
  // opponent choices on the most balanced partitions.
  const values=[0,1].map(p=>{
    const base=evaluate(s,p);
    return Object.fromEntries(ids.map(id=>{
      const solo=asChooser({...s,splitter:1-p},[[id],ids.filter(x=>x!==id)],0);
      return [id,Math.max(0,search(solo,1)[0].value-base)];
    }));
  });
  function worth(p,row){
    let total=row.reduce((v,id)=>v+values[p][id],0);
    if(s.elements.at(-1).face==='repeat'&&row.includes('tile'))total+=Math.max(0,...row.map(id=>values[p][id]));
    return total;
  }
  const worst=pools=>Math.max(...[0,1].map(i=>worth(1-s.actor,pools[i])-worth(s.actor,pools[1-i])));
  const options=splits(ids).map(rows=>({rows,value:worst(rows)})).sort((a,b)=>a.value-b.value).slice(0,8);
  // Screen offers cheaply, then retest both choices for the finalists.
  // The opponent takes whichever side is worse for the splitter.
  function rank(offers,width){
    for(const opt of offers){
      opt.value=Math.max(...[0,1].map(i=>withReply(asChooser(s,opt.rows,i),width).value));
    }
    return offers.sort((a,b)=>a.value-b.value);
  }
  return rank(rank(options,1).slice(0,2),2)[0].rows;
}
export function dragonPlan(s){
  if(s.phase==='split')return [cmd('lockSplit',divide(s))];
  if(s.phase==='choose'){
    const offers=[0,1].map(i=>withReply(asChooser(s,s.pools,i),4));
    return [cmd('choosePool',offers[1].value>offers[0].value?1:0)];
  }
  if(s.phase==='resolve'&&R.remaining(s).length)return withReply(s,s.firstEnd?9:6).moves;
  if(s.phase==='complete')return [];
  return [cmd(({reveal:'roll',handoff:'acceptHandoff',resolve:'finishPool',roundEnd:'nextRound'})[s.phase])];
}
