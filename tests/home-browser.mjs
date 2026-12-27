import {assignBrowser} from './fixtures.js';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
await fs.mkdir('output/home',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const results=[];
try{
  for(const viewport of [{width:320,height:568},{width:390,height:844},{width:1280,height:800}]){
    const page=await browser.newPage({viewport,deviceScaleFactor:1});page.setDefaultTimeout(12000);const errors=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    const get=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
    const click=id=>page.locator(id).click();
    const dismiss=async()=>{if(await page.locator('#coach').isVisible())await click('#got-tip');};
    const homeReady=()=>page.waitForFunction(()=>!document.querySelector('#home-play').disabled);
    const close=()=>page.locator('#sheet .sheet-head button').click();
    const snap=name=>page.screenshot({path:`output/home/${viewport.width}-${name}.png`,fullPage:true});
    await page.goto('http://127.0.0.1:5173');await homeReady();assert.equal((await get()).view,'home');await snap('home');
    assert.equal(await page.locator('#home-new').isVisible(),false);
    const sizes=await page.locator('#home-shell button:visible').evaluateAll(bs=>bs.map(b=>({id:b.id,width:b.getBoundingClientRect().width,height:b.getBoundingClientRect().height})));
    assert(sizes.every(b=>b.width>=44&&b.height>=44),JSON.stringify(sizes));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await click('#home-learn');assert.match(await page.locator('#sheet-title').innerText(),/How to Play/);await page.getByRole('tab',{name:'Points',exact:true}).click();assert.match(await page.locator('#sheet-body').innerText(),/six shared white slots/);await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>document.activeElement.id),'home-learn');
    await click('#home-settings');await page.locator('#nickname').fill('Aster');await page.locator('#reduced-toggle').check();await click('#save-name');assert.equal(await page.locator('#home-greeting').innerText(),'Welcome, Aster');
    await page.reload();await homeReady();await click('#home-settings');assert.equal(await page.locator('#nickname').inputValue(),'Aster');assert.equal(await page.locator('#reduced-toggle').isChecked(),true);await close();
    await click('#home-play');await click('#lesson-skip');assert.equal((await get()).view,'play');await snap('play');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.equal(await page.locator('.mode-grid button.mode-pick').count(),4);assert.equal(await page.locator('#play-bot').isEnabled(),true);
    await click('#play-back');await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).view==='home');assert.equal((await get()).view,'home');await page.goForward();assert.equal((await get()).view,'play');await page.goBack();assert.equal((await get()).view,'home');
    await click('#home-play');await click('#play-practice');assert.equal((await get()).view,'practice');await dismiss();await click('#roll');await page.waitForFunction(()=>document.querySelector('#lock'));await page.waitForTimeout(700);await assignBrowser(page);
    await dismiss();await click('#lock');if(await page.locator('#accept-choice').isVisible())await click('#accept-choice');await dismiss();await page.locator('[data-pool="1"]').click();await click('#choose');await dismiss();await page.locator('[data-item="d3"]').click();await click('#targets');await page.locator('[data-hex="14:1"]').click();
    const before=await get();assert.equal(before.preview,'14:1');assert.equal(before.useStart,true);
    await click('#menu');await click('#back-home');await click('#exit-confirm');assert.equal((await get()).view,'home');assert.equal(await page.locator('#home-play b').innerText(),'RESUME PRACTICE');await snap('resume');
    await click('#home-new');assert.equal((await get()).view,'play');await click('#play-practice');assert.match(await page.locator('#sheet-title').innerText(),/Replace/);await click('#keep-practice');assert.equal((await get()).preview,before.preview);await click('#play-back');await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).view==='home');
    await click('#home-play');const after=await get();for(const key of ['phase','actor','pools','board','preview','useStart','effect'])assert.deepEqual(after[key],before[key],key);assert.deepEqual(after.world.target,before.world.target);assert.equal(after.world.scale,before.world.scale);
    await page.goBack();assert.equal((await get()).view,'home');await page.goForward();assert.equal((await get()).view,'practice');assert.equal((await get()).preview,before.preview);
    await click('#menu');await click('#back-home');await click('#exit-confirm');await click('#home-new');await click('#play-practice');await click('#confirm-new');assert.equal((await get()).phase,'reveal');assert.deepEqual((await get()).board,{});assert.equal((await get()).preview,null);
    assert.deepEqual(errors,[]);results.push({...viewport,home:true,playModeSelection:true,settingsPersist:true,learnAndFocusReturn:true,resumeDraft:true,cameraPreserved:true,restartGuard:true,history:true,min44px:true,noHorizontalOverflow:true,errors});console.log('Home passed',viewport.width);await page.close();
  }
  const deep=await browser.newPage();await deep.goto('http://127.0.0.1:5173/#play');await deep.locator('#play-back').click();assert.equal(await deep.evaluate(()=>JSON.parse(window.render_game_to_text()).view),'home');await deep.close();
  // A saved nickname (including the literal default name) beats a new arcade hint.
  const p=await browser.newPage();await p.goto('http://127.0.0.1:5173');await p.evaluate(()=>localStorage.setItem('ember-name',JSON.stringify('Red')));await p.goto('about:blank');await p.goto('http://127.0.0.1:5173/#arcadeName=Override');await p.locator('#home-settings').click();assert.equal(await p.locator('#nickname').inputValue(),'Red');assert(!p.url().includes('arcadeName'));await p.close();
  await fs.writeFile('output/home/results.json',JSON.stringify({viewports:results,savedNamePrecedence:true},null,2));
}finally{await browser.close();}
