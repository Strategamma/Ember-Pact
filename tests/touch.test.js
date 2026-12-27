import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boardGestures,bindTributeDrag} from '../src/touch.js';
import {regionalPreview} from '../src/engine.js';
import {CELLS} from '../src/data.js';
import * as R from '../src/rules.js';

const point=x=>({x,y:30});
test('pinch anchors immediately, then pans with the remaining finger without selecting',()=>{
  const changes=[],taps=[];
  const g=boardGestures({transform:(...args)=>changes.push(args),tap:p=>taps.push(p)});
  g.down(1,point(20));g.down(2,point(60));g.move(2,point(100));
  g.up(1,point(20));g.move(2,point(115));g.up(2,point(115));
  assert.deepEqual(changes,[[{...point(40),d:40},{...point(60),d:80},2],[point(100),point(115),1]]);
  assert.deepEqual(taps,[]);
  g.down(1,point(20));g.up(1,point(23));assert.deepEqual(taps,[point(23)]);
});
test('lost capture, interrupted pan, stray release and returning drags never tap',()=>{
  const g=boardGestures({transform(){},tap:()=>assert.fail('unexpected tap')});
  g.up(9,point(0));g.down(1,point(1));g.cancel(1);g.up(1,point(1));
  g.down(1,point(1));g.move(1,point(30));g.up(1,point(1));
  g.down(1,point(1));g.up(1,point(40));
  g.down(1,point(1));g.reset();g.up(1,point(1));
});
test('regional preview distinguishes a lead, tie and trailing play without changing state',()=>{
  const s=R.createPractice(),[a,b]=CELLS.filter(c=>c.region==='green');
  s.effects=[{type:'place',value:2}];s.slots.green=[0,0,1];
  for(const [value,text] of [[1,'You lead 2–1 · 4 pts'],[2,'Region tied 2–2 · 0 pts'],[3,'Rival leads 2–3 · 3 pts']]){
    s.board[b.id]={owner:1,value};
    const before=structuredClone(s);
    assert.equal(regionalPreview(s,a.id),text);
    assert.deepEqual(s,before);
  }
});
test('only a drop into an editable bay moves tribute, once',t=>{
  const listeners={},drops=[];
  const dom={addEventListener:(key,fn)=>listeners[key]=fn,elementFromPoint:(_,y)=>y>=60?bay:null};
  globalThis.document=globalThis.window=dom;
  t.after(()=>{delete globalThis.document;delete globalThis.window;});
  const classes=new Set(),classList={add:k=>classes.add(k),remove:k=>classes.delete(k)};
  const bay={classList,dataset:{pileTarget:'1'},closest:()=>bay};
  const die={classList,dataset:{item:'tile'},isConnected:true,parentElement:{scrollWidth:350,clientWidth:300},
    closest:()=>die,setPointerCapture(){},cloneNode:()=>({classList,style:{},removeAttribute(){},remove(){},getBoundingClientRect:()=>({x:10,y:20})})};
  let enabled=true;
  bindTributeDrag({contains:()=>true,append(){}},()=>enabled,(id,i)=>drops.push([id,i]));
  const fire=(type,x,y)=>listeners[type]({pointerId:1,target:die,button:0,isPrimary:true,clientX:x,clientY:y});
  for(const [x,y,end] of [[0,0,'pointerup'],[20,1,'pointerup'],[1,30,'pointerup'],[0,80,'pointercancel'],[0,80,'lostpointercapture']]){
    fire('pointerdown',0,0);fire('pointermove',x,y);fire(end,x,y);
    assert.equal(classes.has('drop-here'),false);
  }
  assert.deepEqual(drops,[]);
  fire('pointerdown',0,0);fire('pointermove',5,80);assert(classes.has('drop-here'));
  fire('pointerup',5,80);fire('pointerup',5,80);
  enabled=false;fire('pointerdown',0,0);fire('pointermove',5,80);fire('pointerup',5,80);
  assert.deepEqual(drops,[['tile',1]]);
});

test('audio is optional, silences scheduled notes and tolerates unavailable devices',async t=>{
  const {createSound}=await import('../src/sound.js');
  const sound=createSound(false);
  let closed=0,started=0,hits=0,buffers=0;
  const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
  globalThis.AudioContext=class{
    currentTime=0;sampleRate=44100;
    createBuffer(channels,size){buffers++;return {getChannelData:()=>new Float32Array(size)};}
    createBufferSource(){return {connect(){},start(){hits++;},stop(){}};}
    createBiquadFilter(){return {frequency:{},connect:n=>n};}
    createOscillator(){return {frequency:param,start(){started++},stop(){},connect:n=>n};}
    createGain(){return {gain:param,connect(){}};}
    async close(){closed++;}
  };
  t.after(()=>{delete globalThis.AudioContext;});
  sound.play('roll');assert.equal(started,0);
  sound.enabled=true;sound.play('roll');assert.equal(started,11);
  assert.equal(hits,9);assert.equal(buffers,1);
  sound.pause(true);sound.play('roll');assert.equal(hits,9);
  sound.pause(false);sound.play('capture');assert.equal(hits,10);
  assert.equal(started,20);assert.equal(buffers,1);
  sound.enabled=false;assert.equal(closed,1);
  delete globalThis.AudioContext;
  sound.enabled=true;sound.play('complete');
});
