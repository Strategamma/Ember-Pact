import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('offline shell stays in its own arcade path and keeps room traffic live',async()=>{
  const scope='https://decadenceinc.com/games/ember/';
  const events={},stored=new Set(),deleted=[];
  const cache={
    addAll:async files=>files.forEach(file=>stored.add(file)),
    match:async file=>stored.has(file)?file:null
  };
  const caches={open:async()=>cache,keys:async()=>['another-game','ember-pact:'+scope+':old'],delete:async key=>deleted.push(key)};
  const self={registration:{scope},clients:{claim:async()=>{}},addEventListener:(name,fn)=>events[name]=fn};
  runInNewContext(readFileSync('scripts/offline-worker.js','utf8'),{
    self,URL,caches,version:'current',files:['index.html','assets/game.js']
  });
  let result;
  for(const step of ['install','activate']){
    events[step]({waitUntil:p=>result=p});
    await result;
  }
  assert.deepEqual(deleted,['ember-pact:'+scope+':old']);
  function load(path,mode){
    let response;
    events.fetch({request:{url:scope+path,method:'GET',mode},respondWith:p=>response=p});
    return response;
  }
  assert.equal(await load('?launch=1#play','navigate'),scope+'index.html');
  assert.equal(await load('assets/game.js'),scope+'assets/game.js');
  assert.equal(load('room'),undefined);
  assert.equal(load('../other/index.html','navigate'),undefined);
});
