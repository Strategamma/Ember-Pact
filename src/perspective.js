import * as T from 'three';
import {CELLS,adjacent} from './data.js';

export const defaultView={yaw:-.19,pitch:Math.PI*.249};
export const minPitch=40*Math.PI/180,maxPitch=82*Math.PI/180;
const radius=40;
export const viewAngle=(pitch)=>T.MathUtils.clamp(pitch,minPitch,maxPitch);

// Each inland terrace is one graph step higher. A low ridge runs along the
// island, so even the steepest neighbour still has a visible playing surface.
const neighbours=CELLS.map(c=>CELLS.filter(other=>adjacent(c,other)));
const depth=new Map();
CELLS.forEach((c,i)=>{if(neighbours[i].length<6)depth.set(c.id,0);});
for(let level=1;depth.size<CELLS.length;level++){
  CELLS.forEach((c,i)=>{
    if(!depth.has(c.id)&&neighbours[i].some(n=>depth.get(n.id)===level-1))depth.set(c.id,level);
  });
}
export function elevation(c){
  return .12+.215*depth.get(c.id)+.5*Math.exp(-((c.r-5)**2)/19);
}
export function reliefCentre(c){
  return new T.Vector3(Math.sqrt(3)*(c.q+c.r/2+.5)-5.2,elevation(c),c.r*1.5-10.5);
}
export function orbitVector(view){
  const {pitch,yaw}=view;
  return new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
}
// Project the edge and prop clearance of each tile onto the focal plane.
// This lets a rotated long island fit both a portrait phone and a wide monitor.
export function frameHeight(positions,anchor,view,aspect){
  const dir=orbitVector(view),right=new T.Vector3(Math.cos(view.yaw),0,-Math.sin(view.yaw));
  const up=new T.Vector3().crossVectors(dir,right);
  const delta=new T.Vector3();
  let half=0;
  for(const p of positions){
    for(const h of [-.3,p.y+1.2]){
      delta.copy(p);delta.y=h;delta.sub(anchor);
      const k=radius/(radius-dir.dot(delta)-1);
      half=Math.max(half,k*(Math.abs(delta.dot(right))+1.1)/aspect,k*(Math.abs(delta.dot(up))+1.1));
    }
  }
  return half*2;
}
export function setPerspective(camera,anchor,view,heightAtTarget){
  camera.fov=2*Math.atan(heightAtTarget/(2*radius))*180/Math.PI;
  camera.position.copy(anchor).addScaledVector(orbitVector(view),radius);
  camera.lookAt(anchor);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

// Project both sides of the real island, including prop clearance. A tall
// island extends further towards the near camera edge than the far one.
export function islandFrame(points,anchor,view,aspect){
  const normal=orbitVector(view),right=new T.Vector3(Math.cos(view.yaw),0,-Math.sin(view.yaw));
  const up=new T.Vector3().crossVectors(normal,right);
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  const v=new T.Vector3();
  for(const p of points){
    for(const y of [p.y+.2,p.y+1.18]){
      v.set(p.x,y,p.z).sub(anchor);
      const k=radius/(radius-normal.dot(v)-1);
      const x=v.dot(right),z=v.dot(up);
      l=Math.min(l,(x-1.06)*k);r=Math.max(r,(x+1.06)*k);
      b=Math.min(b,(z-1.06)*k);t=Math.max(t,(z+1.06)*k);
    }
  }
  return {height:Math.max((r-l)/aspect,t-b),x:(r+l)/2,y:(b+t)/2};
}
// Use the device viewport, never the space left over by the dice tray.
export function phoneView(width,height){
  return Math.min(width,height)<=700;
}
export function openingView(aspect,width=Infinity,height=Infinity){
  if(phoneView(width,height)&&height>=width)return {yaw:0,pitch:.87};
  // Interpolate the island silhouette between upright and broadside. A tray
  // resize must never cross a hard rotation breakpoint.
  const stops=[[.7,0,.87],[.8,0,.76],[.88,.08,.74],[1,.43,.76],
    [1.15,.74,.82],[1.35,.95,.86],[1.6,1.15,.86],[2,1.4,.86]];
  const ratio=T.MathUtils.clamp(aspect,stops[0][0],stops.at(-1)[0]);
  const i=stops.findIndex(([limit])=>limit>=ratio);
  const [a,y,p]=stops[Math.max(0,i-1)], [b,yaw,pitch]=stops[i];
  const t=a===b?0:(ratio-a)/(b-a);
  return {yaw:T.MathUtils.lerp(y,yaw,t),pitch:T.MathUtils.lerp(p,pitch,t)};
}

// Avoid enlarging a single hex until it fills most of a short phone screen.
// The estimate is the projected flat-to-flat width at the camera target.
export function focusScale(fitHeight,required,viewportHeight,count,current=1){
  const readable=fitHeight*58/(Math.sqrt(3)*Math.max(1,viewportHeight));
  const cap=count===1?Math.max(current,Math.min(3.4,readable)):3.4;
  return T.MathUtils.clamp(fitHeight/required,1,cap);
}
