// Isolated test-only service: two private seats start one legal Finish Pool
// from completion. This server is never imported by the production build.
import {createServer} from 'node:http';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {rooms} from '../server/rooms.mjs';
import {attachRooms} from '../server/socket.mjs';
import {fixture} from './victory-fixture.js';
const dbPath=join(await mkdtemp(join(tmpdir(),'ep-results-')),'test.sqlite');
const allocation=rooms(dbPath);
const red=allocation.request({op:'create',name:'Crimson Ash'});
const blue=allocation.request({op:'join',name:'Glacier Frost',code:red.code});
allocation.close();
const db=new DatabaseSync(dbPath),record=JSON.parse(db.prepare('SELECT body FROM matches WHERE code=?').get(red.code).body);
record.game=JSON.parse(fixture(.2,true).raw).state;record.game.matchId='0'.repeat(32);record.wins=[0,0];
db.prepare('UPDATE matches SET body=?,updated=? WHERE code=?').run(JSON.stringify(record),Date.now(),red.code);db.close();
const service=rooms(dbPath);
const server=createServer(async(req,res)=>{
 const path=req.url.split('?')[0];
 const init=path==='/red'?red:path==='/blue'?blue:null;
 const file=init||path==='/'?'/index.html':path;
 if(!/^\/(?:index\.html|sw\.js|manifest\.webmanifest|ember-[\w.-]+|(?:assets|help)\/(?:hud\/)?[\w.-]+)$/.test(file)){res.writeHead(404).end();return;}
 const ext=file.split('.').pop(),mime={html:'text/html',js:'text/javascript',css:'text/css',webmanifest:'application/manifest+json',png:'image/png',svg:'image/svg+xml'};
 try{
  let body=await readFile(new URL('../dist'+file,import.meta.url));
  if(ext==='html'){body=body.toString().replace('<html ','<html data-rooms ');if(init)body=body.replace('<head>','<head><script>sessionStorage.setItem("ember-room-seat-v1",'+JSON.stringify(JSON.stringify({code:init.code,token:init.token}))+');history.replaceState(null,"","#room");</script>');}
  res.setHeader('Content-Type',mime[ext]||'application/octet-stream');res.setHeader('Cache-Control','no-store');res.end(body);
 }catch{res.writeHead(404).end();}
});
attachRooms(server,service);server.listen(4291,'127.0.0.1',()=>console.log('Isolated room result preview ready on 4291'));
