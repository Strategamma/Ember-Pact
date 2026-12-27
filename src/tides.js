import * as T from 'three';

// Bake distance to the shore once. The foam follows the actual island in
// world space, including the coves between neighbouring tiles.
export function shoals(points){
  const size=384,span=36,data=new Uint8Array(size*size).fill(255);
  const pixels=size/span;
  for(const {x,z} of points){
    const cx=size/2+x*pixels,cz=size/2+z*pixels;
    const r=5*pixels;
    for(let j=Math.max(0,Math.floor(cz-r));j<Math.min(size,cz+r);j++){
      for(let i=Math.max(0,Math.floor(cx-r));i<Math.min(size,cx+r);i++){
        const d=Math.sqrt((i+.5-cx)**2+(j+.5-cz)**2)/pixels;
        const k=j*size+i;
        data[k]=Math.min(data[k],Math.max(0,(d-.9)*63.75));
      }
    }
  }
  const texture=new T.DataTexture(data,size,size,T.RedFormat);
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

export function tides(water,points){
  const clock={value:0},depth=shoals(points);
  water.material.onBeforeCompile=shader=>{
    shader.uniforms.seaClock=clock;
    shader.uniforms.shelf={value:depth};
    shader.vertexShader='varying vec2 sea;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsea=vec2(position.x,-position.y);');
    shader.fragmentShader='uniform float seaClock; uniform sampler2D shelf; varying vec2 sea;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float t=seaClock;
        vec2 p=sea;
        float d=texture2D(shelf,p/36.+.5).r;
        float ripple=sin(p.y*4.+p.x*1.8+t)+.55*cos(p.x*6.-p.y*3.+1.4*t);
        float swell=sin(2.2*p.x+cos(3.*p.y+t)+t*.52)+.45*cos(p.y*5.+p.x-t);
        float cloud=smoothstep(.22,1.65,sin(p.x*.53+t*.071)+cos(p.y*.76+p.x*.23+t*.12));
        float waterline=d+.012*ripple+.013*swell;
        float crest=sin(44.*waterline+t*2.05);
        float foam=smoothstep(.81,.99,crest)*(1.-smoothstep(.04,.48,d))*smoothstep(-1.,.6,swell);
        float thread=smoothstep(.89,1.,sin(p.y*15.+ripple*1.3+p.x-t*1.6))*smoothstep(.65,1.4,swell);
        vec3 lagoon=mix(vec3(.023,.445,.435),vec3(.008,.195,.25),smoothstep(.02,.55,d));
        lagoon=mix(lagoon,vec3(.005,.055,.124),smoothstep(.38,1.,d));
        vec3 waterColour=mix(lagoon,diffuseColor.rgb,.24)*(.94+.055*ripple-.23*cloud);
        diffuseColor.rgb=waterColour+vec3(.55,.95,.86)*(foam*.52+thread*.24);
      `);
  };
  return time=>{clock.value=time;};
}

// A small flock banks around the outside of the island. Each wing has
// two hinged sections and all birds share a single dynamic draw.
export function gulls(){
  const geometry=new T.BufferGeometry(),count=4;
  const pos=new T.BufferAttribute(new Float32Array(count*6*3*3),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',pos);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color:'#fff5d7',side:T.DoubleSide}));
  mesh.frustumCulled=false;
  function sample(time){
    let j=0;
    for(let i=0;i<count;i++){
      const a=.46+time*.12-i*.052,x=(7.25+i%2*.57)*Math.cos(a),z=(13.15+i%2*.55)*Math.sin(a);
      const y=1.65+.31*Math.sin(time*.78+i),yaw=Math.atan2(13.15*Math.cos(a),-7.25*Math.sin(a));
      const flap=Math.sin(time*6.5+i*2)*(.38+.28*Math.sin(time*1.4+i));
      const scale=i===0?1:.78;
      const point=(u,h,v)=>pos.setXYZ(j++,x+scale*(u*Math.cos(yaw)-v*Math.sin(yaw)),y+scale*h,z+scale*(u*Math.sin(yaw)+v*Math.cos(yaw)));
      for(const side of [-1,1]){
        const lift=.09+.11*flap+.04*side,tip=.09+.32*flap+.08*side;
        point(.18,0,0);point(-.17,0,0);point(0,.055,.055*side);
        point(.085,0,0);point(-.11,0,0);point(.025,lift,.20*side);
        point(.025,lift,.20*side);point(-.11,0,0);point(-.13,tip,.40*side);
      }
    }
    pos.needsUpdate=true;
  }
  return {mesh,sample};
}

export function beacons(lights){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#fffbd2');g.addColorStop(.13,'#ffde7b');g.addColorStop(.36,'#ff923b80');g.addColorStop(1,'#ff711100');
  c.fillStyle=g;c.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const material=new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false});
  const group=new T.Group();
  for(const [x,y,z] of lights){
    const sprite=new T.Sprite(material);
    sprite.position.set(x,y,z);group.add(sprite);
  }
  function sample(time){
    group.children.forEach((s,i)=>{
      const r=1.05+.13*Math.sin(6*time+i)+.09*Math.cos(11*time+i*7);
      s.scale.set(r,r*1.16,1);
    });
  }
  return {group,sample};
}
