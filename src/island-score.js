// Four bars of D minor, with an answering phrase over the second pass.
const harmony=[[38,45,53,57],[34,41,50,53],[41,48,57,60],[36,43,52,55]];
const call=[69,null,72,74,null,72,69,null,65,null,69,null,67,null,null,null];
export function scoreBeat(index,finalRound){
  const bar=Math.floor(index/8)%4,step=index%8,chord=harmony[bar];
  const voices=[];
  if(!step)for(const key of chord)voices.push([key,3.7,.022,.36]);
  if(step%2===0||finalRound)voices.push([chord[[1,2,3,2,1,3,2,3][step]]+12,1.02,.023,.008]);
  const melody=call[index%16];
  if(melody&&index%32<16)voices.push([melody+(bar===1?-2:0),1.55,.022,.11]);
  if(finalRound&&[0,3,4,6].includes(step))voices.push([38,.27,.05,.008]);
  return voices;
}
export function createScore(enabled){
  let ctx,timer,barTime,beat=0,mode='quiet',paused=false;
  function queue(){
    if(!ctx)return;
    const urgent=mode==='final';
    if(barTime<ctx.currentTime)barTime=ctx.currentTime+.03;
    while(barTime<ctx.currentTime+.24){
      for(const [key,duration,volume,attack] of scoreBeat(beat,urgent)){
        const voice=ctx.createOscillator(),amp=ctx.createGain();
        voice.type=attack<.01?'triangle':'sine';
        voice.frequency.value=440*2**((key-69)/12);
        amp.gain.setValueAtTime(0,barTime);
        amp.gain.linearRampToValueAtTime(volume,barTime+attack);
        amp.gain.exponentialRampToValueAtTime(.0001,barTime+duration);
        voice.connect(amp).connect(ctx.destination);
        voice.start(barTime);voice.stop(barTime+duration);
      }
      beat=(beat+1)%32;barTime+=urgent?.295:.425;
    }
  }
  function stop(){
    clearInterval(timer);timer=null;
    ctx?.close().catch(()=>{});ctx=null;
  }
  function sync(){
    if(!enabled||paused||mode==='quiet'){stop();return;}
    try{
      if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return;}
      ctx=new AudioContext();barTime=ctx.currentTime+.04;beat=0;
      queue();timer=setInterval(queue,125);
    }catch{stop();}
  }
  return {
    get enabled(){return enabled;},
    set enabled(value){enabled=value;sync();},
    scene(value){if(mode===value)return;mode=value;sync();},
    pause(value){paused=value;sync();},
    unlock(){if(ctx?.state==='suspended')ctx.resume().catch(()=>{});}
  };
}
