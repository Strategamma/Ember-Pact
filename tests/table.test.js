import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {canvasBounds,viewWithinCanvas,pointerPoint,screenPoint,mountTable} from '../src/table.js';
import {CELLS} from '../src/data.js';
import {studyTerrain} from '../src/board-study.js';
import {defaultView,frameHeight,setPerspective,reliefCentre} from '../src/perspective.js';

for(const [left,top,width,height] of [[8,124,304,172],[8,139,374,380],[8,8,502,374],[12,12,832,776]]){
  test('canvas offsets preserve corners and all terrain hits at '+width+'x'+height,()=>{
    const canvas={getBoundingClientRect:()=>({left,top,width,height})};
    assert.deepEqual(viewWithinCanvas(canvasBounds(canvas),canvas),{left:0,top:0,right:width,bottom:height});
    assert.deepEqual(pointerPoint(left,top,canvas),{x:-1,y:1});
    assert.deepEqual(pointerPoint(left+width,top+height,canvas),{x:1,y:-1});
    const centres=CELLS.map(reliefCentre),kit=studyTerrain(centres),anchor=new T.Vector3(0,.8,0);
    kit.group.updateMatrixWorld(true);
    const camera=new T.PerspectiveCamera(42,width/height,.1,240),ray=new T.Raycaster();
    setPerspective(camera,anchor,defaultView,frameHeight(centres,anchor,defaultView,width/height));
    centres.forEach((p,i)=>{
      const projected=p.clone();projected.y+=.39;
      const hit=screenPoint(projected.project(camera),canvas);
      assert(hit.x>=left&&hit.x<=left+width&&hit.y>=top&&hit.y<=top+height);
      ray.setFromCamera(pointerPoint(hit.x,hit.y,canvas),camera);
      const first=ray.intersectObjects(kit.pickables,false)[0];
      assert.equal(first.object.userData.cells[first.instanceId],CELLS[i].id);
    });
    kit.dispose();
  });
}

test('only the board enters the playfield and changing views preserves the same canvas',t=>{
  const nodes=new Map();
  function element(id){
    const node={id,children:[],setAttribute(){},append(...children){
      for(const child of children){
        if(child.parentNode)child.parentNode.children=child.parentNode.children.filter(c=>c!==child);
        child.parentNode=this;this.children.push(child);
      }
    },prepend(child){this.append(child);this.children.unshift(this.children.pop());}};
    nodes.set(id,node);return node;
  }
  const app=element('app'),body=element('body'),camera=element('camera'),world=element('#world');
  let onToggle;
  camera.addEventListener=(type,listener)=>{assert.equal(type,'toggle');onToggle=listener;};
  for(const id of ['.board-strip','#dock','#game-feedback','.phase','#map-actions'])app.append(element(id));
  app.querySelector=s=>nodes.get(s);
  const sheet=element('#sheet'),content=element('#sheet-body');
  sheet.append(content);
  content.before=child=>sheet.prepend(child);
  body.append(world,app,sheet);
  globalThis.document={createElement:()=>element(''),querySelector:s=>nodes.get(s),body};
  globalThis.ResizeObserver=class {observe(){}};
  t.after(()=>{delete globalThis.document;delete globalThis.ResizeObserver;});
  const table=mountTable(app,camera),frame=app.children.find(x=>x.id==='playfield');
  table.sync(true,()=>{});assert.deepEqual(frame.children,[world]);
  assert.deepEqual(sheet.children.map(child=>child.id),['.board-strip','#sheet-body']);
  assert.deepEqual(camera.parentNode.children.map(child=>child.id),['camera']);
  assert.equal(camera.parentNode.parentNode.id,'control-panel');
  assert.deepEqual(camera.parentNode.parentNode.children.map(c=>c.id),['#map-actions','#dock','table-tools']);
  let scroll;
  camera.parentNode.scrollIntoView=arg=>{scroll=arg;};
  camera.open=true;onToggle();assert.deepEqual(scroll,{block:'nearest'});
  assert.equal(nodes.get('#map-actions').parentNode.id,'control-panel');
  assert.equal(nodes.get('#game-feedback').parentNode.id,'.phase');
  table.sync(false,()=>{});assert.equal(world.parentNode,body);
  table.sync(true,()=>{});assert.deepEqual(frame.children,[world]);
});
