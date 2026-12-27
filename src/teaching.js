import {REGIONS} from './data.js';
export const TERMS={
  round:['A round','One player divides six dice and an extra card into two piles. The other player chooses and uses a whole pile first. The divider then uses the remaining pile. After both finish, swap who divides.'],
  pile:['A pile','A pile is one group of dice and possibly the extra card, marked A or B. Choose a whole group, not individual dice from both. Piles may have different sizes, but neither can be empty.'],
  decree:['The extra card','A decree is the extra ability card rolled alongside the six dice. Put it in either pile. Whoever receives it taps the card to use its printed action.'],
  hex:['A hex','Each six-sided space on the map is a hex. Tap an outlined empty space to preview your number, then tap ✓ beside the selected hex to place it. Pan and pinch only move your view.'],
  start:['New start','Solid cyan outlines are free. Dashed amber outlines cost one New start. Tap to preview, then confirm to spend it. Each clan has two for the whole match.'],
  connection:['Connecting numbers','Your next number normally touches a shared edge of any of your own numbers, even across region colours. A corner does not connect. A zero connects too. Your rival’s numbers cannot connect yours.'],
  preview:['Preview and confirmation','Gold shows the space you selected. It is not placed yet. Tap ✓ beside the selected hex to commit, or ✕ to cancel. Check any New start cost and resource reward before confirming.'],
  reward:['Strength and reward','Your strength is the sum of your numbers in a region. Your reward is how many points you receive if that strength beats your rival’s at the end. A crest claims a white slot and raises your reward by 1; it adds no strength or immediate points. Tap a region badge to compare both clans. On phones, tap Regions to reveal the badges.'],
  project:['Treasure and projects','A treasure is one crate toward a power shown on your project cards. Open the power picker and tap any unfinished project. For example, 1/2 means one crate is filled and one more unlocks its power. Use an unlocked power immediately, then continue your original action.'],
  relic:['Relics and bonus points','The sparkling relic symbols on the map advance your personal bonus track when you place a number on them. Each collected relic pays the next printed reward, including +0 spaces. Open the menu and tap Relics to compare both players’ tracks. Blocking a relic gives no reward.'],
  echo:['Echo','Tap one of the coloured dice from your own pile to use its current face one extra time. This does not reroll it or consume a normal use that is still waiting.'],
  pair:['An adjacent pair','Select one outlined hex, then its outlined neighbour. Preview both before tapping ✓. Linked zeros collect resources in order after both are placed. A blocked pair removes those spaces and their resources without rewards.'],
  score:['Your score','Earned points come from relic rewards and point powers; you keep them. Projected points also include the regions you would win right now. At game end, add earned points and your own reward in each region where your strength is higher. Tied regions pay neither clan.'],
};
export function teaching(s,flow,{selected=null,poolChoice=null,preview=null,useStart=false,shapeDraft=[]}={},player=p=>p?'Blue':'Red'){
  const e=s.effects[0],me=player(s.actor),other=player(1-s.actor),starts=s.players[s.actor].starts;
  const hint=(step,title,text,target,term)=>({key:`learn2:${s.phase}:${s.actor}:${s.active??''}:${Object.keys(s.board).length}:${s.players[s.actor].projects.join('')}:${step}`,title:`${me} · ${title}`,text,target,term});
  if(flow.actions.includes('acknowledgeImpossible'))return hint('impossible','Continue this action','There is nowhere this effect can legally go. Tap Continue; nothing will be spent.','#ack-impossible',e?.type==='blockRelic'?'relic':'hex');
  if(s.phase==='reveal')return hint('roll','You divide this round',`Win regions with higher totals and collect relics for points. Roll and divide the tribute. ${other} will choose first.`,'#roll','round');
  if(s.phase==='split'){
    if(selected)return hint('destination','Put this item in a pile','Tap A or B to put your selected die or extra card there. You are arranging both piles, not choosing your own.','#pool-0, #pool-1','pile');
    if(flow.unassigned.length)return hint('assign','Divide the dice and card','Drag an unassigned die or card to A or B, or tap the item and then the pile. Give each pile at least one item.','.assignment-source .die','decree');
    if(!s.pools.every(p=>p.length))return hint('empty','Fill the empty pile','Tap an item in the filled pile to move it across. You cannot leave a pile empty.','.pool .die','pile');
    return hint('lock','Let your rival choose',`You have assigned everything. Tap Lock split to give ${other} the choice. Until then, tap any piled item to switch its side.`,'#lock','pile');
  }
  if(s.phase==='choose')return poolChoice===null?hint('choose','Take a whole pile',`Tap A or B to select its entire pile. You will use it first; ${other} gets the other pile.`,'#pool-0, #pool-1','pile'):hint('play','Start with your chosen pile',`Tap Play pile ${poolChoice?'B':'A'}. Then choose any die or card in it; ${other} waits until you finish.`,'#choose','round');
  if(s.phase==='handoff')return hint('handoff','Take the phone',`${me}, tap Ready when you have the phone. Only you use the dice and card in this pile.`,'#ready','pile');
  if(s.phase==='roundEnd')return hint('next','Swap who divides',`Both piles are finished. Tap Next round; ${player(1-s.splitter)} will roll and divide. Keep your map and progress.`,'#next-round','round');
  if(s.phase==='complete')return hint('results',s.mode==='practice'?'Practice finished':'Compare your final scores',s.mode==='practice'?'Tap Start a full duel to play for the island, or Practice again to try another split.':'Tap the score breakdown to see who won each region and how the winner’s total was calculated.',s.mode==='practice'?'#practice-duel':'#final-details','score');
  if(!e)return flow.remaining.length?hint('item','Choose something to use','Tap any die or card. Back to pile keeps it available. Skip uses it up.','.resolve-dice .die:not(:disabled)','decree'):hint('finish','Your pile is finished',s.actor===s.splitter?'Tap Finish pool to close the round.':'Tap Finish pool, then pass the phone so your rival can use their pile.','#finish','round');
  if(e.type==='place'){
    if(preview)return hint('confirm','Check your gold preview',`Tap ✓ beside the selected hex to place ${e.value}${useStart?' and spend 1 New start':''}. Tap ✕ to change your mind.`,'#map-confirm','preview');
    if(!e.free&&!flow.targets.length&&starts&&flow.startTargets.length)return hint('start','Begin a new group','Tap a dashed amber hex. Your first normal placement needs one New start. Only confirmation spends it.','#targets','start');
    if(!flow.targets.length&&!useStart&&!e.free&&!starts)return hint('stuck','This number cannot connect','No legal connected space remains for this number. Tap Skip die to use a different item.','#skip','connection');
    const r=REGIONS.find(r=>r.id===e.region);
    return hint('hex',`Place your ${e.value}`,`Tap an outlined hex ${e.value===0||!r?'in any region':`in ${r.name}`}. ${e.free?'This power is free.':starts?'Cyan is free. Dashed amber costs one New start.':'Connect to one of your numbers.'} Use Choose hex for a list.`,'#targets',e.free?'hex':'connection');
  }
  if(e.type==='crate')return hint('treasure','Choose where your treasure goes','Open Choose a power and tap an unfinished project. Each treasure fills one crate; filling the last crate activates that power.','#projects','project');
  if(e.type==='crest')return hint('crest','Increase your possible reward','Tap Add my reward mark to claim a white slot in this die’s region. Win that region at the end to collect its reward.','#crest','reward');
  if(e.type==='crests')return hint('crests','Claim rewards in two regions','Tap Choose two regions. Pick two different regions with an empty white slot, then confirm both.','#region-pair','reward');
  if(e.type==='repeat')return hint('echo','Use one of your dice again','Tap a coloured die below to use the same face one extra time. These are your own dice, including ones you already used.','.echo-choices button','echo');
  if(e.type==='shape'){
    if(shapeDraft.length===2)return hint('pair-confirm','Check both selected hexes','Tap ✓ beside the selected hex to confirm both together, or ✕ to start your selection again.','#map-confirm','pair');
    if(e.connection&&!shapeDraft.length&&!flow.pairs.length&&starts&&flow.startPairs.length)return hint('pair-start','Begin a linked pair','Tap a dashed amber hex, then its neighbour. Confirming both spends just one New start.','#targets','start');
    return hint(`pair-${shapeDraft.length}`,'Select two neighbouring spaces',shapeDraft.length?'Tap an outlined neighbour of your first selected hex. Then check the complete pair before confirming.':'Tap an outlined hex, then its outlined neighbour. You must select both before confirming.','#targets','pair');
  }
  if(e.type==='blockRelic')return hint(preview?'seal':'relic','Remove a relic without collecting it',preview?'Tap ✓ Seal relic beside the selected hex. This mandatory action gives no bonus.':'Tap an outlined relic on the map, then seal it with ✓. The extra card removes it without giving either clan a reward.',preview?'#map-confirm':'#targets','relic');
  return hint('effect',flow.title,flow.instruction,'#phase-info','round');
}
