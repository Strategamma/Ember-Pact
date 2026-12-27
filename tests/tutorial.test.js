import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPractice} from '../src/rules.js';
import {tutorialStage,tutorialIntro,tutorialReview,diceLesson} from '../src/tutorial.js';
test('tutorial advances through actual committed phases and both clans',()=>{
 const s=createPractice();
 for(const [phase,actor,expected] of [['reveal',0,0],['split',0,1],['choose',1,2],['resolve',1,3],['handoff',0,4],['resolve',0,5],['complete',0,6]]){
  Object.assign(s,{phase,actor});assert.equal(tutorialStage(s),expected);
 }
 assert.deepEqual(tutorialReview(s),{placements:0,marks:0,relics:0,treasures:0});
 assert.match(tutorialIntro(true),/id="begin-tutorial"\s*>START TUTORIAL/);
 assert.match(tutorialIntro(false),/id="begin-tutorial" disabled/);
});

test('dice lesson explains six dice, both resource types, VP and round decree',()=>{
 const html=diceLesson(createPractice());
 for(const name of ['Jade Wilds','Amethyst Reach','Ivory Ruins','Tidebreak','Sunstone Peaks','Emberlands','Wild zero','Number 1','Number 2','Number 3','Clan crest','Treasure','Relics','victory points','One bonus decree every round'])assert.ok(html.includes(name),name);
 assert.equal((html.match(/class="lesson-die"/g)||[]).length,6);
});
