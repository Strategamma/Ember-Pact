import {recordMove} from '../src/activity.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {dragonPlan,splits} from '../src/dragon.js';
import * as R from '../src/rules.js';
import {playCommand} from '../src/engine.js';
import {dealSplit} from '../src/phone.js';
import {encodeSession,decodeSession} from '../src/session.js';
import {CELLS} from '../src/data.js';

function lastItem(id){
  const s=R.createDuel(()=>.7);
  s.actor=s.splitter=s.bot=1;
  R.roll(s,()=>.2);
  s.phase='resolve';s.chosen=0;
  s.used=s.elements.map(e=>e.id).filter(x=>x!==id);
  s.pools=[[...s.used],[id]];
  s.firstEnd={actor:0,reason:'Final round'};
  return s;
}
test('all 63 unordered splits are considered exactly once',()=>{
  const rows=splits(['a','b','c','d','e','f','g']);
  assert.equal(rows.length,63);
  assert.equal(new Set(rows.map(pair=>pair.map(a=>a.join('')).sort().join('-'))).size,63);
  assert.ok(rows.every(pair=>pair.every(a=>a.length)));
});
test('a winning region beats a low-value relic in the final move',()=>{
  const s=lastItem('tile');s.elements[6].face='wild1';
  s.board['0:1']={owner:0,value:1};
  s.players[0].earned=1;
  s.slots.green=[1,1,0,0,0,0]; // Only Jade Wilds can beat the red total of three.
  for(const c of CELLS.filter(c=>c.resource==='relic'&&c.region!=='white'))s.board[c.id]={blocked:true,owner:null,value:0};
  const before=structuredClone(s),moves=dragonPlan(s);
  assert.deepEqual(s,before);
  for(const m of moves)playCommand(s,m);
  assert.equal(R.finalScore(s).winner,1);
  assert.equal(s.players[1].relics,0);
});
test('a final treasure completes a scoring project instead of banking useless progress',()=>{
  const s=lastItem('d4');s.elements[4].face='crate';s.players[1].projects[6]=3;
  const moves=dragonPlan(s);
  for(const m of moves)playCommand(s,m);
  assert.equal(s.players[1].earned,3);
});
test('Frost resolves a saved chain and plays a complete game through validated commands',{timeout:60000},()=>{
  let seed=1;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  let s=R.createDuel(rng),resumed=false;
  s.bot=1;
  for(let turn=0;turn<300&&s.phase!=='complete';turn++){
    const {deck,log,...visible}=s;
    const commands=dragonPlan({...visible,log:[]});
    assert.ok(commands.length);
    for(const m of commands){
      if(m.type==='lockSplit'){s.pools=m.args[0];m.args=[];}
      if(m.type==='roll')m.args=[rng];
      playCommand(s,m);
      if(m.type==='roll')dealSplit(s);
      if(s.active&&!resumed){
        s=decodeSession(encodeSession(s,['Ash','Frost'],{})).state;
        assert.equal(s.bot,1);resumed=true;break;
      }
    }
  }
  assert.ok(resumed);assert.equal(s.phase,'complete');
  assert.ok([0,1].includes(R.finalScore(s).winner));
});

function lastReply(){
  const s=R.createDuel(()=>.25);
  s.splitter=0;s.bot=1;
  R.roll(s,()=>.55);
  s.elements[6].face='free0';
  s.elements[2].face='crest';
  s.players[0].starts=0;
  s.board['7:1']={owner:0,value:0};
  s.slots.white=[0,1,0,1,0];
  s.pools=[['d0','d1','d4','d5','d2','tile'],['d3']];
  R.lockSplit(s);R.choosePool(s,0);R.acceptHandoff(s);
  s.used=['d0','d1','d4','d5'];
  playCommand(s,{type:'selectElement',args:['d2']});
  return s;
}

test('Frost denies the last legal reply even when a free relic is available',()=>{
  const s=lastReply();
  assert.equal(s.firstEnd.actor,1);
  const copy=decodeSession(encodeSession(s,['Red','Frost'],{})).state;
  for(const move of dragonPlan(copy))playCommand(copy,move);
  assert.equal(copy.board['8:1']?.owner,1,'Red can only reach Tidebreak at 8:1');
  assert.equal(copy.players[1].relics,0);
  for(const type of ['finishPool','acceptHandoff'])playCommand(copy,{type});
  playCommand(copy,{type:'selectElement',args:['d3']});
  assert.equal(R.impossible(copy),true);
  playCommand(copy,{type:'acknowledgeImpossible'});
  playCommand(copy,{type:'finishPool'});
  assert.equal(R.finalScore(copy).winner,1);
});

test('a relic breaks a final tie even when the rival triggered the ending',()=>{
  const s=lastItem('tile');
  s.elements[6].face='free0';
  for(const m of dragonPlan(s))playCommand(s,m);
  const score=R.finalScore(s);
  assert.deepEqual(score.totals,[0,0]);
  assert.equal(score.winner,1);
  assert.equal(score.reason,'more relics');
});

test('split planning leaves the public position intact and needs no hidden deck',()=>{
  const s=R.createDuel(()=>.7);
  R.roll(s,()=>.5);
  const {deck,log,activity,...visible}=s;
  const before=structuredClone(visible);
  assert.deepEqual(dragonPlan({...visible,log:[]}),dragonPlan(s));
  assert.deepEqual(visible,before);
});

test('solo history distinguishes a tied region from a projected lead',()=>{
  for(const [value,summary] of [[1,'tied the region'],[2,'took the lead (2 projected pts)']]){
    const s=lastItem('tile');
    s.board['0:1']={owner:0,value:1};
    const before=structuredClone(s);
    s.board['0:2']={owner:1,value};
    recordMove(s,before,{type:'place',args:['0:2']},1);
    assert.equal(s.activity.at(-1).text,'placed '+value+' in Ivory Ruins · '+summary);
  }
});
