import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const url=process.env.VICTORY_URL||'http://127.0.0.1:4175/';
import {fixture} from './victory-fixture.js';
await fs.mkdir('output/victory',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
try{
 for(const [viewport,seed,reduced] of [[{width:390,height:844},.2,false],[{width:320,height:568},.8,true],[{width:1280,height:800},.2,false]]){
  const {raw,score}=fixture(seed,true);
  const page=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:reduced?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(({raw,reduced})=>{localStorage.setItem('ember-duel-v1',raw);localStorage.setItem('ember-reduced',JSON.stringify(reduced));},{raw,reduced});
  await page.goto(url+'#practice');await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).world?.loadedMeshes);
  await page.locator('#finish').click();
  await page.locator('#sheet.victory-sheet[open]').waitFor();
  assert.equal(await page.locator('.victory-hero h2').innerText(),(score.winner?'Glacier Frost':'Crimson Ash')+' wins!');
  assert.deepEqual(await page.locator('.victor-stat strong').allTextContents(),[score.totals[score.winner],score.totals[1-score.winner]].map(String));
  assert.equal(await page.locator('.victory-lands .victory-region').count(),6);
  assert.equal(await page.locator('.victory-animate').count(),reduced?0:1);
  const bounds=await page.evaluate(()=>{const rect=e=>document.querySelector(e).getBoundingClientRect();return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,footer:rect('.victory-actions').bottom,hero:rect('.victory-hero').width,dialog:rect('#sheet').width,button:rect('#victory-rematch').height,height:innerHeight};});
  assert.equal(bounds.width,bounds.scrollWidth);assert(bounds.footer<=bounds.height+1);assert(bounds.hero<=bounds.dialog+1);assert(bounds.button>=44);
  await page.waitForTimeout(reduced?100:3200);await page.screenshot({path:'output/victory/'+viewport.width+'.png'});
  const before=await page.evaluate(()=>JSON.parse(window.render_game_to_text()).score);
  await page.locator('#victory-island').click();await page.locator('#final-details').click();assert.equal(await page.locator('.victory-animate').count(),0);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(window.render_game_to_text()).score),before);
  await page.locator('#victory-tab-scores').click();assert(await page.locator('#victory-panel-scores').isVisible());
  await page.locator('#victory-tab-moves').click();assert(await page.locator('#victory-panel-moves').isVisible());
  await page.locator('#victory-rematch').click();
  assert.equal(await page.evaluate(()=>JSON.parse(window.render_game_to_text()).phase),'reveal');
  assert.deepEqual(errors,[]);console.log('Victory passed',viewport.width,'winner',score.winner,'reduced',reduced);await page.close();
 }
}finally{await browser.close();}
