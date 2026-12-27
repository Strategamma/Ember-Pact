// Empty is valid for an offline or same-origin build. A configured static
// deployment must target the exact path accepted by the WebSocket server.
export function validateRoomUrl(value){
  const raw=value?.trim();
  if(!raw)return;
  let endpoint;
  try{endpoint=new URL(raw);}catch{}
  if(!endpoint||endpoint.protocol!=='wss:'||endpoint.pathname!=='/room'||
     endpoint.username||endpoint.password||raw.includes('?')||raw.includes('#')||
     endpoint.hostname==='your-service.onrender.com'){
    throw Error('VITE_ROOM_URL must be a secure WebSocket URL ending in /room. Leave it unset for a local build.');
  }
}
