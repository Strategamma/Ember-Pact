import {assignDefault} from './fixtures.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CELLS,REGIONS,RELIC_REWARDS,PROJECTS,adjacent} from '../src/data.js';
import * as R from '../src/rules.js';
function playing(pool=1){const s=R.createPractice();R.roll(s);(assignDefault(s),R.lockSplit(s));R.choosePool(s,pool);R.acceptHandoff(s);return s;}
test('source face has 84 unique hexes, 14 per region, two relics and one crate each',()=>{
  assert.equal(CELLS.length,84);assert.equal(new Set(CELLS.map(c=>`${c.q},${c.r}`)).size,84);
  for(const r of REGIONS){const cells=CELLS.filter(c=>c.region===r.id);assert.equal(cells.length,14,r.id);assert.equal(cells.filter(c=>c.resource==='relic').length,2);assert.equal(cells.filter(c=>c.resource==='crate').length,1);}
  const reached=new Set([CELLS[0].id]);let old;do{old=reached.size;for(const c of CELLS)if(CELLS.some(n=>reached.has(n.id)&&adjacent(c,n)))reached.add(c.id);}while(old!==reached.size);assert.equal(reached.size,84);
  assert.deepEqual(RELIC_REWARDS,[0,0,0,1,1,1,2,2,3,3,3,3,3,3]);assert.deepEqual(PROJECTS.map(p=>p.cost),[2,3,4,3,5,3,4]);
});
test('reveal is once; unequal and tile-only pools legal; empty pool invalid',()=>{
  const s=R.createPractice();R.roll(s);assert.throws(()=>R.roll(s));for(const e of s.elements)R.moveItem(s,e.id,0);assert.throws(()=>R.lockSplit(s),/at least/);R.moveItem(s,'tile',1);(assignDefault(s),R.lockSplit(s));assert.deepEqual(s.pools.map(p=>p.length),[6,1]);assert.throws(()=>R.moveItem(s,'d0',1),/locked/);
});
test('chooser acts first, cannot use rival items, complete effects before next',()=>{
  const s=playing();assert.equal(s.actor,1);assert.throws(()=>R.selectElement(s,'d0'));R.selectElement(s,'d3');assert.throws(()=>R.selectElement(s,'d4'));assert.throws(()=>R.finishPool(s));
});
test('placement validates connection/region, explicit reserves, zero region exception',()=>{
  const s=playing();R.selectElement(s,'d3');assert.equal(R.legalCells(s).length,0);assert.equal(R.legalCells(s,true).length,14);
  const before=structuredClone(s);assert.throws(()=>R.place(s,'0:1',true));assert.deepEqual(s,before);
  R.place(s,'9:1',true);assert.equal(s.players[1].starts,1);assert.deepEqual(s.board['9:1'],{owner:1,value:3});
  assert.equal(s.used.includes('d3'),true);R.selectElement(s,'d5');const legal=R.legalCells(s);assert(legal.every(id=>CELLS.find(c=>c.id===id).region==='orange'));assert(legal.every(id=>adjacent(CELLS.find(c=>c.id===id),CELLS.find(c=>c.id==='9:1'))));
  const z=playing(0);R.selectElement(z,'d0');assert.equal(R.legalCells(z,true).length,84);
});
test('treasure interrupts the die and a completed power must resolve before next item',()=>{
  const s=playing();s.players[1].projects[0]=1;R.selectElement(s,'d3');R.place(s,'14:1',true);assert.equal(R.currentEffect(s).type,'crate');assert.equal(s.active,'d3');assert.throws(()=>R.skipElement(s));
  R.markCrate(s,0);assert.equal(R.currentEffect(s).value,1);assert.equal(R.currentEffect(s).source,'Founding Flame');assert.throws(()=>R.selectElement(s,'d4'));assert.throws(()=>R.skipElement(s));
  const target=R.legalCells(s).find(id=>!CELLS.find(c=>c.id===id).resource);assert(target);R.place(s,target);assert.equal(s.active,null);assert(s.used.includes('d3'));assert.equal(s.players[1].starts,1);
});
test('crate projects accept any region; points and relic powers settle immediately',()=>{
  const s=playing();s.players[1].projects[5]=2;R.selectElement(s,'d4');R.markCrate(s,5);assert.equal(s.players[1].earned,2);assert.equal(s.active,null);
  const t=playing();t.players[1].projects[2]=3;t.players[1].relics=2;R.selectElement(t,'d4');R.markCrate(t,2);assert.equal(t.players[1].relics,4);assert.equal(t.players[1].earned,1);
});
test('crest grows own reward, not strength/earned; sixth allocation latches final round',()=>{
  const s=playing(0);s.slots.pink=[0,0,0,0,0];R.selectElement(s,'d1');R.markCrest(s);assert.deepEqual(R.regionStats(s,'pink').reward,[7,3]);assert.equal(s.players[1].earned,0);assert.deepEqual(R.regionStats(s,'pink').strength,[0,0]);assert.equal(s.firstEnd.actor,1);assert.equal(s.phase,'resolve');
});
test('regional sum beats count; winner receives own marks, tie pays neither',()=>{
  const s=R.createPractice(),cells=CELLS.filter(c=>c.region==='green');s.board[cells[0].id]={owner:0,value:3};s.board[cells[1].id]={owner:1,value:1};s.board[cells[2].id]={owner:1,value:1};s.slots.green=[0,1,1];assert.deepEqual(R.regionStats(s,'green').award,[3,0]);s.board[cells[3].id]={owner:1,value:1};assert.deepEqual(R.regionStats(s,'green').award,[0,0]);
});
test('zero claims a relic; printed zero reward is respected',()=>{
  const s=playing(0);R.selectElement(s,'d0');R.place(s,'0:3',true);assert.equal(s.players[1].relics,1);assert.equal(s.players[1].earned,0);assert.equal(s.board['0:3'].value,0);
});
test('skip consumes just selected item; whole guided round finishes chooser then splitter',()=>{
  const s=playing();let iterations=0,actors=[];
  while(s.phase!=='complete'&&iterations++<100){
    if(s.phase==='handoff'){actors.push(s.actor);R.acceptHandoff(s);continue;}
    const ef=R.currentEffect(s);
    if(!ef){if(R.remaining(s).length)R.selectElement(s,R.remaining(s)[0]);else R.finishPool(s);continue;}
    if(ef.type==='place'){const targets=R.legalCells(s,false);if(targets.length)R.place(s,targets[0]);else if(s.players[s.actor].starts)R.place(s,R.legalCells(s,true)[0],true);else R.skipElement(s);}
    else if(ef.type==='crate')R.markCrate(s,PROJECTS.findIndex((p,i)=>s.players[s.actor].projects[i]<p.cost));else if(ef.type==='crest')R.markCrest(s);
  }
  assert.equal(s.phase,'complete');assert.deepEqual(actors,[0]);assert.equal(s.used.length,7);assert.equal(new Set(s.used).size,7);assert(s.players.every(p=>p.starts>=0));assert.equal(s.elements.length,7);
});

test('random practice samples every custom face and still has one Wild1 tile',()=>{const s=R.createPractice(false);let i=0;R.roll(s,()=>i++/6);assert.deepEqual(s.elements.slice(0,6).map(e=>e.face),[0,1,2,3,'crest','crate']);assert.equal(s.elements[6].face,'wild1');});
test('free0/free3 powers ignore connection without consuming starts',()=>{for(const index of [3,4]){const s=playing();s.players[1].projects[index]=PROJECTS[index].cost-1;s.players[1].starts=0;R.selectElement(s,'d4');R.markCrate(s,index);assert.equal(R.legalCells(s).length,84);R.place(s,'0:1');assert.equal(s.players[1].starts,0);assert.equal(s.board['0:1'].value,index===3?0:3);assert.equal(s.active,null);}});
