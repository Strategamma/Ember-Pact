import assert from 'node:assert/strict';
import http from 'node:http';import https from 'node:https';import tls from 'node:tls';import WebSocket from 'ws';
import {setTimeout as sleep} from 'node:timers/promises';
import {dragonPlan} from '../src/dragon.js';import {finalScore} from '../src/rules.js';
const proxy=process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
const agent=proxy?new https.Agent():undefined;
if(agent)agent.createConnection=(opts,cb)=>{
 const target=opts.host+':'+(opts.port||443);
 const req=(proxy.protocol==='https:'?https:http).request({hostname:proxy.hostname,port:proxy.port,method:'CONNECT',path:target,headers:{Host:target},agent:false});
 req.once('connect',(res,socket,head)=>{if(res.statusCode!==200){socket.destroy();return cb(new Error('Proxy status '+res.statusCode));}if(head.length)socket.unshift(head);const secure=tls.connect({socket,servername:opts.host});secure.once('secureConnect',()=>cb(null,secure));secure.once('error',cb);});req.once('error',cb);req.end();
};
const sockets=[];
globalThis.WebSocket=class extends WebSocket {constructor(url){super(url,{origin:'https://decadenceinc.com',agent,handshakeTimeout:15000});sockets.push(this);}};
globalThis.document={documentElement:{hasAttribute:()=>true}};
globalThis.location={protocol:'https:',host:'ember-pact-rooms.onrender.com'};
const storage=new Map();for(const k of ['localStorage','sessionStorage'])Object.defineProperty(globalThis,k,{value:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)},configurable:true});
const {enterRoom}=await import('../src/online.js');
const clients=[];
async function until(check,label,ms=20000){const end=Date.now()+ms;while(Date.now()<end){if(check())return;await sleep(25);}throw Error('Timeout: '+label);}
async function seat(name,code,clan){const c={signals:[]};c.room=await enterRoom(code?'join':'create',name,code,(_,game)=>c.game=game,()=>{},p=>{if(c.game)c.game.pools=p;},s=>c.signals.push(s),clan);clients.push(c);return c;}
const both=predicate=>clients.every(predicate);
try{
 const red=await seat('QA Ruby',null,'red'),redKey=storage.get('ember-room-seat-v1'),blue=await seat('QA Ice',red.room.code);
 assert.match(red.room.code,/^[A-Z]{5}$/);await until(()=>both(c=>c.room.online),'paired room');console.log('Live production: create/join and five-letter code PASS');
 red.room.send('ready');blue.room.send('ready');await until(()=>both(c=>c.game?.phase==='reveal'),'ready');
 red.room.signal('spark');await until(()=>blue.signals.length>0,'live signal');console.log('Ready, signal PASS');
 const actor=clients[red.game.actor];actor.room.send('roll');await until(()=>both(c=>c.game?.phase==='split'),'roll');
 const rows=structuredClone(actor.game.pools);rows[0].push(rows[1].pop());actor.game.pools=rows;actor.room.draft(rows);
 await until(()=>both(c=>JSON.stringify(c.game.pools)===JSON.stringify(rows)),'draft');console.log('Live dice synchronization PASS');
 const before=red.room.revision;red.room.stop();await until(()=>!blue.room.online,'host disconnected',40000);assert.equal(blue.room.send('roll'),false);
 blue.room.send('transferHost');await until(()=>blue.room.host===blue.room.seat,'host transfer');
 storage.set('ember-room-seat-v1',redKey);red.room=await enterRoom('sync','',null,(_,game)=>red.game=game,()=>{},p=>{if(red.game)red.game.pools=p;},s=>red.signals.push(s),'red');
 await until(()=>both(c=>c.room.online&&c.room.connected),'reconnect');assert.equal(red.room.revision,before+1);assert.equal(red.room.host,blue.room.seat);assert.deepEqual(red.game,blue.game);console.log('Disconnect, host transfer, paused actions, same-seat reconnect PASS');
 let steps=0;let round=0;
 while(red.game.phase!=='complete'&&steps<500){
  const moves=dragonPlan(red.game);assert.ok(moves.length);
  for(const {type,args} of moves){
   const current=clients[red.game.actor],rev=current.room.revision;
   assert(current.room.send(type,args),type+' blocked');await until(()=>both(c=>c.room.revision>rev)||current.room.notice,'command '+type);
   assert.equal(current.room.notice,'',type+': '+current.room.notice);assert.deepEqual(red.game,blue.game);steps++;
  }
  if(red.game.round!==round){round=red.game.round;console.log('Production duel round',round,'moves',steps);}
 }
 assert.equal(red.game.phase,'complete');const score=finalScore(red.game);assert.deepEqual(score,finalScore(blue.game));
 console.log('Production full duel PASS',JSON.stringify({rounds:red.game.round,moves:steps,totals:score.totals,winner:score.winner}));
 const id=red.game.matchId;red.room.send('rematch');await until(()=>both(c=>c.room.votes.includes(red.room.seat)),'rematch vote');
 blue.room.send('rematch');await until(()=>both(c=>c.game.phase==='reveal'&&c.game.matchId!==id),'rematch consensus');assert.deepEqual(red.game,blue.game);console.log('Production mutual rematch PASS');
}catch(e){console.error(e);process.exitCode=1;}finally{for(const c of clients)c.room.stop();agent?.destroy();}
