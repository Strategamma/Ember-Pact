import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {assignBrowser} from './fixtures.js';
await fs.mkdir('output/interactions',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const results=[];
try{for(const viewport of [{width:390,height:844},{width:320,height:568},{width:1280,height:800}]){
 const page=await browser.newPage({viewport,deviceScaleFactor:1});page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('ember-tips','false');localStorage.setItem('ember-reduced','true');});
 await page.goto('http://127.0.0.1:5173/#play');await page.waitForFunction(()=>!document.querySelector('#play-practice').disabled);await page.locator('#play-local').click();await page.locator('#start-duel').click();
 const get=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
 await page.locator('#roll').click();await page.waitForTimeout(100);assert.deepEqual((await get()).pools,[[],[]]);assert.equal((await get()).unassigned.length,7);assert(await page.locator('#lock').isDisabled());
 // Single-item selection is keyboard accessible and the decree moves exactly like a die.
 await page.locator('[data-item="tile"]').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('[data-item="tile"]').getAttribute('aria-pressed'),'true');
 await page.locator('[data-pool="1"]').focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'pool-1');assert.deepEqual((await get()).pools[1],['tile']);assert.equal((await get()).unassigned.length,6);
 await page.locator('[data-item="d0"]').click();const draft=await get();await page.screenshot({path:`output/interactions/${viewport.width}-assign.png`});
 await page.reload();await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).world?.loadedMeshes);assert.equal((await get()).selected,'d0');assert.deepEqual((await get()).pools,draft.pools);assert.deepEqual((await get()).elements,draft.elements);
 await page.locator('[data-pool="0"]').click();assert((await get()).pools[0].includes('d0'));
 const before=await get();assert(await page.locator('#table-tools').isHidden());
 await page.locator('#menu').click();
 for(const id of ['boards','progress','relics']){
   const shortcut=page.locator('#sheet #'+id);
   assert((await shortcut.boundingBox()).height>=44);
   await shortcut.click();
   if(id==='relics')break;
   assert(await page.locator(id==='boards'?'.clan-book':'#sheet-body').isVisible());
   await page.locator('#sheet-back').click();
 }
 assert(await page.locator('[data-book="relics"][aria-pressed="true"]').isVisible());
 assert.equal(await page.locator('.gems>[role="listitem"]').count(),14);
 assert.equal(await page.locator('.gems [aria-current="step"]').count(),1);
 await page.locator('[data-board="1"]').click();
 assert(await page.locator('[data-board="1"][aria-pressed="true"]').isVisible());
 assert.equal(await page.locator('.gems>[role="listitem"]').count(),14);
 await page.screenshot({path:`output/interactions/${viewport.width}-bonuses.png`});await page.locator('[data-book="history"]').click();
 await page.locator('[data-book="progress"]').click();
 const region=page.locator('#sheet [data-region]').last();
 await region.click();
 await page.keyboard.press('Escape');
 assert(await region.evaluate(el=>el===document.activeElement));
 await page.locator('[data-book="powers"]').click();
 assert(await page.locator('[data-board="1"][aria-pressed="true"]').isVisible());
 await page.keyboard.press('Escape');
 await page.locator('#open-settings').click();
 await page.locator('#nickname').fill('Rowan');
 await page.locator('#app-info').click();
 await page.locator('#sheet-back').click();
 assert.equal(await page.locator('#nickname').inputValue(),'Rowan');
 await page.locator('.sheet-head form button').click();
 assert.deepEqual((await get()).pools,before.pools);assert.equal((await get()).selected,before.selected);
 await assignBrowser(page);assert.equal((await get()).unassigned.length,0);assert(await page.locator('#lock').isEnabled());const locked=await get();await page.locator('#lock').click();if(await page.locator('#accept-choice').isVisible())await page.locator('#accept-choice').click();assert.equal((await get()).context.actor,1-locked.context.actor);await page.locator('[data-pool="1"]').click();await page.locator('#choose').click();
 assert.match(await page.locator('#turn-context').innerText(),/item/);assert.deepEqual((await get()).pools,locked.pools);await page.screenshot({path:`output/interactions/${viewport.width}-resolve.png`});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);results.push({viewport,emptyDraft:true,cardAssignment:true,keyboardSelection:true,partialReload:true,bonus14:true,bonusDoesNotMutate:true,chooserFirst:true,errors});await page.close();console.log('Interactions passed',viewport.width);
}await fs.writeFile('output/interactions/results.json',JSON.stringify(results,null,2));}finally{await browser.close();}
