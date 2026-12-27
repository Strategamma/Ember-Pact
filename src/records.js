import {finalScore} from './rules.js';
import {seriesOver} from './game-night.js';

export function seriesTally(s){
  const prior=s.series;
  const tally=Array.isArray(prior)&&prior.length===2&&prior.every(n=>n===0||n===1)?[...prior]:[0,0];
  if(s.phase==='complete')tally[finalScore(s).winner]++;
  return tally;
}
export function nextSeries(s){
  const wins=seriesTally(s);
  return seriesOver(wins)?[0,0]:wins;
}

// Match ids are independent of room credentials, board randomness and display names.
export function matchId(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
}
export function summary(s,names,seat=null){
  if(s.mode!=='duel'||s.phase!=='complete'||!s.matchId)return null;
  const {winner,regions,totals,reason}=finalScore(s);
  return {id:s.matchId,mode:seat!==null?'Room':s.bot===1?'Frost':'Shared',
    names:[...names],seat:s.bot===1?0:seat,winner,totals,reason,round:s.round,
    lands:regions.filter(r=>r.winner===0).map(r=>r.id),relics:s.players[0].relics};
}
const key='ember-records-v1';
function valid(m){
  return m&&typeof m.id==='string'&&['Room','Shared','Frost'].includes(m.mode)&&
    [0,1].includes(m.winner)&&[null,0,1].includes(m.seat)&&Number.isInteger(m.round)&&
    Array.isArray(m.names)&&m.names.length===2&&m.names.every(n=>typeof n==='string'&&n.length<=32)&&
    Array.isArray(m.totals)&&m.totals.length===2&&m.totals.every(Number.isInteger)&&
    Array.isArray(m.lands)&&Number.isInteger(m.relics)&&typeof m.reason==='string';
}
const empty=()=>({games:0,wins:0,best:0,soloWins:0,soloGames:0,lands:0,relics:0});
function count(total,m){
  if(m.seat!==null){
    total.games++;
    if(m.winner===m.seat)total.wins++;
    total.best=Math.max(total.best,m.totals[m.seat]);
  }
  if(m.mode==='Frost'){
    total.soloGames++;
    if(m.winner===0)total.soloWins++;
    total.lands=Math.max(total.lands,m.lands.length);
    total.relics=Math.max(total.relics,m.relics);
  }
  return total;
}
function ledger(storage){
  const saved=JSON.parse(storage.getItem(key)??'[]');
  const rows=Array.isArray(saved)?saved:saved?.rows;
  if(!Array.isArray(rows)||!rows.every(valid))throw Error('Invalid match records');
  const total=saved.total??rows.reduce(count,empty());
  if(!Object.keys(empty()).every(k=>Number.isSafeInteger(total[k])&&total[k]>=0))throw Error('Invalid totals');
  return {rows,total};
}
export function records(storage){return ledger(storage).rows;}
export function saveRecord(storage,m){
  if(!valid(m))return false;
  const {rows,total}=ledger(storage);
  if(rows.some(row=>row.id===m.id))return false;
  storage.setItem(key,JSON.stringify({rows:[m,...rows].slice(0,50),total:count(total,m)}));
  return true;
}
export function stats(storage){
  const {total}=ledger(storage);
  return {...total,feats:[
    ['Icebreaker','Defeat Frost',total.soloWins,1,'blue'],
    ['Cartographer','Hold four regions in one duel',total.lands,4,'progress'],
    ['Relic hunter','Find six relics in one duel',total.relics,6,'relics'],
    ['Dragon slayer','Win three duels against Frost',total.soloWins,3,'red']
  ]};
}

// Compare the same pairing even if the host changes clan colour.
export function rivalry(rows,match){
  const score=[0,0];
  const [a,b]=match.names;
  if(a===b)return null;
  for(const row of rows){
    if(row.mode!==match.mode)continue;
    const [red,blue]=row.names;
    if(red===a&&blue===b)score[row.winner]++;
    else if(red===b&&blue===a)score[1-row.winner]++;
  }
  return score;
}
