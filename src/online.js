import {ROOM_PROTOCOL} from './room-protocol.js';
const storageKey='ember-room-seat-v1';
const remote=import.meta.env?.VITE_ROOM_URL?.trim();
const endpoint=document.documentElement.hasAttribute('data-rooms')
  ?(location.protocol==='https:'?'wss://':'ws://')+location.host+'/room'
  :location.protocol!=='file:'&&remote?.startsWith('wss://')?remote:null;
export const isHosted=!!endpoint;
export function lastSeat(){
  for(const store of ['sessionStorage','localStorage'])try{
    const key=JSON.parse(globalThis[store].getItem(storageKey));
    if(key&&/^(?:[A-Z]{5}|[A-F0-9]{10})$/.test(key.code)&&/^[a-f0-9]{64}$/.test(key.token))return key;
  }catch{}
  return null;
}
let lastAllocation;
const allocationProof=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');

export function enterRoom(op,name,code,onGame,onStatus,onDraft,onSignal,clan,signal){
  return new Promise((resolve,reject)=>{
    let key=op==='sync'?lastSeat():null,started=false,closed=false;
    if(op==='sync'&&!key)return reject(Error('No saved seat in this browser. Join a new room instead.'));
    // The same proof is reused throughout a connection attempt. The server stores
    // only its hash and can recover the seat even if allocation succeeded unseen.
    const signature=JSON.stringify([op,name,code,clan]);
    const allocation=key?null:lastAllocation?.signature===signature&&lastAllocation.until>Date.now()?lastAllocation.proof:allocationProof();
    if(allocation)lastAllocation={signature,proof:allocation,until:Date.now()+300000};
    const deadline=Date.now()+65000;
    let socket,retry,watchdog,heartbeat,pending,noticeTimer,attempt=0;
    const writable=()=>room.connected&&socket?.readyState===WebSocket.OPEN;
    const room={saved:true,revision:0,online:false,connected:false,busy:false,subscribed:false,terminal:false,error:'',notice:'',
      stop(){closed=true;clearTimeout(retry);clearTimeout(watchdog);clearInterval(heartbeat);clearTimeout(noticeTimer);globalThis.removeEventListener?.('offline',offline);globalThis.removeEventListener?.('online',online);socket?.close();},
      signal(signal){if(room.online&&writable())socket.send(JSON.stringify({op:'signal',signal}));},
      draft(pools){if(room.online&&!room.busy&&writable())socket.send(JSON.stringify({op:'draft',revision:room.revision,pools}));},
      send(type,args=[]){
        if(room.busy||!writable()||(!room.online&&type!=='transferHost'))return false;
        pending=type;room.busy=true;room.notice='';onStatus(room);
        const command=['ready','rematch','transferHost'].includes(type)?{op:type}:{op:'play',type,args};
        socket.send(JSON.stringify({...command,revision:room.revision}));return true;
      }
    };
    function notice(message){
      room.notice=message;clearTimeout(noticeTimer);
      noticeTimer=setTimeout(()=>{room.notice='';if(started&&!closed)onStatus(room);},8000);
    }
    function fail(message){
      room.stop();signal?.removeEventListener('abort',cancel);
      if(!started)reject(Error(message));
      else {room.busy=room.online=room.connected=false;room.terminal=true;room.error=message;onStatus(room);}
    }
    function connect(){
      if(closed)return;
      if(started&&globalThis.navigator?.onLine===false){room.error='Offline · Reconnect to Wi-Fi';onStatus(room);return;}
      if(!started&&Date.now()>=deadline)return fail('Room service unavailable. Check the connection and try again.');
      clearTimeout(retry);clearTimeout(watchdog);clearInterval(heartbeat);heartbeat=null;
      if(pending){notice("Connection interrupted. Check the restored move before retrying.");pending=null;room.busy=false;}
      const ws=socket=new WebSocket(endpoint);
      const arm=ms=>{clearTimeout(watchdog);watchdog=setTimeout(()=>ws.close(),ms);};
      arm(started?20000:Math.max(1,deadline-Date.now()));
      ws.onerror=()=>{}; // Close/timeout owns the retry policy.
      ws.onopen=()=>{
        if(closed||socket!==ws)return;
        ws.send(JSON.stringify({protocol:ROOM_PROTOCOL,...(key?{op:'sync',...key}:{op,name,code,lobby:true,clan,allocation})}));
      };
      ws.onmessage=event=>{
        if(closed||socket!==ws)return;
        let packet;try{packet=JSON.parse(event.data);}catch{return ws.close();}
        const {data,error,reply,draft,reaction}=packet;
        if(reaction){onSignal(reaction);return;}
        if(draft){if(draft.revision===room.revision)onDraft(draft.pools);return;}
        if(error){
          if(!room.connected)return fail(error);
          pending=null;room.busy=false;notice(error);
          // Ask for a full snapshot, even at the same revision: a rejected
          // optimistic draft may disagree with the last saved arrangement.
          ws.send(JSON.stringify({op:'sync'}));onStatus(room);return;
        }
        if(!data||!Number.isSafeInteger(data.revision))return ws.close();
        if(packet.protocol!==ROOM_PROTOCOL)return fail('Room service and game versions differ. Refresh both devices after the service update.');
        arm(16000);
        room.connected=true;
        if(!heartbeat){
          attempt=0;
          heartbeat=setInterval(()=>{
            if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({op:'sync',revision:room.revision}));
          },5000);
        }
        if(!started){
          key={code:data.code,token:data.token??key?.token??allocation};
          try{sessionStorage.setItem(storageKey,JSON.stringify(key));}catch{}
          try{localStorage.setItem(storageKey,JSON.stringify(key));}catch{room.saved=false;}
          if(lastAllocation?.proof===allocation)lastAllocation=null;room.seat=data.seat;room.code=data.code;
        }
        const action=['ready','play','rematch','transferHost'].includes(reply)?pending:null;
        if(action){pending=null;room.busy=false;if(action==='transferHost')notice('You are now hosting. Waiting for your rival.');}
        const changed=data.revision>room.revision;
        room.names=data.names;room.ready=data.ready;room.wins=data.wins??[0,0];room.host=data.host??0;
        room.online=data.online;room.votes=data.votes;room.error='';room.revision=data.revision;
        if(data.game&&(!room.subscribed||changed)){room.subscribed=true;onGame(room,data.game,data.names,action);}
        else if(data.game?.phase==='split'&&reply==='sync')onDraft(data.game.pools);
        onStatus(room);
        if(!started){started=true;signal?.removeEventListener('abort',cancel);resolve(room);}
      };
      ws.onclose=event=>{
        if(closed||socket!==ws)return;
        clearInterval(heartbeat);heartbeat=null;clearTimeout(watchdog);
        if(event.code===4004)return fail('Room no longer available. Return home to start another duel.');
        if(event.code===4009)return fail('This seat is now open in another tab. Return home to resume here.');
        room.busy=room.online=room.connected=false;
        if(pending)notice('Connection interrupted. Check the restored move before retrying.');
        pending=null;room.error='Reconnecting…';if(started)onStatus(room);
        retry=setTimeout(connect,Math.min(10000,500*2**attempt++));
      };
    }
    function offline(){if(started&&!closed){room.online=room.connected=false;room.error='Offline · Reconnect to Wi-Fi';onStatus(room);socket?.close();}}
    function online(){if(started&&!closed&&!room.connected&&(!socket||socket.readyState>=WebSocket.CLOSING)){clearTimeout(retry);connect();}}
    function cancel(){if(!started)fail('Connection cancelled.');}
    if(signal?.aborted)return cancel();
    signal?.addEventListener('abort',cancel,{once:true});
    globalThis.addEventListener?.('offline',offline);globalThis.addEventListener?.('online',online);
    connect();
  });
}
