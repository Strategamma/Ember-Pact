// Short, local cues. Browser audio policies must never interfere with play.
import {regionStats} from './rules.js';
import {PROJECTS,REGIONS,CELLS} from './data.js';
export function moveCue(before,after,type){
  if(after.phase==='complete')return 'complete';
  const p=before.actor,old=before.players[p],now=after.players[p];
  if(PROJECTS.some((a,i)=>old.projects[i]<a.cost&&now.projects[i]===a.cost))return 'unlock';
  if(now.relics>old.relics)return 'relic';
  if(REGIONS.some(r=>after.slots[r.id].length>before.slots[r.id].length))return 'markCrest';
  const cell=CELLS.find(c=>after.board[c.id]&&!before.board[c.id]);
  if(cell){
    const from=regionStats(before,cell.region).winner,to=regionStats(after,cell.region).winner;
    if(from!==to)return to===null?'tie':from===null?'claim':'capture';
  }
  if(after.actor!==p)return type==='lockSplit'?type:'turn';
  return type;
}
const cues={
  tab:[588,784],open:[330,494],close:[392,294],camera:[240],turn:[392,587,784],
  nextRound:[294,440,587],unlock:[392,494,587,784,988],blockRelic:[220,147],
  skipElement:[247,196],returnItem:[392,330],repeatDie:[523,659,523],
  acknowledgeImpossible:[220],
  roll:[],claim:[294,440,587],capture:[220,330,494,659],tie:[440,330],
  pick:[490],moveItem:[330],lockSplit:[294,440],choosePool:[440,587],
  selectElement:[392],commitShape:[220,330],markCrate:[523,659,784],
  markCrest:[330,494],relic:[587,740,880],place:[220,440],
  finishPool:[392,294],complete:[294,370,440,587,740,880]
};
export function createSound(enabled){
  let ctx,noise,paused=false;
  function envelope(source,t,length,level){
    const amp=ctx.createGain();
    amp.gain.setValueAtTime(0,t);
    amp.gain.linearRampToValueAtTime(level,t+.003);
    amp.gain.exponentialRampToValueAtTime(.0001,t+length);
    source.connect(amp).connect(ctx.destination);
  }
  function note(hz,t,length,level,type='sine',end=hz){
    const tone=ctx.createOscillator();
    tone.type=type;
    tone.frequency.setValueAtTime(hz,t);
    if(end!==hz)tone.frequency.exponentialRampToValueAtTime(end,t+length);
    envelope(tone,t,length,level);
    tone.start(t);tone.stop(t+length);
  }
  function clack(t,hz,level){
    if(!noise){
      noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.045),ctx.sampleRate);
      const data=noise.getChannelData(0);
      // Noise never consumes randomness from the game.
      let seed=29;
      for(let i=0;i<data.length;i++){
        seed=Math.imul(1664525,seed)+1013904223|0;
        data[i]=seed/2147483648;
      }
    }
    const hit=ctx.createBufferSource(),wood=ctx.createBiquadFilter();
    hit.buffer=noise;wood.type='bandpass';wood.frequency.value=hz*6;
    hit.connect(wood);envelope(wood,t,.04,level);
    hit.start(t);hit.stop(t+.045);
    note(hz,t,.085,level*.7,'triangle',hz*.46);
  }
  function play(key){
    const notes=cues[key];
    if(!enabled||paused||!notes)return;
    try{
      ctx??=new AudioContext();
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      const start=ctx.currentTime;
      if(key==='roll'){
        // Two light rattles, first contact, then the staggered bounce.
        [0,.069,.272,.321,.367,.394,.442,.502,.563].forEach((dt,i)=>
          clack(start+dt,[310,430,260,390,480,310,290,420,340][i],i<2?.06:i<6?.115:.055));
        return;
      }
      const soft=['pick','camera','tab','open','close'].includes(key);
      const impact=['place','capture','claim','tie','commitShape','blockRelic','relic'].includes(key);
      const bright=['unlock','complete','relic','markCrate','capture','claim'].includes(key);
      const finale=key==='complete';
      if(impact)clack(start+.163,205,.15);
      const step=finale?.112:soft?.045:.075;
      notes.forEach((hz,i)=>{
        const t=start+(impact?.19:0)+step*i,length=soft?.09:finale?.83:bright?.46:.18;
        const pitchDrop=['place','moveItem','camera'].includes(key);
        note(hz,t,length,soft?.034:.064,soft||bright?'sine':'triangle',pitchDrop?hz*.55:hz);
        if(bright)note(hz*2.01,t,.21,.016);
      });
      if(key==='unlock'||key==='relic'){
        // A soft struck fifth below the rising chimes.
        note(196,start+.15,.52,.05,'triangle',147);
        note(1175,start+.44,.72,.024);
      }
      if(finale){
        [0,.36,.72,1.42].forEach(dt=>note(107,start+dt,.42,.085,'sine',48));
        [587,740,880,1175].forEach((hz,i)=>note(hz,start+1.05+.12*i,1.24,.025,'triangle'));
        note(147,start,1.2,.07,'triangle');
        [294,440,587,1175].forEach(hz=>note(hz,start+.72,1.45,.039));
      }
    }catch{/* Silent play on unsupported devices. */}
  }
  function pause(hidden){
    paused=hidden;
    if(hidden&&ctx)ctx.suspend?.().catch(()=>{});
  }
  return {play,pause,get enabled(){return enabled;},set enabled(value){enabled=value;if(value)play('choosePool');else if(ctx){ctx.close().catch(()=>{});ctx=null;noise=null;}}};
}
