import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import {context} from '../src/engine.js';
import {teaching,TERMS} from '../src/teaching.js';
import {assignDefault} from './fixtures.js';
test('teaching follows actual split and choose interactions without changing the duel',()=>{
 const s=R.createPractice(),before=structuredClone(s);let h=teaching(s,context(s));assert.equal(h.target,'#roll');assert.match(h.text,/choose first/);assert.deepEqual(s,before);
 R.roll(s);h=teaching(s,context(s));assert.match(h.target,/assignment-source/);const picked=teaching(s,context(s),{selected:'d0'});assert.notEqual(picked.key,h.key);assert.equal(picked.target,'#pool-0, #pool-1');assignDefault(s);assert.equal(teaching(s,context(s)).target,'#lock');R.lockSplit(s);assert.match(teaching(s,context(s)).title,/Blue/);assert.equal(teaching(s,context(s),{poolChoice:0}).target,'#choose');
});
test('teaching distinguishes start, hex, preview, powers and mandatory no-target actions',()=>{
 const s=R.createPractice();R.roll(s);assignDefault(s);R.lockSplit(s);R.choosePool(s,0);R.acceptHandoff(s);R.selectElement(s,'d0');
 const start=teaching(s,context(s));assert.equal(start.term,'start');assert.equal(start.target,'#targets');assert.match(start.text,/dashed amber/);const preview=teaching(s,context(s),{preview:'0:1',useStart:true});assert.equal(preview.term,'preview');assert.match(preview.text,/spend 1/);
 for(const [type,term] of [['crate','project'],['repeat','echo'],['crest','reward'],['blockRelic','relic'],['shape','pair']]){s.effects=[{type,source:'tile',region:'green',block:true}];const h=teaching(s,context(s));assert.equal(h.term,term);assert(TERMS[h.term]);}
 s.effects=[{type:'crate',source:'tile'}];s.players[s.actor].projects=[2,3,4,3,5,3,4];assert.equal(teaching(s,context(s)).target,'#ack-impossible');
});
