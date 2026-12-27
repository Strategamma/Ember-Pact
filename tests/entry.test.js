import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sameClan,roomWord} from '../src/entry.js';
import {rooms} from '../server/rooms.mjs';

test('player labels remain distinct after whitespace, case and Unicode normalization',()=>{
  assert.ok(sameClan('  River   Rock','river rock'));
  assert.ok(sameClan('Ｆrost','Frost'));
  assert.ok(!sameClan('Rose','Rosie'));
});
test('pasted room codes ignore surrounding space but do not silently discard invalid characters',()=>{
  assert.equal(roomWord(' ocean \n'),'OCEAN');
  assert.equal(roomWord('FRO5T'),'FRO5T');
});
test('refusing a duplicate nickname leaves the second seat available',()=>{
  const service=rooms();
  try{
    const {code}=service.request({op:'create',name:'River',clan:'blue',lobby:true});
    assert.throws(()=>service.request({op:'join',name:' river ',code}),/already taken/);
    const seat=service.request({op:'join',name:'Ash',code});
    assert.deepEqual(seat.names,['Ash','River']);
  }finally{service.close();}
});

test('two reward marks require a deliberate removal before a replacement',async()=>{
  const {toggleReward}=await import('../src/entry.js');
  const pair=toggleReward(toggleReward([],'white'),'pink');
  assert.deepEqual(toggleReward(pair,'green'),['white','pink']);
  assert.deepEqual(toggleReward(toggleReward(pair,'white'),'green'),['pink','green']);
});
