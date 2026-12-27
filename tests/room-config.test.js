import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateRoomUrl} from '../scripts/room-config.mjs';

test('static room builds reject placeholders and malformed room endpoints',()=>{
  for(const url of [undefined,'','wss://example.org/room','wss://example.org:8443/room'])validateRoomUrl(url);
  for(const url of ['invalid','ws://example.org/room','https://example.org/room','wss://YOUR-SERVICE.onrender.com/room',
    'wss://example.org','wss://example.org/room/','wss://example.org/room?test','wss://name@example.org/room']){
    assert.throws(()=>validateRoomUrl(url),/VITE_ROOM_URL/);
  }
});
