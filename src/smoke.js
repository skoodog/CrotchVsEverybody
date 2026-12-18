import {T,V,clamp} from './graphics.js'

// A small, fixed pool of drifting puffs in world space. They leave the
// muzzle and cross the sight line independently of subsequent recoil.
export function vapor(scene){
 const count=32,age=new Float32Array(count),life=new Float32Array(count),weight=new Float32Array(count)
 const velocity=Array.from({length:count},()=>V())
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const puffParamss=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
 const centers=new T.InstancedBufferAttribute(new Float32Array(count*3),3)
 puffParamss.setUsage(T.DynamicDrawUsage);centers.setUsage(T.DynamicDrawUsage)
 geo.setAttribute('puffParams',puffParamss);geo.setAttribute('centerP',centers)
 geo.instanceCount=count
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`
    attribute vec3 centerP;
    attribute vec4 puffParams;
    varying vec2 xy;
    varying vec4 info;
    void main(){
      xy=uv-.5;
      info=puffParams;
      vec4 p=viewMatrix*vec4(centerP,1.);
      p.xy+=position.xy*info.y;
      info.z*=smoothstep(.09,.44,-p.z);
      gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying vec2 xy;
    varying vec4 info;
    float hash(vec2 p){
       vec3 b=fract(p.xyx*vec3(.1071,.1089,.1051));b+=dot(b,b.zyx+36.14);
       return fract((b.x+b.z)*b.y);
    }
    float f(vec2 p){
       vec2 q=floor(p),u=smoothstep(0.,1.,fract(p));
       return mix(mix(hash(q),hash(q+vec2(1.,0.)),u.x),mix(hash(q+vec2(0.,1.)),hash(q+1.),u.x),u.y);
    }
    void main(){
      float r=length(xy);
      if(r>.5)discard;
      vec2 s=xy*4.2+info.w*23.;
      float t=info.x;
      s+=vec2(f(s+vec2(t,-t)),f(s-vec2(t,t)))-.5;
      float plume=f(s+vec2(.07,-t))*.62+f(s*2.89+t)*.29+f(s*8.67-t)*.09;
      float hot=exp(-t*26.);
      float opacity=(1.-smoothstep(.03,.5,r))*max(0.,plume-.21)*info.z;
      vec3 haze=mix(vec3(.17,.206,.249),vec3(1.4,.72,.26),hot);
      gl_FragColor=vec4(haze,min(.64,opacity*(1.+hot)));
      #include <colorspace_fragment>
    }`
 })
 const system=new T.Mesh(geo,mat)
 system.frustumCulled=false;system.renderOrder=4;system.visible=false;scene.add(system)
 let cursor=0
 const random=Math.random,dir=V(),p=V()
 const q=new T.Quaternion()
 function fire(actor,wide){
   const n=wide?9:5
   actor.grip.getWorldQuaternion(q)
   dir.set(0,0,-1).applyQuaternion(q)
   actor.grip.localToWorld(p.set(0,.106,wide?-.689:-.197))
   for(let j=0;j<n;j++){
     const i=cursor++%count,speed=(.63+j*.67)*(wide?1.16:1)
     life[i]=.46+random()*.38
     age[i]=0;weight[i]=wide?1.24:.82
     velocity[i].copy(dir).multiplyScalar(speed)
     velocity[i].x+=(random()-.5)*.63;velocity[i].y+=random()*.47
     velocity[i].z+=(random()-.5)*.55
     centers.setXYZ(i,p.x,p.y,p.z)
   }
   system.visible=true
 }
 function reset(){life.fill(0);puffParamss.array.fill(0);system.visible=false;cursor=0}
 function update(dt){
   if(!system.visible)return
   let active=0
   for(let i=0;i<count;i++){
     if(!life[i])continue
     const v=velocity[i]
     const t=clamp((age[i]+=dt)/life[i],0,1)
     v.multiplyScalar(Math.exp(-dt*8.2))
     v.y+=dt*2.6
     centers.setXYZ(i,centers.getX(i)+dt*v.x,centers.getY(i)+dt*v.y,centers.getZ(i)+dt*v.z)
     puffParamss.setXYZW(i,t,(.056+t**.67*.56)*weight[i],(1-t)**2*weight[i]*.63,i*.731)
     if(t>=1)life[i]=0
     else active++
   }
   system.visible=!!active
   centers.needsUpdate=puffParamss.needsUpdate=true
 }
 return {fire,reset,update,get active(){return system.visible}}
}

// Bright core along the bore plus short, asymmetric jets. Each lobe has
// three intersecting blades so it remains visible edge-on and from behind.
export function discharge(grip){
 const geo=new T.BufferGeometry(),p=[],rgb=[]
 const axis=V(),across=V(),rim=V()
 function vertex(distance,radius,intensity){
   const v=axis.clone().multiplyScalar(distance).addScaledVector(rim,radius)
   p.push(v.x,v.y,v.z)
   rgb.push(intensity,intensity**1.72*.65,intensity**3*.14)
 }
 function jet(length,width,angle,tilt){
   axis.set(Math.cos(angle)*tilt,Math.sin(angle)*tilt,-1).normalize()
   across.set(-Math.sin(angle),Math.cos(angle),0)
   for(let i=0;i<3;i++){
     rim.copy(across).applyAxisAngle(axis,i*Math.PI/3)
     for(const side of [-1,1]){
       vertex(0,0,.72);vertex(.26*length,width*side,.037);vertex(.26*length,0,1.56)
       vertex(.26*length,0,1.56);vertex(.26*length,width*side,.037);vertex(length,0,.005)
     }
   }
 }
 jet(.26,.038,0,0)
 for(let i=0;i<7;i++)jet(.075+.091*(i*.57%1),.012,i*2.4,.23+(i*.62%1)*.91)
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 const m=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending})
 m.forceSinglePass=true
 const o=new T.Mesh(geo,m)
 grip.add(o)
 return (equip,time,kick,active)=>{
   o.visible=active
   if(!active)return
   o.position.set(0,.106,equip===2?-.689:-.197)
   o.rotation.z=time*43
   o.scale.setScalar((equip===2?1.65:1)*clamp((kick-.68)*4,.18,1))
   m.opacity=Math.min(1,(kick-.65)*4)
 }
}
