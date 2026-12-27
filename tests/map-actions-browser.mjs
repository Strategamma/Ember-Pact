import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as R from '../src/rules.js';
import {assignDefault} from './fixtures.js';
import {encodeSession,validDuel} from '../src/session.js';
const open=tile=>{const s=R.createDuel(()=>.2);if(tile==='remove')s.round=8;else s.deck=[tile,...s.deck.filter(x=>x!==tile)];R.roll(s,()=>0);assignDefault(s);R.lockSplit(s);R.choosePool(s,0);R.acceptHandoff(s);return s;};
await fs.mkdir('output/map-actions',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});const results=[];
try{for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1280,height:800}]){
 const page=await browser.newPage({viewport,hasTouch:true});page.setDefaultTimeout(12000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const s=open('wild1');R.selectElement(s,'d0');assert(validDuel(s));
 await page.addInitScript(raw=>{localStorage.setItem('ember-duel-v1',raw);localStorage.setItem('ember-tips','false');localStorage.setItem('ember-reduced','true');},encodeSession(s,['Ash','Frost'],{}));
 await page.goto('http://127.0.0.1:5173/#practice');await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).world?.loadedMeshes);
 const get=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
 await page.locator('#camera-key').click();await page.locator('#fit').click();
 const t=await page.evaluate(()=>JSON.parse(window.render_game_to_text()).targets.find(t=>document.elementFromPoint(t.x,t.y)===document.querySelector('canvas')));assert(t,'a legal map hex is visible');
 await page.touchscreen.tap(t.x,t.y);assert.equal((await get()).preview,t.id);assert.deepEqual((await get()).board,{});assert(await page.locator('#map-confirm').isVisible());assert.match(await page.locator('#map-actions').innerText(),/Spends 1 New start/);
 const bounds=await page.locator('#map-confirm').boundingBox();assert(bounds.width>=44&&bounds.height>=44);const bubble=await page.locator('#map-actions').boundingBox(),r=(await get()).mapViewport;assert(bubble.x>=0&&bubble.x+bubble.width<=viewport.width+1);const camera=await page.locator('#camera-key').boundingBox();
 assert(bubble.y>=r.bottom-1||bubble.x>=r.right-1);
 assert(camera.width>=44&&camera.height>=44&&camera.y+camera.height<=bubble.y);
 await page.locator('#camera-key').tap();await page.locator('#fit').tap();assert.equal((await get()).preview,t.id);
 await page.screenshot({path:`output/map-actions/${viewport.width}-preview.png`});await page.locator('#map-cancel').tap();assert.equal((await get()).preview,null);assert.equal((await get()).players[s.actor].starts,2);
 // Use the accessible target list to preview a treasure; all commits still go through map buttons.
 await page.locator('#targets').click();await page.locator('[data-hex="14:1"]').click();assert(await page.locator('#map-confirm').isVisible());await page.locator('#map-confirm').tap();assert.equal((await get()).board['14:1'].owner,s.actor);assert.equal((await get()).players[s.actor].starts,1);assert.equal((await get()).effect.type,'crate');assert.match(await page.locator('#effect-path').innerText(),/treasure|Assign/i);assert.equal(await page.locator('#map-actions').isVisible(),false);
 assert.equal(await page.locator('#flow-markers [aria-current="step"]').innerText(),'4 Play');assert.equal(await page.locator('.turn-dot').count(),1);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);results.push({viewport,touchPreviewOnZoom:true,localConfirmCancel:true,targets44:true,withinMap:true,startSpentOnce:true,treasureQueue:true,errors});await page.close();console.log('Map actions passed',viewport.width);
}
// Pair commits and mandatory relic removal use the same local controls and preserve whole-shape rules.
for(const tile of ['linked0','block2','remove']){
 const s=open(tile);R.selectElement(s,'tile');const start=tile==='linked0';const pair=tile==='remove'?null:R.shapeOptions(s,start)[0];assert(validDuel(s));
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});page.setDefaultTimeout(12000);
 await page.addInitScript(raw=>{localStorage.setItem('ember-duel-v1',raw);localStorage.setItem('ember-tips','false');localStorage.setItem('ember-reduced','true');},encodeSession(s,['Ash','Frost'],{}));await page.goto('http://127.0.0.1:5173/#practice');await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).world?.loadedMeshes);
 const get=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
 const ids=pair??[R.legalRelics(s)[0]];for(let i=0;i<ids.length;i++){await page.locator('#targets').click();await page.locator(`[data-hex="${ids[i]}"]`).click();assert.deepEqual((await get()).board,{});if(ids.length===2&&i===0)assert.equal(await page.locator('#map-actions').isVisible(),false);}
 await page.locator('#map-confirm').tap();assert.equal(Object.keys((await get()).board).length,ids.length);for(const id of ids)assert.equal((await get()).board[id].blocked??false,tile!=='linked0');results.push({tile,atomicMapCommit:true});await page.close();console.log('Map effect passed',tile);
}
await fs.writeFile('output/map-actions/results.json',JSON.stringify(results,null,2));}finally{await browser.close();}
