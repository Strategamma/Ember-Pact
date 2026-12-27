import test from 'node:test';
import assert from 'node:assert/strict';
import {promptPosition} from '../src/hex-prompt.js';

test('tile controls stay within phone, landscape and desktop canvas bounds',()=>{
  for(const rect of [{left:0,right:320,top:114,bottom:460},{left:120,right:510,top:12,bottom:308},{left:206,right:900,top:90,bottom:750}]){
    for(const x of [rect.left+1,rect.left+100,rect.right-5]){
      for(const y of [rect.top+15,rect.bottom-25]){
        const pos=promptPosition([{x,y,radius:25}],rect,180,56);
        assert.ok(pos.left>=rect.left&&pos.left+180<=rect.right);
        assert.ok(pos.top>=rect.top&&pos.top+56<=rect.bottom);
        assert.ok(pos.above?pos.top+56<y-25:pos.top>y+25);
      }
    }
  }
});
test('linked confirmation points to the last tile while clearing both selections',()=>{
  const pair=[{x:132,y:210,radius:35},{x:174,y:260,radius:36}];
  const pos=promptPosition(pair,{left:0,right:390,top:135,bottom:705},180,56);
  assert.equal(pos.left+pos.tip,174);
  assert.ok(pos.top>296);
});

test('a displaced selection needs refocusing before it can be spent',async()=>{
  const {selectionVisible}=await import('../src/hex-prompt.js');
  const bounds={top:90,left:0,bottom:630,right:390};
  const centre={x:220,y:330};
  assert.ok(selectionVisible([centre],bounds));
  for(const p of [{x:-1,y:300},{x:50,y:85},{x:390,y:640},{x:410,y:240}]){
    assert.ok(!selectionVisible([p],bounds));
    assert.ok(!selectionVisible([p,centre],bounds));
  }
});
