import {dominionLayer} from './dominion.js';
import {tides,gulls,beacons} from './tides.js';
import {claimWave} from './claim-wave.js';
import {coast,inlay} from './coast.js';
import {viewWithinCanvas,screenPoint,pointerPoint} from './table.js';
import {resourceModel} from './resource-model.js';
import {focusScale,islandFrame,phoneView,openingView,defaultView,reliefCentre,frameHeight,setPerspective,viewAngle} from './perspective.js';
import {studyTerrain,surveyLight} from './board-study.js';
import {study} from './study-flag.js';
import {landingPose,flightPose} from './board-motion.js';
import {flyover} from './sky-dragon.js';
import {islandWater,tileRims,seaGlints} from './island.js';
import {boardGestures} from './touch.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import hexUrl from '../design/3d/models/hex-white.glb?url';

import {CELLS,REGIONS} from './data.js';

export const position=c=>study?reliefCentre(c):new T.Vector3(Math.sqrt(3)*(c.q+c.r/2+.5)-5.2,0,c.r*1.5-10.5);
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.83,...extra});
export async function createWorld(canvas,onCell,safeRect,onViewChange=()=>{},reduced=()=>false,saver=false){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  const pixelRatio=()=>Math.min(devicePixelRatio,saver?1:1.7);
  renderer.setPixelRatio(pixelRatio());renderer.shadowMap.enabled=true;
  function setSaver(enabled){
    saver=enabled;
    if(renderer.getPixelRatio()!==pixelRatio()){
      renderer.setPixelRatio(pixelRatio());resize();
    }
    refreshMotion();
  }
  // Only the terrain and collectible props cast shadows. Camera moves reuse them.
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor('#183d43');
  const scene=new T.Scene();scene.add(new T.HemisphereLight('#fff2d5','#263c3a',2.4));
  const sun=new T.DirectionalLight('#ffe5b5',3.2);sun.position.set(-7,20,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-17;sun.shadow.camera.right=17;sun.shadow.camera.top=17;sun.shadow.camera.bottom=-17;sun.shadow.bias=-.001;scene.add(sun);
  const centres=CELLS.map(position);
  const glow=claimWave(centres);scene.add(glow.mesh);
  const sea=islandWater(centres,study),lights=[];
  scene.add(sea);
  if(study)scene.add(coast(centres,lights));
  const waterTime=tides(sea,centres),flock=gulls(),fires=beacons(lights),lands=dominionLayer(centres);
  scene.add(flock.mesh,fires.group,lands.group);
  if(!study)scene.add(tileRims(centres));
  const survey=study?surveyLight(centres):null;
  if(survey)scene.add(survey.group);
  let surveyFrame,board={};
  function illuminate(id){
    if(!survey||reduced())return;
    cancelAnimationFrame(surveyFrame);
    const start=performance.now();
    function tick(now){
      const t=reduced()?1:Math.max(0,(now-start)/1350);
      survey.sample(t,board,id);
      draw();
      if(t<1)surveyFrame=requestAnimationFrame(tick);
    }
    surveyFrame=requestAnimationFrame(tick);
  }
  const view={...defaultView},home=new T.Vector3(0,study ? .8 : 0,0);
  let orbitMode=false,autoFrame=study;
  const camera=study?new T.PerspectiveCamera(42,1,.1,240):new T.OrthographicCamera(-10,10,10,-10,.1,200),target=home.clone(),ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-home.y);
  const sky=flyover(scene,camera,draw,reduced);
  const reflections=seaGlints(centres);scene.add(reflections.marks);
  let scale=1,fitHeight=26,width=1,height=1,frame=0,disposed=false;
  const roots=new Map(),overlays=new T.Group(),pickables=[],loader=new GLTFLoader();scene.add(overlays);
  const hex=study?null:await loader.loadAsync(hexUrl);
  let terrain;
  if(study){
    terrain=studyTerrain(centres);
    const texture=inlay();
    for(const part of terrain.group.children)if(part.name.endsWith('-face'))part.material.map=texture;
    scene.add(terrain.group);
    pickables.push(...terrain.pickables);
  }else{
  const topMaterials=new Map(REGIONS.map(r=>[r.id,new T.MeshBasicMaterial({color:r.color,toneMapped:false})])),baseMat=mat('#514234',{roughness:.7});
  for(const c of CELLS){
    const p=position(c),root=hex.scene.clone(true);root.rotation.y=Math.PI/6;root.position.copy(p);root.scale.setScalar(.985);
    root.traverse(o=>{if(o.isMesh){o.material=o.material.name==='soil'?baseMat:topMaterials.get(c.region);o.castShadow=true;o.receiveShadow=true;o.userData.cell=c.id;pickables.push(o);}});
    scene.add(root);roots.set(c.id,root);
  }
  }
  const resources=new Map();
  for(const c of CELLS.filter(c=>c.resource)){
    const root=resourceModel(c,position(c));
    scene.add(root);resources.set(c.id,root);
  }
  const numberTextures=new Map(),tokenNodes=new Map();let popFrame=0;
  function texture(value,owner){
    const key=owner+'-'+value;
    if(numberTextures.has(key))return numberTextures.get(key);
    const el=document.createElement('canvas');el.width=el.height=192;
    const ctx=el.getContext('2d');ctx.translate(96,96);
    const cut=new Path2D();
    if(owner===1){cut.moveTo(0,-87);cut.lineTo(87,0);cut.lineTo(0,87);cut.lineTo(-87,0);cut.closePath();}
    else cut.arc(0,0,85,0,Math.PI*2);
    const sheen=ctx.createLinearGradient(0,-85,0,85);
    sheen.addColorStop(0,'#ffffff70');sheen.addColorStop(.48,'#ffffff05');sheen.addColorStop(1,'#19061980');
    ctx.fillStyle=sheen;ctx.fill(cut);ctx.lineWidth=5;ctx.strokeStyle='#ffde91';ctx.stroke(cut);
    ctx.fillStyle='#fff9df';ctx.font='110px PactAction,Georgia,serif';ctx.textAlign='center';ctx.textBaseline='alphabetic';
    ctx.shadowColor='#101b22';ctx.shadowBlur=6;ctx.shadowOffsetY=4;const digits=String(value),metrics=ctx.measureText(digits);
    ctx.fillText(digits,0,(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
    const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;numberTextures.set(key,t);return t;
  }
  function token(c,owner,value,preview){
    const g=new T.Group(),m=mat(owner===null?'#52645b':owner?'#096fe1':'#ec292e',{metalness:.25,transparent:preview,opacity:preview?.55:1});
    const base=new T.Mesh(new T.CylinderGeometry(.55,.57,.12,owner?4:32),mat('#c79a4d',{metalness:.5}));g.add(base);
    const disc=new T.Mesh(new T.CylinderGeometry(.51,.53,.14,owner?4:32),m);disc.position.y=.06;g.add(disc);
    const num=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:texture(value,owner),transparent:true,depthWrite:false}));num.rotation.x=-Math.PI/2;num.position.y=.15;g.add(num);g.position.copy(position(c));g.position.y+=.47;g.userData.rest=g.position.y;g.userData.counter=true;overlays.add(g);if(!preview)tokenNodes.set(c.id,g);
  }
  const hoverRings=new Map();
  let hovered;
  function highlightHex(id){
    const next=hoverRings.get(id);
    if(hovered===next)return;
    if(hovered){hovered.material.color.set(hovered.userData.outline);hovered.scale.setScalar(1);}
    hovered=next;
    if(next){next.material.color.set('#fff5b4');next.scale.setScalar(1.045);}
    canvas.style.cursor=next?'pointer':'grab';draw();
  }
  function ring(c,color,selected=false,paid=false){
    const shape=new T.Shape(),inner=new T.Path(),radius=selected ? .83 : .86;
    for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3,x=Math.cos(a),y=Math.sin(a);i?shape.lineTo(x*.94,y*.94):shape.moveTo(x*.94,y*.94);i?inner.lineTo(x*radius,y*radius):inner.moveTo(x*radius,y*radius);}shape.closePath();inner.closePath();shape.holes.push(inner);
    // Short bars leave a gap at each corner so cost is readable without colour.
    const bars=[];
    if(paid&&!selected){
      for(let i=0;i<6;i++){
        const bar=new T.Shape(),angle=i*Math.PI/3;
        for(const [k,[x,y]] of [[.72,-.2],[.81,-.2],[.81,.2],[.72,.2]].entries()){
          const u=x*Math.cos(angle)-y*Math.sin(angle),v=x*Math.sin(angle)+y*Math.cos(angle);
          if(k===0)bar.moveTo(u,v);
          else bar.lineTo(u,v);
        }
        bar.closePath();bars.push(bar);
      }
    }
    const m=new T.Mesh(new T.ShapeGeometry(bars.length?bars:shape),new T.MeshBasicMaterial({color,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.copy(position(c));m.position.y+=.42;overlays.add(m);
    if(paid&&!selected){
      const backing=new T.Mesh(m.geometry,new T.MeshBasicMaterial({color:'#432116',side:T.DoubleSide}));
      backing.position.copy(m.position);backing.position.y-=.01;
      backing.rotation.copy(m.rotation);backing.scale.setScalar(.93);overlays.add(backing);
    }
    if(!selected){m.userData.outline=color;hoverRings.set(c.id,m);if(paid)return;const dot=new T.Mesh(new T.CircleGeometry(.075,12),new T.MeshBasicMaterial({color}));dot.rotation.x=-Math.PI/2;dot.position.copy(m.position);dot.position.y+=.01;overlays.add(dot);}
  }
  let lastRegion=null,lightFrame;
  function highlightRegion(region){
    if(!terrain||lastRegion===region)return;
    lastRegion=region;
    cancelAnimationFrame(lightFrame);
    const fades=[];
    for(const part of terrain.group.children){
      const r=REGIONS.find(r=>part.name===r.id+'-face');
      if(!r)continue;
      const color=part.material.color;
      const to=new T.Color(r.color).multiplyScalar(!region||region===r.id?1:.44);
      fades.push({color,from:color.clone(),to});
    }
    const start=performance.now();
    function tick(now){
      const t=reduced()?1:T.MathUtils.smoothstep(now-start,0,165);
      for(const {color,from,to} of fades)color.lerpColors(from,to,t);
      draw();
      if(t<1)lightFrame=requestAnimationFrame(tick);
    }
    tick(start);
  }
  let lastOverlay;
  function update(s,legal,preview,shapeDraft=[],recentCells=[],paid=new Set()){
    // Sorting and inspecting dice can redraw the HUD many times per turn.
    // Keep GPU resources and any placement animation when the board is unchanged.
    const signature=JSON.stringify([s.board,legal,preview,shapeDraft,recentCells,[...paid],
      preview||shapeDraft.length?[s.actor,s.effects[0]]:null]);
    if(signature===lastOverlay)return;
    lastOverlay=signature;
    lands.update(s,legal,performance.now()/1000);
    lands.layout(camera,width,height);
    hovered=null;hoverRings.clear();canvas.style.cursor='grab';
    board=s.board;
    if(study&&(preview||shapeDraft.length))illuminate(preview??shapeDraft.at(-1));
    renderer.shadowMap.needsUpdate=true;
    cancelAnimationFrame(popFrame);glow.mesh.visible=false;tokenNodes.clear();
    while(overlays.children.length){const o=overlays.children[0];overlays.remove(o);o.traverse(n=>{n.geometry?.dispose();if(n.material){const ms=Array.isArray(n.material)?n.material:[n.material];ms.forEach(m=>m.dispose());}});}
    for(const c of CELLS){if(resources.has(c.id))resources.get(c.id).visible=!s.board[c.id]&&c.id!==preview&&!shapeDraft.includes(c.id);const mark=s.board[c.id];if(mark){token(c,mark.owner,mark.blocked?'×':mark.value,false);continue;}const selected=c.id===preview||shapeDraft.includes(c.id);
      if(legal.includes(c.id)||selected)ring(c,selected?'#ffde75':paid.has(c.id)?'#ffb748':'#60e3e4',selected,paid.has(c.id));
    }
    if(preview&&!s.board[preview]&&legal.includes(preview))token(CELLS.find(c=>c.id===preview),s.effects[0].type==='blockRelic'?null:s.actor,s.effects[0].type==='blockRelic'?'×':s.effects[0].value,true);
    for(const id of shapeDraft.filter(id=>!s.board[id]))token(CELLS.find(c=>c.id===id),s.effects[0].block?null:s.actor,s.effects[0].block?'×':s.effects[0].value,true);
    draw();
  }
  let flight=null;
  function cancelFlight(finish=false){
    if(!flight)return;
    cancelAnimationFrame(flight.frame);
    if(finish){
      view.yaw=flight.to.yaw;view.pitch=flight.to.pitch;
      const {x,z,scale:level}=flight.to;
      target.set(x,home.y,z);scale=level;
    }
    flight=null;
  }
  function glide(x,z,level,angles=view){
    cancelFlight();
    const from={x:target.x,z:target.z,scale,...view},to={x,z,scale:level,...angles};
    const turn=to.yaw-from.yaw;
    to.yaw=from.yaw+Math.atan2(Math.sin(turn),Math.cos(turn));
    const distance=Math.hypot(from.x-x,from.z-z)+10*Math.hypot(to.yaw-from.yaw,to.pitch-from.pitch)+Math.abs(Math.log(level/scale))*4;
    if(reduced()||distance<.04){view.yaw=to.yaw;view.pitch=to.pitch;target.set(x,home.y,z);scale=level;resize();return;}
    const start=performance.now(),duration=Math.min(320,165+distance*13);
    flight={to};
    function tick(now){
      const progress=reduced()?1:(now-start)/duration;
      const pose=flightPose(from,to,progress);
      const t=T.MathUtils.smoothstep(progress,0,1);
      view.yaw=T.MathUtils.lerp(from.yaw,to.yaw,t);
      view.pitch=T.MathUtils.lerp(from.pitch,to.pitch,t);
      target.set(pose.x,home.y,pose.z);scale=pose.scale;
      resize();
      if(progress<1)flight.frame=requestAnimationFrame(tick);
      else {
        flight=null;
        // A tray or device rotation can change the canvas during a Fit.
        if(autoFrame)resize();
      }
    }
    flight.frame=requestAnimationFrame(tick);
  }
  function resetLandings(){
    cancelAnimationFrame(popFrame);glow.mesh.visible=false;
    for(const node of tokenNodes.values()){
      node.scale.setScalar(1);node.position.y=node.userData.rest;node.rotation.y=study?view.yaw:0;
    }
  }
  function stopEffects(){sky.stop();cancelAnimationFrame(surveyFrame);if(survey)survey.group.visible=false;cancelFlight(true);resetLandings();resize();}
  function salute(regions,winner){
    sky.play(winner,true);
    if(reduced()||!regions.length)return;
    resetLandings();
    glow.prepare([],new Map(regions.map(id=>[id,winner])));
    const start=performance.now();
    function tick(now){
      const spreading=glow.sample(reduced()?Infinity:now-start);
      draw();
      if(spreading)popFrame=requestAnimationFrame(tick);
    }
    popFrame=requestAnimationFrame(tick);
  }
  function popCells(ids,leaders=new Map(),onImpact=()=>{}){
    resetLandings();
    const nodes=ids.map(id=>tokenNodes.get(id)).filter(Boolean),start=performance.now();
    if(!nodes.length||reduced())return;
    glow.prepare(ids,leaders);
    const struck=new Set();
    function tick(now){
      const elapsed=now-start;
      nodes.forEach((node,i)=>{
        const {size,lift,tilt}=landingPose(reduced()?1:(elapsed-i*85)/340);
        node.scale.setScalar(size);node.position.y=node.userData.rest+lift;node.rotation.y=(study?view.yaw:0)+tilt;
      });
      const spreading=glow.sample(reduced()?Infinity:elapsed);
      draw();
      if(reduced())return;
      ids.forEach((id,i)=>{
        if(elapsed>=163+i*85&&!struck.has(id)){
          struck.add(id);onImpact(id);
        }
      });
      if(spreading||elapsed<340+85*(nodes.length-1))popFrame=requestAnimationFrame(tick);
    }
    tick(start);
  }
  let framed=false;
  function resize(paint=true){
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!width||!height)return;
    const ratio=renderer.getPixelRatio();
    if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio))renderer.setSize(width,height,false);
    const r=study?viewWithinCanvas(safeRect(),canvas):safeRect(),available=Math.max(1,r.bottom-r.top);
    const span=Math.max(80,(r.right??width)-(r.left??0));
    if(autoFrame&&!flight){
      const next=openingView(span/available,innerWidth,innerHeight);
      // Refit each animation frame to keep edge tiles visible during a tray change.
      if(framed&&!reduced()&&Math.abs(next.yaw-view.yaw)>.08)glide(0,0,1,next);
      else Object.assign(view,next);
      framed=true;
    }
    const bounds=study?islandFrame(centres,home,view,span/available):null;
    fitHeight=bounds?.height??Math.max(24,12*available/span);
    // Leave a narrow band for the northern and southern pennants on wide phones.
    const gutter=study ? .105*T.MathUtils.smoothstep(span/available,1.26,1.65)*
      (1-T.MathUtils.smoothstep(available,420,560))*(1-T.MathUtils.smoothstep(scale,1,1.45)) : 0;
    const coast=study ? .115*(1-T.MathUtils.smoothstep(scale,1,1.45)) : 0;
    const h=fitHeight*(1+gutter+coast)/scale*height/available,aspect=width/height;
    const offset=study?height/h*(1-T.MathUtils.smoothstep(scale,1,1.55)):0;
    camera.setViewOffset(width,height,width/2-((r.left??0)+(r.right??width))/2+(bounds?.x??0)*offset,height/2-(r.top+r.bottom)/2-(bounds?.y??0)*offset,width,height);
    if(study){
      setPerspective(camera,target,view,h);
      for(const node of overlays.children)if(node.userData.counter)node.rotation.y=view.yaw;
    }else{
      camera.left=-h*aspect/2;camera.right=h*aspect/2;camera.top=h/2;camera.bottom=-h/2;
      camera.position.copy(target).add(new T.Vector3(0,32,23));camera.lookAt(target);
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
    }
    if(paint){lands.layout(camera,width,height);onViewChange();draw();}
  }
  function orbit(yaw,pitch){
    autoFrame=false;
    if(!study)return;
    const origin=flight?.to??view;
    glide(target.x,target.z,scale,{yaw:origin.yaw+yaw,pitch:viewAngle(origin.pitch+pitch)});
  }
  function fit(){
    orbitMode=false;
    const field=safeRect();
    autoFrame=study;
    const aspect=((field.right??width)-(field.left??0))/Math.max(1,field.bottom-field.top);
    glide(0,0,1,study?openingView(aspect,innerWidth,innerHeight):defaultView);
  }
  // Coalesce gesture, survey, water and landing updates into one GPU pass.
  let pendingFrame=0;
  function draw(){
    if(disposed||pendingFrame||document.hidden)return;
    pendingFrame=requestAnimationFrame(paintFrame);
  }
  function paintFrame(now){
    pendingFrame=0;
    if(disposed||document.hidden)return;
    const still=saver||reduced(),time=still?0:now/1000;
    waterTime(time);fires.sample(time);flock.sample(time);
    lands.sample(time,still,camera);
    reflections.sample(time*1000);
    renderer.render(scene,camera);frame++;
    if(!still&&!document.querySelector('dialog[open]'))draw();
  }
  function refreshMotion(){
    cancelAnimationFrame(pendingFrame);
    pendingFrame=0;
    draw();
  }
  document.addEventListener('visibilitychange',refreshMotion);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',refreshMotion);
  const dialog=document.querySelector('#sheet');
  if(dialog)new MutationObserver(refreshMotion).observe(dialog,{attributes:true,attributeFilter:['open']});
  function point(x,y){ray.setFromCamera(pointerPoint(x,y,canvas),camera);return ray.ray.intersectPlane(plane,new T.Vector3());}
  function transform(from,to,factor){
    autoFrame=false;
    cancelFlight();
    if(study&&orbitMode&&from!==to&&from.angle===undefined){
      view.yaw-=(to.x-from.x)*.009;
      view.pitch=viewAngle(view.pitch+(to.y-from.y)*.007);
      resize();return;
    }
    const before=point(from.x,from.y);
    if(study&&from.d>24&&to.d>24&&(orbitMode||!phoneView(innerWidth,innerHeight))){
      const delta=to.angle-from.angle;
      view.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta));
      resize(false);
    }
    if(factor!==1){
      scale=T.MathUtils.clamp(scale*factor,phoneView(innerWidth,innerHeight)?1:.75,6);
      resize(false);
    }
    const after=point(to.x,to.y);
    if(before&&after)target.add(before.sub(after));
    clamp();resize();
  }
  function zoom(factor,x,y){
    const r=safeRect(),anchor={x:x??((r.left??0)+(r.right??width))/2,y:y??(r.top+r.bottom)/2};
    transform(anchor,anchor,factor);
  }
  function clamp(){
    // Leave a little travel at full view, then allow panning out to the coast.
    const reach=phoneView(innerWidth,innerHeight)?Math.min(1,.18+(scale-1)*.85):null;
    const x=reach===null?14:7*reach,z=reach===null?21:12*reach;
    target.x=T.MathUtils.clamp(target.x,-x,x);
    target.z=T.MathUtils.clamp(target.z,-z,z);
  }
  const gestures=boardGestures({transform,twist:study,tap({x,y}){
    point(x,y);
    const hit=ray.intersectObjects(pickables,false)[0];
    if(!hit)return;
    const id=hit.object.userData.cells?.[hit.instanceId]??hit.object.userData.cell;
    const small=study?Math.sqrt(3)*height/(2*40*Math.tan(camera.fov*Math.PI/360))<44:
      Math.sqrt(3)*width/(camera.right-camera.left)<44;
    if(small&&!study)focus([id]);
    onCell(id,small);
  }});
  const coords=e=>({x:e.clientX,y:e.clientY});
  canvas.style.touchAction='none';
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||document.querySelector('dialog[open]'))return;
    cancelFlight();
    canvas.setPointerCapture(e.pointerId);
    gestures.down(e.pointerId,coords(e));
  });
  canvas.addEventListener('pointerleave',()=>highlightHex());
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&!e.buttons&&hoverRings.size){
      point(e.clientX,e.clientY);
      const hit=ray.intersectObjects(pickables,false)[0];
      highlightHex(hit?.object.userData.cells?.[hit.instanceId]??hit?.object.userData.cell);
    }else if(hovered)highlightHex();
    gestures.move(e.pointerId,coords(e));
  });
  canvas.addEventListener('pointerup',e=>gestures.up(e.pointerId,coords(e)));
  for(const type of ['pointercancel','lostpointercapture'])
    canvas.addEventListener(type,e=>gestures.cancel(e.pointerId));
  window.addEventListener('blur',gestures.reset);
  canvas.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY);},{passive:false});
  function captureView(){
    const pose=flight?.to??{x:target.x,z:target.z,scale,...view};
    return {...pose,autoFrame,orbitMode};
  }
  function restoreView(saved){
    if(saved.autoFrame){
      fit();
      orbitMode=saved.orbitMode;
      return;
    }
    autoFrame=false;
    orbitMode=saved.orbitMode;
    glide(saved.x,saved.z,saved.scale,{yaw:saved.yaw,pitch:saved.pitch});
  }
  function focus(ids){
    const cells=CELLS.filter(c=>ids.includes(c.id));
    if(!cells.length)return;
    if(study&&cells.length===CELLS.length){
      if(autoFrame)return;
      autoFrame=true;
      const r=safeRect();
      return glide(0,0,1,openingView((r.right-r.left)/Math.max(1,r.bottom-r.top),innerWidth,innerHeight));
    }
    autoFrame=false;
    const box=new T.Box3().setFromPoints(cells.map(position));
    const centre=box.getCenter(new T.Vector3());
    const span=box.getSize(new T.Vector3()),r=safeRect();
    const aspect=((r.right??width)-(r.left??0))/Math.max(100,r.bottom-r.top);
    centre.y=home.y;
    const required=study?frameHeight(cells.map(position),centre,view,aspect):Math.max((span.x+3)/aspect,span.z*32/Math.hypot(32,23)+3);
    if(study&&required>=fitHeight)return glide(0,0,1);
    const level=study?focusScale(fitHeight,required,r.bottom-r.top,cells.length,scale):T.MathUtils.clamp(fitHeight/required,.75,cells.length===1?4.8:3.8);
    glide(centre.x,centre.z,level);
  }
  window.addEventListener('resize',resize);resize();
  function preset(top){
    autoFrame=false;orbitMode=false;
    glide(target.x,target.z,scale,{yaw:view.yaw,pitch:viewAngle(top?1.43:.78)});
  }
  return {setSaver,refreshMotion,flyover:sky.play,captureView,restoreView,preset,update,resize,zoom,highlightRegion,illuminate,popCells,salute,stopEffects,fit,orbit,setOrbitMode(enabled){orbitMode=enabled;},focus,project(id){const c=CELLS.find(c=>c.id===id);if(!c)return null;const v=position(c);v.y+=.5;const edge=v.clone().add(new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0));const p=screenPoint(v.project(camera),canvas);p.radius=Math.abs(screenPoint(edge.project(camera),canvas).x-p.x);return p;},stats(){return {pixelRatio:renderer.getPixelRatio(),frames:frame,drawCalls:renderer.info.render.calls,loadedMeshes:pickables.length,boardStudy:study,view:{...view},orbitMode,scale,target:{x:target.x,z:target.z}};},draw};
}
