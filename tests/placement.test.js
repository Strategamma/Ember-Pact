import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import {context} from '../src/engine.js';
import {placementChoices} from '../src/placement.js';
import {assignDefault} from './fixtures.js';

function open(){
  const s=R.createPractice();
  R.roll(s);assignDefault(s);R.lockSplit(s);R.choosePool(s,0);R.acceptHandoff(s);
  R.selectElement(s,'d0');
  return s;
}

test('previewing a first placement costs nothing until committed',()=>{
  const s=open(),before=structuredClone(s),{ids,paid}=placementChoices(context(s));
  assert.deepEqual(ids,R.legalCells(s,true));
  assert.equal(paid.size,84);
  assert.deepEqual(s,before);
  R.place(s,'0:3',paid.has('0:3'));
  assert.equal(s.players[s.actor].starts,1);
});

test('retargeting a distant preview to a connected cell never spends a start',()=>{
  const s=open();
  s.board['0:3']={owner:s.actor,value:1};
  const {ids,paid}=placementChoices(context(s));
  assert(!ids.includes('0:3'));
  assert(paid.has('14:1'));
  assert(ids.includes('0:2')&&!paid.has('0:2'));
  R.place(s,'0:2',paid.has('0:2'));
  assert.equal(s.players[s.actor].starts,2);
});

test('exhausted starts limit ordinary moves but never block free powers',()=>{
  const s=open();s.players[s.actor].starts=0;
  assert.deepEqual(placementChoices(context(s)).ids,[]);
  s.effects[0].free=true;
  const {ids,paid}=placementChoices(context(s));
  assert.equal(ids.length,84);assert.equal(paid.size,0);
});

test('only the first zero determines the cost of an adjacent pair',()=>{
  for(const connected of [false,true]){
    const s=open();
    s.effects=[{source:'d0',type:'shape',connection:true,count:2,value:0}];
    if(connected)s.board['0:3']={owner:s.actor,value:1};
    const flow=context(s),first=placementChoices(flow),second=placementChoices(flow,'0:2');
    assert.equal(first.paid.has('0:2'),!connected);
    assert(second.ids.includes('0:1'));
    assert(!second.ids.includes('14:1'));
    R.commitShape(s,['0:2','0:1'],first.paid.has('0:2'));
    assert.equal(s.players[s.actor].starts,connected?2:1);
  }
});
