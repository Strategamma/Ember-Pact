import {CELLS,REGIONS,RELIC_REWARDS} from './data.js';
import {currentEffect,finalScore,regionStats} from './rules.js';

export function territoryChanges(before,s,name){
  const notes=[];
  for(const r of REGIONS){
    const prior=before[r.id],now=regionStats(s,r.id);
    if(prior.winner===now.winner){
      if(now.winner!==null&&prior.award[now.winner]!==now.award[now.winner])
        notes.push(r.name+' now worth '+now.award[now.winner]+' pts for '+name(now.winner));
    }else if(now.winner===null)notes.push(r.name+' tied · neither clan scores');
    else notes.push(name(now.winner)+(prior.winner===null?' leads ':' overtakes in ')+r.name+' · '+now.award[now.winner]+' pts at stake');
  }
  return notes;
}

export function standings(s,name){
  const {totals}=finalScore(s);
  const gap=Math.abs(totals[0]-totals[1]);
  if(!gap)return 'Level at '+totals[0]+(s.phase==='complete'?' points each.':' projected points each.');
  const leader=totals[0]>totals[1]?0:1;
  if(s.phase==='complete')return name(leader)+' finished ahead '+totals[leader]+'–'+totals[1-leader]+'.';
  return name(leader)+' leads '+totals[leader]+'–'+totals[1-leader]+' on projected points.';
}

export function victorySummary(score){
  const {winner:w,totals,earned,relics}=score,l=1-w;
  if(totals[w]===totals[l])return relics[w]===relics[l]
    ?'Points and relics tied. Triggering the final round broke the tie.'
    :'Tied on points. Relics broke the tie, '+relics[w]+'–'+relics[l]+'.';
  const gap=totals[w]-totals[l],bank=earned[w]-earned[l],land=gap-bank;
  const margin=gap+' point'+(gap===1?'':'s');
  if(bank<0)return 'A '+land+'-point regional advantage overcame a '+(-bank)+'-point deficit on relics and powers.';
  if(land<0)return 'Relics and powers gave a '+bank+'-point edge, enough to overcome a '+(-land)+'-point regional deficit.';
  if(!land)return 'Regions were even. Relics and powers decided it by '+margin+'.';
  if(!bank)return 'Relics and powers were even. Regions decided it by '+margin+'.';
  return 'Won by '+margin+' with '+land+' more from regions and '+bank+' more from relics and powers.';
}

// Keep stable board order within each group. The engine supplies legal IDs.
export function targetGroups(s,ids){
  const legal=new Set(ids),effect=currentEffect(s),groups=new Map();
  for(const c of CELLS){
    if(!legal.has(c.id))continue;
    const key=c.resource??'open';
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(c);
  }
  const blocks=effect.block||effect.type==='blockRelic';
  const reward=RELIC_REWARDS[s.players[s.actor].relics]??0;
  return ['relic','crate','open'].filter(k=>groups.has(k)).map(key=>({
    title:key==='open'?'Open ground':key==='crate'?(blocks?'Treasure · lost when blocked':'Treasure · advance a project'):
      blocks?'Relics · no reward':effect.type==='shape'?'Relics · collect in placement order':'Relics · +'+reward+' pts each',
    cells:groups.get(key)
  }));
}
