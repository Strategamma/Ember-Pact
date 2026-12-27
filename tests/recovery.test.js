import {dragonPlan} from '../src/dragon.js';
import {finalScore} from '../src/rules.js';
import {summary,saveRecord,records} from '../src/records.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import WebSocket from 'ws';
import {rooms} from '../server/rooms.mjs';
import {attachRooms} from '../server/socket.mjs';

async function until(condition){
  for(let i=0;i<400;i++){
    if(condition())return;
    await delay(15);
  }
  assert.fail('Timed out awaiting room state: '+condition);
}

test('both room clients recover sorted dice across a SQLite server restart', {timeout:90000},async t=>{
  const folder=mkdtempSync(join(tmpdir(),'pact-'));
  let server,service,sockets,port=0,dropNext='create',dropped=0;
  async function start(){
    service=rooms(join(folder,'match.sqlite'));
    server=createServer();
    sockets=attachRooms(server,{...service,request(data,passive){
      const reply=service.request(data,passive);
      if(!passive&&dropNext===(data.type??data.op)){
        dropNext=null;dropped++;
        // Commit reaches durable storage, but the acknowledgement never reaches
        // the sending client. All other peers use normal pushed snapshots.
        const sender=[...sockets.clients].find(c=>data.token?c.auth?.token===data.token:!c.auth);
        assert.ok(sender,'sender to interrupt');sender.terminate();
      }
      return reply;
    }},'https://decadenceinc.com');
    server.listen(port,'127.0.0.1');
    await once(server,'listening');
    port=server.address().port;
  }
  async function stop(){
    for(const socket of sockets.clients)socket.terminate();
    await new Promise(done=>server.close(done));
    service.close();
  }
  const clients=[];
  t.after(async()=>{
    for(const c of clients)c.room.stop();
    if(server.listening)await stop();
    rmSync(folder,{recursive:true,force:true});
  });
  await start();
  // The test file has its own Node process. Use the browser room controller
  // with loopback WebSockets and independent in-memory seat closures.
  for(const name of ['localStorage','sessionStorage']){
    Object.defineProperty(globalThis,name,{value:{setItem(){}},configurable:true});
  }
  globalThis.document={documentElement:{hasAttribute:()=>true}};
  globalThis.location={protocol:'http:',host:'127.0.0.1:'+port};
  globalThis.WebSocket=class extends WebSocket{
    constructor(url){super(url,{origin:'https://decadenceinc.com'});}
  };
  const {enterRoom}=await import('../src/online.js');
  async function seat(name,code){
    const c={};
    c.room=await enterRoom(code?'join':'create',name,code,(_,game)=>{
      c.game=game;
    },()=>{},rows=>{c.game.pools=rows;},()=>{},'red');
    clients.push(c);
    return c;
  }
  const red=await seat('Ruby');assert.equal(dropped,1,'lost allocation reply recovered');
  dropNext='join';const blue=await seat('Sky',red.room.code);assert.equal(dropped,2,'lost join reply recovered');
  const both=fn=>clients.every(fn);
  await until(()=>both(c=>c.room.online));
  red.room.send('ready');blue.room.send('ready');
  await until(()=>both(c=>c.game?.phase==='reveal'));
  const [actor,rival]=red.game.actor?[blue,red]:[red,blue];
  actor.room.send('roll');
  await until(()=>both(c=>c.game.phase==='split'));
  const rows=structuredClone(actor.game.pools);
  rows[0].push(rows[1].pop());
  actor.room.draft(rows);
  await until(()=>rival.game.pools[0].length===rows[0].length);
  const revision=actor.room.revision;
  await stop();
  await until(()=>both(c=>!c.room.online));
  await start();
  await until(()=>both(c=>c.room.online));
  for(const c of clients){
    assert.deepEqual(c.game.pools,rows);
    assert.equal(c.room.revision,revision);
    assert.ok(!('deck' in c.game));
    assert.equal(c.game.activity.length,1);
  }
  actor.room.send('lockSplit',[rows]);
  await until(()=>both(c=>c.game.phase==='choose'));
  dropNext='choosePool';rival.room.send('choosePool',[0]);
  await until(()=>both(c=>c.game.phase==='resolve'&&c.room.online));
  assert.equal(dropped,3,'lost choice acknowledgement reconciled');
  assert.deepEqual(actor.game,rival.game);
  assert.deepEqual(actor.game.activity.map(m=>m.type),['roll','lockSplit','choosePool']);

  // Run the full release playtest on demand, using only the public room feed.
  if(process.env.PACT_PLAYTEST!=='1')return;
  const books=clients.map(()=>{const values=new Map();return {
    getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)
  };});
  for(let match=0;match<3;match++){
    const id=red.game.matchId;
    for(let step=0;step<400&&red.game.phase!=='complete';step++){
      const moves=dragonPlan(red.game);
      assert.ok(moves.length);
      for(const {type,args} of moves){
        const current=clients[red.game.actor],rev=current.room.revision;
        current.room.send(type,args);
        await until(()=>both(c=>c.room.revision>rev)||current.room.error);
        assert.equal(current.room.error,'',type+' · '+current.room.error);
        assert.deepEqual(red.game,blue.game);
      }
    }
    assert.equal(red.game.phase,'complete');
    const {totals,winner}=finalScore(red.game);
    console.log('Duel',match+1,'rounds',red.game.round,'score',totals,'winner',winner,'events',red.game.activity.length);
    for(const [seat,c] of clients.entries()){
      const row=summary(c.game,c.room.names,seat);
      assert.equal(saveRecord(books[seat],row),true);
      assert.equal(records(books[seat]).length,match+1);
      assert.deepEqual(c.room.wins,red.room.wins);
    }
    const over=red.room.wins.includes(2);
    {
      if(match===0){
        dropNext='rematch';red.room.send('rematch');
        await until(()=>both(c=>c.room.online&&c.room.votes.includes(red.room.seat)));
        assert.equal(dropped,4,'lost rematch acknowledgement reconciled');
        blue.room.send('rematch');
      }else{red.room.send('rematch');blue.room.send('rematch');}
      await until(()=>both(c=>c.game.phase==='reveal'&&c.game.matchId!==id));
      assert.deepEqual(red.game,blue.game);
      if(over){
        for(const c of clients)assert.deepEqual(c.room.wins,[0,0]);
        assert.ok(match>=1);
        return;
      }
      assert.equal(red.room.wins[winner],1);
    }
  }
  assert.fail("Series did not finish in three duels");
});
