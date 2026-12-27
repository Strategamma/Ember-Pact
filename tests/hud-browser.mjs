import {assignBrowser} from './fixtures.js';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
await fs.mkdir('output/hud',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const results=[];
try{
  for(const viewport of [{width:320,height:568},{width:390,height:844},{width:1280,height:800},{width:844,height:390}]){
    const page=await browser.newPage({viewport,deviceScaleFactor:1});page.setDefaultTimeout(15000);const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:5173/#practice');await page.waitForFunction(()=>!document.querySelector('#roll').disabled);
    const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
    const shot=name=>page.screenshot({path:`output/hud/${viewport.width}-${name}.png`});
    await shot('first-use');await page.locator('#got-tip').click();await page.locator('#roll').click();await page.waitForFunction(()=>document.querySelector('#lock'));await page.waitForTimeout(700);await assignBrowser(page);await page.locator('#got-tip').click();await shot('split');
    assert.equal(await page.locator('.socket').count(),36);
    const actionVisible=await page.locator('#lock').evaluate(b=>{const r=b.getBoundingClientRect();return r.height>=44&&document.elementFromPoint(r.x+r.width/2,r.bottom-2)?.closest('button')===b;});
    assert(actionVisible,'Lock Split must be visible without scrolling');
    if(viewport.height<=650){const both=await page.locator('.pool-tab').evaluateAll(bs=>bs.every(b=>{const r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b;}));assert(both,'Both pools must be visible together');}

    const footprint=await page.evaluate(()=>{const s=JSON.parse(window.render_game_to_text());return {clear:(s.mapViewport.bottom-s.mapViewport.top)/innerHeight,overflow:document.documentElement.scrollWidth>innerWidth,regions:[...document.querySelectorAll('.region')].map(x=>({width:x.getBoundingClientRect().width,height:x.getBoundingClientRect().height})),top:document.querySelector('#hud-top').getBoundingClientRect().toJSON(),dock:document.querySelector('#dock').getBoundingClientRect().toJSON()};});
    assert.equal(footprint.overflow,false);assert(footprint.regions.every(x=>x.width>=44&&x.height>=44));
    if(viewport.height>500)assert(footprint.clear>.38,JSON.stringify(footprint));
    // Every region opens a real scoring sheet, not just a colored plaque.
    await page.locator('.region').first().click();assert.match(await page.locator('#sheet-body').innerText(),/shared slots/);await page.keyboard.press('Escape');
    const before=await state();await page.locator('#tray-toggle').click();assert.equal(await page.locator('#tray-toggle').getAttribute('aria-expanded'),'false');assert.equal(await page.locator('#tray-content').isVisible(),false);assert.deepEqual((await state()).pools,before.pools);await shot('map-only');await page.locator('#tray-toggle').click();assert.deepEqual((await state()).pools,before.pools);
    // All seven items remain operable, including a maximally uneven split.
    const all=before.elements.map(x=>x.id);for(const id of all){const pile=(await state()).pools.findIndex(p=>p.includes(id));if(pile===0)continue;await page.locator(`[data-item="${id}"]`).click();if(pile===-1)await page.locator('[data-pool="0"]').click();}
    assert.equal((await state()).pools[0].length,7);assert.equal(await page.locator('#lock').isDisabled(),true);await shot('uneven');
    await page.locator('[data-item="tile"]').click();await page.locator('[data-pool="1"]').click();await page.locator('#lock').click();if(await page.locator('#accept-choice').isVisible())await page.locator('#accept-choice').click();await page.locator('#got-tip').click();await page.locator('[data-pool="0"]').click();await shot('choose');
    const chosen=(await state()).pools[0];await page.locator('#choose').click();await page.locator('#got-tip').click();assert.deepEqual((await state()).pools[0],chosen);
    await page.locator('[data-item="d0"]').click();await page.locator('#targets').click();await page.locator('[data-hex]').first().click();const preview=await state();assert(preview.preview);await shot('place');
    await page.locator('#tray-toggle').click();await page.locator('#tray-toggle').click();assert.equal((await state()).preview,preview.preview);assert.equal((await state()).useStart,true);await page.locator('#map-confirm').click();assert.equal(Object.keys((await state()).board).length,1);
    assert.deepEqual(errors,[]);results.push({viewport,footprint,sockets:36,trayPreservesDraft:true,unevenSplit:true,previewConfirm:true,errors});await page.close();console.log('HUD passed',viewport.width);
  }
  await fs.writeFile('output/hud/results.json',JSON.stringify(results,null,2));
}finally{await browser.close();}
