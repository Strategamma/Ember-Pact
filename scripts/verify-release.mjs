// Verify the actual arcade artifact in addition to the same-origin room server.
import {loadEnv} from 'vite';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {validateRoomUrl} from './room-config.mjs';
const root=resolve('dist');
const read=name=>readFileSync(resolve(root,name),'utf8');
const page=read('index.html');
const shell=read('sw.js').split('\n')[0];
const files=JSON.parse(shell.slice(shell.indexOf('files=')+6,-1));
for(const name of files){
  assert(!name.startsWith('/')&&!name.includes('..')&&existsSync(resolve(root,name)),name);
}
const manifest=JSON.parse(read('manifest.webmanifest'));
for(const name of ['index.html','manifest.webmanifest',...manifest.icons.map(i=>i.src)])assert(files.includes(name),name);
for(const [,path] of page.matchAll(/(?:src|href)="\.\/([^"]+)"/g))assert(files.includes(path),path);
assert.equal(manifest.scope,'./');
assert.equal(manifest.start_url,'./');
const room=loadEnv('production',process.cwd(),'VITE_').VITE_ROOM_URL?.trim();
validateRoomUrl(room);
if(room){
  const entry=page.match(/src="\.\/(assets\/game-[^"]+\.js)"/)?.[1];
  assert(entry&&read(entry).includes(room),'Missing configured Render connection in the static game');
}else if(process.argv.includes('--online')){
  throw Error('Set VITE_ROOM_URL before building the public multiplayer site.');
}
console.log('Release verified ·',files.length,'offline files ·',room?'Render address embedded':'local server rooms only');
