// Publisher print-and-play front face, page 2. See docs/SOURCE_AUDIT.md.
export const REGIONS = [
  {id:'green', name:'Jade Wilds', color:'#8fc639', glyph:'♣'},
  {id:'yellow', name:'Sunstone Peaks', color:'#ffcb36', glyph:'△'},
  {id:'pink', name:'Amethyst Reach', color:'#b66ad4', glyph:'✧'},
  {id:'white', name:'Ivory Ruins', color:'#f0debd', glyph:'♜'},
  {id:'orange', name:'Emberlands', color:'#ec782f', glyph:'♨'},
  {id:'blue', name:'Tidebreak', color:'#2888cd', glyph:'≈'},
];
const names={W:'white',G:'green',O:'orange',Y:'yellow',B:'blue',P:'pink'};
const rows=[
  [0,'WWWW'], [1,'WWWWG'], [0,'OWWWGG'], [1,'OWWGGG'], [0,'OOWGGG'],
  [1,'OOOGG'], [0,'OOOGGG'], [0,'OOOYYYY'], [0,'OBYYYY'], [0,'BBBYYY'],
  [0,'BBPPYY'], [0,'BBPPPY'], [0,'BBPPPP'], [1,'BBPPP'], [1,'BBPP'],
];
const relics=['0:3','2:2','3:6','5:1','5:5','7:0','8:4','10:0','10:5','12:0','12:3','13:5'];
const crates=['0:0','1:5','3:1','7:6','14:1','14:3'];
export const CELLS=rows.flatMap(([start,codes],r)=>[...codes].map((code,k)=>{
  const c=start+k, id=`${r}:${c}`;
  return {id,r,c,q:c-Math.ceil(r/2), region:names[code], resource:relics.includes(id)?'relic':crates.includes(id)?'crate':null};
}));
export const CONTENT_ID='publisher-front-v1';
export const RELIC_REWARDS=[0,0,0,1,1,1,2,2,3,3,3,3,3,3];
export const PROJECTS=[
  {id:'wild1',name:'Founding Flame',cost:2,effect:{type:'place',value:1,region:null},description:'Place 1 in any region. Connection or New start required.'},
  {id:'wild2',name:'Elder Claim',cost:3,effect:{type:'place',value:2,region:null},description:'Place 2 in any region. Connection or New start required.'},
  {id:'relic2',name:'Lost Legacy',cost:4,effect:{type:'relic',count:2},description:'Advance two relic spaces, receiving their printed rewards.'},
  {id:'free0',name:'Far Sight',cost:3,effect:{type:'place',value:0,region:null,free:true},description:'Place 0 anywhere available. No connection or start needed.'},
  {id:'free3',name:'Dragonflight',cost:5,effect:{type:'place',value:3,region:null,free:true},description:'Place 3 anywhere available. No connection or start needed.'},
  {id:'points2',name:'Ember Tribute',cost:3,effect:{type:'points',value:2},description:'Earn 2 points immediately.'},
  {id:'points3',name:'Crown Tribute',cost:4,effect:{type:'points',value:3},description:'Earn 3 points immediately.'},
];
export const GUIDED=[0,'crest',1,3,'crate',2];
export const DIE_REGIONS=['green','pink','white','blue','yellow','orange'];
export const FACES=[0,1,2,3,'crest','crate'];
export const DIRS=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
export const adjacent=(a,b)=>DIRS.some(([q,r])=>a.q+q===b.q&&a.r+r===b.r);
export const cellById=id=>CELLS.find(c=>c.id===id);

export const TILES=[
  {id:'crates2',name:'Twin Hoard',short:'2 ▣',description:'Assign two treasures, one at a time. Resolve each unlocked power immediately.',effect:{type:'crate',count:2}},
  {id:'crests2',name:'Twin Banners',short:'2 ⚑',description:'Add one reward mark to each of two different regions.',effect:{type:'crests',count:2}},
  {id:'wild1',name:'Wild 1',short:'WILD 1',description:'Place 1 in any region. Connection or New start required.',effect:{type:'place',value:1,region:null}},
  {id:'linked0',name:'Linked Zeros',short:'0—0',description:'Place two adjacent zeros. The first needs your connection or a New start. Preview the complete pair.',effect:{type:'shape',value:0,count:2,connection:true}},
  {id:'free0',name:'Free Zero',short:'FREE 0',description:'Place 0 anywhere available. No connection or start required.',effect:{type:'place',value:0,region:null,free:true}},
  {id:'block2',name:'Sealed Passage',short:'X—X',description:'Block two adjacent hexes anywhere. Resources on them are lost.',effect:{type:'shape',count:2,block:true}},
  {id:'repeat',name:'Echo Decree',short:'ECHO',description:'Use one die from your own pool one additional time, with the same face. Its original use remains separate.',effect:{type:'repeat'}},
  {id:'remove',name:'Fading Relic',short:'X ✧',description:'Block one unclaimed map relic. No points or resource reward. Mandatory when possible.',effect:{type:'blockRelic',mandatory:true}},
];
export const tileById=id=>TILES.find(t=>t.id===id);

export function itemName(e){
  return e.id==='tile'?tileById(e.face).name:REGIONS.find(r=>r.id===e.region).name+' '+(e.face==='crate'?'treasure':e.face);
}
