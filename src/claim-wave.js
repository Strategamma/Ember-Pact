import * as T from 'three';
import {CELLS} from './data.js';

const colours=[new T.Color('#ff5634'),new T.Color('#42bcff')],gold=new T.Color('#ffde87');
export function waveAlpha(ms,delay){
  const t=(ms-delay)/470;
  if(t<=0||t>=1)return 0;
  return t<.18?t/.18:((1-t)/.82)**2;
}

// A single transparent draw over the relief. Feather the light inward from
// the perimeter, leaving the centres and the counter faces unobstructed.
export function claimWave(centres){
  const geometry=new T.BufferGeometry(),positions=[],indices=[];
  for(const {x,y,z} of centres){
    const base=positions.length/3;
    for(const radius of [.15,.81,.94])for(let i=0;i<6;i++){
      const angle=Math.PI*(i+.5)/3;
      positions.push(x+radius*Math.cos(angle),y+.436,z+radius*Math.sin(angle));
    }
    for(const offset of [base,base+6])for(let i=0;i<6;i++){
      const a=offset+i,b=offset+(i+1)%6;
      indices.push(a,b,a+6,a+6,b,b+6);
    }
  }
  const tint=new T.BufferAttribute(new Float32Array(positions.length/3*4),4).setUsage(T.DynamicDrawUsage);
  geometry.setIndex(indices);
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',tint);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
  mesh.material.forceSinglePass=true;
  mesh.visible=false;
  let targets=[];
  function prepare(ids,leaders){
    const origins=CELLS.flatMap((c,i)=>ids.includes(c.id)?[centres[i]]:[]);
    tint.array.fill(0);
    targets=[];
    CELLS.forEach((c,i)=>{
      if(!leaders.has(c.region)&&!ids.includes(c.id))return;
      const colour=colours[leaders.get(c.region)]??gold;
      // An empty origin list sweeps the winning territories from shore to shore.
      const distance=origins.length?Math.min(...origins.map(p=>p.distanceTo(centres[i]))):c.r*.55;
      targets.push({base:i*18,colour,delay:163+Math.min(430,distance*47)});
    });
  }
  function sample(ms){
    mesh.visible=false;
    for(const {base,colour,delay} of targets){
      const a=waveAlpha(ms,delay);
      if(a)mesh.visible=true;
      for(let j=6;j<18;j++){
        const v=j<12?colour:gold;
        tint.setXYZW(base+j,v.r,v.g,v.b,a*(j<12?.85:.35));
      }
    }
    tint.needsUpdate=true;
    return targets.some(t=>ms<t.delay+470);
  }
  return {mesh,prepare,sample};
}
