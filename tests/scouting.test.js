import test from 'node:test';
import assert from 'node:assert/strict';
import {openingRead} from '../src/draft-read.js';
import {recordMove,highlights} from '../src/activity.js';
import {createPractice,roll} from '../src/rules.js';

test('a pile preview respects starts, tied regions and actual access',()=>{
  const s=createPractice();roll(s);
  s.actor=0;s.board['9:0']={owner:1,value:2};
  const before=structuredClone(s);
  const option=openingRead(s,['d3']);
  assert.equal(option.start,true);
  assert.match(option.text,/Tidebreak · \+2 · rival −2/);
  assert.deepEqual(s,before);
  s.players[0].starts=0;
  assert.equal(openingRead(s,['d3']),null);
  s.board['7:1']={owner:0,value:0};
  s.board['9:0']={owner:1,value:3};
  const tie=openingRead(s,['d3']);
  assert.equal(tie.start,false);
  assert.match(tie.detail,/Tie Tidebreak/);
  s.board['8:1']={blocked:true,owner:null,value:0};
  assert.equal(openingRead(s,['d3']),null);
});
test('treasure and crest openings apply to the chooser only',()=>{
  const s=createPractice();roll(s);
  s.players[1].projects[6]=3;
  assert.equal(openingRead(s,['d4'],0),null);
  assert.match(openingRead(s,['d4'],1).text,/Crown Tribute/);
  s.board['12:5']={owner:1,value:2};
  assert.equal(openingRead(s,['d1'],1).region,'pink');
  s.slots.pink=[0,1,0,1,0,1];
  assert.equal(openingRead(s,['d1'],1),null);
});
test('history ranks two-sided changes, keeps replay indices and handles older saves',()=>{
  const s=createPractice();
  s.board['0:1']={owner:0,value:1};
  s.slots.white=[0,0,1];
  s.activity=[{actor:0},{actor:0,change:[2,0]}];
  const before=structuredClone(s);
  s.board['0:2']={owner:1,value:2};
  recordMove(s,before,{type:'place',args:['0:2']},1);
  assert.deepEqual(s.activity[2].change,[-4,3]);
  assert.deepEqual(highlights(s.activity).map(h=>[h.index,h.swing]),[[2,7],[1,2]]);
  assert.deepEqual(highlights(),[]);
});
test('wild scouting distinguishes a free decree from a zero requiring a start',()=>{
  const s=createPractice();
  s.elements=[{id:'tile',face:'free0'},{id:'die',face:0}];
  s.players[0].starts=0;
  assert.equal(openingRead(s,['die']),null);
  assert.match(openingRead(s,['tile']).detail,/Free Zero · Free placement/);
  s.players[0].starts=1;
  s.players[0].relics=8;
  assert.match(openingRead(s,['die']).detail,/Relic \+3.*Wild 0.*1 New start/);
});
