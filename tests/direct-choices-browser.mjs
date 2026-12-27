import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as R from '../src/rules.js';
import {assignDefault} from './fixtures.js';
import {encodeSession,validDuel} from '../src/session.js';
const open=tile=>{const s=R.createDuel(()=>.2);s.deck=[tile,...s.deck.filter(x=>x!==tile)];R.roll(s,()=>0);assignDefault(s);R.lockSplit(s);R.choosePool(s,0);R.acceptHandoff(s);return s;};
await fs.mkdir('output/direct-choices',{recursive:true});const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});const results=[];
try{for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1280,height:800}]){
 for(const kind of ['treasure','echo']){
 const s=open(kind==='treasure'?'crates2':'repeat');if(kind==='treasure')s.players[s.actor].projects[0]=1;else{R.selectElement(s,'d0');R.skipElement(s);}R.selectElement(s,'tile');assert(validDuel(s));
 const page=await browser.newPage({viewport,hasTouch:true});page.setDefaultTimeout(12000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(raw=>{if(!localStorage.getItem('ember-duel-v1'))localStorage.setItem('ember-duel-v1',raw);localStorage.setItem('ember-tips','false');localStorage.setItem('ember-reduced','true');},encodeSession(s,['Ash','Frost'],{}));await page.goto('http://127.0.0.1:5173/#practice');await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).world?.loadedMeshes);
 const get=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));assert.equal(await page.locator('#sheet').isVisible(),kind==='treasure');assert((await get()).mapViewport.bottom>(await get()).mapViewport.top+80);
 if(kind==='treasure'){
  assert.equal(await page.locator('.direct-choices [data-project]').count(),7);assert.match(await page.locator('#project-0').innerText(),/Unlock now/);
  const before=await get();assert.equal(await page.locator('.project-choices').evaluate(el=>el.scrollWidth>el.clientWidth),false);assert.deepEqual((await get()).players,before.players);assert.equal((await get()).effect.type,'crate');
  await page.locator('#project-0').scrollIntoViewIfNeeded();await page.screenshot({path:`output/direct-choices/${viewport.width}-treasure.png`});const box=await page.locator('#project-0').boundingBox();assert(box.width>=44&&box.height>=44);await page.locator('#project-0').tap();assert.equal((await get()).players[s.actor].projects[0],2);assert.equal((await get()).effect.source,'Founding Flame');assert.equal((await get()).context.queue[1].type,'crate');
  await page.locator('#targets').click();await page.locator('[data-hex="0:1"]').click();await page.locator('#map-confirm').tap();assert.equal((await get()).effect.type,'crate');assert.equal(await page.locator('#project-0').isDisabled(),true);await page.reload();await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).world?.loadedMeshes);assert.equal(await page.locator('#project-0').isDisabled(),true);await page.locator('#project-1').tap();assert.equal((await get()).players[s.actor].projects[1],1);assert.equal((await get()).active,null);assert((await get()).remaining.every(x=>x!=='tile'));
 }else{
  assert.equal(await page.locator('.direct-choices [data-echo]').count(),3);assert.match(await page.locator('#echo-d0').innerText(),/Original used/);assert.match(await page.locator('#echo-d1').innerText(),/Original ready/);assert.equal(await page.locator('[data-echo="d3"]').count(),0);await page.screenshot({path:`output/direct-choices/${viewport.width}-echo.png`});await page.locator('#echo-d0').focus();await page.keyboard.press('Enter');assert.equal((await get()).effect.source,'Echo: d0');assert.equal((await get()).effect.value,0);await page.locator('#targets').click();await page.locator('[data-hex="0:1"]').click();await page.locator('#map-confirm').tap();assert.equal((await get()).active,null);assert.deepEqual((await get()).remaining,['d1','d2']);
 }
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);results.push({viewport,kind,directOneTap:true,nestedOrOriginalUsePreserved:true,errors});await page.close();console.log('Direct choices passed',viewport.width,kind);
 }}await fs.writeFile('output/direct-choices/results.json',JSON.stringify(results,null,2));}finally{await browser.close();}
