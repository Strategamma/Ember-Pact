import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {rooms} from '../server/rooms.mjs';
import * as R from '../src/rules.js';
import {context,playCommand} from '../src/engine.js';
import {dealSplit} from '../src/phone.js';
import {chronicle,expedition} from '../src/expedition.js';

function practice(){
  const s=R.createPractice();
  R.roll(s);dealSplit(s);s.elements[6].face='repeat';
  R.moveItem(s,'tile',0);R.lockSplit(s);R.choosePool(s,0);R.acceptHandoff(s);
  return s;
}
test('Echo marks the correct territory immediately and leaves the original crest available',()=>{
  const s=practice(),slots=()=>s.slots[s.elements[1].region];
  playCommand(s,{type:'selectElement',args:['tile']});
  playCommand(s,{type:'repeatDie',args:['d1']});
  assert.deepEqual(slots(),[s.actor]);assert.ok(R.remaining(s).includes('d1'));
  playCommand(s,{type:'selectElement',args:['d1']});
  assert.deepEqual(slots(),[s.actor,s.actor]);assert.equal(s.effects.length,0);
});
test('full reward tracks cannot overflow',()=>{
  const s=practice(),slots=()=>s.slots[s.elements[1].region];
  slots().push(0,1,0,1,0,1);
  playCommand(s,{type:'selectElement',args:['d1']});
  assert.equal(slots().length,6);assert.ok(R.impossible(s));
});
test('a private room resumes after restart, plays to a shared score and requires two rematch votes',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ember-')),path=join(dir,'room.db');
  let time=100000,service=rooms(path,()=>time);
  t.after(()=>{service.close();rmSync(dir,{recursive:true,force:true});});
  const req=data=>service.request(data);
  const h=req({op:'create',name:'<Ash>'}),j=req({op:'join',code:h.code,name:'Frost'});
  const auth=[h,j].map(({code,token})=>({code,token}));
  const sync=i=>req({op:'sync',...auth[i]});
  let reply=sync(0);
  const play=(type,...args)=>reply=req({op:'play',...auth[reply.game.actor],revision:reply.revision,type,args});
  assert.ok(!('deck' in reply.game));
  assert.throws(()=>req({op:'join',code:h.code,name:'Third'}));
  assert.throws(()=>req({op:'sync',code:h.code,token:'bad'}),/Invalid seat/);
  const stale={op:'play',...auth[reply.game.actor],revision:reply.revision,type:'roll',args:[]};
  assert.throws(()=>req({...stale,...auth[1-reply.game.actor]}),/turn/);
  play('roll');assert.throws(()=>req(stale),/changed/);
  assert.throws(()=>play('lockSplit',[['d1'],['d1']]));
  time+=16000;
  assert.throws(()=>play('lockSplit',reply.game.pools),/both/);
  service.close();service=rooms(path,()=>time);
  assert.equal(sync(0).online,false);assert.deepEqual(sync(1).game,reply.game);
  const wins=[0,0];
  for(let duel=1;duel<=3;duel++){
    let steps=0;
    while(reply.game.phase!=='complete'&&steps++<2500){
      const s=reply.game,c=context(s),e=R.currentEffect(s);
      if(s.phase==='reveal')play('roll');
      else if(s.phase==='split')play('lockSplit',s.pools);
      else if(s.phase==='choose')play('choosePool',0);
      else if(s.phase==='roundEnd')play('nextRound');
      else if(!e){if(c.remaining.length)play('selectElement',c.remaining[0]);else play('finishPool');}
      else if(c.actions.includes('acknowledgeImpossible'))play('acknowledgeImpossible');
      else if(e.type==='place'){const start=!R.legalCells(s).length;play('place',R.legalCells(s,start)[0],start);}
      else if(e.type==='crate')play('markCrate',c.projects[0]);
      else if(e.type==='crests')play('markRegions',c.regions.slice(0,2));
      else if(e.type==='shape'){const start=!R.shapeOptions(s).length;play('commitShape',R.shapeOptions(s,start)[0],start);}
      else if(e.type==='repeat')play('repeatDie',s.pools[R.ownPool(s)].find(id=>id!=='tile'));
      else if(e.type==='blockRelic')play('blockRelic',c.targets[0]);
      else assert.fail(e.type);
    }
    assert.equal(reply.game.phase,'complete');
    assert.deepEqual(R.finalScore(sync(0).game),R.finalScore(sync(1).game));
    for(const view of [expedition,chronicle])assert.match(view(reply.game,i=>reply.names[i]),/&lt;Ash&gt;/);
    wins[R.finalScore(reply.game).winner]++;
    assert.deepEqual(reply.wins,wins);
    const finished=reply.revision;
    const vote=(i,revision=reply.revision)=>reply=req({op:'rematch',...auth[i],revision});
    vote(0);
    if(duel===1){
      vote(0);
      service.close();service=rooms(path,()=>time);
      assert.deepEqual(sync(0).votes,[0]);
      assert.deepEqual(sync(1).wins,wins);
      vote(1);
    }else vote(1,finished);
    assert.equal(reply.game.phase,'reveal');
    assert.equal(reply.game.round,1);
    if(wins.includes(2)){
      assert.deepEqual(reply.wins,[0,0]);
      return;
    }
    assert.deepEqual(reply.wins,wins);
  }
  assert.fail('Series did not end after three matches');
});
