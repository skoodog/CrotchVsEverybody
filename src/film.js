import {T} from './graphics.js'
// Linear HDR pass, depth-based contact shadows, highlight diffusion and film curve.
const vertexShader=`
varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const blurCode=`
varying vec2 v;
uniform vec2 px;
uniform sampler2D picture;
uniform float cutoff;
vec3 readColor(vec2 o){
 vec3 c=texture2D(picture,v+o*px).rgb;
 float mx=max(c.r,max(c.g,c.b));
 float weight=smoothstep(.39,1.13,mx);
 return mix(c,min(c,vec3(6.))*weight,cutoff);
}
void main(){
 vec3 average=readColor(vec2(0.))*.2;
 average+=(readColor(vec2(1.,1.))+readColor(vec2(1.,-1.))+readColor(vec2(-1.,1.))+readColor(vec2(-1.,-1.)))*.13;
 average+=(readColor(vec2(2.4,0.))+readColor(vec2(-2.4,0.))+readColor(vec2(0.,2.4))+readColor(vec2(0.,-2.4)))*.07;
 gl_FragColor=vec4(average,1.);
}`
const finishCode=`
varying vec2 v;
uniform sampler2D rawFrame,depthFrame,soft,large,wide;
uniform mat4 inverseProjection,camToWorld;
uniform vec2 px;
uniform float t,focus,detail;
float rand(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec3 eyePos(vec2 point){
 float d=textureLod(depthFrame,point,0.).x;
 vec4 a=inverseProjection*vec4(point*2.-1.,d*2.-1.,1.);
 return a.xyz/a.w;
}
float occlusion(vec3 p){
 if(p.z< -46.)return 0.;
 vec3 dx=eyePos(v+vec2(px.x,0.))-p,dy=eyePos(v+vec2(0.,px.y))-p;
 vec3 dx2=p-eyePos(v-vec2(px.x,0.)),dy2=p-eyePos(v-vec2(0.,px.y));
 vec3 normal=normalize(cross(abs(dx.z)<abs(dx2.z)?dx:dx2,abs(dy.z)<abs(dy2.z)?dy:dy2));
 float spread=clamp(.43/(-p.z*inverseProjection[1][1]),.009,.185);
 float q=rand(gl_FragCoord.xy)*6.283;
 vec2 dir=vec2(cos(q),sin(q));
 float sum=0.;
 for(int i=0;i<14;i++){
   float r=(float(i)+.67)/14.;
   dir=mat2(-.737,.676,-.676,-.737)*dir;
   vec2 offset=dir*vec2(px.x/px.y,1.)*spread*(.027+r*r*.97);
   vec3 df=eyePos(v+offset)-p;
   float d2=dot(df,df);
   float a=max(0.,(dot(normal,df)-.0025)*inversesqrt(.00001+d2)-.091);
   sum+=a/(1.+d2*9.);
 }
 return clamp(sum*(2.32/14.),0.,.69);
}
// Integrate a soft ellipsoidal light cone along the visible section of
// the view ray. The depth buffer keeps the haze behind nearby silhouettes.
float shaft(vec3 origin,vec3 dir,float end,vec3 source,vec3 radii){
 vec3 rel=(origin-source)/radii,ray=dir/radii;
 float k=dot(ray,ray);
 float along=clamp(-dot(ray,rel)/k,.0,end);
 vec3 closest=rel+ray*along;
 float bound=dot(closest,closest);
 return pow(max(0.,1.-bound),2.)*min(1.,(end-along)*sqrt(k)+.41)*smoothstep(.0,2.,end);
}
vec3 atmosphere(vec3 p){
 vec3 pos=camToWorld[3].xyz,dir=mat3(camToWorld)*normalize(p);
 float d=min(length(p),74.);
 float warm=0.;
 for(int j=0;j<3;j++){
    float x=.41+float(j)*6.95;
    warm+=shaft(pos,dir,d,vec3(x,2.89,.66),vec3(1.08,1.94,.98));
 }
 warm+=.64*shaft(pos,dir,d,vec3(8.,4.25,16.67),vec3(2.6,4.4,2.6));
 float bay=shaft(pos,dir,d,vec3(7.,1.85,-3.),vec3(10.,2.55,5.85));
 float red=shaft(pos,dir,d,vec3(9.,5.55,.35),vec3(6.81,1.01,1.33));
 float ground=smoothstep(8.,36.,d)*exp(-abs(pos.y+dir.y*d*.59)*.63);
 vec3 fog=vec3(.012,.034,.041)*ground+vec3(.078,.036,.009)*warm;
 return fog+vec3(.019,.01,.003)*bay+vec3(.059,.003,.001)*red;
}
void main(){
 vec3 p=eyePos(v);
 vec2 center=v-.5;
 float rad=dot(center,center);
 vec2 ca=px*center*rad*2.6;
 vec3 sceneColor=texture2D(rawFrame,v).rgb;
 vec3 crossColor=texture2D(rawFrame,v+ca).rgb;
 sceneColor.r=mix(sceneColor.r,crossColor.r,.65);
 sceneColor.b=texture2D(rawFrame,v-ca).b;
 float dof=clamp((abs(p.z+focus)-focus*.63)/max(.2,-p.z),0.,1.)*detail;
 if(detail>.9&&dof>.02){
   vec2 dir=vec2(.707,.707);
   vec3 sum=sceneColor;float total=1.;
   for(int i=1;i<=22;i++){
     dir=mat2(-.737,.676,-.676,-.737)*dir;
     vec2 q=v+dir*px*dof*min(8.,.009/px.y)*sqrt(float(i)/22.);
     float a=smoothstep(focus*1.27,focus*2.11,-eyePos(q).z);
     vec3 sampleRGB=texture2D(rawFrame,q).rgb;
     float wt=(1.+.79*max(sampleRGB.r,max(sampleRGB.g,sampleRGB.b)))*a;
     sum+=sampleRGB*wt;total+=wt;
   }
   sceneColor=sum/total;
 }else if(dof>.01){
   vec2 d=px*dof*1.8;
   vec3 b=texture2D(rawFrame,v+d).rgb+texture2D(rawFrame,v-d).rgb+texture2D(rawFrame,v+vec2(-d.x,d.y)).rgb+texture2D(rawFrame,v+vec2(d.x,-d.y)).rgb;
   sceneColor=mix(sceneColor,b*.25,.71*dof);
 }
 float oc=occlusion(p);
 sceneColor*=1.-oc;
 vec3 glow=texture2D(soft,v).rgb*.131+texture2D(large,v).rgb*.204+texture2D(wide,v).rgb*.246;
 vec3 color=sceneColor+glow*.82+atmosphere(p);
 color*=.96;
 float exposure=dot(color,vec3(.26,.62,.12));
 color=mix(vec3(exposure),color,.986);
 color=clamp(color,0.,10.);
 color*=mix(vec3(.76,1.025,1.085),vec3(1.077,1.011,.955),smoothstep(.02,.4,exposure));
 // Soft knee with deep toe. Keep the sign legible against the rain.
 color=(color*(1.52*color+.324))/(color*(1.48*color+.54)+.397);
 color+=vec3(.0015,.0031,.0037);
 color*=mix(1.02,.68,smoothstep(.11,.57,rad));
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 float noise=rand(floor(v/px)+mod(floor(t*22.),90.));
 gl_FragColor.rgb+=(noise-.5)*.018;
}`
export function cinema(renderer){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;scene.add(quad)
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const type=hdr?T.HalfFloatType:T.UnsignedByteType
 const image=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:hdr?2:0})
 const levels=[0,1,2,3].map(()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false}))
 const material=(fragmentShader,settings)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:Object.fromEntries(Object.entries(settings).map(([k,value])=>[k,{value}])),depthWrite:false,depthTest:false})
 const blur=material(blurCode,{picture:null,px:new T.Vector2(),cutoff:1})
 const grade=material(finishCode,{px:new T.Vector2(),inverseProjection:null,camToWorld:null,rawFrame:image.texture,depthFrame:image.depthTexture,soft:levels[0].texture,large:levels[2].texture,wide:levels[3].texture,t:0,focus:5,detail:0})
 const dim=new T.Vector2()
 return (game,view,time,zoom,orbit)=>{
   renderer.getDrawingBufferSize(dim)
   const w=dim.x,h=dim.y
   image.setSize(w,h)
   renderer.setRenderTarget(image);renderer.render(game,view)
   quad.material=blur
   let src=image
   for(let i=0;i<levels.length;i++){
    const dst=levels[i]
    const factor=3*(1<<i)
    dst.setSize(Math.max(1,Math.floor(w/factor)),Math.max(1,Math.floor(h/factor)))
    blur.uniforms.px.value.set(1.33/src.width,1.03/src.height)
    blur.uniforms.picture.value=src.texture;blur.uniforms.cutoff.value=i?0:1
    renderer.setRenderTarget(dst);renderer.render(scene,cam)
    src=dst
   }
   quad.material=grade
   grade.uniforms.px.value.set(1/w,1/h)
   grade.uniforms.inverseProjection.value=view.projectionMatrixInverse
   grade.uniforms.camToWorld.value=view.matrixWorld
   grade.uniforms.t.value=time;grade.uniforms.focus.value=orbit?1.28:10
   grade.uniforms.detail.value=orbit?1:zoom*.38
   renderer.setRenderTarget(null);renderer.render(scene,cam)
 }
}
