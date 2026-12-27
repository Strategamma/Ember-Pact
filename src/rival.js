import DragonWorker from './dragon-worker.js?worker&inline';
import {dragonPlan} from './dragon.js';

// The controller controls timing only. The game still commits each move through playCommand.
export function rival({enabled,paused,commit}){
  let running,worker,timer,plan=[];
  function stop(){
    worker?.terminate();worker=null;
    clearTimeout(timer);running=null;plan=[];
  }
  function schedule(s){
    if(!enabled(s)){stop();return;}
    if(running===s)return;
    stop();running=s;
    function next(){
      if(running!==s||!enabled(s))return;
      if(paused()){timer=setTimeout(next,180);return;}
      if(!plan.length){
        const {deck,activity,log,...publicState}=s;
        const snapshot={...publicState,log:[]};
        const started=performance.now();
        function ready(moves){
          if(running!==s)return;
          plan=moves;
          timer=setTimeout(next,Math.max(40,550-(performance.now()-started)));
        }
        if(!['split','choose','resolve'].includes(s.phase)){ready(dragonPlan(snapshot));return;}
        function fallback(){worker?.terminate();worker=null;ready(dragonPlan(snapshot));}
        try{
          worker??=new DragonWorker();
          worker.onmessage=e=>ready(e.data);
          worker.onerror=e=>{e.preventDefault();fallback();};
          worker.postMessage(snapshot);
        }catch{fallback();}
        return;
      }
      const move=plan.shift();
      commit(move);
      if(running===s)timer=setTimeout(next,move.type==='roll'?140:plan.length?610:280);
    }
    next();
  }
  return schedule;
}
