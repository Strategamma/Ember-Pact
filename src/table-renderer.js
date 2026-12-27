// Use one small studio for all controls. Static pieces are photographed once.
// Only active rolls need a live render, and no WebGL context per button.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {REGIONS,FACES} from './data.js';
import {fittings,plaque,stud,keycap,targetKey} from './table-models.js';

const half=Math.PI/2;
const orientations=[[0,0],[0,half],[0,-half],[half,0],[-half,0],[0,Math.PI]];
function enamel(face,color){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
  const c=canvas.getContext('2d');
  const pale=['white','green','yellow'].includes(color.id);
  c.beginPath();c.roundRect(6,6,180,180,27);c.clip();
  c.fillStyle=color.color;c.fillRect(0,0,192,192);
  const wash=c.createLinearGradient(18,0,56,192);
  wash.addColorStop(0,'#ffffff88');wash.addColorStop(.44,'#ffffff00');wash.addColorStop(1,'#32120655');
  c.fillStyle=wash;c.fillRect(0,0,192,192);
  c.beginPath();c.roundRect(11,11,170,170,24);c.strokeStyle='#4e1d1055';c.lineWidth=8;c.stroke();
  c.strokeStyle='#fff0ae';c.lineWidth=3;c.stroke();
  for(const x of [30,162])for(const y of [30,162]){
    c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle='#764518';c.fillRect(-7,-6,14,14);
    c.fillStyle='#ffe599';c.fillRect(-6,-8,12,12);c.restore();
  }
  c.fillStyle=pale?'#352016':'#fff6cf';
  c.shadowColor=pale?'#ffea99':'#220d20';c.shadowBlur=3;c.shadowOffsetY=5;
  if(typeof face==='number'){
    c.font='155px PactAction,Georgia,serif';c.textAlign='center';c.textBaseline='alphabetic';
    const m=c.measureText(String(face));c.fillText(String(face),96,96+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
  }else{
    const flag='M45 153V37H58V44Q90 25 112 42Q137 56 155 38V113Q132 130 109 114Q85 98 58 118V153Z';
    const crate='M35 55L96 27L157 55V137L96 165L35 137ZM43 61L96 87L149 61L96 38ZM50 82V126L87 147V100ZM105 100V147L142 126V82Z';
    c.fill(new Path2D(face==='crest'?flag:crate),'evenodd');
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
function dieModel(region){
  const die=new T.Group();
  die.add(new T.Mesh(new RoundedBoxGeometry(2,2,2,3,.255),new T.MeshStandardMaterial({color:region.color,roughness:.27,metalness:.18})));
  const plane=new T.PlaneGeometry(1.83,1.83);
  FACES.forEach((f,i)=>{
    const surface=new T.Mesh(plane,new T.MeshBasicMaterial({map:enamel(f,region),alphaTest:.45}));
    surface.rotation.set(...orientations[i],0);
    surface.translateZ(1.004);
    die.add(surface);
  });
  return die;
}
function orient(model,face){
  const [x,y]=orientations[FACES.findIndex(f=>String(f)===String(face))];
  model.rotation.set(-x,-y,0);
}
let studio;
export function prepareTable(){
  if(studio)return;
  try{
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,40);
    camera.position.z=12;
    scene.add(new T.HemisphereLight(0xfff8f0,0xe3bdce,1.65));
    for(const [x,y,z,hue,power] of [[-4,7,5,0xfff2ce,2.55],[3,2,-3,0x9eeaff,3.1],[5,-2,2,0xffbc71,.67]]){
      const l=new T.DirectionalLight(hue,power);l.position.set(x,y,z);scene.add(l);
    }
    const glint=new T.PointLight(0xfff2c4,6,6);
    glint.position.set(-1.5,1.2,2.4);
    scene.add(glint);
    const pivot=new T.Group();scene.add(pivot);
    const dice=new Map(REGIONS.map(r=>[r.id,dieModel(r)]));
    function frame(item,height,aspect,x,y,z){
      pivot.clear();pivot.add(item);pivot.rotation.set(x,y,z);
      camera.top=height/2;camera.bottom=-camera.top;
      camera.right=height*aspect/2;camera.left=-camera.right;camera.updateProjectionMatrix();
      renderer.render(scene,camera);
    }
    const style=document.documentElement.style;
    function save(name,source=renderer.domElement){
      style.setProperty('--model-'+name,'url("'+source.toDataURL()+'")');
    }
    renderer.setSize(640,160,false);
    for(const [name,c] of Object.entries({brass:0x133847,ember:0x9a3514,jade:0x057554,lapis:0x203969})){
      frame(plaque(name,c),1.65,4,-.075,0,0);save(name);
    }
    renderer.setSize(240,200,false);
    for(const [name,c] of Object.entries({key:0x123844,slate:0x0b2230,lit:0x08604f,ruby:0x73291f,sapphire:0x163e71,amber:0x724518})){
      frame(keycap(name,c),2.04,1.2,-.075,0,0);save(name);
    }
    renderer.setSize(128,128,false);
    for(const [name,c] of Object.entries({stud:0x12404b,cancel:0x932e19})){
      frame(stud(name,c),2.23,1,-.075,0,0);save(name);
    }
    frame(targetKey(),2.12,1,-.075,0,0);save('target');
    renderer.setSize(768,360,false);
    const props=fittings();
    frame(props.crest,2.85,768/360,-.11,-.05,0);save('crest');
    renderer.setSize(192,192,false);
    for(const [name,model] of Object.entries(props)){
      if(name==='crest')continue;
      const chest=name==='treasure',gem=name==='relics';
      if(chest||gem)model.position.z=chest?-.69:-.95;
      frame(model,chest?2.48:gem?2.20:2.34,1,chest?-1.02:gem?-1.24:-.26,.32,name==='boards'?-.23:.06);
      save(name);
    }
    // Capture all 36 resting poses in one GPU readback. Individual crops
    // keep CSS background sizing independent of the button's aspect ratio.
    const count=FACES.length;
    renderer.setSize(112*count,112*dice.size,false);
    renderer.setScissorTest(true);
    const crops=[];
    let row=0;
    for(const [id,model] of dice){
      for(const face of FACES){
        orient(model,face);
        const x=112*FACES.indexOf(face),y=112*row;
        renderer.setViewport(x,y,112,112);renderer.setScissor(x,y,112,112);
        frame(model,2.39,1,.21,-.24,-.035);
        crops.push({name:id+'-'+face,x,y:112*(dice.size-row-1)});
      }
      row++;
    }
    const atlas=document.createElement('canvas'),crop=document.createElement('canvas');
    atlas.width=112*count;atlas.height=112*dice.size;crop.width=crop.height=112;
    atlas.getContext('2d').drawImage(renderer.domElement,0,0);
    const ctx=crop.getContext('2d');
    for(const {name,x,y} of crops){
      ctx.clearRect(0,0,112,112);ctx.drawImage(atlas,x,y,112,112,0,0,112,112);save(name,crop);
    }
    renderer.setScissorTest(false);renderer.setSize(112,112,false);
    studio={renderer,frame,dice};
    document.documentElement.classList.add('table-ready');
  }catch(e){console.warn('Using flat controls',e);}
}

export function castDice(elements,reduce){
  if(!studio||!elements.length||reduce())return ()=>{};
  const {renderer,dice,frame}=studio;
  const casts=[];
  for(const die of elements){
    const model=dice.get(die.dataset.material);
    if(!model)continue;
    orient(model,die.dataset.face);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=112;
    canvas.setAttribute('aria-hidden','true');canvas.className='cast-model';
    die.append(canvas);die.classList.add('casting');
    casts.push({die,model,canvas,ctx:canvas.getContext('2d'),delay:Number(die.style.getPropertyValue('--roll-order'))*24});
  }
  let raf;
  const stop=()=>{
    cancelAnimationFrame(raf);
    for(const {canvas,die} of casts){canvas.remove();die.classList.remove('casting');}
  };
  const start=performance.now();
  function draw(now){
    if(reduce()||document.hidden||now-start>630||!casts.some(c=>c.die.isConnected))return stop();
    for(const {model,ctx,delay,canvas} of casts){
      const t=T.MathUtils.clamp((now-start-delay)/485,0,1);
      const left=(1-t)**1.6,sign=delay%48?1:-1;
      // Contact at 272 ms, then two progressively smaller bounces.
      const arc=u=>4*u*(1-u);
      const lift=t<.56?arc(t/.56):t<.84?.29*arc((t-.56)/.28):.065*arc((t-.84)/.16);
      const rock=t<.56?0:.16*Math.sin((t-.56)*22)*(1-t)/.44;
      frame(model,2.39+1.02*(1-t*t),1,.21-6.2*left,-.24+sign*3.4*left,-.035+sign*(left*.55+rock));
      ctx.clearRect(0,0,112,112);ctx.drawImage(renderer.domElement,0,0);
      canvas.style.transform='translateY('+(-lift*10)+'px)';
      canvas.style.filter='drop-shadow(0 '+(1+lift*8)+'px '+(1+lift*3)+'px rgba(0,0,0,'+(.58-lift*.37)+'))';
    }
    raf=requestAnimationFrame(draw);
  }
  draw(start);
  return stop;
}
