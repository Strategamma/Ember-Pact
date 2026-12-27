import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createPractice,roll} from '../src/rules.js';
import {draftRead,pileRead} from '../src/draft-read.js';
import {CELLS} from '../src/data.js';
import {coast} from '../src/coast.js';
import {reliefCentre,defaultView,frameHeight,setPerspective} from '../src/perspective.js';

test('compare printed values without counting decree, crest or treasure as dice strength',()=>{
  const s=createPractice();roll(s);
  const before=structuredClone(s);
  assert.equal(pileRead(s,['d0','d1','d4','tile']),'1 wild 0 · 1 treasure · 1 crest · Wild 1');
  assert.equal(pileRead(s,['d2','d3','d5']),'6 strength');
  for(const id of ['d0','d4','tile'])assert.equal(draftRead(s,id).region,null);
  assert.equal(draftRead(s,'d3').region,s.elements[3].region);
  assert.deepEqual(s,before);
});
test('scouting handles ties, deficits, exhausted spaces and crest slots',()=>{
  const s=createPractice();roll(s);
  const r=s.elements[3].region,land=CELLS.filter(c=>c.region===r);
  for(const [value,pattern] of [[2,/Blue can take/],[3,/Blue can tie/],[4,/Blue would still trail by 1/]]){
    s.board[land[0].id]={owner:0,value};
    assert.match(draftRead(s,'d3').text,pattern);
  }
  for(const c of land)s.board[c.id]={owner:1,value:1};
  assert.match(draftRead(s,'d3').text,/No open/);
  s.slots[s.elements[1].region]=[0,1,1,0,0,1];
  assert.match(draftRead(s,'d1').text,/No reward/);
});
test('shoreline does not block any face centre from either opening angle',()=>{
  const centres=CELLS.map(reliefCentre),mesh=coast(centres);
  const anchor=new T.Vector3(0,.8,0);
  for(const [aspect,view] of [[.78,defaultView],[1.6,{yaw:1.29,pitch:.87}]]){
    const camera=new T.PerspectiveCamera(42,aspect,.1,240);
    setPerspective(camera,anchor,view,frameHeight(centres,anchor,view,aspect));
    const ray=new T.Raycaster(),blocked=[];
    for(const [i,p] of centres.entries()){
      const centre=p.clone();centre.y+=.39;
      ray.setFromCamera(centre.clone().project(camera),camera);
      ray.far=centre.distanceTo(camera.position);
      if(ray.intersectObject(mesh).length)blocked.push(CELLS[i].id);
    }
    assert.deepEqual(blocked,[]);
  }
});

import {showDecision} from '../src/decision.js';
test('guided split highlights Tidebreak for the 3 and clears the highlight when assigned',t=>{
  const s=createPractice();roll(s);
  const nodes={};
  const get=id=>nodes[id]??={classList:{toggle(){}},setAttribute(){},after(line){this.line=line;}};
  get('regions').querySelectorAll=()=>[];
  globalThis.document={getElementById:get,createElement:()=>({})};
  t.after(()=>{delete globalThis.document;});
  let region;
  const world={highlightRegion:r=>{region=r;}};
  showDecision(s,'d3',world,false,i=>i?'Blue':'Red');
  assert.equal(region,'blue');
  assert.match(get('turn-context').textContent,/Tidebreak 0–0/);
  s.pools[1].push('d3');
  showDecision(s,null,world,false,i=>i?'Blue':'Red');
  assert.equal(region,null);
  assert.equal(get('pool-1').line.textContent,'3 strength');
  assert.equal(get('instruction').textContent,'6 left · Blue picks first');
});
