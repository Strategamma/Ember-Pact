// Prefer the last tap, keep both linked tokens clear and stay inside the map.
export function promptPosition(points,rect,width,height){
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const last=points.at(-1), pad=6;
  const left=rect.left+pad,right=rect.right-pad,top=rect.top+pad,bottom=rect.bottom-pad;
  const x=clamp(last.x,left+14,right-14);
  const y=clamp(last.y,top,bottom);
  const start=Math.min(...points.map(p=>p.y-p.radius))-10-height;
  const end=Math.max(...points.map(p=>p.y+p.radius))+10;
  const above=start>=top||end+height>bottom&&y>(top+bottom)/2;
  const px=clamp(x-width/2,left,right-width);
  return {left:Math.round(px),top:Math.round(clamp(above?start:end,top,bottom-height)),
    tip:Math.round(clamp(x-px,14,width-14)),above};
}

export function selectionVisible(points,rect){
  return points.every(p=>p.x>=rect.left&&p.x<=rect.right&&p.y>=rect.top&&p.y<=rect.bottom);
}

export function anchorPrompt(el,world,ids,rect){
  if(!ids.length||!el)return;
  const points=ids.map(id=>world.project(id));
  const refocus=el.querySelector('#map-refocus');
  if(refocus){
    const visible=selectionVisible(points,rect);
    refocus.hidden=visible;
    el.querySelector('#map-confirm').hidden=!visible;
    el.classList.toggle('off-map',!visible);
  }
  const {left,top,tip,above}=promptPosition(points,rect,el.offsetWidth,el.offsetHeight);
  el.style.left=left+'px';
  el.style.top=top+'px';
  el.style.setProperty('--tip',tip+'px');
  el.dataset.side=above?'above':'below';
}
