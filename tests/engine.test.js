import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import {execute,context,relicTrack,canLock,unassigned} from '../src/engine.js';
import {decodeSession,encodeSession,validDuel} from '../src/session.js';
import {CELLS,RELIC_REWARDS} from '../src/data.js';
import {assignDefault} from './fixtures.js';
const run=(s,type,...args)=>execute(s,{type,args});
test('assignment starts empty, is saved unfinished, and cannot lock missing/empty/duplicate items',()=>{
 const s=R.createDuel(()=>.2);run(s,'roll',()=>0);assert.deepEqual(s.pools,[[],[]]);assert.equal(unassigned(s).length,7);assert(!canLock(s));
 run(s,'moveItem','tile',1);const raw=encodeSession(s,['Ash','Frost'],{selected:'d0'});assert.deepEqual(decodeSession(raw).state,s);assert.equal(decodeSession(raw).draft.selected,'d0');
 assert.equal(decodeSession(encodeSession(s,['Ash','Frost'],{selected:'tile'})).draft.selected,null);
 const before=structuredClone(s);assert.throws(()=>run(s,'lockSplit'));assert.deepEqual(s,before);
 for(const e of s.elements.filter(e=>e.id!=='tile'))run(s,'moveItem',e.id,0);assert(canLock(s));assert.deepEqual(s.pools.map(p=>p.length),[6,1]);run(s,'lockSplit');assert.equal(s.actor,1-s.splitter);
 const chosen=structuredClone(s);assert.throws(()=>execute(s,{type:'choosePool',args:[0]},s.splitter),/named player/);assert.deepEqual(s,chosen);
 const invalid=structuredClone(s);invalid.pools[1].push('d0');assert(!validDuel(invalid));invalid.pools=[['d0'],[]];assert(!validDuel(invalid));
});
test('commands reject wrong phase, invalid arguments and interrupted item changes without mutation',()=>{
 const s=R.createPractice();const before=structuredClone(s);assert.throws(()=>run(s,'place','0:1'));assert.deepEqual(s,before);
 run(s,'roll');assignDefault(s);run(s,'lockSplit');run(s,'choosePool',1);run(s,'acceptHandoff');run(s,'selectElement','d3');
 for(const [type,args] of [['place',['0:1',true]],['selectElement',['d4']],['finishPool',[]],['markCrate',[0]]]){const copy=structuredClone(s);assert.throws(()=>run(s,type,...args));assert.deepEqual(s,copy);}
 run(s,'place','14:1',true);assert.equal(context(s).source,'Treasure cache');assert.deepEqual(context(s).actions,['markCrate']);assert(!context(s).actions.includes('skipElement'));
});
test('relic bonuses expose exact personal reward prefixes, next space and independent power points',()=>{
 const s=R.createPractice();for(let n=0;n<=14;n++){s.players[0].relics=n;const points=RELIC_REWARDS.slice(0,n).reduce((a,b)=>a+b,0);s.players[0].earned=points+5;const t=relicTrack(s,0);assert.equal(t.earned,points);assert.equal(t.powerPoints,5);assert.equal(t.next,RELIC_REWARDS[n]??null);assert.equal(t.spaces.filter(x=>x.collected).length,n);assert.equal(t.spaces.filter(x=>x.next).length,n===14?0:1);}
 const p=R.createPractice();R.roll(p);assignDefault(p);R.lockSplit(p);R.choosePool(p,1);R.acceptHandoff(p);p.players[1].relics=2;R.selectElement(p,'d3');run(p,'place','12:0',true);assert.equal(relicTrack(p,1).earned,0);assert.equal(relicTrack(p,1).next,1);
 p.players[1].projects[2]=3;R.selectElement(p,'d4');run(p,'markCrate',2);assert.equal(relicTrack(p,1).count,5);assert.equal(relicTrack(p,1).earned,2);
});
test('phase contract drives twenty complete duels through every decree and ordered effects',()=>{
 const seen=new Set();for(let seed=1;seed<=20;seed++){
  let n=seed;const random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296),s=R.createDuel(random);let steps=0;
  while(s.phase!=='complete'&&steps++<2500){
   assert(validDuel(s));const c=context(s);assert(c.title&&c.instruction&&c.next);assert.equal(c.actor,s.actor);assert(c.queue.every(e=>typeof e.label==='string'&&e.label.length));if(s.phase==='resolve')assert.equal(c.resolved+c.remaining.length,c.total);const e=R.currentEffect(s);
   if(s.phase==='reveal'){run(s,'roll',random);seen.add(s.elements.at(-1).face);}
   else if(s.phase==='split'){if(c.unassigned.length)run(s,'moveItem',c.unassigned[0],c.unassigned.length===1?1:0);else run(s,'lockSplit');}
   else if(s.phase==='choose')run(s,'choosePool',0);
   else if(s.phase==='handoff')run(s,'acceptHandoff');
   else if(s.phase==='roundEnd')run(s,'nextRound');
   else if(!e){if(c.remaining.length)run(s,'selectElement',c.remaining[0]);else run(s,'finishPool');}
   else if(c.actions.includes('acknowledgeImpossible'))run(s,'acknowledgeImpossible');
   else if(e.type==='place'){const start=!R.legalCells(s).length,ids=R.legalCells(s,start);run(s,'place',ids.find(id=>CELLS.find(c=>c.id===id).resource==='relic')??ids[0],start);}
   else if(e.type==='crate')run(s,'markCrate',c.projects[0]);
   else if(e.type==='crest')run(s,'markCrest');
   else if(e.type==='crests')run(s,'markRegions',c.regions.slice(0,2));
   else if(e.type==='shape'){const start=!R.shapeOptions(s).length;run(s,'commitShape',R.shapeOptions(s,start)[0],start);}
   else if(e.type==='repeat')run(s,'repeatDie',s.pools[R.ownPool(s)].find(id=>id!=='tile'));
   else if(e.type==='blockRelic')run(s,'blockRelic',c.targets[0]);
   else assert.fail('Unmapped effect '+e.type);
  }
  assert.equal(s.phase,'complete');assert(validDuel(s));assert.deepEqual(context(s).actions,[]);assert(R.finalScore(s).winner!==null);
 }
 assert.equal(seen.size,8);
});
