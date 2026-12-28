import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {assignBrowser} from './fixtures.js';
import {elementEffect} from '../src/rules.js';
await fs.mkdir('output/pool-choice',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});const results=[];
try{for(const viewport of [{width:320,height:568},{width:390,height:844},{width:1280,height:800}]){
 const page=await browser.newPage({viewport});page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('ember-tips','false');localStorage.setItem('ember-reduced','true');});
 await page.goto('http://127.0.0.1:5173/#play');await page.locator('#play-local').click();await page.locator('#start-duel').click();await page.locator('#roll').click();await page.waitForFunction(()=>!document.querySelector('[data-item="d0"]').disabled);await assignBrowser(page);await page.locator('#lock').click();if(await page.locator('#accept-choice').isVisible())await page.locator('#accept-choice').click();
 const get=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));const before=await get();assert.equal(before.phase,'choose');assert(await page.locator('#choose').isDisabled());
 await page.locator('[data-pile-target="0"]').click({position:{x:2,y:2}});assert.equal((await get()).poolChoice,0);assert.match(await page.locator('#turn-context').innerText(),/Pile A selected/);assert.equal(await page.locator('#pool-0').getAttribute('aria-pressed'),'true');
 await page.locator('#pool-1').focus();await page.keyboard.press('Space');assert.equal((await get()).poolChoice,1);assert.equal(await page.evaluate(()=>document.activeElement.id),'pool-1');
 await page.locator('[data-item="tile"]').click();assert.equal((await get()).poolChoice,0);assert.equal(await page.locator('#sheet').isVisible(),false);assert.equal(await page.locator('#choose').innerText(),'Play pile A');
 await page.locator('#item-details').click();await page.locator('#sheet [data-inspect="tile"]').click();await page.keyboard.press('Escape');assert.deepEqual((await get()).pools,before.pools);assert.equal((await get()).poolChoice,0);
 await page.reload();await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).world?.loadedMeshes);assert.equal((await get()).poolChoice,0);await page.screenshot({path:`output/pool-choice/${viewport.width}-selected.png`});
 await page.locator('#choose').click();assert.equal((await get()).actor,before.actor);assert.equal((await get()).phase,'resolve');await page.locator('[data-item="d0"]').click();assert.equal((await get()).active,'d0');assert.equal((await get()).effect.type,elementEffect(before.elements.find(e=>e.id==='d0')).type);assert.deepEqual((await get()).pools,before.pools);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);results.push({viewport,wholeBay:true,dieAndDecreeSelect:true,keyboard:true,inspectPreservesChoice:true,reload:true,confirmHandoffResolve:true,errors});await page.close();console.log('Pool choice passed',viewport.width);
}await fs.writeFile('output/pool-choice/results.json',JSON.stringify(results,null,2));}finally{await browser.close();}
