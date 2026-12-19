import * as T from 'three'
import {unpackMesh} from './modelData.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
export {T}
export const V=(...a)=>new T.Vector3(...a), PI=Math.PI, clamp=T.MathUtils.clamp, mesh=(geo,mat)=>new T.Mesh(geo,mat)
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function group(parent,x=0,y=0,z=0){const g=new T.Group;g.position.set(x,y,z);parent.add(g);return g}
export function canvas(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}
export function paint(w,h,fn){const t=new T.CanvasTexture(canvas(w,h,fn));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const mats=new Map()
export function mat(color,opt={}){
 if(color?.isMaterial)return color
 const key=color+' '+(opt.map?.uuid||'')+(opt.shininess||'')
 if(!mats.has(key))mats.set(key,new T.MeshPhongMaterial({color,specular:0x272a30,shininess:22,...opt}))
 return mats.get(key)
}
export const lit=(color,opt={})=>new T.MeshBasicMaterial({color,...opt})
const unit=new T.BoxGeometry(),ball=new T.SphereGeometry(1,16,12)
export function add(parent,o,x,y,z,w=1,h=1,d=1){o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o}
export function box(p,m,x,y,z,w,h,d){
 let geo=unit
 if(m.tile){
   geo=new T.BoxGeometry(w,h,d)
   const uv=geo.attributes.uv
   for(let i=0;i<24;i++){
     const a=i<8?d:w,b=i>=8&&i<16?d:h
     uv.setXY(i,uv.getX(i)*a/m.tile,uv.getY(i)*b/m.tile)
   }
   w=h=d=1
 }
 return add(p,mesh(geo,mat(m)),x,y,z,w,h,d)
}
export function oval(p,m,x,y,z,w,h,d){return add(p,mesh(ball,mat(m)),x,y,z,w,h,d)}
export function cyl(p,m,x,y,z,r,h,rt=r,n=16){return add(p,mesh(new T.CylinderGeometry(rt,r,h,n),mat(m)),x,y,z)}
export function flat(p,m,x,y,z,w,h,angle=0){let o=add(p,mesh(new T.PlaneGeometry(w,h),m),x,y,z);o.rotation.y=angle;return o}
export function segment(p,m,a,b,r){let mid=a.clone().lerp(b,.5),o=cyl(p,m,...mid.toArray(),r,a.distanceTo(b),r,8);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return o}
export function batch(g){
 const map=new Map()
 g.updateWorldMatrix(true,true)
 const invert=g.matrixWorld.clone().invert()
 g.traverse(o=>{
   if(!o.isMesh)return
   const list=map.get(o.material)||[]
   list.push(o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(invert,o.matrixWorld)))
   map.set(o.material,list)
 })
 g.clear()
 map.forEach((list,material)=>{const geo=mergeGeometries(list);g.add(mesh(geo,material));list.forEach(geo=>geo.dispose())})
}
export function radial(){
 return paint(128,128,c=>{let grad=c.createRadialGradient(64,64,0,64,64,64)
 for(let [k,a] of [[0,1],[.2,.68],[.55,.21],[1,0]])grad.addColorStop(k,'rgba(255,255,255,'+a+')')
 c.fillStyle=grad;c.fillRect(0,0,128,128)})
}
const glowmap=radial()
export function halo(p,x,y,z,col,size,opacity=.4,h=size){
 let o=new T.Sprite(new T.SpriteMaterial({map:glowmap,color:col,blending:T.AdditiveBlending,transparent:true,opacity,depthWrite:false}))
 return add(p,o,x,y,z,size,h,1)
}
export function shade(p,x,z,w,d,opacity=.9,y=.027){
 const m=new T.MeshBasicMaterial({map:glowmap,color:0x000005,transparent:true,opacity,depthWrite:false})
 let o=flat(p,m,x,y,z,w,d);o.rotation.x=-PI/2;return o
}
export function lamp(p,x,y,z,color,intensity,limit){const o=new T.PointLight(color,intensity,limit,1.65);return add(p,o,x,y,z)}
export async function textures(){
 let loader=new T.TextureLoader()
 const images={}
 const models=Promise.all([unpackMesh(ASSETS.model),unpackMesh(ASSETS.lightModel)])
 await Promise.all((ASSETS.bar?['iowa','rivals','hosts','patrol','band','commercial','bottles','history','range','brickyard','road','iron','brick','stone','jacket','hero','hero-material']:['drum','ochre','blue','tread','switchplate','table','eyes','sugarbear','pokerA','pokerB','honky','cinema','loading','tower','roadside','sedan','truck','bay','bulletin','cabinets','stained','desk','bench','shelf','drawers','poster','sky','road','iron','brick','stone','jacket','mechanic','undead','hero','hero-material','guitars','stereo','jewels','peg']).map(async id=>{
  const t=await loader.loadAsync(ASSETS[id])
  t.colorSpace=id==='hero-material'?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=4
  if(id.startsWith('hero')||id==='sugarbear'||id.startsWith('poker')||['iowa','rivals','hosts','patrol','band'].includes(id))t.flipY=false
  if(!['jacket','mechanic','undead'].includes(id))t.wrapS=t.wrapT=T.RepeatWrapping
  images[id]=t
 }))
 const [model,lightModel]=await models
 return Object.assign(images,{model,lightModel})
}
export function environment(scene,tex){
 scene.background=new T.Color(0x152e3b)
 scene.fog=new T.FogExp2(0x16313d,.018)
 scene.add(new T.HemisphereLight(0xb1d9e8,0x685453,.59))
 let key=add(scene,new T.DirectionalLight(0x8dbff6,1.25),-15,23,-18)
 key.castShadow=true
 key.shadow.mapSize.set(2048,2048)
 Object.assign(key.shadow.camera,{left:-29,right:29,top:29,bottom:-29,near:.1,far:78})
 key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.036;key.shadow.bias=-.00024;key.shadow.radius=3
 const sky=mesh(new T.CylinderGeometry(85,85,106,96,1,true),lit(0x8cb3b7,{map:tex.sky,fog:false,side:T.BackSide}))
 sky.position.y=36;sky.rotation.y=-.42;tex.sky.repeat.x=-2;scene.add(sky)
 const rainGeometry=new T.BufferGeometry(),streaks=new Float32Array(6340*6)
 for(let i=0;i<streaks.length;i+=6){
   let x=Math.random()*61-27,z=Math.random()*49-21
   if((Math.abs(x)<18&&z<.5&&z>-14)||(x>=18&&x<30&&z<.5&&z> -11))z+=16
   streaks[i]=x;streaks[i+1]=Math.random()*11;streaks[i+2]=z
   streaks[i+3]=x-.014-.042*Math.random();streaks[i+5]=z-.006
 }
 rainGeometry.setAttribute('position',new T.BufferAttribute(streaks,3))
 const rain=new T.LineSegments(rainGeometry,new T.ShaderMaterial({
    vertexShader:`
      varying vec4 streak;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float tail=mod(float(gl_VertexID),2.);
        float inLot=1.-smoothstep(2.,8.,length(position.xz-vec2(8.,16.67)));
        float inShop=1.-smoothstep(.1,4.,abs(position.z));
        float litAt=(.16+.84*max(inShop,inLot));
        vec3 color=mix(vec3(.13,.3,.38),vec3(.84,.37,.14),litAt);
        float fade=smoothstep(.54,2.66,-p.z)*(1.-smoothstep(9.,32.,-p.z));
        streak=vec4(color,(.062+.19*litAt)*fade*(1.-tail*.95));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec4 streak;
      void main(){gl_FragColor=streak;}`,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false
 }));rain.frustumCulled=false;scene.add(rain)
 const shader={
   uniforms:{...Reflector.ReflectorShader.uniforms,car:{value:new T.Vector4()},grit:{value:tex.road},clock:{value:0},steps:{value:Array.from({length:4},()=>new T.Vector4(0,0,-20,0))}},
   vertexShader:`uniform mat4 textureMatrix;
    varying vec4 mirror;
    varying vec3 pos;
    void main(){mirror=textureMatrix*vec4(position,1.);pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
   fragmentShader:`uniform sampler2D tDiffuse;uniform sampler2D grit;uniform float clock;
    uniform vec4 steps[4];uniform vec4 car;
    float hash(vec2 v){
      vec3 q=fract(v.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    vec2 rain(vec2 point){
      vec2 cell=floor(point),offset=fract(point)-.5;
      float h=hash(cell);
      offset+=vec2(h-.5,hash(cell*3.)-.5)*.52;
      float r=length(offset);
      float elapsed=fract(clock*.97+h*61.);
      float ring=(r-.26*elapsed)*150.;
      return offset*sin(ring)*(1.-elapsed)*smoothstep(.92,1.,1.-abs(r-.26*elapsed))*.041;
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    varying vec4 mirror;varying vec3 pos;
    void main(){
     vec2 uv=pos.xz*.33;
     vec3 t=texture2D(grit,uv).rgb;
     float w=texture2D(grit,uv*.27).r;
     float n=texture2D(grit,uv*1.7).r;
     float wet=smoothstep(.028,.118,w+.01);
     float standing=smoothstep(.51,.74,noise(pos.xz*.39)*.55+noise(pos.xz*1.71)*.28+noise(pos.xz*6.1)*.17+w*.66);
     wet=mix(wet,.97,standing);
     float ripple=sin(uv.x*233.+uv.y*321.)*cos(uv.y*77.);
     n=n+.032*ripple;
     float gritNoise=texture2D(grit,uv*vec2(.46,2.2)+vec2(.62,.2)).r;
     float waviness=noise(pos.xz*vec2(.74,6.5)+clock*.097);
     vec2 jitter=(vec2(t.r,n)-.075)*vec2(.032,.252)*(1.33-wet*.47);
     jitter+=vec2((gritNoise-.07)*.037,(waviness-.5)*.043);
     float viewDist=length(cameraPosition-pos);
     vec2 droplets=rain(pos.xz*1.87)+rain(pos.xz*2.8+.7);
     float splash=0.;
     for(int j=0;j<4;j++){
        vec4 boot=steps[j];
        float age=clock-boot.z;
        if(age>=0.&&age<.84){
          vec2 off=pos.xz-boot.xy;
          float radius=length(off),crest=radius-.07-age*.57;
          float wave=sin(crest*99.)*exp(-abs(crest)*20.)*(1.-age/.84);
          droplets+=off*.13*wave*boot.w;
          splash+=abs(wave)*(.45+wet)*boot.w;
        }
     }
     vec2 screen=mirror.xy/mirror.w+jitter*(1.-.79*standing)+droplets*min(1.,6./viewDist);
     vec3 reflection=texture2D(tDiffuse,screen).rgb*.38;
     for(int i=1;i<=3;i++) {
      vec2 dif=vec2(.001,.0135)*float(i)*(1.-.72*standing);
      reflection+=(texture2D(tDiffuse,screen+dif).rgb+texture2D(tDiffuse,screen-dif).rgb)*.103;
     }
     float grazing=pow(1.-abs(normalize(cameraPosition-pos).y),3.);
     vec3 base=(.091*t+.056*w)*vec3(.38,.53,.73)*(1.-standing*.79);
     float beams=0.;
     for(int i=0;i<2;i++){
       vec2 delta=pos.xz-car.xy;
       vec2 v=vec2(dot(delta,vec2(car.w,-car.z))+(float(i)*2.-1.)*.67,dot(delta,car.zw)-2.26);
       float k=smoothstep(.0,.95,v.y)*(1.-smoothstep(1.,11.,v.y));
       beams+=k*exp(-abs(v.x)/(abs(.58+v.y*.15)+.01));
     }
     vec3 sharp=texture2D(tDiffuse,screen+vec2(.0,.035*waviness)).rgb;
     vec3 outColor=base+beams*t*vec3(1.77,1.18,.55)+reflection*(.135+.69*grazing)*(.31+.69*wet);
     float across=exp(-abs(pos.x-8.9)*.41)*smoothstep(.2,4.,pos.z)*(1.-smoothstep(12.,21.,pos.z));
     float breakup=smoothstep(.011,.14,n+gritNoise*.42+.04*waviness);
     outColor+=vec3(.128,.006,.002)*across*breakup*breakup*(.18+standing);
     outColor+=vec3(.08,.14,.17)*splash;
     outColor+=sharp*.07*breakup;
     outColor+=vec3(.115,.058,.022)*smoothstep(.15,.32,gritNoise+.051*waviness)*grazing;
     gl_FragColor=vec4(mix(outColor,vec3(.015,.035,.055),smoothstep(22.,60.,distance(cameraPosition,pos))),1.);
     #include <colorspace_fragment>
    }`
 }
 const street=new Reflector(new T.PlaneGeometry(660,240),{shader,textureWidth:960,textureHeight:540,clipBias:.002,multisample:0})
 street.material.uniforms.grit.value=tex.road;street.rotation.x=-PI/2;scene.add(street)
 let lightning=6,footIndex=0
 const animate=(dt,cam,rig)=>{
   const car=rig.chassis
   street.material.uniforms.car.value.set(car.position.x,car.position.z,Math.sin(car.rotation.y),Math.cos(car.rotation.y))
   rain.position.set(rig.active?car.position.x:0,0,rig.active?car.position.z-6:0)
   street.material.uniforms.clock.value+=dt
   sky.position.x=cam.position.x;sky.position.z=cam.position.z
   for(let i=1;i<streaks.length;i+=6){
    streaks[i]=(streaks[i]+11-12*dt)%11
    streaks[i+3]=streaks[i]+.15+.082*Math.sin(i)
   }
   rainGeometry.attributes.position.needsUpdate=true
   lightning-=dt;if(lightning<0)lightning=12+Math.random()*18
   key.intensity=lightning<.12||lightning>.28&&lightning<.33?3.1:1.25
 }
 animate.step=(point,power)=>{
   const u=street.material.uniforms
   u.steps.value[footIndex++%4].set(point.x,point.z,u.clock.value,power)
 }
 return animate
}
