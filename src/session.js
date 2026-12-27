import {CELLS,REGIONS,PROJECTS,FACES,TILES,CONTENT_ID,DIE_REGIONS,RELIC_REWARDS} from './data.js';
import {legalCells,legalRelics,shapeOptions,currentEffect} from './rules.js';
const phases=['reveal','split','choose','handoff','resolve','roundEnd','complete'];
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const seat=n=>n===0||n===1;
const unique=a=>Array.isArray(a)&&new Set(a).size===a.length;
export function validDuel(s){
  try{
    if(s?.version!==1||s.content!==CONTENT_ID||s.mode!=='duel'||s.guided!==false||!phases.includes(s.phase)||!integer(s.round,1,1000)||!seat(s.actor)||!seat(s.splitter))return false;
    if(!unique(s.deck)||s.deck.length!==7||s.deck.some(id=>!TILES.some(t=>t.id===id&&id!=='remove')))return false;
    if(!Array.isArray(s.players)||s.players.length!==2||s.players.some(p=>!integer(p.earned,0,200)||!integer(p.relics,0,14)||!integer(p.starts,0,2)||p.projects?.length!==7||p.projects.some((n,i)=>!integer(n,0,PROJECTS[i].cost))))return false;
    if(!s.board||Array.isArray(s.board)||Object.entries(s.board).some(([id,m])=>!CELLS.some(c=>c.id===id)||!m||(m.blocked?m.owner!==null||m.value!==0:!seat(m.owner)||!integer(m.value,0,3))))return false;
    if(!s.slots||Object.keys(s.slots).length!==6||REGIONS.some(r=>!Array.isArray(s.slots[r.id])||s.slots[r.id].length>6||s.slots[r.id].some(n=>!seat(n))))return false;
    if(s.firstEnd!==null&&(!seat(s.firstEnd.actor)||typeof s.firstEnd.reason!=='string'||s.firstEnd.reason.length>300))return false;
    if(s.phase==='complete'&&!s.firstEnd||s.phase==='roundEnd'&&s.firstEnd)return false;
    if(['reveal','split'].includes(s.phase)&&s.actor!==s.splitter||s.phase==='choose'&&s.actor===s.splitter)return false;
    if(!Array.isArray(s.log)||s.log.length>3000||s.log.some(x=>typeof x!=='string'||x.length>300))return false;
    if(!Array.isArray(s.elements)||!Array.isArray(s.pools)||s.pools.length!==2||!s.pools.every(unique)||!unique(s.used))return false;
    if(s.phase==='reveal'&&s.elements.length===0){if(s.pools.flat().length||s.used.length||s.chosen!==null)return false;}
    else{
      if(s.elements.length!==7||!unique(s.elements.map(e=>e.id)))return false;
      if(s.elements.some(e=>e.id==='tile'?!TILES.some(t=>t.id===e.face):!/^d[0-5]$/.test(e.id)||!FACES.includes(e.face)||e.region!==DIE_REGIONS[Number(e.id.slice(1))]))return false;
      const ids=s.elements.map(e=>e.id),assigned=s.pools.flat();if(!unique(assigned)||(s.phase!=='split'&&assigned.length!==7)||assigned.some(id=>!ids.includes(id))||s.used.some(id=>!ids.includes(id)))return false;
      if(s.phase!=='split'&&s.pools.some(p=>!p.length))return false;
    }
    if(s.chosen!==null&&!seat(s.chosen))return false;
    if(['reveal','split','choose'].includes(s.phase)&&s.chosen!==null)return false;
    if(s.phase==='reveal'&&s.elements.length!==0)return false;
    if(['roundEnd','complete'].includes(s.phase)&&s.used.length!==7)return false;
    if(['handoff','resolve','roundEnd','complete'].includes(s.phase)&&!seat(s.chosen))return false;
    if(!Array.isArray(s.effects)||s.effects.length>12||Boolean(s.active)!==Boolean(s.effects.length))return false;
    if(s.active&&(!s.elements.some(e=>e.id===s.active)||s.used.includes(s.active)||s.phase!=='resolve'))return false;
    if(s.active&&!s.pools[s.actor===s.splitter?1-s.chosen:s.chosen]?.includes(s.active))return false;
    if(s.effects.some(e=>!validEffect(e)))return false;
    for(const seatId of [0,1]){
      const p=s.players[seatId],onMap=CELLS.filter(c=>c.resource==='relic'&&s.board[c.id]?.owner===seatId).length;
      const pending=seatId===s.actor?s.effects.filter(e=>e.type==='relic'&&e.source==='Map relic').reduce((n,e)=>n+e.count,0):0;
      if(p.relics!==onMap+(p.projects[2]===PROJECTS[2].cost?2:0)-pending)return false;
      const earned=RELIC_REWARDS.slice(0,p.relics).reduce((n,v)=>n+v,0)+(p.projects[5]===PROJECTS[5].cost?2:0)+(p.projects[6]===PROJECTS[6].cost?3:0);
      if(p.earned!==earned)return false;
    }
    const ended=REGIONS.some(r=>s.slots[r.id].length===6||CELLS.filter(c=>c.region===r.id).every(c=>s.board[c.id]))||CELLS.filter(c=>c.resource==='relic').every(c=>s.board[c.id]);
    if(Boolean(s.firstEnd)!==ended)return false;
    return true;
  }catch{return false;}
}
function validEffect(e){
  if(!e||typeof e.source!=='string'||e.source.length>100)return false;
  if(e.type==='place')return integer(e.value,0,3)&&(e.region===null||REGIONS.some(r=>r.id===e.region));
  if(e.type==='shape')return e.count===2&&(e.block===true||e.value===0);
  if(e.type==='crest')return REGIONS.some(r=>r.id===e.region);
  if(e.type==='points')return integer(e.value,0,3);
  if(e.type==='relic')return integer(e.count,1,2);
  return ['crate','crests','repeat','blockRelic'].includes(e.type);
}
export function encodeSession(state,names,draft){return JSON.stringify({version:1,state,names,draft});}
export function decodeSession(raw){
  try{
    if(typeof raw!=='string'||raw.length>200000)return null;const x=JSON.parse(raw);
    if(x.version!==1||!validDuel(x.state)||!Array.isArray(x.names)||x.names.length!==2||x.names.some(n=>typeof n!=='string'||!n.trim()||n.length>32))return null;
    const d=x.draft??{},known=id=>x.state.elements.some(e=>e.id===id),cell=id=>CELLS.some(c=>c.id===id);
    const effect=currentEffect(x.state),useStart=d.useStart===true&&x.state.players[x.state.actor].starts>0&&(effect?.type==='place'&&!effect.free||effect?.type==='shape'&&effect.connection);
    const legal=effect?.type==='place'?legalCells(x.state,useStart):legalRelics(x.state);
    const pair=Array.isArray(d.shapeDraft)&&d.shapeDraft.length<=2&&unique(d.shapeDraft)&&d.shapeDraft.every(cell)&&shapeOptions(x.state,useStart).some(ids=>d.shapeDraft.every((id,i)=>id===ids[i]))?d.shapeDraft:[];
    const draft={selected:known(d.selected)&&(x.state.phase!=='split'||!x.state.pools.flat().includes(d.selected))?d.selected:null,poolChoice:x.state.phase==='choose'&&seat(d.poolChoice)?d.poolChoice:null,preview:legal.includes(d.preview)?d.preview:null,useStart:Boolean(useStart),shapeDraft:pair};
    return {state:x.state,names:x.names,draft};
  }catch{return null;}
}
