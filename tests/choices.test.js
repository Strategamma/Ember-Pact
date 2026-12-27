import test from 'node:test';
import assert from 'node:assert/strict';
import {CELLS,TILES,PROJECTS,adjacent} from '../src/data.js';
import * as R from '../src/rules.js';
import {scoreSwing,blockedReason,relicProgress} from '../src/engine.js';
import {pileStrength} from '../src/draft-read.js';
import {dealSplit,draftMarkup} from '../src/phone.js';
import {decreeCard} from '../src/tavern.js';
import {powerCard} from '../src/expedition.js';

test('transfers update both visible totals and keep decrees separate',()=>{
  const s=R.createPractice();R.roll(s);dealSplit(s);
  const totals=()=>s.pools.map(ids=>pileStrength(s,ids));
  assert.deepEqual(totals(),[4,2]);
  R.moveItem(s,'d3',1);
  assert.deepEqual(totals(),[1,5]);
  R.moveItem(s,'tile',0);
  assert.deepEqual(totals(),[1,5]);
  assert.match(draftMarkup(s,()=>'',null,false,1),/1 STR[\s\S]*5 STR/);
});

test('a blocked placement can open up after another placement, without spending a start',()=>{
  const s=R.createPractice();s.phase='resolve';s.players[0].starts=0;
  const a=CELLS[0],b=CELLS.find(c=>adjacent(c,a)),effect={type:'place',region:a.region,value:2};
  const before=structuredClone(s);
  assert.match(blockedReason(s,effect),/connection/);
  assert.equal(blockedReason(s,{...effect,free:true}),'');
  assert.deepEqual(s,before);
  s.board[b.id]={owner:0,value:0};
  assert.equal(blockedReason(s,effect),'');
  s.slots[a.region]=[0,1,0,1,0,1];
  assert.match(blockedReason(s,{type:'crest',region:a.region}),/six/);
});

test('territory preview distinguishes a lead change from maintaining a lead',()=>{
  const s=R.createPractice(),[a,b]=CELLS.filter(c=>c.region==='green');
  s.effects=[{type:'place',value:2}];s.slots.green=[0,1,0];
  s.board[b.id]={owner:1,value:1};
  assert.equal(scoreSwing(s,a.id),'You +4 · Rival −3');
  s.board[b.id].value=2;
  assert.equal(scoreSwing(s,a.id),'Rival −3');
  s.board[b.id].owner=0;
  assert.equal(scoreSwing(s,a.id),'');
});
test('every decree has a complete effect diagram and only the last treasure promises an unlock',()=>{
  for(const t of TILES){
    const card=decreeCard(t.id);
    assert.equal(card.match(/<svg/g).length,3);
    assert(!card.includes('undefined'));
  }
  PROJECTS.forEach((p,i)=>{
    assert.match(powerCard(p,i,p.cost-1),/Unlock now/);
    assert.doesNotMatch(powerCard(p,i,p.cost-2),/Unlock now/);
  });
});

test('early relics count down to the first payout and the track has a real end',()=>{
  assert.equal(relicProgress(1),'1/14 relics · 3 more for +1');
  assert.equal(relicProgress(3),'3/14 relics · Next +1');
  assert.equal(relicProgress(14),'14/14 relics · Track complete');
});
