import {T,V,mesh,lit,group,halo,box,PI} from './graphics.js'

// Moving density through a turbulent volume gives each burst its own shape.
// The camera ray marches from the front of the expanding gas to its far side.
const vertexShader=`
varying vec3 local;
void main(){
 local=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform float age;
uniform vec3 eye;
varying vec3 local;
vec4 permute(vec4 x){return fract(sin(mod(x,1897.)*.1947)*1949.087);}
float noise(vec3 p){
 vec3 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 float n=dot(i,vec3(1.,57.,113.));
 vec4 hi=vec4(n,n+1.,n+57.,n+58.);
 vec4 a=mix(permute(hi),permute(hi+113.),f.z);
 return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
}
float turbulence(vec3 p){
 float d=noise(p);
 p=p.yzx*2.184+2.;
 d+=.46*noise(p);
 p=p.yzx*2.16+2.;
 d+=.26*noise(p);
 return d+.14*noise(p*2.);
}
void main(){
 vec3 dir=normalize(local-eye);
 float c=dot(eye,dir);
 float h=c*c-dot(eye,eye)+1.;
 if(h<0.)discard;
 h=sqrt(h);
 float t0=max(0.,-c-h),t1=h-c;
 float dt=(t1-t0)/21.;
 float t=t0+dt*fract(sin(dot(gl_FragCoord.xy,vec2(12.534,23.431)))*1492.);
 vec4 accum=vec4(0.);
 float progress=smoothstep(.08,.99,age);
 for(int j=0;j<21;j++){
   vec3 p=eye+dir*t;
   float field=turbulence(p*3.72-vec3(0.,age*1.83,0.))*.46;
   float thickness=.39-length(p)+field;
   float density=smoothstep(.02,.28,thickness)*(1.-smoothstep(1.1,2.35,age));
   float heat=max(0.,thickness+.28*field-.164-progress*.89);
   vec3 smoke=mix(vec3(.007,.008,.009),vec3(.106,.107,.123),clamp(field+p.y*.41,0.,1.));
   vec3 color=mix(smoke,vec3(1.14,.076,.005),smoothstep(.02,.19,heat));
   color+=vec3(3.15,.71,.055)*smoothstep(.14,.49,heat);
   color+=vec3(4.3,3.51,1.22)*smoothstep(.4,.68,heat);
   float a=1.-exp(-density*dt*14.);
   accum+=vec4(color*a,a)*(1.-accum.a);
   t+=dt;
   if(accum.a>.991)break;
 }
 gl_FragColor=vec4(accum.rgb/max(.001,accum.a),accum.a);
 #include <colorspace_fragment>
}`
export function ignition(scene,center){
 const shape=new T.SphereGeometry(1,28,16),material=new T.ShaderMaterial({uniforms:{age:{value:0},eye:{value:V()}},transparent:true,depthWrite:false,vertexShader,fragmentShader,side:T.FrontSide})
 const smoke=mesh(shape,material);scene.add(smoke)
 smoke.onBeforeRender=(_,__,camera)=>{
    material.uniforms.eye.value.copy(camera.position).sub(smoke.position).divide(smoke.scale)
 }
 smoke.renderOrder=1
 const pieces=group(scene)
 const bits=[]
 for(let i=0;i<21;i++){
   const a=i*2.414,v=1.36+2.73*Math.random()
   let b=box(pieces,i%3?0x8f2b19:0x403833,0,0,0,.04+Math.random()*.13,.142,.026)
   bits.push({b,v:V(v*Math.sin(a),Math.random()*4.2+1.45,v*Math.cos(a)),a})
 }
 const ring=halo(scene,0,0,0,0xff6a1d,1)
 let age=10
 function start(){age=0}
 function update(dt){
   age+=dt;smoke.visible=pieces.visible=age<2.35;ring.visible=age<.5
   if(!smoke.visible)return
   const r=.28+1.4*(1.-Math.exp(-age*8))+.26*age
   smoke.position.copy(center);smoke.position.y+=.36+age*.93
   smoke.scale.set(r*1.11,r,r)
   material.uniforms.age.value=age
   ring.position.copy(center);ring.position.y+=.46;ring.scale.set(12*age+2,.21,1);ring.material.opacity=1.-age*2
   for(const {b,v,a} of bits){
     b.position.copy(center).addScaledVector(v,age)
     b.position.y-=4.9*age*age
     b.rotation.set(age*11,a+age*4,a*age*7)
     b.visible=b.position.y>.05
   }
 }
 function reset(){age=10;update(0)}
 reset()
 return {start,update,reset}
}
