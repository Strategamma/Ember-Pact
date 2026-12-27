import {coast} from '../src/coast.js';
import * as T from 'three';
import {CELLS} from '../src/data.js';
import {studyTerrain} from '../src/board-study.js';
import {reliefCentre} from '../src/perspective.js';
import {resourceModel} from '../src/resource-model.js';
import {mkdir} from 'node:fs/promises';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createHexKit} from '../design/ember-pact/components/hex-family-v2/hex-model.js';
import {REGIONS} from '../src/data.js';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend();}
};
await mkdir('design/ember-pact/components/hex-family-v2/models',{recursive:true});
const kit=createHexKit();
for(const r of REGIONS){
  const bytes=await new GLTFExporter().parseAsync(kit.create(r.id),{binary:true});
  const {scene}=await new GLTFLoader().parseAsync(bytes,'');
  assert.equal(scene.getObjectByName('face').material.color.getHexString(),r.color.slice(1));
  for(const part of ['rim','base','face'])assert(scene.getObjectByName(part).isMesh);
  await writeFile('design/ember-pact/components/hex-family-v2/models/'+r.id+'.glb',new Uint8Array(bytes));
  console.log(r.name,bytes.byteLength);
}
kit.dispose();

// Expand the instanced renderer into standard, shared glTF meshes for viewers.
const cells=CELLS.map(reliefCentre),terrain=studyTerrain(cells);
const scene=new T.Scene(),pieces=new Map();
CELLS.forEach((c,i)=>{
  const node=new T.Group();
  node.name='Hex_'+c.id.replace(':','_');
  node.userData={cell:c.id,region:c.region,resource:c.resource};
  scene.add(node);pieces.set(c.id,node);
  if(c.resource)node.add(resourceModel(c,cells[i]));
});
for(const batch of terrain.group.children){
  batch.userData.cells.forEach((id,i)=>{
    const part=new T.Mesh(batch.geometry,batch.material);
    part.name=batch.name;
    batch.getMatrixAt(i,part.matrix);
    part.matrix.decompose(part.position,part.quaternion,part.scale);
    pieces.get(id).add(part);
  });
}
scene.add(coast(cells));
const binary=await new GLTFExporter().parseAsync(scene,{binary:true});
const check=await new GLTFLoader().parseAsync(binary,'');
assert.equal(check.scene.children.filter(n=>n.userData.cell).length,84);
assert(check.scene.getObjectByName('Outer_reefs'));
for(const [type,count] of [['crate',6],['relic',12]])assert.equal(check.scene.children.filter(n=>n.userData.resource===type&&n.children.length===4).length,count);
await mkdir('output',{recursive:true});
await writeFile('output/Ember-Pact-Island.glb',new Uint8Array(binary));
console.log('3D island round-trip verified',binary.byteLength);
terrain.dispose();

// Portable versions of the same live meshes for art review.
const {fittings,plaque,stud,keycap,targetKey}=await import('../src/table-models.js');
const props=new T.Scene();
Object.values({...fittings(),target:targetKey(),stud:stud('stud',0x12404b),key:keycap('key',0x123844),button:plaque('jade',0x057554)}).forEach((object,i)=>{
  object.position.set(i%2?3.5:-3.5,7-3*Math.floor(i/2),0);
  props.add(object);
});
const pack=await new GLTFExporter().parseAsync(props,{binary:true});
const verified=await new GLTFLoader().parseAsync(pack,'');
assert.equal(verified.scene.children.length,14);
await writeFile('output/Ember-Pact-Props.glb',new Uint8Array(pack));
