// All motion is sampled against a clock, independent of game state and FPS.
const unit=t=>Math.max(0,Math.min(1,t));
export function flightPose(from,to,progress){
  const t=unit(progress),a=t*t*(3-2*t);
  if(t===1)return {...to};
  return {
    x:from.x+(to.x-from.x)*a,
    z:from.z+(to.z-from.z)*a,
    scale:from.scale*Math.pow(to.scale/from.scale,a)
  };
}
export function landingPose(progress){
  const t=unit(progress);
  if(t===1)return {lift:0,size:1,tilt:0};
  if(t<.48){
    const fall=(t/.48)**2;
    return {lift:.78*(1-fall),size:.8+.2*fall,tilt:-.28*(1-fall)};
  }
  const bounce=Math.sin(Math.PI*(t-.48)/.52);
  return {lift:.09*bounce,size:1+.085*bounce,tilt:0};
}

// Shared edges have opposite directions. Remove them to trace only the coast.
export function shoreline(centres){
  const edges=new Map(),key=([x,y])=>Math.round(x*1000)+','+Math.round(y*1000);
  for(const {x,z} of centres){
    const corners=Array.from({length:6},(_,i)=>{
      const angle=Math.PI*(i+.5)/3;
      return [x+Math.cos(angle),z+Math.sin(angle)];
    });
    corners.forEach((p,i)=>{
      const q=corners[(i+1)%6];
      if(!edges.delete(key(q)+'/'+key(p)))edges.set(key(p)+'/'+key(q),[p,q]);
    });
  }
  const next=new Map([...edges.values()].map(([p,q])=>[key(p),q])),loops=[];
  while(next.size){
    const start=next.keys().next().value,path=[];
    let k=start;
    do{
      const p=next.get(k);
      if(!p)throw Error('Open island boundary');
      next.delete(k);path.push(p);k=key(p);
    }while(k!==start);
    loops.push(path);
  }
  return loops;
}
