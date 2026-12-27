import * as T from 'three';
import {shoreline} from './board-motion.js';

// Bake the colour beneath the moving shallows in world space.
export function islandWater(centres,study=false){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  ctx.translate(512,512);ctx.scale(24,24);
  const sea=ctx.createRadialGradient(-2,-3,1,0,0,20);
  sea.addColorStop(0,'#357a78');sea.addColorStop(.64,'#1d5259');sea.addColorStop(1,'#0e303b');
  ctx.fillStyle=sea;ctx.fillRect(-22,-22,44,44);
  const coast=new Path2D();
  for(const path of shoreline(centres)){
    coast.moveTo(...path[0]);
    for(const p of path.slice(1))coast.lineTo(...p);
    coast.closePath();
  }
  ctx.lineJoin=ctx.lineCap='round';
  for(const [width,color] of [[3.8,'#4ea8a314'],[2.2,'#54c6af24'],[1.1,'#70d4c43d'],[.46,'#c2f4da66'],[.18,'#0a3039aa']]){
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(coast);
  }
  if(study){
    ctx.strokeStyle='#49c2b22b';ctx.lineWidth=5;ctx.stroke(coast);
    ctx.strokeStyle='#95f4d84a';ctx.lineWidth=1.55;ctx.stroke(coast);
    ctx.strokeStyle='#d7fff588';ctx.lineWidth=.72;ctx.setLineDash([.46,.11,.09,.07]);ctx.stroke(coast);
    ctx.setLineDash([]);
  }
  ctx.fillStyle='#173f44';ctx.fill(coast);
  // Fixed seed keeps glints independent of dice and identical across reloads.
  let seed=47;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  ctx.lineWidth=.045;
  for(let i=0;i<520;i++){
    const x=random()*38-19,y=random()*38-19,len=.09+.46*random();
    ctx.strokeStyle=i%3?'#d0fff311':'#061e302b';
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+len*.5,y-.065,x+len,y);ctx.stroke();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.repeat.setScalar(200*24/1024);map.offset.setScalar((1-map.repeat.x)/2);
  const water=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({map,roughness:.94,color:study?'#95d1df':'#ffffff'}));
  water.rotation.x=-Math.PI/2;water.position.y=-.3;water.receiveShadow=true;
  return water;
}

// A single geometry catches a fine bevel highlight around all existing tops.
// The face centres keep the exact sRGB colours shared by the dice.
export function tileRims(centres){
  const positions=[],colors=[];
  for(const {x,z} of centres){
    const corner=(i,r)=>[x+r*Math.cos(Math.PI*(i+.5)/3),.39,z+r*Math.sin(Math.PI*(i+.5)/3)];
    for(let i=0;i<6;i++){
      const hue=new T.Color(i<2||i===5?'#18242b':'#fff3c9');
      const a=corner(i,.883),b=corner(i+1,.883),c=corner(i,.925),d=corner(i+1,.925);
      for(const v of [a,b,c,b,d,c]){positions.push(...v);colors.push(...hue.toArray());}
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.34,depthWrite:false}));
}

// A single batch of sun glints drifts over the sea during board movement.
// Opaque terrain masks the glints. Sampling never schedules a render.
export function seaGlints(centres){
  const marks=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({color:0xa5fff3,transparent:true,opacity:.6,depthWrite:false}),96);
  marks.frustumCulled=false;
  const points=centres.filter(p=>centres.filter(q=>q.distanceTo(p)<1.9).length<7);
  const obj=new T.Object3D();
  function sample(time){
    for(let i=0;i<marks.count;i++){
      const p=points[i%points.length],angle=Math.atan2(p.z,p.x)+Math.sin(i*9)*.76;
      const phase=i*3.7+time*.0022,d=1.2+(i%9)*.29+.17*Math.sin(phase);
      obj.position.set(p.x+Math.cos(angle)*d,-.26,p.z+Math.sin(angle)*d);
      const glint=Math.max(0,Math.cos(phase))**4;
      obj.scale.set(.22*glint,.012*glint,.05*glint);
      obj.updateMatrix();marks.setMatrixAt(i,obj.matrix);
    }
    marks.instanceMatrix.needsUpdate=true;
  }
  return {marks,sample};
}
