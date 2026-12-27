import {attachRooms} from './socket.mjs';
import {networkInterfaces} from 'node:os';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {rooms} from './rooms.mjs';

const service=rooms(process.env.ROOM_DB||'./ember-rooms.sqlite');
const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const path=req.url.split('?')[0];
  if(path==='/healthz'){res.writeHead(200).end('ready');return;}
  if(process.env.ROOMS_ONLY==='true'){res.writeHead(404).end();return;}
  const file=path==='/'?'/index.html':path;
  const mime={webmanifest:'application/manifest+json',js:'text/javascript',html:'text/html',css:'text/css',png:'image/png',svg:'image/svg+xml',glb:'model/gltf-binary'};
  const ext=file.split('.').pop();
  if(req.method==='GET'&&(['/index.html','/manifest.webmanifest','/ember-192.png','/ember-512.png','/sw.js'].includes(file)||/^\/(assets|help)\/(hud\/)?[\w.-]+$/.test(file))&&Object.hasOwn(mime,ext)){
    try{
      const content=await readFile(new URL('../dist'+file,import.meta.url));
      res.setHeader('Content-Type',mime[ext]);res.end(ext==='html'?content.toString().replace('<html ','<html data-rooms '):content);return;
    }catch{}
  }
  res.writeHead(404).end();
});
attachRooms(server,service,process.env.ALLOWED_ORIGINS);
const host=process.env.HOST||'127.0.0.1';
server.listen(Number(process.env.PORT||4174),host,()=>{
  const port=server.address().port;
  console.log('Ember Pact room service ready on port '+port);
  if(host==='0.0.0.0'&&process.env.ROOMS_ONLY!=='true'){
    for(const network of Object.values(networkInterfaces()).flat()){
      if(network.family==='IPv4'&&!network.internal)console.log('LAN · http://'+network.address+':'+port);
    }
  }
});
