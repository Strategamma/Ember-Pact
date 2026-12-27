import {test} from 'node:test';
import assert from 'node:assert/strict';
import {skyDragon} from '../src/sky-dragon.js';
import {seaGlints} from '../src/island.js';
import {CELLS} from '../src/data.js';
import {reliefCentre} from '../src/perspective.js';
import {scoreBeat} from '../src/island-score.js';
import {Box3} from 'three';

test('both clan models articulate without invalid geometry or a changing mesh count',()=>{
  for(const seat of [0,1]){
    const {body,pose}=skyDragon(seat);
    let meshes=0;
    body.traverse(o=>{
      if(!o.isMesh)return;
      meshes++;
      const {position,normal,color}=o.geometry.attributes;
      assert.equal(position.count,normal.count);
      assert.equal(position.count,color.count);
      assert.ok(position.array.every(Number.isFinite));
    });
    assert.ok(meshes<=12);
    const heights=new Set();
    for(let i=0;i<=12;i++){
      pose(i/12,true);
      const box=new Box3().setFromObject(body);
      assert.ok(box.max.x>1&&box.min.x< -2);
      heights.add(box.max.y);
    }
    assert.ok(heights.size>3);
  }
});
test('water highlights share one reusable batch and no game state',()=>{
  const {marks,sample}=seaGlints(CELLS.map(reliefCentre));
  sample(0);const initial=marks.instanceMatrix.array.slice();
  sample(300);assert.notDeepEqual(marks.instanceMatrix.array,initial);
  sample(0);assert.deepEqual(marks.instanceMatrix.array,initial);
  assert.ok(initial.every(Number.isFinite));
});
test('the final round adds a pulse without changing the main melody',()=>{
  for(let beat=0;beat<32;beat++){
    const base=scoreBeat(beat,false),urgent=scoreBeat(beat,true);
    assert.ok(urgent.length>=base.length);
    for(const [note,duration,gain,attack] of urgent)assert.ok(note>0&&duration>attack&&gain<=.05);
  }
  assert.ok(scoreBeat(3,true).length>scoreBeat(3,false).length);
});

test('music is independent of effects, silences on hide and stops after scoring',async t=>{
  const {createScore}=await import('../src/island-score.js');
  let starts=0,closed=0;
  const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
  globalThis.AudioContext=class{
    currentTime=0;
    createOscillator(){return {frequency:{},connect:n=>n,start(){starts++},stop(){}};}
    createGain(){return {gain:param,connect(){}};}
    async close(){closed++;}
  };
  const music=createScore(false);
  t.after(()=>{music.enabled=false;delete globalThis.AudioContext;});
  music.scene('play');assert.equal(starts,0);
  music.enabled=true;assert.ok(starts>0);
  music.pause(true);assert.equal(closed,1);
  music.scene('final');music.pause(false);
  music.scene('quiet');assert.equal(closed,2);
  music.scene('play');music.enabled=false;assert.equal(closed,3);
});
