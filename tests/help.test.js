import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import {context} from '../src/engine.js';
import {helpMarkup,nextSteps} from '../src/help.js';
import {assignDefault} from './fixtures.js';
const open=()=>{const s=R.createPractice();R.roll(s);assignDefault(s);R.lockSplit(s);R.choosePool(s,0);R.acceptHandoff(s);return s;};
test('beginner checklist follows first-placement, automatic cost and pending confirmation without mutation',()=>{
 const s=open();R.selectElement(s,'d0');const before=structuredClone(s),flow=context(s);
 assert.match(nextSteps(s,flow).join(' '),/Confirming costs 1 New start.*2 left/);
 assert.doesNotMatch(nextSteps(s,flow).join(' '),/Turn New start ON/);
 const copy=nextSteps(s,flow,{preview:'0:1',useStart:true}).join(' ');assert.match(copy,/previewing 0.*spend 1 New start/);assert.match(copy,/✓ beside the selected hex/);assert.deepEqual(s,before);
});
test('help separates pool roles, indivisible pair commit, forced acknowledgement and actual handover',()=>{
 const s=R.createPractice();R.roll(s);assert.match(nextSteps(s,context(s)).join(' '),/all seven/);assignDefault(s);R.lockSplit(s);assert.match(nextSteps(s,context(s)).join(' '),/entire pile first/);R.choosePool(s,0);assert.match(nextSteps(s,context(s)).join(' '),/READY/);R.acceptHandoff(s);
 s.active='tile';s.effects=[{type:'shape',value:0,count:2,connection:true,source:'tile'}];const draft={shapeDraft:['0:1','0:2'],useStart:true};assert.match(nextSteps(s,context(s),draft).join(' '),/commit both and spend 1 New start/);assert.equal(draft.shapeDraft.length,2);
 s.effects=[{type:'crate',source:'tile'}];s.players[s.actor].projects=[2,3,4,3,5,3,4];assert.match(nextSteps(s,context(s)).join(' '),/CONTINUE · NO LEGAL TARGET/);
});
test('guide escapes names and teaches strength versus reward, shared slots, zero and personal relic bonuses',()=>{
 const s=open(),before=structuredClone(s);const html=helpMarkup({state:s,flow:context(s),player:()=>'<script>bad</script>',tips:true,inGame:true});assert(!html.includes('<script>'));assert(html.includes('&lt;script&gt;'));assert.doesNotMatch(html,/<(?:ol|ul|li)(?:\s|>)/);for(const word of ['If you are splitting','If you are choosing','Finish pool','Next round','six shared white slots','2 New starts for the whole match','3 + 2 beats 4','+0 → +0 → +0 → +1','Region colours belong to neither player','Fading Relic'])assert(html.includes(word),word);assert.deepEqual(s,before);
});
