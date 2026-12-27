import {createHex} from './hex.js';
import {adjacent} from '../../../../src/data.js';
/** Roving native-button grid. All game actions belong to the consumer. */
export function createHexBoard(viewport,cells,{onIntent,onGesture=()=>{},size=76}={}){
 const abort=new AbortController(),signal=abort.signal,grid=document.createElement('div'),items=new Map(),positions=new Map();let active=cells[0]?.id,ignorePointer=false;
 grid.className='hex-grid';grid.setAttribute('role','grid');grid.setAttribute('aria-label','Hex map. Arrow keys move focus, Enter or Space activates, Escape cancels preview.');grid.setAttribute('aria-rowcount',String(Math.max(...cells.map(c=>c.r))+1));grid.setAttribute('aria-colcount',String(Math.max(...cells.map(c=>c.c))+1));viewport.append(grid);
 const rows=new Map();for(const c of cells){if(!rows.has(c.r)){const row=document.createElement('div');row.className='hex-row';row.setAttribute('role','row');row.setAttribute('aria-rowindex',String(c.r+1));grid.append(row);rows.set(c.r,row);}const slot=document.createElement('div');slot.className='hex-cell';slot.setAttribute('role','gridcell');slot.setAttribute('aria-selected',String(!!c.preview));slot.setAttribute('aria-colindex',String(c.c+1));const hex=createHex(c);slot.append(hex.element);rows.get(c.r).append(slot);items.set(c.id,{...hex,cell:c,slot});}
 function rove(id,focus=false){if(!items.has(id)||items.get(id).element.disabled)return;active=id;for(const [key,item]of items)item.element.tabIndex=key===id?0:-1;if(focus){items.get(id).element.focus({preventScroll:true});items.get(id).element.scrollIntoView({block:'nearest',inline:'nearest'});}}
 function layout(){const xs=cells.map(c=>c.q+c.r/2),min=Math.min(...xs),max=Math.max(...xs),step=size*.866;grid.style.width=`${(max-min)*step+size+16}px`;grid.style.height=`${Math.max(...cells.map(c=>c.r))*size*.75+size*1.2+16}px`;grid.style.setProperty('--hex-size',`${size}px`);for(const [r,row]of rows){row.style.top=`${r*size*.75+8}px`;row.style.zIndex=String(r+1);}for(const c of cells){const x=(c.q+c.r/2-min)*step+8;items.get(c.id).slot.style.left=`${x}px`;positions.set(c.id,{x,y:c.r*size*.75+8});}}
 grid.addEventListener('focusin',e=>{const item=[...items.values()].find(x=>x.element===e.target);if(item)rove(item.cell.id);},{signal});
 grid.addEventListener('hex-intent',e=>{if(e.detail.source==='pointer'&&ignorePointer){e.stopPropagation();return;}onIntent?.(e.detail);},{signal});
 grid.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;const current=[...items.values()].find(x=>x.element===e.composedPath()[0]);if(!current)return;
  let next;if(e.key==='Home'||e.key==='End'){const available=[...items.values()].filter(x=>!x.element.disabled);next=(e.key==='Home'?available[0]:available.at(-1))?.element;}
  else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
   // Pointy tile boxes overlap; use live inner-face anchors within axial neighbours.
   const r=current.element.querySelector('.hex-nav-anchor').getBoundingClientRect(),horizontal=['ArrowLeft','ArrowRight'].includes(e.key),forward=['ArrowRight','ArrowDown'].includes(e.key),near=horizontal?'left':'top',far=horizontal?'right':'bottom',crossNear=horizontal?'top':'left',crossFar=horizontal?'bottom':'right';
   const candidates=[...items.values()].filter(x=>!x.element.disabled&&adjacent(current.cell,x.cell)).map(x=>({element:x.element,rect:x.element.querySelector('.hex-nav-anchor').getBoundingClientRect()})).filter(x=>forward?x.rect[near]>=r[far]-1:x.rect[far]<=r[near]+1).map(x=>({...x,gap:forward?x.rect[near]-r[far]:r[near]-x.rect[far],offset:Math.abs((x.rect[crossNear]+x.rect[crossFar]-r[crossNear]-r[crossFar])/2),aligned:x.rect[crossNear]<r[crossFar]&&x.rect[crossFar]>r[crossNear]}));
   candidates.sort((a,b)=>Number(b.aligned)-Number(a.aligned)||(a.gap+2*a.offset)-(b.gap+2*b.offset));next=candidates[0]?.element;
  }
  if(next){e.preventDefault();rove(next.dataset.hex,true);}
 },{signal});
 const pointers=new Map();function invalidate(){if(!ignorePointer){ignorePointer=true;onGesture();}}
 viewport.addEventListener('pointerdown',e=>{if(!pointers.size)ignorePointer=false;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>1)invalidate();},{signal,passive:true});
 function track(e){const start=pointers.get(e.pointerId);if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)invalidate();}
 document.addEventListener('pointermove',track,{signal,passive:true});document.addEventListener('pointerup',e=>{track(e);pointers.delete(e.pointerId);},{signal,passive:true});document.addEventListener('pointercancel',e=>{if(pointers.has(e.pointerId))invalidate();pointers.delete(e.pointerId);},{signal,passive:true});
 window.addEventListener('blur',()=>{invalidate();pointers.clear();},{signal});
 layout();rove(active);
 return {element:grid,get(id){return items.get(id);},focus(id){rove(id,true);},update(id,patch){const item=items.get(id);if(!item)throw new TypeError('Unknown hex');item.update(patch);item.slot.setAttribute('aria-selected',String(!!item.getState().preview));if(item.element.disabled&&active===id)rove([...items.values()].find(x=>!x.element.disabled)?.cell.id);},setSize(value){if(!Number.isFinite(value)||value<64||value>112)throw new RangeError('Hex size must be64–112px');size=value;layout();rove(active,true);},getSize(){return size;},destroy(){abort.abort();for(const item of items.values())item.destroy();grid.remove();}};
}
