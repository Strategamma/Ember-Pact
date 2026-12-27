import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import {CELLS,REGIONS,itemName} from '../src/data.js';
import {expedition} from '../src/expedition.js';
import {decreeStrip} from '../src/tavern.js';
import {assignDefault} from './fixtures.js';
import {recordMove} from '../src/activity.js';

test('live score includes secured points and changes with a lead, tie and takeover',()=>{
  const s=R.createDuel(()=>.4),r=REGIONS[0].id;
  const [first,second,third]=CELLS.filter(c=>c.region===r);
  const totals=()=>[R.projected(s,0),R.projected(s,1)];
  s.players[1].earned=1;
  s.slots[r].push(1);
  s.board[first.id]={owner:0,value:1};
  assert.deepEqual(totals(),[2,1]);
  s.board[second.id]={owner:1,value:1};
  assert.deepEqual(totals(),[0,1]);
  s.board[third.id]={owner:1,value:2};
  assert.deepEqual(totals(),[0,4]);
  assert.deepEqual(totals(),R.finalScore(s).totals);
});

test('guided Wild 1 requires a connection or a start and previews spend nothing',()=>{
  const s=R.createPractice();
  R.roll(s);assignDefault(s);R.lockSplit(s);R.choosePool(s,0);R.acceptHandoff(s);
  R.selectElement(s,'tile');
  assert.match(decreeStrip('wild1'),/Connect or spend a start/);
  assert.equal(R.legalCells(s).length,0);
  assert.equal(R.legalCells(s,true).length,84);
  assert.equal(s.players[s.actor].starts,2);
  assert.equal(R.impossible(s),false);
  assert.equal(R.canSkipElement(s),true);
});

test('practice progress counts resolved pieces and keeps internal die IDs out of skip messages',()=>{
  const s=R.createPractice(),view=()=>expedition(s,String);
  assert.doesNotMatch(view(),/Decrees left|starts the final round/);
  assert.match(expedition(R.createDuel(()=>.2),String),/Decrees left/);
  R.roll(s);assignDefault(s);R.lockSplit(s);R.choosePool(s,1);R.acceptHandoff(s);
  R.selectElement(s,'d5');
  const before=structuredClone(s),name=itemName(s.elements.find(e=>e.id==='d5'));
  R.skipElement(s);
  recordMove(s,before,{type:'skipElement',args:[]},s.actor);
  assert.equal(s.log.at(-1),'Skipped '+name+'.');
  assert.equal(s.activity.at(-1).text,'skipped '+name);
  assert.match(view(),/Pile B · 1\/3 resolved/);
  assert.equal(s.players[s.actor].starts,2);
});
