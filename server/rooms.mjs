import {sameClan} from '../src/entry.js';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomInt,createHash} from 'node:crypto';
import {signals,seriesOver} from '../src/game-night.js';
import {finalScore,createDuel} from '../src/rules.js';
import {playCommand} from '../src/engine.js';
import {dealSplit} from '../src/phone.js';

const hash=t=>createHash('sha256').update(t).digest('hex');
const random=()=>randomInt(0x100000000)/0x100000000;
const requireThat=(condition,message)=>{if(!condition)throw Error(message);};
import {words} from './words.mjs';
import {recordMove} from '../src/activity.js';
const token=()=>randomBytes(32).toString('hex');
const newMatch=()=>({...createDuel(random),matchId:randomBytes(16).toString('hex')});
const actions={roll:0,lockSplit:1,choosePool:1,selectElement:1,place:2,markCrate:1,markRegions:1,repeatDie:1,blockRelic:1,commitShape:2,returnItem:0,skipElement:0,acknowledgeImpossible:0,finishPool:0,nextRound:0};

function apply(s,seat,{type,args}){
  requireThat(seat===s.actor,'Wait for your turn.');
  requireThat(typeof type==='string'&&Object.hasOwn(actions,type)&&Array.isArray(args)&&args.length===actions[type],'Invalid command.');
  if(type==='roll')args=[random];
  if(type==='lockSplit'){
    const [rows]=args;
    requireThat(Array.isArray(rows)&&rows.length===2&&rows.every(Array.isArray),'Invalid piles.');
    s.pools=structuredClone(rows);args=[];
  }
  if(type==='markRegions'||type==='commitShape')requireThat(Array.isArray(args[0]),'Choose a pair.');
  if(['place','commitShape'].includes(type))requireThat(typeof args[1]==='boolean','Invalid start.');
  if(['markCrate','choosePool'].includes(type))requireThat(Number.isInteger(args[0]),'Invalid selection.');
  const before={...s};
  playCommand(s,{type,args},seat);
  if(type==='roll')dealSplit(s);
  if(s.phase==='handoff')playCommand(s,{type:'acceptHandoff'},s.actor);
  recordMove(s,before,{type,args},seat);
}

// One authority owns both seats. No client hosts the match or sees future tiles.
export function rooms(path=':memory:',now=Date.now){
  const db=new DatabaseSync(path);
  db.exec('CREATE TABLE IF NOT EXISTS matches(code TEXT PRIMARY KEY, body TEXT, updated INTEGER)');
  const load=db.prepare('SELECT body FROM matches WHERE code=?');
  const save=db.prepare('INSERT OR REPLACE INTO matches VALUES(?,?,?)');
  const reactions=new Map(),seen=new Map();
  const expired=db.prepare('SELECT code FROM matches WHERE updated<?');
  const remove=db.prepare('DELETE FROM matches WHERE code=?');
  const findAllocation=db.prepare("SELECT code FROM matches WHERE json_extract(body, '$.keys[0]')=? OR json_extract(body, '$.keys[1]')=? LIMIT 1");
  function request(data,passive=false){
    const {op}=data;
    const time=now();
    let code=String(data.code||'').trim().toUpperCase();
    const allocating=op==='create'||op==='join';
    const proof=allocating&&data.allocation!==undefined?data.allocation:null;
    requireThat(proof===null||typeof proof==='string'&&/^[a-f0-9]{64}$/.test(proof),'Invalid allocation.');
    const digest=proof?hash(proof):null;
    const existing=op==='create'&&digest?findAllocation.get(digest,digest):null;
    if(existing)code=existing.code;
    if(op==='create'&&!existing){
      for(const row of expired.all(time-7*86400000)){
        if((seen.get(row.code)||[]).some(t=>t!==null&&time-t<15000))continue;
        remove.run(row.code);seen.delete(row.code);reactions.delete(row.code);
      }
      const used=new Set(db.prepare('SELECT code FROM matches').all().map(row=>row.code));
      const available=words.filter(word=>!used.has(word));
      requireThat(available.length,'All room words are in use. Try again later.');
      code=available[randomInt(available.length)];
    }
    const legacy=op!=='join'&&/^[A-F0-9]{10}$/.test(code);
    requireThat(legacy||words.includes(code),'Enter the five-letter word shown on the host screen.');
    let room=JSON.parse(load.get(code)?.body??'null'),seat,key;
    const recovered=allocating&&digest&&room?room.keys.indexOf(digest):-1;
    if(recovered>=0){
      // Retry with the same private proof to recover the already allocated seat.
      seat=recovered;key=proof;
    }else if(allocating){
      const name=typeof data.name==='string'?data.name.trim():'';
      requireThat(name&&name.length<=32,'Enter a clan name up to 32 characters.');
      if(op==='create'){
        for(const [id,times] of seen)if(times.every(t=>t===null||time-t>=15000))seen.delete(id);
        requireThat(!room,'Try creating again.');
        reactions.delete(code);
        room={names:[null,null],keys:[null,null],host:data.clan==='blue'?1:0,revision:0,game:null,votes:[],
          ready:data.lobby?[false,false]:null,wins:[0,0]};
      }
      requireThat(room,'Room not found. Check the word with your friend.');
      requireThat(room.names.filter(Boolean).length<2,'Room is full. Resume with the original device if already seated.');
      requireThat(!room.names.some(other=>other&&sameClan(other,name)),'That clan name is already taken. Choose a different name.');
      seat=op==='create'?(data.clan==='blue'?1:0):(room.names[0]?1:0);
      key=proof??token();room.keys[seat]=hash(key);room.names[seat]=name;
      if(op==='join'&&!room.ready)room.game=newMatch();
      room.revision++;
    }else{
      requireThat(room&&typeof data.token==='string','Room unavailable.');
      seat=room.keys.indexOf(hash(data.token));requireThat(seat>=0,'Invalid seat.');
      requireThat(['sync','play','rematch','draft','ready','signal','transferHost'].includes(op),'Unknown request.');
    }
    const presence=seen.get(code)??[null,null];
    const online=presence[1-seat]!==null&&time-presence[1-seat]<15000;
    room.wins??=[0,0];
    room.host??=room.names[0]?0:1;
    if(op==='transferHost'){
      requireThat(!online&&room.host!==seat&&room.names[room.host],'Host transfer is available only when the host is offline.');
      room.host=seat;room.revision++;
    }
    if(op==='signal'){
      requireThat(online&&room.game&&typeof data.signal==='string'&&Object.hasOwn(signals,data.signal),'Unknown signal.');
      const times=reactions.get(code)??[-Infinity,-Infinity];
      if(time-times[seat]<1800)return null;
      times[seat]=time;reactions.set(code,times);
      return {seat,signal:data.signal};
    }
    if(op==='ready'){
      requireThat(online&&room.ready&&!room.game,'Waiting for both players.');
      if(!room.ready[seat]){
        room.ready[seat]=true;
        if(room.ready.every(Boolean))room.game=newMatch();
        room.revision++;
      }
    }
    if(op==='draft'){
      const game=room.game,rows=data.pools;
      requireThat(online&&game?.phase==='split'&&game.actor===seat&&data.revision===room.revision,'Wait for your split.');
      requireThat(Array.isArray(rows)&&rows.length===2&&rows.every(row=>Array.isArray(row)&&row.length>0),'Both piles need an item.');
      const pieces=rows.flat();
      requireThat(pieces.length===7&&game.elements.every(e=>pieces.includes(e.id)),'Invalid draft.');
      // Store the last valid arrangement before broadcasting. Sorting
      // changes neither the turn revision nor the committed activity log.
      game.pools=rows;
      save.run(code,JSON.stringify(room),time);
      presence[seat]=time;
      return {code,revision:room.revision,pools:rows};
    }
    if(op==='play'||op==='rematch'){
      requireThat(online&&room.game,'Waiting for both players.');
      // Both screens may vote on the same result before the first vote arrives.
      const pairedVote=op==='rematch'&&room.votes.includes(1-seat)&&data.revision===room.revision-1;
      requireThat(data.revision===room.revision||pairedVote,'Match changed. Syncing…');
      if(op==='play'){
        requireThat(room.game.phase!=='complete','Duel already finished.');
        apply(room.game,seat,data);
        if(room.game.phase==='complete')room.wins[finalScore(room.game).winner]++;
      }
      else{
        requireThat(room.game.phase==='complete','Finish the duel first.');
        if(!room.votes.includes(seat))room.votes.push(seat);
        if(room.votes.length===2){
          if(seriesOver(room.wins))room.wins=[0,0];
          room.game=newMatch();room.votes=[];
        }
      }
      room.revision++;
    }
    if(op!=='sync'&&recovered<0)save.run(code,JSON.stringify(room),time);
    if(!passive){presence[seat]=time;seen.set(code,presence);}
    const reply={code,seat,token:key,online,host:room.host,revision:room.revision,names:room.names,votes:room.votes,ready:room.ready,wins:room.wins};
    if(data.revision!==room.revision&&room.game){
      const {deck,...visible}=room.game;
      reply.game=visible;
    }
    return reply;
  }
  return {request,disconnect(code,seat){const presence=seen.get(code);if(presence)presence[seat]=null;},close:()=>db.close()};
}
