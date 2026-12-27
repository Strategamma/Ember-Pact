import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {CELLS,adjacent} from '../src/data.js';
import {studyTerrain} from '../src/board-study.js';
import {boardGestures} from '../src/touch.js';
import {defaultView,frameHeight,viewAngle,minPitch,maxPitch,reliefCentre,setPerspective} from '../src/perspective.js';

const centres=CELLS.map(reliefCentre),anchor=new T.Vector3(0,.8,0);
test('island rises above water and adjacent relief stays traversable',()=>{
  const y=centres.map(p=>p.y);
  assert(Math.max(...y)-Math.min(...y)>1);
  CELLS.forEach((a,i)=>CELLS.forEach((b,j)=>{
    if(adjacent(a,b))assert(Math.abs(y[i]-y[j])<.35);
  }));
  assert.equal(viewAngle(0),minPitch);assert.equal(viewAngle(Math.PI),maxPitch);
});
test('two-finger turns send rotation without selecting a tile',()=>{
  const angles=[];
  const g=boardGestures({twist:true,tap(){assert.fail('tap during rotation');},transform:(a,b)=>angles.push(b.angle-a.angle)});
  g.down(1,{x:10,y:10});g.down(2,{x:60,y:10});
  g.move(2,{x:10,y:60});g.up(2,{x:10,y:60});g.up(1,{x:10,y:10});
  assert.deepEqual(angles,[Math.PI/2]);
});
for(const [w,h,left,top,right,bottom] of [
  [320,568,0,110,320,289],[390,844,0,140,390,495],
  [844,390,316,8,521,382],[1280,800,20,170,880,780]
]){
  test('perspective fits and picks every raised tile at '+w+'×'+h,()=>{
    const terrain=studyTerrain(centres);
    terrain.group.updateMatrixWorld(true);
    const camera=new T.PerspectiveCamera(42,w/h,.1,240),ray=new T.Raycaster();
    const views=[defaultView,...[minPitch,maxPitch].flatMap(pitch=>Array.from({length:8},(_,i)=>({pitch,yaw:i*Math.PI/4})))];
    for(const v of views){
      const fh=frameHeight(centres,anchor,v,(right-left)/(bottom-top));
      camera.setViewOffset(w,h,w/2-(left+right)/2,h/2-(top+bottom)/2,w,h);
      setPerspective(camera,anchor,v,fh*h/(bottom-top));
      centres.forEach((centre,i)=>{
        const p=centre.clone();p.y+=.39;
        const screen=p.clone().project(camera);
        const x=(screen.x+1)*w/2,y=(1-screen.y)*h/2;
        assert(x>=left&&x<=right&&y>=top&&y<=bottom);
        ray.setFromCamera(screen,camera);
        const hit=ray.intersectObjects(terrain.pickables,false)[0];
        assert.equal(hit.object.userData.cells[hit.instanceId],CELLS[i].id);
        assert(Math.abs(hit.point.y-p.y)<1e-5);
      });
    }
    terrain.dispose();
  });
}

import {focusScale} from '../src/perspective.js';
test('automatic focus keeps wide moves at island scale and leaves context around a preview',()=>{
  assert.equal(focusScale(26,34,220,80),1);
  assert.equal(focusScale(26,3,220,1),3.4);
  const level=focusScale(26,3,540,1);
  assert(Math.abs(level*540*Math.sqrt(3)/26-58)<.01);
  assert.equal(focusScale(26,3,540,1,4),4);
});
