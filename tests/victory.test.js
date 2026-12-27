import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './victory-fixture.js';
import {decodeSession} from '../src/session.js';
import {finishPool,finalScore} from '../src/rules.js';
import {victoryMarkup,victoryModel,victoryAction} from '../src/victory.js';
const finish=(seed,numbers)=>{const {raw}=fixture(seed,numbers),s=decodeSession(raw).state;finishPool(s);return s;};
test('victory ceremony reads authoritative winner on both sides and reconciles each points column',()=>{
 for(const seed of [.2,.8]){
  const s=finish(seed,true),before=JSON.stringify(s),model=victoryModel(s),score=finalScore(s);
  assert.equal(model.winner,seed===.2?1:0);assert.equal(model.margin,4);
  for(const p of [0,1])assert.equal(model.rows.reduce((n,row)=>n+row.values[p],0),score.totals[p]);
  const markup=victoryMarkup(s,p=>p?'Blue':'Red',{viewer:model.winner,animate:true});
  assert.match(markup,/You claimed the island!/);assert.match(markup,/victory-animate/);
  assert.match(markup,/Won by 4 points/);assert.equal(JSON.stringify(s),before);
 }
});
test('tied score celebrates the real tiebreak winner and explains the outcome without inventing points',()=>{
 const s=finish(.2,false),model=victoryModel(s);
 assert.equal(model.margin,0);assert.equal(model.score.reason,'triggered the final round');
 const loss=victoryMarkup(s,p=>p?'Blue <champion>':'Red',{viewer:model.other});
 assert.match(loss,/Blue &lt;champion&gt; wins!/);assert.match(loss,/Final-round tiebreak/);assert.match(loss,/Well fought!/);
 assert.match(loss,/A worthy rival has prevailed/);assert.doesNotMatch(loss,/victory-animate/);
});

test('result action reflects series and online mutual consent without treating a room vote as a local replay',()=>{
 const room={online:true,busy:false,seat:0,votes:[]};
 assert.equal(victoryAction([1,0]).label,'Play next duel');
 assert.equal(victoryAction([1,0],null,true).label,'Face Frost again');
 assert.equal(victoryAction([2,1]).label,'Start new series');
 assert.equal(victoryAction([1,0],room).label,'Request next duel');
 assert.equal(victoryAction([2,0],{...room,votes:[1]}).label,'Accept new series');
 assert.equal(victoryAction([1,0],{...room,votes:[0]}).disabled,true);
 assert.equal(victoryAction([1,0],{...room,online:false}).disabled,true);
 assert.equal(victoryAction([1,0],{...room,busy:true}).disabled,true);
});
