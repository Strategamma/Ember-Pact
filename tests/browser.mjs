import {assignBrowser} from './fixtures.js';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
await fs.mkdir('output/qa',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const results=[];
for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[390,320,1280])){
  const page=await browser.newPage({viewport:{width,height:width===1280?800:844},deviceScaleFactor:1});const errors=[];page.setDefaultTimeout(10000);console.log('viewport',width);
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('http://127.0.0.1:5173');await page.waitForFunction(()=>!document.querySelector('#home-play').disabled);await page.locator('#home-play').click();await page.locator('#lesson-skip').click();await page.locator('#play-practice').click();await page.locator('#roll').waitFor();await page.waitForFunction(()=>!document.querySelector('#roll').disabled);
  const get=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const snap=async name=>page.screenshot({path:`output/qa/${width}-${name}.png`});
  async function click(id){await page.locator(id).click();}
  async function dismiss(){if(await page.locator('#coach').isVisible())await click('#got-tip');}
  async function target(id){await click('#targets');await page.locator(`[data-hex="${id}"]`).click();}
  await dismiss();await snap('reveal');await click('#roll');await page.waitForTimeout(750);await dismiss();assert.equal((await get()).phase,'split');
  await assignBrowser(page);
  // Draft movement, including tile-only pool, uses the same live controls.
  await page.locator('[data-item="tile"]').click();assert((await get()).pools[1].includes('tile'));
  await page.locator('[data-item="tile"]').click();await snap('split');
  await click('#lock');if(await page.locator('#accept-choice').isVisible())await click('#accept-choice');await dismiss();await page.locator('[data-pool="1"]').click();await snap('choose');await click('#choose');await dismiss();assert.equal((await get()).actor,'Blue');
  await page.locator('[data-item="d3"]').click();await dismiss();assert.equal((await get()).useStart,false);
  await page.waitForTimeout(100);assert.equal((await get()).legal.length,14);
  // Actual raycast click, not just an API call: select a visible legal hex, then cancel.
  const t=await page.evaluate(()=>{const s=JSON.parse(window.render_game_to_text()),top=document.querySelector('#hud-top').getBoundingClientRect().bottom,bottom=document.querySelector('#dock').getBoundingClientRect().top;return s.targets.find(t=>t.x>25&&t.x<innerWidth-25&&t.y>25&&t.y<innerHeight-25&&document.elementFromPoint(t.x,t.y)===document.querySelector('canvas'));});
  if(!t){await snap('targets-debug');await fs.writeFile('output/qa/target-debug.json',JSON.stringify({width,state:await get(),safe:await page.evaluate(()=>({top:document.querySelector('#hud-top').getBoundingClientRect().bottom,bottom:document.querySelector('#dock').getBoundingClientRect().top,height:innerHeight,canvas:document.querySelector('canvas').getBoundingClientRect().toJSON()}))},null,2));}assert(t,'visible map target exists');await page.mouse.click(t.x,t.y);assert.equal((await get()).preview,t.id);assert.deepEqual((await get()).board,{});await click('#cancel-preview');assert.equal((await get()).preview,null);
  const beforeDrag=await get();await page.mouse.move(t.x,t.y);await page.mouse.down();await page.mouse.move(t.x+30,t.y+20,{steps:5});await page.mouse.up();assert.equal((await get()).preview,null);assert.deepEqual((await get()).board,beforeDrag.board);assert.notDeepEqual((await get()).world.target,beforeDrag.world.target);
  // Pinch is exercised with real touch events in the phone viewport; never a move commit.
  if(width<950){const touch=await page.context().newCDPSession(page);await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true});const y=await page.evaluate(()=>{const a=document.querySelector('#hud-top').getBoundingClientRect().bottom,b=document.querySelector('#dock').getBoundingClientRect().top;return (a+b)/2;});const beforePinch=await get();await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:width/2-20,y},{x:width/2+20,y}]});await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:width/2-22,y},{x:width/2+22,y}]});await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:width/2-27,y},{x:width/2+27,y}]});await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal((await get()).preview,null);assert.deepEqual((await get()).board,beforePinch.board);assert((await get()).world.scale>beforePinch.world.scale);await touch.detach();}
  await page.locator('#camera-key').click();const beforeZoom=(await get()).world.scale;await click('#zoom-out');assert((await get()).world.scale<beforeZoom);await click('#focus');await page.locator('#camera-key').click();

  // Real data treasure target triggers a project choice before another die can be used.
  await target('14:1');const beforeHelp=await get();await click('#help');assert(await page.locator('#sheet').isVisible());await page.keyboard.press('Escape');assert.deepEqual((await get()).board,beforeHelp.board);assert.equal((await get()).preview,beforeHelp.preview);assert.equal((await get()).useStart,beforeHelp.useStart);await snap('placement');await click('#map-confirm');assert.equal((await get()).effect.type,'crate');if(!await page.locator('#sheet').isVisible())await click('#projects');await page.locator('#sheet [data-project="0"]').click();
  assert.equal((await get()).players[1].starts,1);await page.locator('[data-item="d4"]').click();await dismiss();if(!await page.locator('#sheet').isVisible())await click('#projects');await page.locator('#sheet [data-project="0"]').click();assert.equal((await get()).effect.source,'Founding Flame');assert.equal(await page.locator('#skip:enabled').count(),0);
  await dismiss();await target('14:2');await click('#map-confirm');assert.equal((await get()).active,null);
  await page.locator('[data-item="d5"]').click();await target('7:0');await click('#map-confirm');assert.equal((await get()).players[1].relics,1);assert.equal((await get()).players[1].earned,0);
  await click('#finish');await dismiss();await click('#ready');await dismiss();assert.equal((await get()).actor,'Red');
  await page.locator('[data-item="d0"]').click();await target('0:3');await click('#map-confirm');
  await page.locator('[data-item="d1"]').click();await dismiss();await click('#crest');assert.deepEqual((await get()).regions.find(r=>r.id==='pink').reward,[3,2]);
  await page.locator('[data-item="d2"]').click();await target('0:2');await click('#map-confirm');await page.locator('[data-item="tile"]').click();await target('1:3');await click('#map-confirm');
  await click('#finish');await dismiss();assert.equal((await get()).phase,'complete');await snap('complete');
  console.log('round completed',width);await click('#menu');await click('#boards');assert.equal(await page.locator('.spell').count(),7);await click('[data-book="relics"]');assert.equal(await page.locator('.gems>span').count(),14);await page.locator('[data-board="1"]').click();await page.screenshot({path:`output/qa/${width}-board-switch.png`});assert.match(await page.locator('#sheet-body').innerText(),/1\s*\/\s*14 relics/);await page.keyboard.press('Escape');
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false);
  assert.deepEqual(errors,[]);results.push({width,fullRound:true,canvasRaycast:true,dragSafety:true,pinchSafety:width<950?'passed':'not-run-desktop',helpPreservesDraft:true,powerChain:true,boardTrack:true,noHorizontalOverflow:true,errors});await page.close();console.log('viewport passed',width);
}
await fs.writeFile('output/qa/browser-results.json',JSON.stringify(results,null,2));await browser.close();console.log(JSON.stringify(results,null,2));
