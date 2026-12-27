import {WebSocketServer,WebSocket} from 'ws';
import {ROOM_PROTOCOL} from '../src/room-protocol.js';

export function attachRooms(server,service,origins=''){
  const allowed=new Set(origins.split(',').map(s=>s.trim()).filter(Boolean));
  const ws=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false});
  const groups=new Map(),limits=new Map();
  server.on('upgrade',(req,socket,head)=>{
    const origin=req.headers.origin;
    const ok=allowed.size?allowed.has(origin):origin==='http://'+req.headers.host||origin==='https://'+req.headers.host;
    if(!ok||req.url!=='/room'){socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');return;}
    ws.handleUpgrade(req,socket,head,client=>ws.emit('connection',client,req));
  });
  function push(client,data){
    if(client.readyState!==WebSocket.OPEN)return;
    if(client.bufferedAmount>512000)return client.terminate();
    client.send(JSON.stringify(data));
  }
  function notify(code,except){
    for(const peer of groups.get(code)||[]){
      if(peer===except)continue;
      try{
        const data=service.request({op:'sync',...peer.auth,revision:peer.revision},true);
        peer.revision=data.revision;
        push(peer,{data,protocol:ROOM_PROTOCOL});
      }catch{peer.close(4004,'Room no longer available');}
    }
  }
  ws.on('connection',(client,req)=>{
    const ip=req.socket.remoteAddress;
    client.last=Date.now();
    client.on('error',()=>client.terminate());
    client.on('message',(raw,binary)=>{
      try{
        if(client.superseded)return;
        if(binary)throw Error('Expected JSON.');
        const msg=JSON.parse(raw.toString());
        if(!msg||typeof msg!=='object')throw Error('Invalid message.');
        const first=!client.auth;
        if(first){
          if(msg.protocol!==ROOM_PROTOCOL)throw Error('Game updated. Refresh both devices and try again.');
          if(!['create','join','sync'].includes(msg.op))throw Error('Join a room first.');
          const bucket=limits.get(ip)??{count:0,until:Date.now()+60000};
          if(bucket.until<Date.now()){bucket.count=0;bucket.until=Date.now()+60000;}
          limits.set(ip,bucket);
          if(msg.op!=='sync'&&++bucket.count>30)throw Error('Too many attempts. Try again in a minute.');
          delete msg.revision;
        }else if(!['sync','play','rematch','draft','ready','signal','transferHost'].includes(msg.op))throw Error('Already seated.');
        const data=service.request({...msg,...client.auth});
        if(msg.op==='signal'){
          if(data)for(const peer of groups.get(client.auth.code))push(peer,{reaction:data});
          return;
        }
        if(msg.op==='draft'){
          for(const peer of groups.get(data.code))if(peer!==client)push(peer,{draft:data});
          return;
        }
        if(first){
          client.auth={code:data.code,token:data.token??msg.token};
          client.seat=data.seat;
          if(!groups.has(data.code))groups.set(data.code,new Set());
          const group=groups.get(data.code);
          group.add(client);
          for(const old of group){
            if(old===client||old.seat!==client.seat)continue;
            old.superseded=true;group.delete(old);
            old.close(4009,'Seat opened in another tab');
          }
        }
        client.last=Date.now();client.revision=data.revision;
        push(client,{reply:msg.op,data,protocol:ROOM_PROTOCOL});
        if(first||msg.op!=='sync')notify(data.code,client);
      }catch(e){
        if(client.auth&&['Room unavailable.','Invalid seat.'].includes(e.message))return client.close(4004,'Room no longer available');
        push(client,{error:e.message.slice(0,140)});
      }
    });
    client.on('close',()=>{
      if(!client.auth||client.superseded)return;
      const {code}=client.auth,group=groups.get(code);
      if(!group)return;
      group.delete(client);
      if(![...group].some(p=>p.seat===client.seat))service.disconnect(code,client.seat);
      if(!group.size)groups.delete(code);else notify(code);
    });
  });
  const timer=setInterval(()=>{
    for(const client of ws.clients)if(Date.now()-client.last>15000)client.terminate();
    for(const [ip,bucket] of limits)if(Date.now()>bucket.until)limits.delete(ip);
  },3000);
  timer.unref();
  server.on('close',()=>{clearInterval(timer);ws.close();});
  return ws;
}
