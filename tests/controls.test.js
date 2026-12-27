import test from 'node:test';
import assert from 'node:assert/strict';
import {trayDirection,settleTrays,measureTrays,bindTraySwipe} from '../src/controls.js';
import {draftMarkup,dealSplit} from '../src/phone.js';
import {createPractice,roll,lockSplit} from '../src/rules.js';

test('tray swipes require deliberate vertical motion towards the requested state',()=>{
  for(const [x,y] of [[0,0],[3,23],[70,60],[30,32],[-42,-12]])assert.equal(trayDirection(x,y,false),null);
  assert.equal(trayDirection(6,36,false),true);
  assert.equal(trayDirection(-8,-46,true),false);
  assert.equal(trayDirection(0,44,true),null);
  assert.equal(trayDirection(0,-44,false),null);
});

test('header ignores cancelled swipes, extra pointers and the help control',()=>{
  const events={};let collapsed=false;
  const header={addEventListener:(type,f)=>{events[type]=f;}};
  bindTraySwipe(header,()=>collapsed,()=>{collapsed=!collapsed;});
  const down={pointerId:2,button:0,isPrimary:true,target:{closest:()=>null,setPointerCapture(){}},clientX:80,clientY:140};
  const end={...down,clientY:190};
  events.pointerdown(down);events.pointercancel();events.pointerup(end);
  events.pointerdown({...down,isPrimary:false});events.pointerup(end);
  events.pointerdown({...down,target:{closest:()=>true}});events.pointerup(end);
  assert.equal(collapsed,false);
});

test('only displaced neighbours settle and the transferred die is left to its own flight',()=>{
  const animated=[];
  const items=[0,1,2].map(n=>({dataset:{item:String(n)},x:50*n,getBoundingClientRect(){return {left:this.x,top:20};},animate(frames){animated.push([n,frames[0].translate]);}}));
  const area={querySelectorAll:()=>items};
  const old=measureTrays(area);
  items[1].x=10;items[2].x=50;
  settleTrays(area,old,'1');
  assert.deepEqual(animated,[[2,'50px 0px']]);
});

test('pile choice is explicit, marked visually and accessible, and leaves the split intact',()=>{
  const s=createPractice();roll(s);dealSplit(s);lockSplit(s);
  const original=structuredClone(s);
  const waiting=draftMarkup(s,()=>'',null,false,0);
  assert.match(waiting,/id="choose" class="primary" disabled/);
  for(const n of [0,1]){
    const html=draftMarkup(s,()=>'',n,false,0);
    assert.equal(html.match(/aria-pressed="true"/g).length,1);
    assert.match(html,new RegExp('pool chosen" data-pile-target="'+n+'"'));
    assert.match(html,/aria-pressed="true"><span>[AB]<b class="pile-strength">\d+ STR<\/b><\/span><svg/);
    assert(html.includes('Play pile '+(n?'B':'A')));
  }
  assert.deepEqual(s,original);
});
