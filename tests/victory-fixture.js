import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import {encodeSession,decodeSession} from '../src/session.js';
import {cellById} from '../src/data.js';
import {assignDefault} from './fixtures.js';
export function fixture(random,playNumbers=false){
 const s=R.createDuel(()=>random);let before;
 for(let guard=0;s.phase!=='complete'&&guard<1500;guard++){
  if(s.phase==='reveal')R.roll(s,()=>playNumbers?.45:0);
  else if(s.phase==='split'){assignDefault(s);R.lockSplit(s);}
  else if(s.phase==='choose')R.choosePool(s,0);
  else if(s.phase==='handoff')R.acceptHandoff(s);
  else if(s.phase==='roundEnd')R.nextRound(s);
  else if(R.currentEffect(s)?.type==='blockRelic')R.blockRelic(s,R.legalRelics(s)[0]);
  else if(s.active){
    const effect=R.currentEffect(s),normal=playNumbers&&effect?.type==='place'&&s.active!=='tile';
    const connected=normal&&R.legalCells(s).find(id=>!cellById(id).resource);
    const start=normal&&!connected&&R.legalCells(s,true).find(id=>!cellById(id).resource);
    if(connected||start)R.place(s,connected||start,!!start);else R.skipElement(s);
  }
  else if(R.remaining(s).length)R.selectElement(s,R.remaining(s)[0]);
  else {before=structuredClone(s);R.finishPool(s);}
 }
 assert.equal(s.phase,'complete');
 const raw=encodeSession(before,['Crimson Ash','Glacier Frost'],{});
 assert(decodeSession(raw));
 return {raw,score:R.finalScore(s)};
}
