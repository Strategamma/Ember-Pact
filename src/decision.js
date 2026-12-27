import {pileRead,draftRead} from './draft-read.js';

const get=id=>document.getElementById(id);
export function showDecision(state,selected,world,rolling,player){
  const split=state.phase==='split';
  const read=split&&selected?draftRead(state,selected):null;
  world?.highlightRegion(read?.region??null);
  for(const badge of get('regions').querySelectorAll('[data-region]')){
    badge.classList.toggle('scouted',badge.dataset.region===read?.region);
  }
  const title=get('instruction'),context=get('turn-context');
  context.classList.toggle('scouting',!!read);
  context.setAttribute('aria-live',split?'polite':'off');
  if(state.phase==='reveal'){
    title.textContent='Split the dice. '+player(1-state.splitter)+' picks first.';
    context.textContent='Build two piles you’d be happy to keep.';
    if(!rolling)get('roll').innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><g transform="rotate(-12 12 12)"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="8" r="1.8"/><circle cx="16" cy="16" r="1.8"/><circle cx="12" cy="12" r="1.8"/></g></svg> Roll six dice';
  }
  if(!split&&state.phase!=='choose')return;
  const left=state.elements.length-state.pools.flat().length;
  if(!split)title.textContent='Take a pile and play first';
  else if(selected)title.textContent='Add to pile A or B';
  else if(left)title.textContent=left+' left · '+player(1-state.splitter)+' picks first';
  else title.textContent=state.pools.every(p=>p.length)?'Ready to lock your split?':'Give each pile an item';
  if(split)context.textContent=read?.text??(left?'Drag to sort, or tap an item and then A or B.':'Tap a piled item to move it across.');
  for(const [i,ids] of state.pools.entries()){
    const tab=get('pool-'+i),line=document.createElement('small');
    line.className='pile-read';
    line.textContent=ids.length?pileRead(state,ids):selected?'Tap to add':'Empty pile';
    tab.after(line);
    if(split)tab.textContent=i?'B':'A';
    tab.setAttribute('aria-description',line.textContent);
  }
}
