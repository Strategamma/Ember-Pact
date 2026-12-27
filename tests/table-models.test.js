import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {fittings,plaque,stud,keycap,targetKey} from '../src/table-models.js';
import {resourceModel} from '../src/resource-model.js';
import {CELLS} from '../src/data.js';

test('studio produces volumetric, coloured, reusable meshes',()=>{
  const all=fittings(),copies=fittings();
  for(const [id,mesh] of Object.entries(all)){
    assert.notEqual(mesh,copies[id]);
    assert.equal(mesh.geometry,copies[id].geometry);
    assert.equal(mesh.geometry.attributes.position.count,mesh.geometry.attributes.color.count);
    const size=new Box3().setFromObject(mesh).getSize(new Vector3());
    assert.ok(Math.min(...size.toArray())>.1,id);
  }
  assert.ok(new Box3().setFromObject(plaque('test',0x145346)).getSize(new Vector3()).x>6);
});
test('all 18 collectibles sit on their own hex, with an independent transform',()=>{
  const pieces=CELLS.filter(c=>c.resource).map(c=>resourceModel(c,new Vector3()));
  assert.equal(new Set(pieces.map(m=>m.name)).size,18);
  assert.equal(new Set(pieces.map(m=>m.geometry)).size,2);
  for(const piece of pieces){
    const {min,max}=new Box3().setFromObject(piece);
    assert.ok(min.y>=.399&&min.y<=.401);
    assert.ok(Math.max(-min.x,max.x,-min.z,max.z)<.85);
    assert.ok(max.y>1);
  }
});

test('small button models keep a raised face within the studio crop',()=>{
  for(const [model,w,h] of [[stud('round-test',0x12404b),2.23,2.23],[keycap('key-test',0x123844),2.448,2.04],[targetKey(),2.12,2.12]]){
    model.rotation.x=-.075;
    const {min,max}=new Box3().setFromObject(model);
    assert.ok(min.x>=-w/2&&max.x<=w/2,model.name);
    assert.ok(min.y>=-h/2&&max.y<=h/2,model.name);
    assert.ok(max.z-min.z>.3);
  }
});
