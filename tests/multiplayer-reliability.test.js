import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rooms} from '../server/rooms.mjs';
import {attachRooms} from '../server/socket.mjs';
import {ROOM_PROTOCOL} from '../src/room-protocol.js';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import WebSocket from 'ws';

const proof=n=>n.toString(16).padStart(64,'0');
const call=(service,seat,op,extra={})=>service.request({op,code:seat.code,token:seat.token,...extra});

test('lost create and join replies reconcile one private seat; a guessed code cannot take over',t=>{
  const service=rooms();t.after(()=>service.close());
  const create={op:'create',name:'Ash',clan:'blue',lobby:true,allocation:proof(1)};
  const a=service.request(create);service.disconnect(a.code,a.seat);
  const again=service.request(create);
  assert.deepEqual(again,a);
  const join={op:'join',name:'Flame',code:a.code,lobby:true,allocation:proof(2)};
  const b=service.request(join);service.disconnect(a.code,b.seat);
  assert.deepEqual(service.request(join),b);
  assert.throws(()=>service.request({...join,allocation:proof(3)}),/full/);
  assert.throws(()=>call(service,{...a,token:proof(3)},'sync'),/Invalid seat/);
  assert.equal(call(service,a,'sync').host,1);
});

test('host transfer is explicit, preserves seats, board and actor, and never permits a solo move',t=>{
  const service=rooms();t.after(()=>service.close());
  const a=service.request({op:'create',name:'Ash',clan:'blue',lobby:true});
  const b=service.request({op:'join',name:'Ember',code:a.code,lobby:true});
  assert.throws(()=>call(service,b,'transferHost'),/offline/);
  const ready=call(service,a,'ready');assert.equal(call(service,a,'ready').revision,ready.revision);
  service.disconnect(a.code,a.seat);
  const transferred=call(service,b,'transferHost');assert.equal(transferred.host,b.seat);
  assert.throws(()=>call(service,b,'ready'),/both/);
  assert.equal(call(service,a,'sync').host,b.seat);
  const game=call(service,b,'ready');assert.equal(game.game.phase,'reveal');
  const actor=game.game.actor===a.seat?a:b;
  const rolled=call(service,actor,'play',{type:'roll',args:[],revision:game.revision});
  service.disconnect(a.code,b.seat);
  const second=call(service,a,'transferHost');assert.equal(second.host,a.seat);
  assert.deepEqual(second.game,rolled.game);
  assert.throws(()=>call(service,a,'play',{type:'lockSplit',args:[rolled.game.pools],revision:second.revision}),/both/);
  assert.equal(call(service,b,'sync').host,a.seat);
  assert.deepEqual(call(service,a,'sync').game,rolled.game);
});

test('idle cleanup never removes a connected room but frees expired disconnected reservations',t=>{
  let time=0;const service=rooms(':memory:',()=>time);t.after(()=>service.close());
  const a=service.request({op:'create',name:'Live'}),b=service.request({op:'create',name:'Idle'});
  time=8*86400000;call(service,a,'sync');
  service.request({op:'create',name:'Fresh'});
  assert.equal(call(service,a,'sync').code,a.code);
  assert.throws(()=>call(service,b,'sync'),/unavailable|Invalid seat/);
});

test('resuming a seat replaces the old socket, leaves the other player online, and stale moves cannot commit', {timeout:8000},async t=>{
  const service=rooms(),server=createServer(),origin='https://decadenceinc.com';
  const wss=attachRooms(server,service,origin);server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(async()=>{for(const c of wss.clients)c.terminate();await new Promise(r=>server.close(r));service.close();});
  async function open(){const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/room',{origin});await once(ws,'open');return ws;}
  const request=async(ws,data)=>{const read=once(ws,'message');ws.send(JSON.stringify({protocol:ROOM_PROTOCOL,...data}));return JSON.parse((await read)[0]);};
  const old=await open();
  const rejected=await request(old,{protocol:ROOM_PROTOCOL-1,op:"create",name:"Old"});
  assert.match(rejected.error,/version|update|refresh/i);old.close();
  const a=await open(),b=await open(),a2=await open();
  const {data:h}=await request(a,{op:'create',name:'Red'});
  const peerJoined=once(a,'message');const {data:j}=await request(b,{op:'join',name:'Blue',code:h.code});await peerJoined;
  const oldClosed=once(a,'close');const peerNotice=once(b,'message');
  const {data:resumed}=await request(a2,{op:'sync',code:h.code,token:h.token});
  assert.equal((await oldClosed)[0],4009);assert.equal(resumed.seat,h.seat);assert.deepEqual(resumed.game,j.game);
  assert.equal(JSON.parse((await peerNotice)[0]).data.online,true);
  const actor=j.game.actor===0?a2:b,peer=actor===a2?b:a2;
  const otherRoll=once(peer,'message');const {data:rolled}=await request(actor,{op:'play',type:'roll',args:[],revision:j.revision});await otherRoll;
  assert.equal(rolled.game.activity.length,1);
  const duplicate=await request(actor,{op:'play',type:'roll',args:[],revision:j.revision});assert.match(duplicate.error,/changed/);
  const {data:sync}=await request(actor,{op:'sync'});assert.deepEqual(sync.game,rolled.game);
  await delay(20);
});
