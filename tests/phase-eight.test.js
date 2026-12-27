import test from 'node:test';
import assert from 'node:assert/strict';
import {invitedWord,inviteLink} from '../src/game-night.js';
import {rivalry,seriesTally,nextSeries,matchId,summary,stats,saveRecord,records} from '../src/records.js';
import {createDuel} from '../src/rules.js';
import {rooms} from '../server/rooms.mjs';
const local=()=>{const store=new Map();return {getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};};
function end(){
  const s=createDuel();
  s.matchId=matchId();s.phase='complete';s.firstEnd={actor:1};s.players[1].earned=5;
  return s;
}
test('invitations keep an arcade subpath and exclude credentials, search and nickname',()=>{
  const link=inviteLink('https://example.org/games/pact/?private=test#arcadeName=Bob','EMBER');
  assert.equal(link,'https://example.org/games/pact/#join=EMBER');
  assert.equal(invitedWord('#arcadeName=Ash&join=ember'),'EMBER');
  for(const bad of ['a','abcde&','ABCDE1','<abc>','abc é'])assert.equal(invitedWord('#join='+encodeURIComponent(bad)),'');
});
test('a local series survives a reload, honours a tie break, resets after two wins',()=>{
  const s=end();s.players[0].earned=5;
  const prior=nextSeries(s);
  assert.deepEqual(prior,[0,1]);
  s.series=prior;
  assert.deepEqual(seriesTally(JSON.parse(JSON.stringify(s))),[0,2]);
  assert.deepEqual(nextSeries(s),[0,0]);
  assert.deepEqual(s.series,[0,1]);
});
test('only finished duels count, and saved room votes or repeated views cannot duplicate a win',()=>{
  const store=local(),s=end(),names=['Ash','Snow'];
  assert.equal(summary(createDuel(),names),null);
  const m=summary(s,names,1);
  assert.ok(saveRecord(store,m));
  assert.equal(saveRecord(store,structuredClone(m)),false);
  s.matchId=matchId();
  saveRecord(store,summary(s,names));
  const a=stats(store);
  assert.deepEqual([a.games,a.wins,a.best,a.soloWins],[1,1,5,0]);
  assert.equal(records(store).length,2);
});
test('Frost challenges use final ownership, never alter the game and limit history',()=>{
  const store=local(),s=end();s.bot=1;s.players[0].earned=8;s.players[0].relics=6;
  for(let i=0;i<51;i++){
    s.matchId=matchId();
    if(i>0)s.players[0].relics=0;
    const before=structuredClone(s);
    saveRecord(store,summary(s,['Ash','Frost']));
    assert.deepEqual(s,before);
  }
  const rows=records(store);
  assert.equal(stats(store).games,51);assert.equal(rows.length,50);assert.equal(rows[0].id,s.matchId);
  assert.deepEqual(stats(store).feats.map(f=>f[2]>=f[3]),[true,false,true,true]);
});
test('both room seats see a stable public duel id distinct from seat tokens',()=>{
  const service=rooms();
  const a=service.request({op:'create',name:'One'});
  const b=service.request({op:'join',code:a.code,name:'Two'});
  const snap=service.request({op:'sync',code:a.code,token:a.token});
  assert.match(b.game.matchId,/^[a-f0-9]{32}$/);
  assert.equal(b.game.matchId,snap.game.matchId);
  assert.notEqual(b.game.matchId,a.token);
  service.close();
});
test('head to head follows names across colours without mixing modes or identical names',()=>{
  const row=summary(end(),['Ash','Vale'],0);
  const rows=[row,{...row,names:['Vale','Ash']},{...row,mode:'Shared'},row];
  assert.deepEqual(rivalry(rows,row),[1,2]);
  assert.equal(rivalry(rows,{...row,names:['Ash','Ash']}),null);
});

import {roomInvite} from '../src/invitation.js';
test('QR codes keep only the public word and work on a LAN or arcade subpath',()=>{
  const invite=roomInvite('http://10.0.0.6:4175/?private=no#room','EMBER');
  assert.equal(invite.link,'http://10.0.0.6:4175/#join=EMBER');
  assert.match(invite.image,/^data:image\/gif;base64,/);
  assert.equal(invite.image,roomInvite('http://10.0.0.6:4175/#arcadeName=Ash','EMBER').image);
  assert.equal(roomInvite('https://example.org/pact/','AMBER').link,'https://example.org/pact/#join=AMBER');
  assert.equal(roomInvite('http://127.0.0.1:4174/','EMBER'),null);
  assert.equal(roomInvite('http://localhost/','EMBER'),null);
  assert.equal(roomInvite('file:///tmp/game.html','EMBER'),null);
});
