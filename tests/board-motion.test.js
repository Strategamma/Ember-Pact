import {test} from 'node:test';
import assert from 'node:assert/strict';
import {flightPose,landingPose,shoreline} from '../src/board-motion.js';
import {tileRims} from '../src/island.js';
import {CELLS,adjacent} from '../src/data.js';

const centres=CELLS.map(c=>({x:Math.sqrt(3)*(c.q+c.r/2+.5)-5.2,z:c.r*1.5-10.5}));
test('coast follows the actual island perimeter with no internal seams',()=>{
  const loops=shoreline(centres);
  assert.equal(loops.length,1);
  const perimeter=CELLS.reduce((sum,c)=>sum+6-CELLS.filter(other=>adjacent(c,other)).length,0);
  assert.equal(loops[0].length,perimeter);
  for(const path of loops)path.forEach(([x,y],i)=>{
    const [a,b]=path[(i+1)%path.length];
    assert(Math.abs(Math.hypot(x-a,y-b)-1)<1e-6);
  });
});
test('all 84 rims share one mesh and leave the centres uncovered',()=>{
  const mesh=tileRims(centres),vertices=mesh.geometry.attributes.position;
  assert.equal(vertices.count,84*6*6);
  for(let i=0;i<vertices.count;i++){
    const c=centres[Math.floor(i/36)];
    const d=Math.hypot(vertices.getX(i)-c.x,vertices.getZ(i)-c.z);
    assert(d>.88&&d<.93);
  }
  mesh.material.dispose();mesh.geometry.dispose();
});
test('camera glides stop exactly at target with no overshoot or input mutation',()=>{
  const a=Object.freeze({x:-1,z:8,scale:4.8}),b=Object.freeze({x:4,z:-2,scale:.75});
  let previous=a;
  for(let i=-1;i<=105;i++){
    const p=flightPose(a,b,i/100);
    assert(p.x>=previous.x&&p.z<=previous.z&&p.scale<=previous.scale);
    previous=p;
  }
  assert.deepEqual(previous,b);
  assert.deepEqual(flightPose(a,b,-1),a);
});
test('paired landings settle at exactly the same rest pose even after frame drops',()=>{
  const rest={lift:0,size:1,tilt:0};
  assert(landingPose(0).lift>0);
  for(const i of [0,1]){
    for(let t=0;t<=450;t+=7){
      const pose=landingPose((t-85*i)/340);
      assert(pose.lift>=0&&pose.size>=.8&&pose.size<1.1);
    }
    assert.deepEqual(landingPose((440-85*i)/340),rest);
    assert.deepEqual(landingPose(1000),rest);
  }
});

test('die flights are visual only, clean up when interrupted and respect reduced motion',async t=>{
  const {createFeedback}=await import('../src/feedback.js');
  let reduced=false,starts=0,cancels=0;
  const copies=new Set();
  const layer={append:el=>copies.add(el),replaceChildren:()=>copies.clear()};
  const die={
    style:{},classList:{add(){}},setAttribute(){},removeAttribute(){},
    getBoundingClientRect:()=>({top:90,left:110,width:44,height:46}),
    cloneNode(){return {...this,style:{},remove(){copies.delete(this);}};},
    animate(){
      starts++;
      let reject;
      const finished=new Promise((_,fail)=>{reject=fail;});
      return {finished,cancel(){cancels++;reject(Error('cancelled'));}};
    }
  };
  globalThis.document={querySelector:()=>layer,addEventListener(){}};
  globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
  t.after(()=>{delete globalThis.document;delete globalThis.matchMedia;});
  const feedback=createFeedback({isReduced:()=>reduced});
  feedback.transfer(die,{top:10,left:0});
  assert.equal(copies.size,1);assert.equal(starts,2);
  reduced=true;feedback.stop();assert.equal(cancels,2);
  feedback.transfer(die,{top:20,left:0});
  assert.equal(copies.size,0);assert.equal(starts,2);
});
