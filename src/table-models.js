// Shared, Z-facing tabletop miniatures. Bake each assembly to one geometry
// so the same piece can appear many times on the island.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const gold=0xf0a63b,light=0xffdf85,bronze=0x91431a,ink=0x122338,teal=0x14626c;
const cache=new Map();
function sculpt(name,build){
  if(cache.has(name))return cache.get(name).clone();
  const parts=[];
  function add(geo,color,x=0,y=0,z=0,angle=0){
    const g=geo.index?geo.toNonIndexed():geo;
    g.deleteAttribute('uv');
    g.rotateZ(angle);g.translate(x,y,z);
    const rgb=new T.Color(color),n=g.attributes.position.count;
    const attr=new T.BufferAttribute(new Float32Array(n*3),3);
    for(let i=0;i<n;i++)attr.setXYZ(i,rgb.r,rgb.g,rgb.b);
    g.setAttribute('color',attr);parts.push(g);
  }
  const box=(w,h,d,c,x,y,z,r=.06,a=0)=>add(new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z,a);
  const disk=(r,h,n,c,x,y,z,a)=>add(new T.CylinderGeometry(r*.96,r,h,n).rotateX(Math.PI/2),c,x,y,z,a);
  const jewel=(r,c,x,y,z,stretch=1)=>add(new T.OctahedronGeometry(r).scale(1,stretch,.64),c,x,y,z);
  function plate(points,c,z,d=.06,b=.025){
    const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    add(new T.ExtrudeGeometry(shape,{depth:d,bevelSize:b,bevelThickness:b,bevelSegments:1}),c,0,0,z);
  }
  build({add,box,disk,plate,jewel});
  const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.34}));
  mesh.name=name;cache.set(name,mesh);
  return mesh.clone();
}

export const relic=()=>sculpt('sun-crystal',({disk,add})=>{
  disk(.79,.25,8,bronze,0,0,.125);
  disk(.76,.12,8,gold,0,0,.29);
  disk(.63,.12,8,ink,0,0,.37);
  disk(.51,.14,8,light,0,0,.45);
  const crystal=new T.OctahedronGeometry(.63).scale(1,1,1.46).rotateZ(Math.PI/4);
  add(crystal,0xff921b,0,0,1.05);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    add(new T.ConeGeometry(.14,.52,4).rotateX(Math.PI/2),light,.53*Math.cos(a),.53*Math.sin(a),.57);
  }
});
export const chest=()=>sculpt('pact-chest',({box,jewel})=>{
  box(1.84,1.03,1.1,0x642710,0,0,.55,.11);
  for(let i=0;i<3;i++)box(1.82,1.09,.22,0xb54b19,0,0,.18+i*.25);
  box(1.92,1.18,.64,0xd26620,0,0,1.06,.25);
  for(const s of [-1,1]){
    box(.2,1.23,1.42,gold,s*.66,0,.71,.095);
    box(1.9,1.18,.115,light,0,0,.43+s*.35);
  }
  box(.46,.18,.51,bronze,0,-.61,.76);
  box(.38,.17,.43,light,0,-.65,.77);
  jewel(.13,0x0f989a,0,-.76,.78);
});
export const crest=()=>sculpt('twin-wings',({disk,jewel,plate})=>{
  for(const s of [-1,1]){
    const wing=(pts,c,z)=>plate(pts.map(([x,y])=>[x*s,y]),c,z);
    for(let j=0;j<4;j++){
      const x=2.92-j*.37,y=1.14-j*.54;
      wing([[.45,.5-j*.29],[x,y],[x-.26,y-.4],[.74,-.57-j*.11]],bronze,.025*j);
      wing([[.5,.57-j*.3],[x,y+.03],[x-.29,y-.29],[.75,-.42-j*.12]],gold,.04+j*.05);
      wing([[.73,.43-j*.3],[x-.23,y-.09],[x-.36,y-.22],[.77,-.29-j*.12]],s>0?0x1e88b1:0xb72d18,.12+j*.05);
    }
    wing([[.46,.46],[1.22,1.29],[1.1,.54],[.67,.1]],light,.31);
  }
  disk(1.05,.31,8,bronze,0,0,.24);
  disk(.98,.21,8,light,0,0,.43);
  disk(.86,.22,8,ink,0,0,.49);
  disk(.77,.15,4,gold,0,0,.61);
  jewel(.61,0xff511c,0,0,.74,1.23);
  jewel(.28,0xffbd24,0,.04,.99,1.46);
  for(const s of [-1,1])jewel(.11,light,.78*s,0,.66);
  plate([[-.47,-.56],[0,-1.33],[.47,-.56]],gold,.24);
});
export const book=()=>sculpt('field-journal',({box,jewel})=>{
  for(const z of [0,.45])box(1.48,1.85,.12,0x7c3215,0,0,z);
  box(1.39,1.73,.38,0xffd788,.01,0,.22);
  box(1.39,1.76,.1,teal,0,0,.51);
  box(.24,1.88,.61,bronze,-.66,0,.24,.11);
  for(const s of [-1,1]){
    box(.31,.18,.66,gold,-.66,s*.67,.24);
    box(.23,.28,.16,light,.6,s*.76,.53);
  }
  box(.79,.79,.13,gold,.04,0,.58,.06,Math.PI/4);
  jewel(.42,0x14d3c4,.04,0,.65);
});
export const compass=(gear=false)=>sculpt(gear?'brass-wheel':'wayfinder',({disk,box,plate,jewel})=>{
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    box(gear?.3:.1,gear?.36:.18,.21,light,.85*Math.sin(a),.85*Math.cos(a),0,.035,-a);
  }
  disk(.89,.31,24,bronze,0,0,0);
  disk(.85,.14,24,gold,0,0,.17);
  disk(.7,.11,24,ink,0,0,.22);
  if(gear){
    disk(.49,.15,12,light,0,0,.31);
    jewel(.35,teal,0,0,.42);
  }else{
    for(const s of [-1,1])plate([[-.19,.1],[s*.29,s*.75],[.19,-.1]],s>0?0xf74224:0x60f9ee,.32);
    disk(.16,.15,12,light,0,0,.48);
  }
});
export const crown=()=>sculpt('clan-crown',({plate,jewel,box})=>{
  plate([[-.88,.47],[-.41,.03],[0,.74],[.41,.03],[.88,.47],[.64,-.47],[-.64,-.47]],gold,0,.27,.06);
  box(1.46,.19,.45,light,0,-.51,.12);
  jewel(.23,0xe22e0b,0,-.08,.33,1.3);
  for(const s of [-1,1])jewel(.12,teal,.48*s,-.14,.34);
});
export const fittings=()=>({hex:seal(),spark:seal(true),flag:banner(),crest:crest(),boards:book(),progress:compass(),settings:compass(true),relics:relic(),treasure:chest(),crown:crown()});

export const plaque=(name,enamel)=>sculpt(name,({box,jewel})=>{
  box(6.32,1.54,.24,0x452210,0,-.055,0,.12);
  box(6.29,1.48,.23,gold,0,.015,.13,.105);
  box(6.21,1.4,.21,0x552710,0,.01,.23,.095);
  box(6.11,1.31,.21,enamel,0,.01,.32,.1);
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      box(.46,.082,.1,light,s*2.94,t*.524,.44,.036,-s*t*Math.PI/4);
      jewel(.078,gold,s*3.004,t*.56,.51);
    }
    jewel(.073,light,0,s*.68,.43,.85);
  }
});

export const seal=(wild=false)=>sculpt(wild?'star-sigil':'land-sigil',({disk,plate,jewel})=>{
  disk(.94,.25,6,bronze,0,0,0);
  disk(.92,.15,6,light,0,0,.18);
  disk(.79,.14,6,wild?0x552477:0x196653,0,0,.29);
  if(wild){
    plate([[0,.69],[.16,.18],[.64,0],[.16,-.18],[0,-.69],[-.16,-.18],[-.64,0],[-.16,.18]],0xffc8ff,.4);
    jewel(.21,light,0,0,.53);
  }else{
    plate([[-.53,0],[-.36,.16],[-.13,-.08],[.32,.43],[.51,.26],[-.12,-.45]],0xc9ff91,.41);
  }
});
export const banner=()=>sculpt('clan-banner',({box,plate,jewel})=>{
  box(.12,1.91,.14,gold,-.58,0,0);
  jewel(.16,light,-.58,.92,0);
  plate([[-.49,.77],[.15,.59],[.88,.74],[.57,.22],[.87,-.32],[.2,-.42],[-.49,-.23]],0xda3723,.02);
  jewel(.25,light,.07,.16,.16,1.4);
});

// Small fittings keep a broad, quiet centre for labels and game symbols.
export const stud=(name,enamel)=>sculpt(name,({disk})=>{
  disk(1,.17,40,0x271511,0,-.055,0);
  disk(.985,.15,40,bronze,0,0,.1);
  disk(.95,.12,40,light,0,.025,.2);
  disk(.88,.14,40,0x572e18,0,.016,.27);
  disk(.82,.11,40,enamel,0,.022,.36);
  disk(.74,.07,40,enamel,0,.038,.42);
});
export const keycap=(name,enamel)=>sculpt(name,({box})=>{
  box(2.35,1.93,.31,0x0b1019,0,-.04,0,.15);
  box(2.32,1.86,.29,0x9c6a36,0,.012,.15,.14);
  box(2.28,1.8,.27,0xe4b876,0,.03,.21,.13);
  box(2.21,1.73,.24,0x10202a,0,.02,.29,.12);
  box(2.17,1.66,.23,enamel,0,.04,.36,.11);
});

export const targetKey=()=>sculpt('target-key',({disk})=>{
  disk(1,.24,6,bronze,0,-.04,0);
  disk(.98,.2,6,light,0,.02,.15);
  disk(.90,.19,6,0x42ffed,0,.025,.25);
  disk(.79,.16,6,0x097f82,0,.03,.35);
});
