import {assignBrowser} from './fixtures.js';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
await fs.mkdir('output/duel',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const results=[];
try{
 for(const viewport of [{width:390,height:844},{width:320,height:568}]){
  const page=await browser.newPage({viewport,deviceScaleFactor:1});page.setDefaultTimeout(12000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:5173/#play');await page.waitForFunction(()=>!document.querySelector('#play-practice').disabled);
  await page.locator('#play-local').click();await page.locator('#duel-red').fill('Ash');await page.locator('#duel-blue').fill('Frost');await page.screenshot({path:`output/duel/${viewport.width}-setup.png`});await page.locator('#start-duel').click();
  const get=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  // Start with hints off/reduced motion through supported settings, keeping the match.
  await page.locator('#menu').click();await page.locator('#open-settings').click();await page.locator('#tips-toggle').uncheck();await page.locator('#reduced-toggle').check();await page.keyboard.press('Escape');
  const click=async selector=>page.locator(selector).click();
  const target=async id=>{await click('#targets');await page.locator(`[data-hex="${id}"]`).click();};
  const snapshot=async name=>page.screenshot({path:`output/duel/${viewport.width}-${name}.png`});
  const tiles=new Set(),restored=new Set();let steps=0,reloaded=false,shapeReload=false;
  while((await get()).phase!=='complete'&&steps++<1500){
   const s=await get();
   if(s.phase==='reveal'){await click('#roll');await page.waitForFunction(()=>document.querySelector('#lock'));await page.waitForTimeout(700);await assignBrowser(page);tiles.add((await get()).elements.find(e=>e.id==='tile').face);}
   else if(s.phase==='split'){
    if(!reloaded){await click('[data-item="tile"]');const before=await get();await page.reload();await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).phase==='split');const after=await get();assert.deepEqual(after.elements,before.elements);assert.deepEqual(after.pools,before.pools);assert.equal(after.mode,'duel');reloaded=true;restored.add('split');await snapshot('split');}
    await click('#lock');if(await page.locator('#accept-choice').isVisible())await click('#accept-choice');
   }
   else if(s.phase==='choose'){await click('[data-pool="0"]');await click('#choose');}
   else if(s.phase==='handoff')await click('#ready');
   else if(s.phase==='roundEnd'){const board=s.board,players=s.players;await click('#next-round');const next=await get();assert.equal(next.round,s.round+1);assert.deepEqual(next.board,board);assert.deepEqual(next.players,players);}
   else if(!s.effect){if(s.remaining.length)await click(`[data-item="${s.remaining[0]}"]`);else await click('#finish');}
   else if(await page.locator('#ack-impossible').count())await click('#ack-impossible');
   else if(s.effect.source===s.active&&s.active!=='tile'&&await page.locator('#skip').isEnabled()){await click('#skip');await click('#discard-item');}
   else if(s.effect.type==='place'){
    const now=await get();
    if(now.legal.length){await target(now.legal[0]);const before=await get();if(!restored.has('placement')){await page.reload();await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).preview);assert.equal((await get()).preview,before.preview);assert.equal((await get()).useStart,before.useStart);restored.add('placement');}await click('#map-confirm');}
    else {await click('#skip');await click('#discard-item');}
   }
   else if(s.effect.type==='shape'){
    let now=await get();await target(now.legal[0]);now=await get();
    if(!shapeReload){await page.reload();await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).shapeDraft.length===1);assert.deepEqual((await get()).shapeDraft,now.shapeDraft);shapeReload=true;restored.add('shape');}
    await target((await get()).legal[0]);await snapshot('pair');await click('#map-confirm');
   }
   else if(s.effect.type==='blockRelic'){assert.equal(await page.locator('#skip:enabled').count(),0);await target(s.legal[0]);await snapshot('removal');await click('#map-confirm');}
   else if(s.effect.type==='crate'){if(!await page.locator('#sheet').isVisible())await click('#projects');await page.locator('#sheet [data-project]:not([disabled])').first().click();}
   else if(s.effect.type==='crest')await click('#crest');
   else if(s.effect.type==='crests'){await click('#region-pair');const bs=page.locator('[data-reward-region]:not([disabled])');await bs.nth(0).click();await bs.nth(1).click();await click('#confirm-regions');}
   else if(s.effect.type==='repeat'){await page.locator('#action-area [data-echo]').first().click();}
   else assert.fail('Unhandled UI '+s.effect.type);
  }
  const end=await get();assert.equal(end.phase,'complete');assert(end.round>=8);assert.equal(tiles.size,8);assert(reloaded&&shapeReload);assert(end.score);await snapshot('results');
  await page.locator('#victory-island').click();await click('#final-details');await click('#victory-tab-scores');assert.match(await page.locator('#sheet-body').innerText(),/triggered the final round/);await snapshot('score');await page.keyboard.press('Escape');
  await page.reload();await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).phase==='complete');assert.deepEqual((await get()).score,end.score);await click('#results-home');assert.equal(await page.locator('#home-play b').innerText(),'VIEW RESULTS');await click('#home-play');await click('#victory-rematch');assert.equal((await get()).round,1);assert.deepEqual((await get()).board,{});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);results.push({viewport,rounds:end.round,steps,allEightTiles:true,restored:[...restored,'results'],score:end.score,rematch:true,errors});console.log('Duel passed',viewport.width,end.round);await page.close();
 }
 await fs.writeFile('output/duel/results.json',JSON.stringify(results,null,2));
}finally{await browser.close();}
