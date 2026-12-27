const strokes={
  treasure:'M3 10V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v12H3V10h18M9 10v5h6v-5M7 3v7m10-7v7',
  link:'M10 15 8 17a4 4 0 1 1-6-6l4-4a4 4 0 0 1 6 0M14 9l2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0M8 12h8',
  ban:'M5 5l14 14M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0',
  gem:'M3 9l4-5h10l4 5-9 12zm0 0h18M9 9l3 12 3-12-3-5z',
  spark:'m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
  dice:'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3M8 8h.3M12 12h.3M16 16h.3',
  pickPile:'M2 5h8v14H2zM14 5h8v14h-8zM4 9h4m8 0h4',
  hex:'M12 2 21 7v10l-9 5-9-5V7zm-4 10 3 3 5-6',
  crown:'M3 6l5 5 4-8 4 8 5-5-2 11H5zm3 15h12',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  install:'M6 2h12v20H6zM12 5v9m-4-4 4 4 4-4M10 19h4',
  home:'M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9',
  sound:'M3 9h4l5-5v16l-5-5H3zm13-1q4 4 0 8m3-11q7 7 0 14',
  settings:'M3 6h5m4 0h9M3 18h10m4 0h4M8 3v6m8 6v6M3 12h11m4 0h3m-5-3v6',
  exit:'M10 3H4v18h6m-2-9h13m-5-5 5 5-5 5',
  duel:'M3 3l4 1 13 13-3 3L4 7 3 3zm11 17 6-6m-3 3 4 4M14 8l4-4 3-1-1 4-4 4M3 21l7-7m-6 0 6 6',
  shield:'M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM8 12l3 3 5-6',
  flag:'M5 22V3m0 1q4-3 8 0t7 0v10q-3 3-7 0t-8 0',
  signal:'M2 8a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8 16a6 6 0 0 1 8 0M12 20h.01',
  skip:'M5 5v14l10-7zM19 5v14',
  history:'M3 3v7h7M3 10a9 9 0 1 1 1 7M12 7v6l4 2',
  enter:'M12 3h8v18h-8M3 12h12m-5-5 5 5-5 5',
  undo:'M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12h-3',
  lock:'M7 10V7a5 5 0 1 1 10 0v3M5 10h14v11H5zM12 14v3',
  down:'m5 9 7 7 7-7', up:'m5 15 7-7 7 7',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .3-1 2M12 17h.01',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 8h.01M12 12v5',
  check:'m4 12 5 5L20 6', close:'M6 6l12 12M18 6 6 18',
  menu:'M4 6h16M4 12h16M4 18h16', next:'M4 12h16m-7-7 7 7-7 7'
};
export const icon=name=>`<svg class="control-icon" data-symbol="${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${strokes[name]}"/></svg>`;

// Measure before render replaces the buttons, then slide the other pieces
// into their new slots. The flying piece has its own separate animation.
export function measureTrays(area){
  return new Map(Array.from(area.querySelectorAll('.pool [data-item]'),el=>[el.dataset.item,el.getBoundingClientRect()]));
}
export function settleTrays(area,old,moved){
  for(const el of area.querySelectorAll('.pool [data-item]')){
    const id=el.dataset.item;
    if(id===moved||!old.has(id))continue;
    const start=old.get(id),end=el.getBoundingClientRect();
    const dx=start.left-end.left,dy=start.top-end.top;
    if(Math.hypot(dx,dy)<2)continue;
    el.animate([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],
      {duration:205,easing:'cubic-bezier(.2,.8,.25,1)'});
  }
}

export function trayDirection(dx,dy,collapsed){
  if(Math.abs(dy)<24||Math.abs(dy)<Math.abs(dx)*1.3)return null;
  return (dy>0)===collapsed?null:dy>0;
}

export function bindTraySwipe(phase,isCollapsed,toggle){
  let start;
  phase.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||e.target.closest('#phase-info'))return;
    start={x:e.clientX,y:e.clientY,id:e.pointerId};
    e.target.setPointerCapture(e.pointerId);
  });
  phase.addEventListener('pointerup',e=>{
    if(start?.id!==e.pointerId)return;
    const result=trayDirection(e.clientX-start.x,e.clientY-start.y,isCollapsed());
    start=null;
    if(result!==null){
      // Capture only the synthetic click that follows this swipe.
      const cancel=click=>{if(click.detail)click.stopImmediatePropagation();};
      phase.addEventListener('pointerdown',()=>phase.removeEventListener('click',cancel,true),{once:true});
      phase.addEventListener('click',cancel,{once:true,capture:true});
      setTimeout(()=>phase.removeEventListener('click',cancel,true),350);
      toggle();
    }
  });
  phase.addEventListener('pointercancel',()=>{start=null;});
}
