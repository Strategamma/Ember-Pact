import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPractice} from '../src/rules.js';
import {context} from '../src/engine.js';
import {PROJECTS} from '../src/data.js';
import {clanBook,journalTabs,lesson} from '../src/field-guide.js';
import {helpMarkup} from '../src/help.js';
import {moveCue} from '../src/sound.js';

test('clan tabs keep the selected section and show only that clan’s unlocks',()=>{
  const s=createPractice(),player=i=>i?'<Blue>':'Red';
  s.players[1].projects[0]=PROJECTS[0].cost;
  const before=structuredClone(s),blue=clanBook(s,1,player);
  assert.match(blue,/&lt;Blue&gt;/);
  assert.match(blue,/1\/7 unlocked/);
  assert.equal(blue.match(/<details/g).length,PROJECTS.length);
  assert.match(clanBook(s,0,player),/0\/7 unlocked/);
  const relics=clanBook(s,1,player,'relics');
  assert.match(relics,/data-board="0" data-section="relics"/);
  assert.doesNotMatch(relics,/<details/);
  assert.deepEqual(s,before);
});

test('guided actions gate progress while keeping skip available',()=>{
  for(const step of [1,2]){
    const screen=lesson(step,step===2,false);
    assert.match(screen,/id="lesson-next"[^>]*disabled/);
    assert.match(screen,/id="lesson-skip"/);
    assert.doesNotMatch(lesson(step,true,true),/id="lesson-next"[^>]*disabled/);
  }
  assert.match(lesson(3,true,true),/id="lesson-play"/);
});

test('every help topic has a visual symbol',()=>{
  const state=createPractice();
  const html=helpMarkup({state,flow:context(state),player:String,tips:true,inGame:true});
  const tabs=html.match(/<button[^>]*role="tab"[^>]*>.*?<\/button>/gs);
  assert.equal(tabs.length,6);
  for(const tab of tabs)assert.match(tab,/<svg/);
});

test('completion and unlock sounds take priority over ordinary move cues',()=>{
  const a=createPractice(),b=structuredClone(a);
  assert.equal(moveCue(a,b,'roll'),'roll');
  b.players[a.actor].relics++;
  assert.equal(moveCue(a,b,'place'),'relic');
  b.players[a.actor].projects[0]=PROJECTS[0].cost;
  assert.equal(moveCue(a,b,'place'),'unlock');
  b.phase='complete';
  assert.equal(moveCue(a,b,'place'),'complete');
});

test('journal shortcuts retain the selected clan and mark only the current view',()=>{
  for(const seat of [0,1])for(const section of ['powers','relics','progress','history']){
    const html=journalTabs(section,seat);
    assert.equal(html.match(/aria-pressed="true"/g).length,1);
    assert.ok(html.includes(`data-book="${section}" data-seat="${seat}" aria-pressed="true"`));
    assert.equal(html.split(`data-seat="${seat}"`).length,5);
  }
});
