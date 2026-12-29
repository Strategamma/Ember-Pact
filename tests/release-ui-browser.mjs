import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {assignBrowser} from './fixtures.js';
await fs.mkdir('output/release-ui',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
try{
 for(const viewport of [{width:320,height:568},{width:360,height:640},{width:390,height:844},{width:412,height:915},{width:844,height:390},{width:1280,height:800}]){
  const page=await browser.newPage({viewport,hasTouch:viewport.width<900,deviceScaleFactor:1,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);
  const get=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const click=s=>viewport.width<900?page.locator(s).tap():page.locator(s).click();
  const visible=async(s)=>assert(await page.locator(s).isVisible(),s+' visible');
  const check=async(name)=>{assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,name+' overflow');await page.screenshot({path:'output/release-ui/'+viewport.width+'-'+name+'.png'});};
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:5173/');await page.waitForFunction(()=>!document.querySelector('#home-play').disabled);await check('home');
  await click('#home-learn');assert.match(await page.locator('#sheet-title').innerText(),/Learn to play/);await visible('#begin-tutorial');await check('onboarding');
  await click('#tutorial-rules');await page.getByRole('tab',{name:'Points',exact:true}).click();assert.match(await page.locator('#sheet-body').innerText(),/six shared white slots/);await check('rules');
  await page.keyboard.press('Escape');if(await page.locator('#sheet').isVisible())await page.keyboard.press('Escape');
  await click('#home-settings');await page.locator('#nickname').fill('QA Ash');await click('#save-name');assert.match(await page.locator('#home-greeting').innerText(),/QA Ash/);
  await click('#home-learn');await click('#begin-tutorial');await page.waitForFunction(()=>!document.querySelector('#roll').disabled);assert.match(await page.locator('#tip-title').innerText(),/LESSON 1\/7/);await check('tutorial');
  await click('#roll');await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).phase==='split'&&!document.querySelector('.assignment-source.rolling'));
  assert.match(await page.locator('#tip-title').innerText(),/LESSON 2\/7/);await visible('.dice-lesson-grid');assert.equal(await page.locator('.dice-lesson-grid article').count(),6);assert.match(await page.locator('#sheet-body').innerText(),/One bonus decree every round/);const footer=await page.locator('#resume-game').boundingBox();assert(footer&&footer.y>=0&&footer.y+footer.height<=viewport.height+1,'dice lesson action visible without scrolling');await check('dice-guide');await click('#resume-game');await assignBrowser(page);assert(await page.locator('#lock').isEnabled());await check('split');
  await click('#lock');if(await page.locator('#accept-choice').isVisible())await click('#accept-choice');assert.equal((await get()).phase,'choose');await check('choose');
  await click('#pool-1');await click('#choose');assert.equal((await get()).phase,'resolve');await visible('#item-d3');await check('resolve');
  await click('#item-d3');await click('#targets');await click('[data-hex="14:1"]');await visible('#map-confirm');const before=await get();await click('#map-cancel');assert.equal((await get()).preview,null);assert.deepEqual((await get()).board,before.board);
  await click('#targets');await click('[data-hex="14:1"]');await check('placement');await click('#map-confirm');assert((await get()).board['14:1']);assert.equal(await page.locator('.treasure-sheet [data-project]').count(),7);assert.deepEqual(await page.locator('.treasure-sheet [data-project]').evaluateAll(cards=>cards.filter(card=>{const text=card.querySelector('.power-card>small'),a=card.getBoundingClientRect(),b=text.getBoundingClientRect();return b.bottom>a.bottom-3||b.top<a.top+3;}).map(x=>x.id)),[],'treasure captions inside frames');await check('treasure');await page.locator('#project-0').scrollIntoViewIfNeeded();await click('#project-0');
  await click('#menu');await click('#boards');await visible('.power-grid');assert.equal(await page.locator('.power-grid .spell').count(),7);assert.deepEqual(await page.locator('.power-grid .spell summary').evaluateAll(cards=>cards.filter(card=>{const a=card.getBoundingClientRect(),b=card.querySelector('.cost').getBoundingClientRect();const frame=card.parentElement.getBoundingClientRect();return b.bottom>a.bottom-3||a.right>frame.right+1||card.scrollWidth>card.clientWidth+1;}).map(x=>x.textContent)),[],'power progress inside frames');await check('powers');
  await page.locator('[data-book="relics"]').click();await visible('.gems');await check('relics');await page.locator('[data-book="progress"]').click();await visible('.voyage');await check('progress');await page.locator('[data-book="history"]').click();assert(await page.locator('.static-move').first().isVisible());assert.equal(await page.locator('.static-move').first().evaluate(el=>getComputedStyle(el).opacity),'1');await check('history');
  assert.deepEqual(errors,[]);console.log('Release UI passed',viewport.width,viewport.height);await page.close();
 }
}finally{await browser.close();}
