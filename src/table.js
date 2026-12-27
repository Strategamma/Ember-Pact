// CSS grid owns the board's dimensions. Only the canvas goes into this cell.
export function mountTable(app,controls){
  const get=selector=>app.querySelector(selector);
  const frame=document.createElement('section');
  frame.id='playfield';
  frame.setAttribute('aria-label','Island');
  const panel=document.createElement('section');
  panel.id='control-panel';
  panel.setAttribute('aria-label','Turn controls');
  const tools=document.createElement('div');
  tools.id='table-tools';
  tools.append(controls);
  // Keep the live counters mounted while the dialog body switches pages.
  document.querySelector('#sheet-body').before(get('.board-strip'));
  const dock=get('#dock');
  const notice=get('#game-feedback');
  const phase=get('.phase');
  phase.prepend(notice);
  const preview=get('#map-actions');
  panel.append(preview,dock,tools);
  controls.addEventListener('toggle',()=>{
    if(controls.open)tools.scrollIntoView({block:'nearest'});
  });
  app.append(frame,panel);
  const canvas=document.querySelector('#world');
  let onResize;
  const observer=new ResizeObserver(()=>onResize?.());
  observer.observe(frame);
  return {
    sync(playing,resize){
      onResize=resize;
      if(playing&&canvas.parentNode!==frame)frame.append(canvas);
      if(!playing&&canvas.parentNode===frame)document.body.prepend(canvas);
    },
    stageChanged(){
      panel.scrollTop=0;
      dock.scrollTop=0;
    }
  };
}

export function canvasBounds(canvas){
  const {left,top,width,height}=canvas.getBoundingClientRect();
  return {left,top,right:left+width,bottom:top+height};
}
export function viewWithinCanvas(rect,canvas){
  const {left,top}=canvas.getBoundingClientRect();
  return {left:(rect.left??0)-left,top:rect.top-top,right:(rect.right??canvas.clientWidth)-left,bottom:rect.bottom-top};
}
export function screenPoint(v,canvas){
  const rect=canvas.getBoundingClientRect();
  return {x:rect.left+(1+v.x)*rect.width/2,y:rect.top+(1-v.y)*rect.height/2};
}

export function pointerPoint(x,y,canvas){
  const rect=canvas.getBoundingClientRect();
  return {x:2*(x-rect.left)/rect.width-1,y:1-2*(y-rect.top)/rect.height};
}
