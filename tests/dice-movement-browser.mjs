import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
await fs.mkdir('output/dice-movement',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const results=[];
try{for(const viewport of [{width:320,height:568},{width:390,height:844},{width:1280,height:800}]){
 const page=await browser.newPage({viewport,deviceScaleFactor:1});const errors=[];page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('ember-tips','false');localStorage.setItem('ember-reduced','true');});
 await page.goto('http://127.0.0.1:5173/#practice');await page.waitForFunction(()=>!document.querySelector('#roll').disabled);await page.locator('#roll').click();await page.waitForFunction(()=>!document.querySelector('[data-item="d0"]').disabled);
 const get=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
 const {elements:faces,pools:dealt}=await get();
 assert.deepEqual(dealt,[['d3','d2','d1'],['d5','d0','d4','tile']]);
 await page.locator('#phase-info').click();await page.locator('[data-inspect="tile"]').click();
 await page.keyboard.press('Escape');assert.deepEqual((await get()).pools,dealt);
 await page.locator('#item-d0').click();
 assert.equal(await page.locator('#item-d0').getAttribute('aria-label'),'Move Jade Wilds 0 to pile B');
 await page.locator('#undo-split').click();assert.deepEqual((await get()).pools,dealt);
 await page.locator('#item-d0').focus();await page.keyboard.press('Enter');
 assert((await get()).pools[0].includes('d0'));
 await page.locator('#item-tile').click();await page.locator('#item-d4').click();
 const uneven=(await get()).pools;
 assert.deepEqual(uneven.map(x=>x.length),[6,1]);
 await page.locator('#item-d5').click();assert.deepEqual((await get()).pools,uneven);
 assert.deepEqual((await get()).elements,faces);
 assert(await page.locator('.pool .die').evaluateAll(dice=>dice.every(d=>{
   const b=d.getBoundingClientRect();return b.width>=44&&b.height>=44&&b.left>=0&&b.right<=innerWidth;
 })));
 await page.locator('#undo-split').click();
  await page.screenshot({path:`output/dice-movement/${viewport.width}-split.png`});await page.locator('#lock').click();if(await page.locator('#accept-choice').isVisible())await page.locator('#accept-choice').click();const locked=(await get()).pools;await page.locator('[data-item="tile"]').click();assert.equal((await get()).poolChoice,0);await page.locator('#item-details').click();await page.locator('[data-inspect="tile"]').click();assert(await page.locator('#sheet').isVisible());await page.keyboard.press('Escape');assert.deepEqual((await get()).pools,locked);
 assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);results.push({viewport,oneTapSwitch:true,decree:true,detailsDoNotMove:true,undo:true,singletonGuard:true,keyboardFocus:true,lockedInspection:true,errors});await page.close();console.log('Dice movement passed',viewport.width);
}await fs.writeFile('output/dice-movement/results.json',JSON.stringify(results,null,2));}finally{await browser.close();}
