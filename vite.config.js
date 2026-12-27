import {defineConfig,loadEnv} from 'vite';
import {fileURLToPath} from 'node:url';
import {validateRoomUrl} from './scripts/room-config.mjs';

export default defineConfig(({mode})=>{
  validateRoomUrl(loadEnv(mode,process.cwd(),'VITE_').VITE_ROOM_URL);
  return {
    base:'./',
    define:{__BOARD_STUDY__:'true',__REVIEW__:'false'},
    build:{rollupOptions:{input:{
      game:fileURLToPath(new URL('./index.html',import.meta.url)),
      hudKit:fileURLToPath(new URL('./design/hud-kit/index.html',import.meta.url))
    }}}
  };
});
