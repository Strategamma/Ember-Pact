import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import {execute,context} from '../src/engine.js';
import {CELLS,REGIONS,TILES} from '../src/data.js';
import {encodeSession,decodeSession} from '../src/session.js';
import {assignDefault} from './fixtures.js';
import {standings,targetGroups,territoryChanges,victorySummary} from '../src/turn-summary.js';
function open(face){
  const s=R.createDuel(()=>.2);
  if(face==='remove')s.round=8;
  else s.deck=[face,...s.deck.filter(id=>id!==face)].slice(0,7);
  R.roll(s,()=>0);assignDefault(s);R.lockSplit(s);R.choosePool(s,0);R.acceptHandoff(s);
  return s;
}
function reject(s){
  const before=structuredClone(s);
  assert(!context(s).actions.includes('returnItem'));
  assert.throws(()=>execute(s,{type:'returnItem'}));
  assert.deepEqual(s,before);
}
test('optional items can be put back without using a die, changing order or spending a start',()=>{
  for(const tile of TILES.filter(t=>t.id!=='remove')){
    const s=open(tile.id),before=structuredClone(s);
    for(const id of R.remaining(s)){
      R.selectElement(s,id);
      execute(s,{type:'returnItem'});
      assert.deepEqual(s,before);
      reject(s);
    }
  }
});
test('a reloaded preview can return to the pile and choose a different die',()=>{
  const s=open('wild1'),before=structuredClone(s);
  R.selectElement(s,'d0');
  const raw=encodeSession(s,['Ash','Frost'],{preview:R.legalCells(s,true)[0],useStart:true,shapeDraft:[]});
  const loaded=decodeSession(raw);
  assert(loaded.draft.preview);
  execute(loaded.state,{type:'returnItem'});
  assert.deepEqual(loaded.state,before);
  execute(loaded.state,{type:'selectElement',args:['d1']});
  assert.equal(loaded.state.active,'d1');
});
test('mandatory removal, Echo use, a second treasure and triggered powers cannot be returned',()=>{
  for(const tile of ['remove','repeat','crates2']){
    const s=open(tile);R.selectElement(s,'tile');
    if(tile==='repeat')R.repeatDie(s,'d0');
    if(tile==='crates2')R.markCrate(s,0);
    reject(s);
  }
  const s=open('crates2');s.players[s.actor].projects[0]=1;
  R.selectElement(s,'tile');R.markCrate(s,0);reject(s);
  R.place(s,R.legalCells(s,true).find(id=>!CELLS.find(c=>c.id===id).resource),true);reject(s);
});
test('target groups preserve legal actions and display blocked resources without a reward',()=>{
  const s=open('block2');R.selectElement(s,'tile');
  const ids=[...new Set(R.shapeOptions(s).map(pair=>pair[0]))];
  const groups=targetGroups(s,ids);
  assert.deepEqual(groups.flatMap(g=>g.cells.map(c=>c.id)).sort(),ids.sort());
  assert.match(groups[0].title,/no reward/);
  assert.match(groups[1].title,/lost/);
  assert.equal(targetGroups(s,ids.slice(0,1)).flatMap(g=>g.cells).length,1);
});
test('territory feedback identifies overtakes, ties and changes in potential value',()=>{
  const s=R.createPractice(),name=p=>p?'Blue':'Red';
  const [a,b]=CELLS.filter(c=>c.region==='green');
  const snap=()=>Object.fromEntries(REGIONS.map(r=>[r.id,R.regionStats(s,r.id)]));
  s.board[a.id]={owner:0,value:2};
  let before=snap();s.board[b.id]={owner:1,value:3};
  assert.match(territoryChanges(before,s,name)[0],/Blue overtakes/);
  assert.match(standings(s,name),/Blue leads 2–0/);
  before=snap();s.slots.green.push(1);
  assert.match(territoryChanges(before,s,name)[0],/3 pts for Blue/);
  before=snap();s.board[a.id].value=3;
  assert.match(territoryChanges(before,s,name)[0],/neither clan/);
});
test('victory explanations distinguish regional comebacks and both tiebreaks',()=>{
  const score={totals:[6,7],winner:1,earned:[4,1],relics:[1,2]};
  assert.match(victorySummary(score),/4-point regional advantage/);
  score.totals=[7,7];assert.match(victorySummary(score),/Relics broke the tie, 2–1/);
  score.relics=[2,2];assert.match(victorySummary(score),/Triggering the final round/);
});
