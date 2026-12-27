import * as T from 'three';
import {CELLS,REGIONS} from './data.js';
import {regionStats} from './rules.js';

// Each side belongs to a particular terrace. Retain both sides of a border
// between rival regions, but never draw a seam through the same region.
export function frontiers(points){
  const edges=[];
  points.forEach((p,i)=>{
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a);
      const j=points.findIndex(q=>Math.hypot(q.x-p.x-dx*Math.sqrt(3),q.z-p.z-dz*Math.sqrt(3))<.001);
      const region=CELLS[i].region;
      if(CELLS[j]?.region!==region)edges.push({i,j,dx,dz,region});
    }
  });
  return edges;
}

export function dominions(state){
  return REGIONS.map(({id})=>{
    const {strength,winner}=regionStats(state,id);
    const contested=strength.every(n=>n>0);
    return {id,winner,contested,tied:contested&&winner===null};
  });
}

// Each watch post is on a non-playable rock beyond its own coast.
export const posts={
  white:[2.46,-10.50],green:[5.83,-4.5],yellow:[5.88,1.5],
  pink:[4.98,9.18],blue:[-5.88,4.5],orange:[-5.94,-3.2]
};
const clans=['#ff3927','#1297ff'],light=['#ffbd82','#a9f6ff'];
const dark=new T.Color('#211728'),gold=new T.Color('#fff1a5');
function standard(seat){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=152;
  const c=canvas.getContext('2d');
  c.beginPath();c.moveTo(0,0);c.lineTo(128,0);c.lineTo(128,116);c.lineTo(64,152);c.lineTo(0,116);c.closePath();
  const field=c.createLinearGradient(0,0,0,128);
  field.addColorStop(0,clans[seat===2?0:seat]);field.addColorStop(.5,clans[seat===2?0:seat]);
  field.addColorStop(.5,clans[seat===2?1:seat]);field.addColorStop(1,clans[seat===2?1:seat]);
  c.fillStyle=field;c.fill();
  c.lineWidth=12;c.strokeStyle='#ffce66';c.stroke();
  c.beginPath();
  if(seat===2){c.rect(23,42,83,15);c.rect(23,72,83,15);}
  else if(seat){c.moveTo(64,18);c.lineTo(109,64);c.lineTo(64,110);c.lineTo(19,64);c.closePath();}
  else c.arc(64,64,39,0,2*Math.PI);
  c.fillStyle='#fff8cf';c.strokeStyle='#381a2e';c.lineWidth=7;c.stroke();c.fill();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return map;
}
function banner(){
  const geometry=new T.PlaneGeometry(.8,.95,6,6);
  const material=new T.MeshBasicMaterial({alphaTest:.48,side:T.DoubleSide,vertexColors:true});
  const pos=geometry.attributes.position,shade=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  geometry.setAttribute('color',shade);
  const cloth=new T.Mesh(geometry,material);
  cloth.visible=false;
  const front=new T.Vector3();
  function wave(time,hoist,camera,post){
    // Hang the cloth over its own tower, facing the viewer even mid-orbit.
    front.setFromMatrixColumn(camera.matrixWorld,2);
    cloth.position.set(post[0],1.64-.78*(1-hoist),post[1]).addScaledVector(front,.17);
    cloth.quaternion.copy(camera.quaternion);
    cloth.scale.y=.15+.85*hoist;
    for(let i=0;i<pos.count;i++){
      const drop=.475-pos.getY(i),angle=pos.getX(i)*7+drop*3-time*3.8;
      pos.setZ(i,drop*.085*Math.sin(angle));
      const n=.82+.18*Math.cos(angle);
      shade.setXYZ(i,n,n,n);
    }
    pos.needsUpdate=shade.needsUpdate=true;
  }
  return {cloth,wave};
}

// Each tower owns one reusable texture. Update the lettering only on a
// strength change, and recompute its screen footprint only on camera changes.
function tally(){
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=148;
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const tag=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}));
  tag.visible=false;tag.renderOrder=5;
  let key='';
  function write({strength,award},region){
    const next=[...strength,...award,region.color].join('/');
    if(key===next)return;
    key=next;
    ctx.clearRect(0,0,256,148);
    ctx.beginPath();ctx.roundRect(5,5,246,138,28);
    const field=ctx.createLinearGradient(0,0,0,148);field.addColorStop(0,'#244552');field.addColorStop(1,'#071923');
    ctx.fillStyle=field;ctx.fill();
    ctx.lineWidth=9;ctx.strokeStyle=region.color;ctx.stroke();
    ctx.font='bold 73px sans-serif';ctx.textAlign='center';
    ctx.fillStyle='#ff9c83';ctx.fillText(strength[0],67,82,98);
    ctx.fillStyle='#9ce5ff';ctx.fillText(strength[1],189,82,98);
    ctx.fillStyle='#ead7b0';ctx.fillRect(116,51,24,7);
    ctx.fillStyle='#d6b780';ctx.fillRect(24,94,208,3);
    ctx.font='bold 36px sans-serif';
    ctx.fillStyle='#ff9c83';ctx.fillText(award[0],65,131,82);
    ctx.fillStyle='#f2cb74';ctx.fillText('VP',128,130,50);
    ctx.fillStyle='#9ce5ff';ctx.fillText(award[1],191,131,82);
    map.needsUpdate=true;
  }
  return {tag,write};
}

export function dominionLayer(points){
  const group=new T.Group(),maps=[standard(0),standard(1),standard(2)];
  const flags=new Map(REGIONS.map(({id})=>{
    const flag=banner(),[x,z]=posts[id];
    flag.cloth.position.set(x,0,z);group.add(flag.cloth);
    const score=tally();group.add(score.tag);
    return [id,{...flag,...score}];
  }));
  const positions=[],index=[],edges=frontiers(points);
  for(const {i,dx,dz} of edges){
    const p=points[i],base=positions.length/3;
    for(const r of [.70,.75,.85,.89,.94]){
      for(const sign of [-1,1]){
        const u=r*Math.sqrt(3)/2,v=sign*r/2;
        positions.push(p.x+dx*u-dz*v,p.y+.403,p.z+dz*u+dx*v);
      }
    }
    for(let j=base;j<base+8;j+=2)index.push(j,j+1,j+2,j+2,j+1,j+3);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const colors=new T.BufferAttribute(new Float32Array(edges.length*40),4).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('color',colors);geometry.setIndex(index);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide}));
  mesh.material.forceSinglePass=true;mesh.renderOrder=1;group.add(mesh);
  const pigment=clans.map(c=>new T.Color(c)),gleam=light.map(c=>new T.Color(c));
  const current=new Map(),ink=new T.Color();
  let placing=false;
  function update(state,targets,now){
    placing=targets.length>0;
    for(const d of dominions(state)){
      const prev=current.get(d.id);
      const changed=prev&&(prev.winner!==d.winner||prev.tied!==d.tied);
      const start=changed?now:prev?.start??-Infinity;
      current.set(d.id,{...d,start});
      const flag=flags.get(d.id);
      flag.cloth.visible=d.winner!==null||d.tied;
      if(flag.cloth.visible){
        flag.cloth.material.map=maps[d.tied?2:d.winner];
      }
      flag.write(regionStats(state,d.id),REGIONS.find(r=>r.id===d.id));
    }
    mesh.visible=[...current.values()].some(d=>d.winner!==null||d.tied);
  }
  const anchor=new T.Vector3(),projected=points.map(()=>new T.Vector3());
  function layout(camera,width,height){
    if(!width||!height)return;
    const size=T.MathUtils.clamp(Math.min(width,height)*.115,44,62);
    projected.forEach((p,i)=>{
      p.copy(points[i]);p.y+=.6;p.project(camera);
      p.x*=width/2;p.y*=height/2;
    });
    const used=[];
    for(const [id,{tag,cloth}] of flags){
      tag.visible=false;

      const [x,z]=posts[id];
      anchor.set(x,1.64,z).applyMatrix4(camera.matrixWorldInverse);
      const pixels=height*.5*camera.projectionMatrix.elements[5]/(camera.isPerspectiveCamera?-anchor.z:1);
      anchor.applyMatrix4(camera.projectionMatrix);
      if(Math.abs(anchor.x)>1.22||Math.abs(anchor.y)>1.12)continue;
      const limit=(width-size)/2-3;
      const x0=anchor.x*width/2,y0=anchor.y*height/2;
      const gapX=pixels*.38+size*.5,gapY=pixels*(cloth.visible ? .49 : .18)+size*.29;
      const out=x0<0?-gapX:gapX;
      const edge=x0<0?-limit:limit;
      const coast=[0,-1,1,-2,2,-3,3].map(n=>[edge-x0,n*size*.53]);
      for(const [dx,dy] of [...(cloth.visible?[]:[[0,0]]),[out,0],[0,-gapY],[0,gapY],[-out,0],[out,-gapY],[out,gapY],...coast,[-out,-gapY],[-out,gapY]]){
        const cx=T.MathUtils.clamp(x0+dx,-limit,limit),cy=y0+dy;
        if(Math.abs(cy)+size*.29>height/2-2)continue;
        if(used.some(([x,y])=>Math.abs(cx-x)<size+3&&Math.abs(cy-y)<size*.58+3))continue;
        if(projected.some(p=>Math.abs(cx-p.x)<size*.5+pixels*.40&&Math.abs(cy-p.y)<size*.29+pixels*.33))continue;
        tag.position.set(cx*2/width,cy*2/height,anchor.z).unproject(camera);
        tag.scale.set(size/pixels,size*.578/pixels,1);
        tag.visible=true;used.push([cx,cy]);
        break;
      }
    }
  }
  function sample(time,still,camera){
    if(!mesh.visible)return;
    for(const [id,d] of current){
      if(!d.tied&&d.winner===null)continue;
      const rise=still?1:T.MathUtils.smoothstep(time-d.start,.12,.68);
      flags.get(id).wave(time,rise,camera,posts[id]);
    }
    edges.forEach(({region,i,dx,dz},n)=>{
      const d=current.get(region),offset=n*10;
      if(!d||d.winner===null&&!d.tied){colors.array.fill(0,offset*4,(offset+10)*4);return;}
      const seat=d.tied?0:d.winner;
      const p=points[i];
      const flash=still?0:Math.max(0,1-Math.abs(time-d.start-.42)*2.35);
      const pulse=d.contested ? .5+.5*Math.cos(time*2.9-p.x*.7-p.z*.46-dx-dz):0;
      const opacity=placing ? .24 : .98;
      ink.copy(pigment[seat]).lerp(gold,.65*flash+.28*pulse);
      for(let k=offset;k<offset+2;k++){
        colors.setXYZW(k,dark.r,dark.g,dark.b,opacity*.78);
        colors.setXYZW(k+2,ink.r,ink.g,ink.b,opacity);
        const outer=d.tied?pigment[1]:ink;
        colors.setXYZW(k+4,outer.r,outer.g,outer.b,opacity);
        const rim=d.tied?pigment[1]:gleam[seat];
        colors.setXYZW(k+6,rim.r,rim.g,rim.b,opacity);
        colors.setXYZW(k+8,dark.r,dark.g,dark.b,opacity);
      }
    });
    colors.needsUpdate=true;
  }
  return {group,update,sample,layout};
}
