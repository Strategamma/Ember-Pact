import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import WebSocket from 'ws';
import {rooms} from '../server/rooms.mjs';
import {attachRooms} from '../server/socket.mjs';
import {ROOM_PROTOCOL} from '../src/room-protocol.js';
import {words} from '../server/words.mjs';

test('room words are unique and case-insensitive',()=>{
  assert.equal(words.length,new Set(words).size);
  assert.ok(words.every(w=>/^[A-Z]{5}$/.test(w)));
  const service=rooms();
  try{
    const codes=words.map(()=>service.request({op:'create',name:'Red'}).code);
    assert.equal(new Set(codes).size,words.length);
    assert.throws(()=>service.request({op:'create',name:'Third'}),/in use/);
    assert.throws(()=>service.request({op:'join',name:'Ash',code:'A1234'}),/five-letter/);
    assert.equal(service.request({op:'join',name:'Ash',code:' ember '}).code,'EMBER');
  }finally{service.close();}
});

test('WebSocket peers see the turn, pushed activity, disconnect and seat recovery',{timeout:8000},async t=>{
  const server=createServer(),service=rooms(),origin='https://decadenceinc.com';
  const wss=attachRooms(server,service,origin);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url='ws://127.0.0.1:'+server.address().port+'/room';
  t.after(async()=>{
    for(const c of wss.clients)c.terminate();
    await new Promise(r=>server.close(r));
    service.close();
  });
  const denied=new WebSocket(url,{origin:'https://other.invalid'});
  assert.match((await once(denied,'error'))[0].message,/403/);
  async function open(){
    const s=new WebSocket(url,{origin});
    await once(s,'open');return s;
  }
  const read=async s=>JSON.parse((await once(s,'message'))[0]).data;
  const send=(s,data)=>{const reply=read(s);s.send(JSON.stringify({protocol:ROOM_PROTOCOL,...data}));return reply;};
  const a=await open(),b=await open();
  const h=await send(a,{op:'create',name:'Ash'});
  assert.ok(words.includes(h.code));
  const welcome=read(a);
  const j=await send(b,{op:'join',code:h.code.toLowerCase(),name:'Frost'});
  const ready=await welcome;assert.ok(ready.online);assert.equal(ready.token,undefined);
  const reactions=Promise.all([once(a,'message'),once(b,'message')]);
  b.send(JSON.stringify({op:'signal',signal:'shield',seat:0}));
  for(const [message] of await reactions)assert.deepEqual(JSON.parse(message).reaction,{seat:1,signal:'shield'});
  const [turn,other]=j.game.actor?[b,a]:[a,b];
  const otherRoll=read(other);
  const roll=await send(turn,{op:'play',type:'roll',args:[],revision:j.revision});
  assert.deepEqual((await otherRoll).game,roll.game);
  assert.equal(roll.game.activity[0].actor,j.game.actor);
  assert.ok(!roll.game.deck);
  const piles=structuredClone(roll.game.pools);
  piles[1].push(piles[0].pop());
  const draft=once(other,'message');
  turn.send(JSON.stringify({op:'draft',revision:roll.revision,pools:piles}));
  assert.deepEqual(JSON.parse((await draft)[0]).draft.pools,piles);
  assert.throws(()=>service.request({op:'draft',code:h.code,token:j.game.actor?h.token:j.token,revision:roll.revision,pools:piles}),/split/);
  const locked=read(other);
  await send(turn,{op:'play',type:'lockSplit',args:[piles],revision:roll.revision});
  const picked=await locked;
  assert.deepEqual(picked.game.pools,piles);
  assert.equal(picked.game.actor,1-j.game.actor);
  const gone=read(a);b.close();assert.equal((await gone).online,false);
  const back=read(a),c=await open();
  const saved=await send(c,{op:'sync',token:j.token,code:j.code});
  assert.equal((await back).online,true);
  assert.deepEqual(saved.game,picked.game);
});

test('a blue host and red guest must both ready, including after a disconnect',t=>{
  const service=rooms();
  t.after(()=>service.close());
  const request=service.request;
  const h=request({op:'create',name:'Frost',clan:'blue',lobby:true});
  assert.equal(h.seat,1);
  const call=(player,op,more={})=>request({code:h.code,token:player.token,op,...more});
  assert.throws(()=>call(h,'ready'),/both/);
  const j=request({op:'join',name:'Ash',code:h.code,lobby:true});
  assert.deepEqual(j.names,['Ash','Frost']);
  assert.equal(j.game,undefined);
  assert.throws(()=>call(h,'play',{type:'roll',args:[],revision:j.revision}),/both/);
  assert.deepEqual(call(h,'ready').ready,[false,true]);
  service.disconnect(h.code,1);
  assert.throws(()=>call(j,'ready'),/both/);
  assert.deepEqual(call(h,'sync').ready,[false,true]);
  const match=call(j,'ready');
  assert.equal(match.game.phase,'reveal');
  assert.throws(()=>call(h,'ready'),/both/);
  assert.deepEqual(call(h,'signal',{seat:0,signal:'spark'}),{seat:1,signal:'spark'});
  assert.equal(call(h,'signal',{signal:'spark'}),null);
  assert.throws(()=>call(j,'signal',{signal:'unknown'}),/Unknown/);
  assert.equal(call(j,'sync').revision,match.revision);
});
