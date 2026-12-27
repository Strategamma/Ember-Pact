// Every contact in a pinch belongs to the same gesture, even after one lifts.
export function boardGestures({transform,tap,twist=false}){
  const points=new Map();
  let origin,dragging;
  const pair=()=>{
    const [a,b]=points.values();
    return {...(twist?{angle:Math.atan2(b.y-a.y,b.x-a.x)}:{}),x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
  };
  const far=p=>Math.hypot(p.x-origin.x,p.y-origin.y)>8;
  return {
    down(id,p){
      if(!points.size){origin=p;dragging=false;}
      else dragging=true;
      points.set(id,p);
    },
    move(id,p){
      if(!points.has(id))return;
      const prev=points.size>1?pair():points.get(id);
      points.set(id,p);
      if(points.size>1){
        const next=pair();
        transform(prev,next,prev.d>4&&next.d>4?next.d/prev.d:1);
      }else if(dragging||far(p)){
        dragging=true;
        transform(prev,p,1);
      }
    },
    up(id,p){
      if(points.delete(id)&&!dragging&&!far(p))tap(p);
    },
    cancel(id){if(points.delete(id))dragging=true;},
    reset(){points.clear();}
  };
}

// Horizontal swipes still scroll a full source row. Pull down to pick up a die.
export function bindTributeDrag(root,enabled,drop){
  let held,blocked;
  function clear(){
    if(!held)return;
    held.bay?.classList.remove('drop-here');
    held.die.classList.remove('held');
    held.ghost?.remove();
    held=null;
  }
  const bayAt=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pile-target]');
  document.addEventListener('pointerdown',e=>{
    blocked=null;
    if(held){blocked=held.die;clear();return;}
    const die=e.target.closest('.assignment-source [data-item]:enabled, .paired .pool [data-item]:enabled');
    if(!die||!root.contains(die)||!enabled()||!e.isPrimary||e.button!==0)return;
    die.setPointerCapture(e.pointerId);
    held={die,id:e.pointerId,x:e.clientX,y:e.clientY};
  },true);
  document.addEventListener('pointermove',e=>{
    if(!held||held.id!==e.pointerId)return;
    const h=held;
    if(!h.die.isConnected||!enabled())return clear();
    if(!h.ghost){
      const dx=e.clientX-h.x,dy=e.clientY-h.y;
      if(Math.hypot(dx,dy)<9)return;
      blocked=h.die;
      if(Math.abs(dx)>Math.abs(dy)*1.5&&h.die.parentElement.scrollWidth>h.die.parentElement.clientWidth)return clear();
      h.ghost=h.die.cloneNode(true);
      h.ghost.removeAttribute('id');
      h.ghost.removeAttribute('data-item');
      h.ghost.inert=true;
      h.ghost.classList.add('carried');
      h.die.classList.add('held');
      root.append(h.ghost);
    }
    h.ghost.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0) translate(-50%,-110%) rotate(-6deg)';
    const bay=bayAt(e);
    if(bay&&bay===h.die.closest('[data-pile-target]')){h.bay?.classList.remove('drop-here');h.bay=null;return;}
    if(h.bay!==bay){
      h.bay?.classList.remove('drop-here');
      h.bay=bay;
      bay?.classList.add('drop-here');
    }
  });
  document.addEventListener('pointerup',e=>{
    if(!held||held.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-held.x,e.clientY-held.y)>=9)blocked=held.die;
    const {die,ghost}=held,bay=ghost&&bayAt(e);
    const from=ghost?.getBoundingClientRect();
    clear();
    if(bay&&bay!==die.closest('[data-pile-target]')&&enabled()&&die.isConnected)drop(die.dataset.item,Number(bay.dataset.pileTarget),from);
  });
  document.addEventListener('click',e=>{
    if(blocked&&e.detail&&blocked.contains(e.target)){e.stopImmediatePropagation();e.preventDefault();}
    blocked=null;
  },true);
  for(const type of ['pointercancel','lostpointercapture'])
    document.addEventListener(type,e=>{if(held?.id===e.pointerId)clear();});
  window.addEventListener('blur',clear);
  window.addEventListener('resize',clear);
}
