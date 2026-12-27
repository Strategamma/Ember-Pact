import * as T from 'three';
import {createHexKit,TOP} from '../design/ember-pact/components/hex-family-v2/hex-model.js';
import {CELLS,REGIONS} from './data.js';

// The model origin is below the face. Keep its surface on the existing play plane.
export function studyTerrain(centres){
  const kit=createHexKit(),group=new T.Group(),pickables=[];
  const matrix=new T.Matrix4();
  for(const region of REGIONS){
    const indices=CELLS.flatMap((c,i)=>c.region===region.id?[i]:[]);
    for(const part of ['base','rim','face']){
      const mesh=new T.InstancedMesh(kit.geometries[part],kit.materials.get(region.id)[part],indices.length);
      mesh.name=region.id+'-'+part;
      mesh.userData.cells=indices.map(i=>CELLS[i].id);
      mesh.castShadow=mesh.receiveShadow=part!=='face';
      indices.forEach((index,j)=>{
        const {x,y,z}=centres[index];
        // Stretch only the rock below the bevel, all the way down to sea level.
        matrix.makeScale(1,part==='base'?1+y/.49:1,1);
        matrix.setPosition(x,.39-TOP+y,z);
        mesh.setMatrixAt(j,matrix);
      });
      if(part!=='base')pickables.push(mesh);
      group.add(mesh);
    }
  }
  return {group,pickables,dispose(){group.children.forEach(o=>o.dispose());kit.dispose();}};
}

export function surveyLight(centres){
  const group=new T.Group(),points=[];
  for(let i=0;i<CELLS.length;i++){
    if(CELLS[i].resource!=='relic')continue;
    const {x,y,z}=centres[i];
    points.push({y,x:x+.24,z:z-.24,id:CELLS[i].id});
  }
  const gold=new T.MeshBasicMaterial({color:'#ffda80',transparent:true,depthWrite:false});
  const flecks=new T.InstancedMesh(new T.OctahedronGeometry(.06),gold,points.length*3);
  flecks.frustumCulled=false;
  const edge=new T.Mesh(new T.RingGeometry(.91,1,6,1,Math.PI/6),
    new T.MeshBasicMaterial({color:'#fff1b6',transparent:true,side:T.DoubleSide,depthWrite:false}));
  edge.rotation.x=-Math.PI/2;
  group.add(flecks,edge);
  group.visible=false;
  const transform=new T.Matrix4();
  function sample(t,board,focus){
    group.visible=t>=0&&t<1;
    if(!group.visible)return;
    const index=CELLS.findIndex(c=>c.id===focus);
    edge.visible=index!==-1&&!board[focus];
    if(edge.visible){
      edge.position.copy(centres[index]);edge.position.y+=.45;
      edge.scale.setScalar(.63+.47*Math.min(1,t*3));
      edge.material.opacity=Math.max(0,1-t*3);
    }
    let count=0;
    gold.opacity=Math.sin(Math.PI*t);
    for(let i=0;i<points.length;i++){
      const p=points[i];if(board[p.id])continue;
      for(let j=0;j<3;j++){
        const a=i*2+j*2.09+t*4,r=.13+.17*t;
        transform.makeScale(1,1.7,1);
        transform.setPosition(p.x+Math.sin(a)*r,p.y+.68+t*.65+.12*j,p.z+Math.cos(a)*r);
        flecks.setMatrixAt(count++,transform);
      }
    }
    flecks.count=count;flecks.instanceMatrix.needsUpdate=true;
  }
  return {group,sample,dispose(){flecks.dispose();for(const obj of [flecks,edge]){obj.geometry.dispose();obj.material.dispose();}}};
}
