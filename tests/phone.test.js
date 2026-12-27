import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {dealSplit,moveRecord,restoreOrder,draftMarkup} from '../src/phone.js';
import {canLock,execute} from '../src/engine.js';
import {createDuel,createPractice,roll,moveItem} from '../src/rules.js';
import {encodeSession,decodeSession} from '../src/session.js';
import {CELLS} from '../src/data.js';
import {islandFrame,openingView,reliefCentre,setPerspective} from '../src/perspective.js';
import {studyTerrain} from '../src/board-study.js';
import {coast} from '../src/coast.js';

test('two trays deal the guided pieces, preserving each original face and partially sorted saves',()=>{
  const s=createPractice();roll(s);
  const before=structuredClone(s.elements);
  dealSplit(s);
  assert.deepEqual(s.pools,[['d3','d2','d1'],['d5','d0','d4','tile']]);
  assert.deepEqual(before,s.elements);
  const markup=draftMarkup(s,e=>'<i>'+e.id+'</i>',null,false,0);
  assert.equal(markup.match(/<i>/g).length,7);
  assert.match(markup,/undo-split[^>]*disabled/);
  s.pools=[['tile'],[]];dealSplit(s);assert.deepEqual(s.pools,[['tile'],[]]);
});
test('all 126 nonempty splits allow lock, recover, and undo every move in order',()=>{
  for(let mask=1;mask<127;mask++){
    const s=createDuel();roll(s);dealSplit(s);
    const start=structuredClone(s.pools),history=[];
    const planned=s.elements.map(({id},i)=>({id,to:(mask>>i)&1})).filter(m=>!s.pools[m.to].includes(m.id));
    while(planned.length){
      const i=planned.findIndex(({id,to})=>moveRecord(s,id,to));
      assert(i>=0);
      const [{id,to}]=planned.splice(i,1);
      history.push(moveRecord(s,id,to));execute(s,{type:'moveItem',args:[id,to]});
    }
    assert(canLock(s));
    const restored=decodeSession(encodeSession(s,['Red','Blue'],{})).state;
    assert.deepEqual(restored.pools,s.pools);
    for(const [i,pile] of s.pools.entries())if(pile.length===1)assert.equal(moveRecord(s,pile[0],1-i),null);
    execute(restored,{type:'lockSplit'});assert.equal(restored.actor,1-restored.splitter);
    execute(restored,{type:'choosePool',args:[1]});assert.equal(restored.phase,'handoff');
    execute(restored,{type:'acceptHandoff'});assert.equal(restored.phase,'resolve');
    for(const record of history.reverse()){
      moveItem(s,record.id,record.from);restoreOrder(s,record);
    }
    assert.deepEqual(s.pools,start);
  }
});
test('opening frame includes all hexes and has clear centre hits across portrait and landscape',()=>{
  const points=CELLS.map(reliefCentre),anchor=new T.Vector3(0,.8,0);
  const kit=studyTerrain(points),reef=coast(points),ray=new T.Raycaster();
  for(const [w,h,screenW,screenH] of [[320,234,320,568],[390,487,390,844],[390,606,390,844],[320,168],[320,205],[375,320],[390,410],[390,470],[390,615],[430,504],[660,780],[1030,760]]){
    const aspect=w/h,view=openingView(aspect,screenW,screenH);
    const camera=new T.PerspectiveCamera(42,aspect,.1,240);
    const f=islandFrame(points,anchor,view,aspect);
    camera.setViewOffset(w,h,f.x*h/f.height,-f.y*h/f.height,w,h);
    setPerspective(camera,anchor,view,f.height);
    for(const [i,p] of points.entries()){
      for(let k=0;k<6;k++){
        const pt=p.clone().add(new T.Vector3(Math.sin(k*Math.PI/3),.39,Math.cos(k*Math.PI/3))).project(camera);
        assert(Math.abs(pt.x)<1&&Math.abs(pt.y)<1);
      }
      const pt=p.clone();pt.y+=.39;
      ray.setFromCamera(pt.project(camera),camera);
      const hit=ray.intersectObjects([...kit.pickables,reef],false)[0];
      assert.equal(hit.object.userData.cells?.[hit.instanceId],CELLS[i].id,w+'x'+h);
    }
  }
  kit.dispose();reef.geometry.dispose();reef.material.dispose();
});

test('auto framing moves continuously as the dice tray changes height',()=>{
  for(let step=55;step<=200;step++){
    const a=openingView(step/100),b=openingView((step+1)/100);
    assert(Math.abs(a.yaw-b.yaw)<.031);
    assert(Math.abs(a.pitch-b.pitch)<.012);
  }
  const points=CELLS.map(reliefCentre),anchor=new T.Vector3(0,.8,0);
  for(const aspect of [.8,.88,1.27,1.35,2]){
    const old=aspect>1.26?{yaw:1.29,pitch:.87}:{yaw:(aspect-.69)*1.7,pitch:.86};
    const height=view=>islandFrame(points,anchor,view,aspect).height;
    assert(height(openingView(aspect))<height(old));
  }
});

test('portrait phones keep the same lengthwise angle as controls change',()=>{
  const view=openingView(.64,390,844);
  assert.equal(view.yaw,0);
  for(const aspect of [.58,.8,1,1.3,1.9]){
    assert.deepEqual(openingView(aspect,320,568),view);
    assert.deepEqual(openingView(aspect,430,932),view);
  }
  assert.deepEqual(openingView(1.6,844,390),openingView(1.6));
});
