// CPU proof of exported geometry, without browser water, shadows or UI.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {CELLS} from '../src/data.js';
import {reliefCentre,frameHeight,setPerspective} from '../src/perspective.js';
const {PNG}=createRequire(import.meta.url)('../node_modules/playwright-core/lib/utilsBundle.js');
const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('output/Ember-Pact-Island.glb')).buffer,'');
const w=900,h=580,cam=new T.PerspectiveCamera(42,w/h,.1,240),view={yaw:1.29,pitch:.87},home=new T.Vector3(0,.8,0);
setPerspective(cam,home,view,frameHeight(CELLS.map(reliefCentre),home,view,w/h));
const pixels=new PNG({width:w,height:h}),depth=new Float64Array(w*h).fill(1);
for(let i=0;i<w*h;i++)pixels.data.writeUInt32BE(0x14373dff,i*4);
scene.updateMatrixWorld();
const light=new T.Vector3(-.4,.9,.3).normalize();
scene.traverse(m=>{
 if(!m.isMesh)return;
 const g=m.geometry,attr=g.attributes;
 const verts=Array.from({length:attr.position.count},(_,i)=>{
  const p=new T.Vector3().fromBufferAttribute(attr.position,i).applyMatrix4(m.matrixWorld).project(cam);
  p.x=(1+p.x)*w/2;p.y=(1-p.y)*h/2;return p;
 });
 for(let j=0;j<(g.index?.count??verts.length);j+=3){
  const ids=[0,1,2].map(k=>g.index?g.index.getX(j+k):j+k);
  const [a,b,c]=ids.map(i=>verts[i]),i=ids[0];
  const col=m.material.color.clone();
  if(attr.color)col.multiply(new T.Color().fromBufferAttribute(attr.color,i));
  if(!m.material.isMeshBasicMaterial&&attr.normal)col.multiplyScalar(.46+.72*Math.max(0,new T.Vector3().fromBufferAttribute(attr.normal,i).transformDirection(m.matrixWorld).dot(light)));
  const rgba=col.getHex()*256+255;
  const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,d=dx*ey-dy*ex;
  if(Math.abs(d)<1e-7)continue;
  for(let y=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)));y<=Math.min(h-1,Math.max(a.y,b.y,c.y));y++)
   for(let x=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)));x<=Math.min(w-1,Math.max(a.x,b.x,c.x));x++){
    const s=((x-a.x)*ey-(y-a.y)*ex)/d,t=((y-a.y)*dx-(x-a.x)*dy)/d;
    if(s<0||t<0||s+t>1)continue;
    const z=a.z+s*(b.z-a.z)+t*(c.z-a.z),k=y*w+x;
    if(z<depth[k]){depth[k]=z;pixels.data.writeUInt32BE(rgba,k*4);}
   }
 }
});
writeFileSync('output/island-geometry.png',PNG.sync.write(pixels));
