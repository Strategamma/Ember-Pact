import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Local +X is the nose. Each rigid section uses one vertex-coloured mesh.
const gold=0xffbd50,ivory=0xffecab,ink=0x241a32;
function carve(build){
  const parts=[];
  function add(g,color,x,y,z,l,h,w,angle=0){
    g.scale(l,h,w).rotateZ(angle).translate(x,y,z);
    if(g.index)g=g.toNonIndexed();
    g.deleteAttribute('uv');
    const c=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);
  }
  const stone=(...args)=>add(new T.IcosahedronGeometry(1,1),...args);
  const spike=(...args)=>add(new T.ConeGeometry(1,1,6),...args);
  function panel(color,...points){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    g.computeVertexNormals();add(g,color,0,0,0,1,1,1);
  }
  build(stone,spike,panel);
  return new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({
    vertexColors:true,flatShading:true,roughness:.61,metalness:.16,side:T.DoubleSide
  }));
}
export function skyDragon(seat){
  const scale=seat?0x1676cb:0xcb301c,light=seat?0x6ccfff:0xff6927;
  const dark=seat?0x132d6e:0x6d1625,web=seat?0x319ec9:0xea4922;
  const body=carve((stone,spike)=>{
    stone(scale,0,0,0,.79,.31,.32);
    stone(gold,.08,-.12,0,.63,.23,.26);
    stone(scale,.63,.09,0,.46,.21,.2,.3);
    for(let i=0;i<6;i++)spike(i%2?light:gold,.58-i*.22,.31-.016*i,0,.09,.31,.074,.66);
    for(const s of [-1,1]){
      stone(dark,-.35,-.17,s*.25,.28,.14,.11,.38);
      stone(scale,-.61,-.26,s*.27,.23,.069,.08);
      spike(ivory,-.85,-.26,s*.27,.059,.2,.055,1.47);
    }
  });
  const head=carve((stone,spike)=>{
    stone(scale,.17,0,0,.34,.225,.23);
    stone(light,.44,-.035,0,.25,.122,.16,-.09);
    stone(gold,.42,-.134,0,.24,.052,.14);
    for(const s of [-1,1]){
      spike(ivory,-.075,.19,s*.15,.082,.57,.081,1);
      spike(dark,-.045,0,s*.213,.103,.35,.074,1.35);
      stone(ink,.29,.077,s*.18,.105,.063,.041,-.3);
      stone(ivory,.308,.077,s*.207,.055,.033,.019,-.3);
      stone(light,.19,.14,s*.15,.18,.059,.076,-.26);
      stone(ink,.56,.049,s*.077,.043,.026,.025);
    }
  });
  head.position.set(.82,.16,0);body.add(head);
  const tail=[];
  let parent=body;
  for(let i=0;i<6;i++){
    const size=.172-i*.023;
    const part=carve((stone,spike)=>{
      stone(i%2?scale:dark,-.126,0,0,.208,size,size);
      spike(gold,-.17,size,0,size*.51,size*1.62,size*.35,.74);
      if(i===5)stone(light,-.29,0,0,.16,.048,.087);
    });
    part.position.x=i?-.255:-.57;parent.add(part);parent=part;tail.push(part);
  }
  const wings=[];
  for(const sign of [-1,1]){
    const wing=carve((stone,spike,panel)=>{
      const wrist=[.38,.15,.85],tip=[.1,.08,1.82];
      const edge=[tip,[-.29,.018,1.37],[-.67,.038,1.52],[-.66,0,.99],[-1,.015,.98],[-.74,0,.52],[-.61,0,0],[.22,0,0]];
      for(let i=0;i<edge.length-1;i++)panel(i%2?web:dark,wrist,edge[i],edge[i+1]);
      for(const p of [tip,edge[2],edge[4],edge[6],edge[7]]){
        panel(light,[.31,.176,.85],[.45,.176,.85],p);
      }
      // Swept leading spar and a raised gold rim along the outer membrane.
      panel(scale,[.28,0,0],[.49,.15,.83],tip);
      panel(gold,[.41,.17,.82],[.52,.17,.81],tip);
      panel(gold,[.20,.034,0],[.32,.034,0],[.50,.18,.82]);
      stone(gold,...wrist,.095,.068,.093);
      spike(ivory,.47,.18,.85,.045,.26,.046,-1.25);
    });
    wing.scale.z=sign;wing.position.set(.03,.09,.16*sign);body.add(wing);
    wings.push(wing);
  }
  body.visible=false;
  function pose(t,victory){
    const cycle=t*Math.PI*(victory?10:5);
    const flap=Math.sin(cycle)*(.52+.24*Math.cos(t*Math.PI*2));
    wings[0].rotation.x=flap+.2;wings[1].rotation.x=-flap-.2;
    head.scale.setScalar(1.18);
    head.rotation.z=.08*Math.cos(cycle)-.16;
    head.rotation.y=.18*Math.sin(t*Math.PI*2);
    tail.forEach((part,i)=>{
      part.rotation.y=.18*Math.sin(cycle*.54-i*.58);
      part.rotation.z=.075*Math.cos(cycle-i*.75);
    });
  }
  const tip=new T.Object3D();
  tip.position.x=-.42;
  parent.add(tip);
  return {body,pose,tip};
}

// Camera-relative flight lane keeps the dragon above the island at any zoom.
// Bank the body to reveal the wing span, then glide up and out of the frame.
export function flyover(scene,camera,draw,reduced){
  const pair=[skyDragon(0),skyDragon(1)];
  const mount=new T.Group();
  scene.add(mount);
  pair.forEach(({body})=>mount.add(body));
  const trace=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffdc86}),30);
  mount.add(trace);mount.visible=false;trace.frustumCulled=false;
  const shade=document.createElement('canvas');shade.width=shade.height=96;
  const ctx=shade.getContext('2d'),fade=ctx.createRadialGradient(48,48,0,48,48,48);
  fade.addColorStop(0,'#051328c9');fade.addColorStop(.55,'#06162979');fade.addColorStop(1,'#05132800');
  ctx.fillStyle=fade;ctx.fillRect(0,0,96,96);
  const shadow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(shade),depthWrite:false}));
  mount.add(shadow);
  const scratch=new T.Object3D(),local=new T.Vector3();
  let frame;
  function stop(){
    cancelAnimationFrame(frame);
    mount.visible=false;
    pair.forEach(({body})=>body.visible=false);
  }
  function play(seat,victory=false){
    stop();
    if(reduced()||document.hidden)return;
    const {body,pose,tip}=pair[seat],direction=seat?-1:1;
    const trail=Array.from({length:trace.count},()=>({point:new T.Vector3(),age:Infinity}));
    const start=performance.now()+(victory?80:190);
    const duration=victory?3200:1500;
    const arc=t=>.28+.19*Math.cos(t*Math.PI*2)+.045*Math.sin(t*Math.PI*(victory?10:5));
    const across=t=>direction*(t-.5)*3.1;
    function tick(now){
      const t=(now-start)/duration;
      if(t>=1||reduced()||document.hidden||document.body.classList.contains('on-home')){
        stop();draw();return;
      }
      frame=requestAnimationFrame(tick);
      if(t<0)return;
      mount.visible=body.visible=true;
      const matrix=camera.projectionMatrix.elements;
      const halfWidth=(camera.isPerspectiveCamera?9:1)/matrix[0];
      const halfHeight=(camera.isPerspectiveCamera?9:1)/matrix[5];
      const unit=Math.min(halfWidth,halfHeight*1.45);
      local.set(matrix[8]*halfWidth,matrix[9]*halfHeight,-9);
      mount.position.copy(local).applyQuaternion(camera.quaternion).add(camera.position);
      mount.quaternion.copy(camera.quaternion);
      body.position.set(across(t)*halfWidth,arc(t)*unit,0);
      body.scale.setScalar(unit*(victory?.185:.105)*(.8+.24*Math.sin(t*Math.PI)));
      body.rotation.set(-1.02+.11*Math.sin(t*6.28),seat?Math.PI:0,.19-.39*Math.sin(t*6.28),'ZYX');
      shadow.position.copy(body.position);
      shadow.position.y-=body.scale.x*.5;
      shadow.position.z=-body.scale.x*2.2;
      shadow.scale.set(body.scale.x*5,body.scale.x*3.4,1);
      pose(t,victory);
      // Emit at the articulated tail tip, then let each spark fall away.
      tip.getWorldPosition(local);mount.worldToLocal(local);
      for(let i=0;i<trace.count;i++){
        const particle=trail[i],age=(i/trace.count+t*6)%1;
        if(age<particle.age)particle.point.copy(local);
        particle.age=age;
        scratch.position.copy(particle.point);
        scratch.position.y+=unit*age*(Math.sin(i*13)*.14-age*.23);
        scratch.position.x-=direction*unit*age*(.04+Math.cos(i)*.05);
        const size=unit*.011*(1-age);
        scratch.scale.set(size*1.6,size,size);
        scratch.rotation.z=age*5;
        scratch.updateMatrix();trace.setMatrixAt(i,scratch.matrix);
      }
      trace.instanceMatrix.needsUpdate=true;draw();
    }
    frame=requestAnimationFrame(tick);
  }
  return {play,stop};
}
