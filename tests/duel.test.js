import {assignDefault} from './fixtures.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import {CELLS,TILES} from '../src/data.js';
const open=(face='wild1',pool=0)=>{const s=R.createDuel(()=>.1);s.deck[0]=face;R.roll(s,()=>.2);(assignDefault(s),R.lockSplit(s));R.choosePool(s,pool);R.acceptHandoff(s);return s;};
const skipPool=s=>{while(R.remaining(s).length){R.selectElement(s,R.remaining(s)[0]);if(R.impossible(s))R.acknowledgeImpossible(s);else R.skipElement(s);}R.finishPool(s);};
test('duel shuffles seven one-use decrees, chooses a splitter, alternates without losing board/reserves',()=>{
 const s=R.createDuel(()=>.3);assert.equal(s.deck.length,7);assert.equal(new Set(s.deck).size,7);assert(!s.deck.includes('remove'));const first=s.splitter;
 R.roll(s);assert.throws(()=>R.nextRound(s));(assignDefault(s),R.lockSplit(s));R.choosePool(s,0);R.acceptHandoff(s);skipPool(s);R.acceptHandoff(s);skipPool(s);assert.equal(s.phase,'roundEnd');s.players[0].starts=1;s.board['0:0']={owner:0,value:1};R.nextRound(s);assert.equal(s.splitter,1-first);assert.equal(s.actor,s.splitter);assert.equal(s.round,2);assert.equal(s.players[0].starts,1);assert.equal(s.board['0:0'].value,1);assert.deepEqual(s.used,[]);
});
test('round eight and later always reveal mandatory relic removal',()=>{
 const s=R.createDuel(()=>.2);for(const round of [8,9,20]){s.round=round;s.phase='reveal';R.roll(s,()=>0);assert.equal(s.elements.at(-1).face,'remove');}
});
test('removal is mandatory, blocks without reward, never provides adjacency and can end the match',()=>{
 const s=open('remove');R.selectElement(s,'tile');assert.throws(()=>R.skipElement(s),/mandatory/);const id=R.legalRelics(s)[0];R.blockRelic(s,id);assert(s.board[id].blocked);assert.equal(s.players[s.actor].relics,0);assert.equal(s.players[s.actor].earned,0);
 const last=open('remove');for(const c of CELLS.filter(c=>c.resource==='relic'))last.board[c.id]={blocked:true,owner:null,value:0};delete last.board[id];R.selectElement(last,'tile');R.blockRelic(last,id);assert.equal(last.firstEnd.actor,last.actor);assert.equal(last.phase,'resolve');
});
test('two treasures interrupt with the first unlocked power before the second crate; no partial skip',()=>{
 const s=open('crates2');s.players[s.actor].projects[0]=1;R.selectElement(s,'tile');R.markCrate(s,0);assert.equal(R.currentEffect(s).source,'Founding Flame');assert.equal(s.effects[1].type,'crate');assert.throws(()=>R.skipElement(s));R.place(s,'0:1',true);assert.equal(R.currentEffect(s).type,'crate');assert.throws(()=>R.skipElement(s));R.markCrate(s,1);assert.equal(s.active,null);assert(s.used.includes('tile'));
});
test('two banners require two distinct available regions with no partial mutation',()=>{
 const s=open('crests2');R.selectElement(s,'tile');const before=structuredClone(s);assert.throws(()=>R.markRegions(s,['green','green']));assert.deepEqual(s,before);R.markRegions(s,['green','blue']);assert.deepEqual(s.slots.green,[s.actor]);assert.deepEqual(s.slots.blue,[s.actor]);assert(s.used.includes('tile'));
});
test('Echo grants exactly one additional own die use without consuming/rerolling the original',()=>{
 const s=open('repeat');R.selectElement(s,'tile');assert.throws(()=>R.repeatDie(s,'d3'));assert.throws(()=>R.repeatDie(s,'tile'));R.repeatDie(s,'d0');assert.equal(R.currentEffect(s).value,1);R.place(s,'1:5',true);R.markCrate(s,1);assert(s.used.includes('tile'));assert(!s.used.includes('d0'));R.selectElement(s,'d0');assert.equal(R.currentEffect(s).value,1);R.place(s,'2:5');assert(s.used.includes('d0'));assert.throws(()=>R.selectElement(s,'tile'));
});
test('no-legal-target acknowledgement is validated, explicit and cannot bypass a usable power',()=>{
 const s=open();R.selectElement(s,'d0');assert.throws(()=>R.acknowledgeImpossible(s));s.players[s.actor].starts=0;assert(R.impossible(s));R.acknowledgeImpossible(s);assert.equal(s.active,null);assert(s.used.includes('d0'));
});
test('a latched end finishes both pools then scores all six regions and exact tiebreaks',()=>{
 const s=open();s.slots.green=[0,0,0,0,0];s.elements.find(e=>e.id==='d0').face='crest';R.selectElement(s,'d0');R.markCrest(s);const trigger=s.actor;assert(s.firstEnd);skipPool(s);assert.equal(s.phase,'handoff');R.acceptHandoff(s);skipPool(s);assert.equal(s.phase,'complete');assert.throws(()=>R.nextRound(s));
 s.players[0].earned=3;s.players[1].earned=0;s.board['0:1']={owner:1,value:3};let result=R.finalScore(s);assert.deepEqual(result.totals,[3,2]);assert.equal(result.winner,0);
 s.players[1].earned=1;s.players[1].relics=2;assert.equal(R.finalScore(s).winner,1);s.players[0].relics=2;assert.equal(R.finalScore(s).winner,trigger);assert.equal(R.finalScore(s).reason,'triggered the final round');
});
test('linked zeros preflight the complete pair; commit both before nested resource resolution',()=>{
 const s=open('linked0');R.selectElement(s,'tile');assert.equal(R.shapeOptions(s).length,0);assert(R.shapeOptions(s,true).length);const before=structuredClone(s);assert.throws(()=>R.commitShape(s,['0:0','14:2'],true));assert.deepEqual(s,before);
 R.commitShape(s,['0:0','0:1'],true);assert.equal(s.board['0:0'].value,0);assert.equal(s.board['0:1'].value,0);assert.equal(s.players[s.actor].starts,1);assert.equal(R.currentEffect(s).type,'crate');R.markCrate(s,0);assert(s.used.includes('tile'));
});
test('blocking pair ignores resources and removes both cells from adjacency and future legal targets',()=>{
 const s=open('block2');R.selectElement(s,'tile');R.commitShape(s,['0:2','0:3']);assert(s.board['0:3'].blocked);assert.equal(s.players[s.actor].relics,0);assert.equal(s.players[s.actor].starts,2);R.selectElement(s,'d0');assert.equal(R.legalCells(s).length,0);assert(!R.legalCells(s,true).includes('0:2'));
});
test('whole shape is occupied before its crate unlocks a nested placement',()=>{
 const s=open('linked0');s.players[s.actor].projects[0]=1;R.selectElement(s,'tile');R.commitShape(s,['1:5','2:5'],true);assert.equal(s.board['2:5'].value,0);R.markCrate(s,0);assert.equal(R.currentEffect(s).source,'Founding Flame');assert(!R.legalCells(s).includes('2:5'));R.place(s,'2:4');assert.equal(s.active,null);
});
// Automated legal-action walkers exercise every phase, rather than asserting
// private implementation details. This is a rule test, not a product AI.
function playEffect(s){
 const e=R.currentEffect(s);if(R.impossible(s)){R.acknowledgeImpossible(s);return;}
 if(e.type==='place'){let start=!R.legalCells(s).length;const legal=R.legalCells(s,start);const target=legal.find(id=>CELLS.find(c=>c.id===id).resource==='relic')??legal[0];R.place(s,target,start);}
 else if(e.type==='crate'){const p=s.players[s.actor];R.markCrate(s,p.projects.findIndex((n,i)=>n<[2,3,4,3,5,3,4][i]));}
 else if(e.type==='crest')R.markCrest(s);
 else if(e.type==='crests')R.markRegions(s,Object.keys(s.slots).filter(id=>s.slots[id].length<6).slice(0,2));
 else if(e.type==='repeat')R.repeatDie(s,s.pools[R.ownPool(s)].find(id=>id!=='tile'));
 else if(e.type==='shape'){const start=!R.shapeOptions(s).length;R.commitShape(s,R.shapeOptions(s,start)[0],start);}
 else if(e.type==='blockRelic')R.blockRelic(s,R.legalRelics(s)[0]);
 else assert.fail('Unhandled effect '+e.type);
}
import {validDuel,encodeSession,decodeSession} from '../src/session.js';
test('100 deterministic complete duels remain valid through every action and preserve score invariants',()=>{
 for(let seed=1;seed<=100;seed++){
  let n=seed;const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296),s=R.createDuel(rand);let steps=0;
  while(s.phase!=='complete'&&steps++<2000){
   assert(validDuel(s),`seed ${seed}, ${s.phase}`);
   if(s.phase==='reveal')R.roll(s,rand);
   else if(s.phase==='split')(assignDefault(s),R.lockSplit(s));
   else if(s.phase==='choose')R.choosePool(s,rand()<.5?0:1);
   else if(s.phase==='handoff')R.acceptHandoff(s);
   else if(s.phase==='roundEnd')R.nextRound(s);
   else if(R.currentEffect(s))playEffect(s);
   else if(R.remaining(s).length)R.selectElement(s,R.remaining(s)[0]);
   else R.finishPool(s);
  }
  assert.equal(s.phase,'complete',`seed ${seed}`);assert(s.round<40);assert(validDuel(s));const score=R.finalScore(s);assert([0,1].includes(score.winner));score.totals.forEach((v,p)=>assert.equal(v,R.projected(s,p)));assert(decodeSession(encodeSession(s,['Red','Blue'],{})));
 }
});
test('local snapshot round-trips drafts and rejects corrupt, wrong-version and invalid board data',()=>{
 const s=R.createDuel(()=>.2);R.roll(s,()=>0);(assignDefault(s),R.lockSplit(s));R.choosePool(s,0);R.acceptHandoff(s);R.selectElement(s,'d0');const draft={selected:'d0',poolChoice:null,preview:'0:1',useStart:true,shapeDraft:[]};const saved=encodeSession(s,['A','B'],draft);assert.deepEqual(decodeSession(saved).draft,draft);
 const wrongDraft=JSON.parse(saved);wrongDraft.draft.shapeDraft=['0:1'];assert.deepEqual(decodeSession(JSON.stringify(wrongDraft)).draft.shapeDraft,[]);
 for(const raw of ['oops','{}',JSON.stringify({version:2,state:s,names:['A','B']})])assert.equal(decodeSession(raw),null);
 const broken=structuredClone(s);broken.board['bad-id']={owner:0,value:3};assert(!validDuel(broken));broken.board={};broken.players[0].starts=-1;assert(!validDuel(broken));const badCount=structuredClone(s);badCount.players[0].relics=14;assert(!validDuel(badCount));const badPoints=structuredClone(s);badPoints.players[0].earned=99;assert(!validDuel(badPoints));const noEnd=structuredClone(s);noEnd.phase='complete';assert(!validDuel(noEnd));
});

test('a numbered full region latches the first trigger and does not end the resolving turn',()=>{
 const s=open('wild1');const green=CELLS.filter(c=>c.region==='green').sort((a,b)=>Number(Boolean(a.resource))-Number(Boolean(b.resource)));for(const c of green.slice(1))s.board[c.id]={owner:s.actor,value:0};R.selectElement(s,'d0');assert(R.legalCells(s).includes(green[0].id));R.place(s,green[0].id);assert.match(s.firstEnd.reason,/Jade Wilds/);assert.equal(s.phase,'resolve');const first=structuredClone(s.firstEnd);s.slots.white=[0,0,0,0,0,0];R.selectElement(s,'d1');R.skipElement(s);assert.deepEqual(s.firstEnd,first);
});
