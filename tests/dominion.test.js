import test from 'node:test';
import assert from 'node:assert/strict';
import {CELLS,REGIONS} from '../src/data.js';
import {createPractice} from '../src/rules.js';
import {reliefCentre} from '../src/perspective.js';
import {shoreline} from '../src/board-motion.js';
import {frontiers,dominions,posts} from '../src/dominion.js';
import {gulls,shoals} from '../src/tides.js';

const points=CELLS.map(reliefCentre);
test('standards follow strength, including zero marks, ties and a takeover',()=>{
  const s=createPractice();
  s.board={};
  for(const {id} of REGIONS){
    const [a,b,c,d]=CELLS.filter(cell=>cell.region===id);
    const read=()=>dominions(s).find(r=>r.id===id);
    s.board[a.id]={owner:0,value:0};
    assert.deepEqual(read(),{id,winner:null,contested:false,tied:false});
    s.board[b.id]={owner:0,value:2};
    assert.equal(read().winner,0);
    s.board[c.id]={owner:1,value:2};
    assert.deepEqual(read(),{id,winner:null,contested:true,tied:true});
    s.board[d.id]={owner:1,value:1};
    const before=JSON.stringify(s);
    assert.deepEqual(read(),{id,winner:1,contested:true,tied:false});
    assert.equal(JSON.stringify(s),before);
  }
});
test('every coastal side appears once and interior borders have opposing rims',()=>{
  const edges=frontiers(points);
  assert.equal(edges.filter(e=>e.j<0).length,shoreline(points).flat().length);
  for(const {i,j,region} of edges){
    if(j<0)continue;
    assert.notEqual(CELLS[j].region,region);
    assert.ok(edges.some(e=>e.i===j&&e.j===i));
  }
  for(const {id} of REGIONS){
    const [x,z]=posts[id];
    const distances=points.map(p=>Math.hypot(x-p.x,z-p.z));
    assert.ok(Math.min(...distances)>1.4);
    assert.equal(CELLS[distances.indexOf(Math.min(...distances))].region,id);
  }
});
test('shore depth increases offshore and gull poses are reproducible when paused',()=>{
  const {data,width}=shoals([{x:0,z:0}]).image;
  const mid=width*width/2+width/2;
  assert.equal(data[mid],0);
  assert.ok(data[mid+20]>0&&data[mid+20]<255);
  assert.equal(data[mid+60],255);
  const flock=gulls();
  const pose=t=>{flock.sample(t);return flock.mesh.geometry.attributes.position.array.slice();};
  const start=pose(0);
  assert.notDeepEqual(pose(2),start);
  assert.deepEqual(pose(0),start);
});
