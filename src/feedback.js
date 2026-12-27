import {castDice} from './table-renderer.js';
import {tintRegions,projectReward} from './expedition.js';
import {relicProgress} from './engine.js';
import {territoryChanges} from './turn-summary.js';
import {regionStats,projected,finalScore} from './rules.js';
import {CELLS,PROJECTS,REGIONS} from './data.js';

// Presentation only: callbacks never execute game commands or delay their results.
export function createFeedback({name,isReduced}){
  const layer=document.querySelector('#game-fx'),banner=document.querySelector('#game-feedback');
  const moving=new Set();let previous=null,bannerTimer,worldRef;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>isReduced()||media.matches;
  function animate(el,frames,duration=240){
    if(!el||reduced())return;
    const a=el.animate(frames,{duration,easing:'cubic-bezier(.2,.8,.25,1)'});moving.add(a);
    a.finished.catch(()=>{}).finally(()=>moving.delete(a));return a;
  }
  let stopCast;
  function stop(){stopCast?.();for(const a of moving)a.cancel();moving.clear();layer.replaceChildren();worldRef?.stopEffects();}
  media.addEventListener('change',()=>{if(media.matches)stop();});
  function spark(x,y,color='#ffe5a5'){
    if(reduced()||layer.childElementCount>18)return;
    for(let i=0;i<5;i++){
      const dot=document.createElement('i');dot.className='game-spark';dot.style.cssText=`left:${x}px;top:${y}px;background:${color}`;layer.append(dot);
      const angle=i*Math.PI*2/5,dx=Math.cos(angle)*27,dy=Math.sin(angle)*27;
      const a=animate(dot,[{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.2)`,opacity:0}],420);
      if(a)a.finished.catch(()=>{}).finally(()=>dot.remove());else dot.remove();
    }
  }
  document.addEventListener('pointerdown',e=>{
    const b=e.target.closest('#app button,#sheet button,#home-shell button,#play-shell button');
    if(!b||b.disabled||reduced())return;
    const wave=document.createElement('i');wave.className='tap-wave';wave.style.left=e.clientX+'px';wave.style.top=e.clientY+'px';
    while(layer.childElementCount>18)layer.firstElementChild.remove();layer.append(wave);
    animate(wave,[{transform:'translate(-50%,-50%) scale(.4)',opacity:.85},{transform:'translate(-50%,-50%) scale(1.5)',opacity:0}],280)?.finished.catch(()=>{}).finally(()=>wave.remove());
  },{passive:true});
  function announce(text){
    clearTimeout(bannerTimer);banner.textContent=text;tintRegions(banner);banner.hidden=false;
    animate(banner,[{opacity:0,transform:'translateY(-6px) scale(.97)'},{opacity:1,transform:'none'}],260);
    bannerTimer=setTimeout(()=>{banner.hidden=true;banner.replaceChildren();},Math.min(5600,2000+text.length*22));
  }
  function pulse(el){animate(el,[{opacity:.55,transform:'scale(.96)'},{opacity:1,transform:'scale(1.035)'},{opacity:1,transform:'none'}],300);}
  function rewardTarget(selector){
    const button=document.querySelector(selector);
    return button?.getClientRects().length?button:document.querySelector('#menu');
  }
  function flyReward(point,kind){
    const goal=rewardTarget(kind==='crate'?'#boards':'#relics')?.getBoundingClientRect();
    if(reduced()||!goal?.width||!point)return;
    const dx=goal.left+goal.width/2-point.x,dy=goal.top+goal.height/2-point.y;
    const mote=document.createElement('i');
    mote.className='relic-flight '+kind;
    mote.style.left=point.x+'px';mote.style.top=point.y+'px';
    layer.append(mote);
    const flight=animate(mote,[
      {opacity:0,transform:'translate(-50%,-50%) scale(.45) rotate(45deg)'},
      {opacity:1,transform:'translate(-50%,-36px) scale(1.2) rotate(90deg)',offset:.28},
      {opacity:.95,transform:'translate('+dx*.55+'px,'+(dy*.52-55)+'px) rotate(160deg)',offset:.66},
      {opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(.4) rotate(225deg)'}
    ],640);
    flight?.finished.catch(()=>{}).finally(()=>mote.remove());
  }
  function celebrate(seat){
    if(reduced())return;
    const title=document.querySelector('.duel-victory');
    if(!title)return;
    animate(title,[{opacity:.4,transform:'translateY(9px) scale(.95)'},{opacity:1,transform:'none'}],460);
    animate(title.querySelector('.standard'),[
      {scale:'.45',rotate:'-18deg',opacity:0},{scale:'1.13',rotate:'6deg',opacity:1,offset:.62},{scale:'1',rotate:'0deg',opacity:1}
    ],740);
    animate(title.querySelector('.glint'),[{translate:'-90%',opacity:0},{translate:'0%',opacity:1},{translate:'95%',opacity:0}],1450);
    animate(title.querySelector('.victory-score'),[{opacity:0,scale:'.7'},{opacity:1,scale:'1.12'},{opacity:1,scale:'1'}],820);
    const palette=['#ffdf8d','#fff1d6',seat?'#71ceef':'#fc8761'];
    for(let i=0;i<24;i++){
      const dot=document.createElement('i'),side=i%2?1:-1;
      dot.className='game-spark victory-ember';
      dot.style.cssText='left:'+(side===1?5:95)+'%;top:64%;background:'+palette[i%3];
      layer.append(dot);
      const x=side*(10+(i*13)%40),y=20+(i*17)%34;
      animate(dot,[
        {opacity:0,transform:'translate(0,0)'},
        {opacity:1,offset:.15},
        {opacity:.95,transform:'translate('+x*.7+'vw,-'+y+'vh) rotate(240deg)',offset:.58},
        {opacity:0,transform:'translate('+x+'vw,-'+(y-18)+'vh) rotate(510deg)'}
      ],1260+(i%6)*105)?.finished.catch(()=>{}).finally(()=>dot.remove());
    }
  }
  function transfer(die,from){
    if(reduced())return;
    const end=die.getBoundingClientRect();
    const dx=from.left-end.left,dy=from.top-end.top;
    if(Math.hypot(dx,dy)<5)return;
    // A visual copy can cross scrolling rows. The real button stays interactive.
    const copy=die.cloneNode(true);
    copy.removeAttribute('id');copy.removeAttribute('data-item');
    copy.setAttribute('tabindex','-1');copy.inert=true;
    copy.classList.add('travelling');
    Object.assign(copy.style,{left:end.left+'px',top:end.top+'px',width:end.width+'px',height:end.height+'px'});
    layer.append(copy);
    const motion=animate(copy,[
      {transform:'translate('+dx+'px,'+dy+'px) rotate(-7deg)'},
      {transform:'translate('+dx*.43+'px,'+(dy*.5-12)+'px) rotate(5deg) scale(1.06)',offset:.5},
      {transform:'none'}
    ],255);
    motion?.finished.catch(()=>{}).finally(()=>copy.remove());
    animate(die,[{opacity:.19},{opacity:.19,offset:.65},{opacity:1}],255);
  }
  return {
    transfer,announce,
    capture:s=>({active:s.active,effect:s.effects[0],used:s.used.length,territory:Object.fromEntries(REGIONS.map(r=>[r.id,regionStats(s,r.id)])),final:s.firstEnd?.reason,board:new Set(Object.keys(s.board)),phase:s.phase,actor:s.actor,totals:[projected(s,0),projected(s,1)],points:s.players.map(p=>p.earned),relics:s.players.map(p=>p.relics),projects:s.players.map(p=>[...p.projects]),slots:Object.fromEntries(REGIONS.map(r=>[r.id,s.slots[r.id].length]))}),
    sync(s,{selected,poolChoice,rolling,preview,trayCollapsed}){
      if(reduced())stop();
      const now={preview,trayCollapsed,phase:s.phase,actor:s.actor,selected,poolChoice,rolling,active:s.active,source:s.effects[0]?.source,type:s.effects[0]?.type};
      if(previous){
        if(previous.trayCollapsed&&!trayCollapsed)
          animate(document.querySelector('#tray-content'),[{opacity:.35,transform:'translateY(10px)'},{opacity:1,transform:'none'}],170);
        if(now.phase!==previous.phase||now.type!==previous.type){
          animate(document.querySelector('#action-area'),[{opacity:.55,translate:'0 6px'},{opacity:1,translate:'0 0'}],180);
          if(now.phase!==previous.phase){clearTimeout(bannerTimer);banner.hidden=true;banner.replaceChildren();}
        }
        if(preview&&preview!==previous.preview&&!document.querySelector('#map-actions').hidden)
          animate(document.querySelector('#map-actions .hex-prompt'),[{opacity:.35,scale:'.9'},{opacity:1,scale:'1'}],165);
        if(now.phase!==previous.phase||now.source!==previous.source||now.type!==previous.type)animate(document.querySelector('#instruction'),[{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'none'}],210);
        if(now.actor!==previous.actor)pulse(document.querySelectorAll('#players .player')[now.actor]);
        if(now.selected&&now.selected!==previous.selected)pulse(document.querySelector(`[data-item="${now.selected}"]`));
        if(now.active&&now.active!==previous.active)pulse(document.querySelector(`[data-item="${now.active}"]`));
        if(now.phase==='choose'&&now.poolChoice!==null&&now.poolChoice!==previous.poolChoice)pulse(document.querySelector('.pool.chosen .pool-tab'));
        if(previous.rolling&&!now.rolling)pulse(document.querySelector('.source-caption'));
      }
      if(rolling&&!previous?.rolling)stopCast=castDice(document.querySelectorAll('.rolling .die:not(.tile)'),reduced);
      if(!rolling&&previous?.rolling)stopCast?.();
      previous=now;
    },
    committed(before,s,world){
      worldRef=world;
      const cells=Object.keys(s.board).filter(id=>!before.board.has(id)),changedRegions=new Set(cells.map(id=>CELLS.find(c=>c.id===id).region));
      for(const r of REGIONS)if(s.slots[r.id].length!==before.slots[r.id])changedRegions.add(r.id);
      for(const id of changedRegions)pulse(document.querySelector(`[data-region="${id}"]`));
      if(cells.length&&!reduced()){
        const leaders=new Map();
        for(const id of changedRegions){
          const winner=regionStats(s,id).winner;
          if(before.territory[id].winner!==winner)leaders.set(id,winner);
        }
        for(const [id,seat] of leaders){
          if(seat!==null&&before.territory[id].winner!==null){
            world?.flyover?.(seat);
            break;
          }
        }
        world?.popCells(cells,leaders,id=>{
          const p=world.project(id);
          if(!p||document.elementFromPoint(p.x,p.y)?.id!=='world')return;
          const reward=!s.board[id].blocked&&CELLS.find(c=>c.id===id).resource;
          spark(p.x,p.y,reward?'#ffca64':s.board[id].owner?'#92deff':'#ffb69c');
          if(reward)flyReward(p,reward);
        });
      }
      if(s.phase==='complete'&&s.mode==='duel'&&before.phase!=='complete'&&!reduced()){
        const score=finalScore(s);
        celebrate(score.winner);
        world?.salute(score.regions.filter(r=>r.winner===score.winner).map(r=>r.id),score.winner);
      }
      const rewards=changedRegions.size?territoryChanges(before.territory,s,name):[];
      for(const r of REGIONS){
        if(s.slots[r.id].length<=before.slots[r.id])continue;
        const owner=s.slots[r.id].at(-1);
        rewards.unshift('⚑ '+r.name+' · '+name(owner)+' reward now '+regionStats(s,r.id).reward[owner]);
        animate(document.querySelector('[data-region="'+r.id+'"] .region-reward'),[{scale:1},{scale:1.4,color:'#fff'},{scale:1}],520);
      }
      if(before.effect?.type==='repeat'&&(s.effects[0]?.source?.startsWith('Echo:')||REGIONS.some(r=>s.slots[r.id].length>before.slots[r.id])))rewards.unshift('Echo · original die unchanged');
      if(before.effect?.type==='shape'&&cells.length===2)rewards.unshift(before.effect.block?'Two hexes sealed':'Two zeros linked');
      if(before.effect?.type==='blockRelic'&&cells.length)rewards.unshift('Relic sealed · no points');
      for(let p=0;p<2;p++){
        const delta=projected(s,p)-before.totals[p];
        if(delta)animate(document.querySelector(`#players [data-score="${p}"] .live-total`),[
          {scale:1},{scale:1.15,color:delta>0?'#86ffcb':'#ff9f87',offset:.35},{scale:1}
        ],540);
        const gain=s.players[p].earned-before.points[p],relics=s.players[p].relics-before.relics[p];
        if(gain>0){rewards.push(`${name(p)} +${gain} point${gain===1?'':'s'}`);pulse(document.querySelectorAll('#players .player')[p]);}
        if(relics>0){
          const n=s.players[p].relics;
          rewards.push(name(p)+' · '+relicProgress(n));
          pulse(rewardTarget('#relics'));
        }
        for(let i=0;i<PROJECTS.length;i++)if(s.players[p].projects[i]>before.projects[p][i]){
          pulse(document.querySelector(`#project-${i}`));
          const n=s.players[p].projects[i],project=PROJECTS[i];
          const unlocked=n===project.cost;
          rewards.unshift(name(p)+' · '+project.name+' · '+(unlocked?'Unlocked '+projectReward(project):n+'/'+project.cost+' treasures'));
          if(unlocked){
            const trigger=rewardTarget('#boards .art');
            animate(trigger,[{scale:1},{scale:1.23,filter:'brightness(2) drop-shadow(0 0 5px gold)'},{scale:1}],640);
          }
          const crate=document.querySelector('#project-'+i+' .filled:nth-child('+n+')');
          animate(crate,[{scale:.4,rotate:'-25deg'},{scale:1.35,rotate:'9deg'},{scale:1,rotate:'0deg'}],420);
          pulse(rewardTarget('#boards'));
        }
      }
      if(s.phase==='complete'&&before.phase!=='complete')rewards.unshift(s.mode==='duel'?'The pact is decided!':'Practice round complete!');
      if(!before.final&&s.firstEnd)rewards.unshift('Final round · '+s.firstEnd.reason+'. Finish both piles.');
      if(rewards.length)announce(rewards.join(' · '));
    },
    stop,
  };
}
