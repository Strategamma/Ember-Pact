import * as T from 'three';
import {CELLS} from './data.js';
import {posts} from './dominion.js';
import {shoreline} from './board-motion.js';

// Scenery is a single, unpickable mesh. All horizontal locations are derived
// from perimeter edges, never inserted into the playable grid.
export function coast(centres,lights=[]){
  let seed=7329;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const geo=new T.BufferGeometry(),vertices=[],colors=[];
  const rock=new T.DodecahedronGeometry(1);
  const cone=new T.ConeGeometry(1,1,6).toNonIndexed();
  const tower=new T.CylinderGeometry(.86,1,1,8).toNonIndexed();
  const box=new T.BoxGeometry(1,1,1).toNonIndexed();
  const v=new T.Vector3(),col=new T.Color();
  function add(shape,x,y,z,w,h,d,color,turn=0){
    col.set(color);
    const arr=shape.attributes.position;
    for(let j=0;j<arr.count;j++){
      v.fromBufferAttribute(arr,j);
      vertices.push(x+w*v.x*Math.cos(turn)+d*v.z*Math.sin(turn),y+h*v.y,z+d*v.z*Math.cos(turn)-w*v.x*Math.sin(turn));
      colors.push(col.r,col.g,col.b);
    }
  }
  function fir(x,y,z,h){
    add(tower,x,y+h*.16,z,.046,h*.34,.046,'#644632');
    for(let j=0;j<3;j++){
      const w=h*(.23-.043*j);
      add(cone,x,y+h*(.41+.191*j),z,w,.47*h,w,['#143838','#20594a','#46806a'][j],.7*j);
    }
  }
  function grove(x,y,z,h){
    const nearest=centres.reduce((best,p,i)=>Math.hypot(p.x-x,p.z-z)<Math.hypot(centres[best].x-x,centres[best].z-z)?i:best,0);
    const biome=CELLS[nearest].region;
    if(biome==='pink'||biome==='blue'){
      const shades=biome==='pink'?['#723f98','#bf77e4','#f2bcff']:['#247788','#45bec4','#a1f5eb'];
      for(let j=0;j<3;j++){
        const a=x+(j-1)*.14,b=z+Math.cos(j*3)*.09,l=h*(j===1?.67:.41);
        add(tower,a,y+l*.29,b,.106,l*.67,.106,shades[j],j);
        add(cone,a,y+l*.78,b,.103,l*.36,.103,shades[2],j);
      }
    }else if(biome==='orange'||biome==='yellow'){
      const palette=biome==='orange'?['#b23918','#df5b1d','#ff9742']:['#c4741d','#edaa2e','#ffdf69'];
      add(tower,x,y+h*.24,z,.058,h*.51,.058,'#583830');
      for(let j=0;j<3;j++)add(rock,x+(j-1)*.115,y+h*(j===2?.69:.52),z+.09*Math.cos(j*3),.235,h*.245,.215,palette[j],j);
    }else{
      fir(x,y,z,h);
      if(biome==='white')add(cone,x,y+h*.88,z,h*.14,h*.34,h*.14,'#f6eddb');
    }
  }
  function spire(x,z,h){
    lights.push([x,h+.29,z]);
    add(rock,x,-.22,z,.88,.55,.76,'#465459');
    add(tower,x,h*.49,z,.38,h,.38,'#899699');
    add(tower,x,h,z,.44,.17,.44,'#36414b');
    add(tower,x,h+.26,z,.27,.37,.27,'#f8ba55');
    add(cone,x,h+.68,z,.46,.56,.46,'#843e31');
    add(cone,x,h+1,z,.08,.31,.08,'#edba66');
    for(let i=0;i<4;i++)add(box,x+.27*Math.cos(i*1.57),h+.27,z+.27*Math.sin(i*1.57),.052,.4,.052,'#473d3b');
  }
  const clear=(x,z,r)=>centres.every(p=>(x-p.x)**2+(z-p.z)**2>(.98+r)**2);
  const path=shoreline(centres)[0];
  path.forEach(([ax,az],i)=>{
    const [bx,bz]=path[(i+1)%path.length],nx=bz-az,nz=ax-bx;
    const x=(ax+bx)/2,z=(az+bz)/2;
    for(let j=0;j<3;j++){
      const distance=.28+j*.31+rand()*.24;
      const px=x+distance*nx+(rand()-.5)*.62,pz=z+distance*nz+(rand()-.5)*.62;
      const size=.15+rand()*.35;
      if(!clear(px,pz,size*.57))continue;
      const h=.16+rand()*.37;
      add(rock,px,-.27,pz,size,h,size*.85,['#324950','#4b5757','#66706b','#384753'][i%4],rand()*3);
      if(j===1&&size>.3&&rand()<.6){
        const height=.56+rand()*.64;
        if(clear(px,pz,.41))grove(px,h*.78-.27,pz,height);
      }
    }
    if(i%5!==0)return;
    const cx=x+nx*2.8,cz=z+nz*2.8;
    if(!clear(cx,cz,1.3))return;
    if(i===5||i===50){spire(cx,cz,1.18);return;}
    const big=i%3===0;
    add(rock,cx,-.28,cz,.87,big?.81:.46,.7,'#4f6363',i);
    if(big){
      add(rock,cx,.2,cz,.66,.42,.57,'#4c765a',i);
      grove(cx,.48,cz,1.35);grove(cx+.33,.37,cz+.13,.82);grove(cx-.32,.34,cz+.16,.72);
    }
  });
  for(const [x,z] of Object.values(posts)){
    add(rock,x,-.15,z,.69,.55,.64,'#3d5056');
    add(tower,x,.36,z,.42,.56,.42,'#5a5461');
    add(tower,x,.63,z,.46,.12,.46,'#cca664');
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3;
      add(box,x+.34*Math.cos(a),.76,z+.34*Math.sin(a),.15,.21,.18,'#f1d59e',-a);
    }
    add(tower,x,1.43,z,.044,1.63,.044,'#683321');
    add(rock,x,2.25,z,.108,.145,.108,'#ffc251');
    add(cone,x,.9,z,.18,.5,.18,'#ff8e24');
    lights.push([x,.91,z]);
  }
  for(const g of [rock,cone,tower,box])g.dispose();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const out=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95}));
  out.name='Outer reefs';out.castShadow=true;out.receiveShadow=true;
  return out;
}

// Tiny inlaid outlines, kept outside the empty centre of each playing surface.
export function inlay(){
  const surface=document.createElement('canvas');surface.width=surface.height=256;
  const ctx=surface.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256);
  ctx.translate(128,128);
  const shade=ctx.createRadialGradient(0,0,52,0,0,116);
  shade.addColorStop(0,'#fff');shade.addColorStop(1,'#d5d5d5');
  ctx.fillStyle=shade;ctx.fillRect(-128,-128,256,256);
  for(const [radius,stroke,width] of [[103,'#acacac',1.7],[101,'#f9f9f9',1.3]]){
    ctx.beginPath();
    for(let i=0;i<6;i++)ctx.lineTo(Math.sin(i*Math.PI/3)*radius,Math.cos(i*Math.PI/3)*radius);
    ctx.closePath();ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();
  }
  for(let i=0;i<6;i++){
    ctx.rotate(Math.PI/3);
    ctx.fillStyle='#999';ctx.beginPath();ctx.moveTo(0,84);ctx.lineTo(4,93);ctx.lineTo(0,98);ctx.lineTo(-4,93);ctx.fill();
  }
  const texture=new T.CanvasTexture(surface);
  texture.repeat.set(.5,.5);texture.offset.set(.5,.5);
  return texture;
}
