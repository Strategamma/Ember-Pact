import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {studyTerrain,surveyLight} from '../src/board-study.js';
import {CELLS,REGIONS} from '../src/data.js';
import {study} from '../src/study-flag.js';

const centres=CELLS.map(c=>new T.Vector3(Math.sqrt(3)*(c.q+c.r/2+.5)-5.2,0,c.r*1.5-10.5));
test('review stays opt-in and batches three surfaces per region',()=>{
  assert(!study);
  const kit=studyTerrain(centres);
  assert.equal(kit.group.children.length,18);
  for(const r of REGIONS){
    const face=kit.group.getObjectByName(r.id+'-face');
    assert.equal(face.count,14);
    assert.equal(face.material.color.getHexString(),r.color.slice(1));
    const bounds=['base','rim','face'].map(part=>{
      const geometry=kit.group.getObjectByName(r.id+'-'+part).geometry;
      geometry.computeBoundingBox();return geometry.boundingBox;
    });
    assert(bounds[0].max.y>=bounds[1].min.y);
    // The unlit face sits 0.005 above the lit cap to avoid depth fighting.
    assert(Math.abs(bounds[2].max.y-bounds[1].max.y-.005)<.00001);
  }
  kit.dispose();
});
for(const [width,height] of [[320,568],[390,844],[844,390],[1280,800]]){
  test('all 84 A05 top centres resolve to their real hex at '+width+'x'+height,()=>{
    const kit=studyTerrain(centres);
    kit.group.updateMatrixWorld(true);
    const cam=new T.OrthographicCamera(-12*width/height,12*width/height,12,-12,.1,200);
    cam.position.set(0,32,23);cam.lookAt(0,0,0);cam.updateMatrixWorld(true);
    const ray=new T.Raycaster();
    centres.forEach((p,i)=>{
      const pos=p.clone();pos.y=.39;pos.project(cam);
      ray.setFromCamera(pos,cam);
      const hit=ray.intersectObjects(kit.pickables,false)[0];
      assert.equal(hit.object.userData.cells[hit.instanceId],CELLS[i].id);
    });
    kit.dispose();
  });
}
test('survey lights skip taken relics and end without modifying the board',()=>{
  const lights=surveyLight(centres),id=CELLS.find(c=>c.resource==='relic').id;
  const board=Object.freeze({[id]:{owner:1,value:2}});
  lights.sample(.25,board,id);assert(lights.group.visible);
  assert.equal(lights.group.children[0].count,33);
  lights.sample(1,board,id);assert(!lights.group.visible);lights.dispose();
});
