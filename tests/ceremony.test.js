import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {CELLS} from '../src/data.js';
import {createDuel} from '../src/rules.js';
import {moveCue} from '../src/sound.js';
import {claimWave,waveAlpha} from '../src/claim-wave.js';
import {laurels,chronicle} from '../src/expedition.js';

const [a,b]=CELLS.filter(c=>c.region===CELLS[0].region);
test('lead changes and ties sound different from simple placements',()=>{
  const start=createDuel(),first=structuredClone(start);
  first.board[a.id]={owner:0,value:2};
  assert.equal(moveCue(start,first,'place'),'claim');
  for(const [value,cue] of [[1,'place'],[2,'tie'],[3,'capture']]){
    const next=structuredClone(first);
    next.board[b.id]={owner:1,value};
    assert.equal(moveCue(first,next,'place'),cue);
  }
});
test('light travels over the claimed region only and expires even after a long frame',()=>{
  const glow=claimWave(CELLS.map(c=>new Vector3(c===a?0:4,0,0)));
  glow.prepare([a.id],new Map([[a.region,1]]));
  const alpha=c=>glow.mesh.geometry.attributes.color.getW(CELLS.indexOf(c)*18+6);
  assert.equal(waveAlpha(100,163),0);
  assert.equal(glow.sample(242),true);
  assert.ok(alpha(a)>.7);
  assert.equal(alpha(b),0);
  glow.sample(440);
  assert.ok(alpha(b)>.7);
  assert.equal(alpha(CELLS.find(c=>c.region!==a.region)),0);
  assert.equal(glow.sample(5000),false);
  assert.equal(glow.mesh.visible,false);
  glow.prepare([b.id],new Map());
  glow.sample(250);
  assert.equal(alpha(a),0);
  assert.ok(alpha(b)>0);
  glow.sample(Infinity);
  assert.equal(glow.mesh.visible,false);
});
test('victory honours the scoring winner even if the other seat acted last',()=>{
  const s=createDuel();s.actor=0;s.phase='complete';s.players[1].earned=8;
  const html=laurels(s,i=>['Red','Blue <B>'][i]);
  assert.match(html,/triumph azure/);
  assert.match(html,/Blue &lt;B&gt; wins/);
  assert.match(html,/class="scarlet">0/);
  s.firstEnd={actor:0,reason:'Relics'};
  assert.equal(chronicle(s,String).match(/class="tally"/g).length,5);
});
