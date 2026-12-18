import {T,clamp} from './graphics.js'

// The lids are independent geometry fitted to the sockets. The iris,
// inner corner and glints share the coordinate system of the face atlas.
// Keep the angular limits small. The head takes over on a long turn.
export function gazeSurface(material,boss){
 const lips=new T.Vector2()
 const aim=new T.Vector2(),atlas=new T.Vector4(...(boss?[941,33,111,3.2]:[934,38,156,5.22]))
 const bake=material.onBeforeCompile
 material.onBeforeCompile=s=>{
   bake(s)
   s.uniforms.glance={value:aim}
   s.uniforms.eyes={value:atlas}
   s.uniforms.utterance={value:lips}
   s.fragmentShader='uniform vec2 glance,utterance; uniform vec4 eyes;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 photo=vec2(vMapUv.x,1.-vMapUv.y)*1254.;
     float handSide=sign(photo.x-eyes.x);
     vec2 d=photo-vec2(eyes.x+handSide*eyes.y,eyes.z);
     if(abs(d.x)<19.&&abs(d.y)<10.){
       float h=eyes.w*(1.-pow(min(1.,abs(d.x)/15.8),1.64));
       float ly=d.y+.082*handSide*d.x;
       float edge=1.-smoothstep(h*.58,h+.73,abs(ly));
       float mask=(1.-smoothstep(12.,17.,abs(d.x)))*edge*closeUp;
       vec2 rel=d-glance;
       rel.y+=.56;
       float radius=length(rel);
       float rad=atan(rel.y,rel.x);
       float fiber=sin(rad*33.+radius*.67)*sin(rad*64.-radius*.48);
       vec3 sclera=vec3(.224,.181,.17)*(.7+.24*max(0.,-nWorld.z));
       float iris=1.-smoothstep(6.15,6.97,radius);
       vec3 brown=vec3(.084,.043,.014)*(.89+.29*fiber);
       vec3 pigment=mix(brown,vec3(.016,.009,.008),smoothstep(4.4,6.17,radius));
       vec3 pupil=mix(vec3(.0037,.002,.0035),pigment,smoothstep(2.68,3.41,radius));
       vec3 eye=mix(sclera,pupil,iris);
       eye*=.28+.6*smoothstep(-h-.66,h*.79,ly);
       float glint1=length(rel-vec2(-1.34,-1.4));
       float glint2=length(rel-vec2(2.49,-.68));
       eye+=vec3(.57,.72,.79)*exp(-glint1*glint1*.89);
       eye+=vec3(.28,.118,.038)*exp(-glint2*glint2*1.46);
       eye+=vec3(.032,.048,.067)*exp(-abs(rel.y+1.6))*.53;
       outgoingLight=mix(outgoingLight,eye,.91*mask);
       outgoingLight+=vec3(.055,.039,.031)*exp(-abs(ly-h-.7)*2.3)*smoothstep(1.,3.,h)*closeUp;
     }
     // Follow the curved seam under Earl's moustache. The upper teeth
     // stay in place as the lower lip follows the moving jaw.
     vec2 lip=photo-vec2(943.,162.);
     if(abs(lip.x)<29.&&abs(lip.y)<19.&&utterance.x>0.){
       float jaw=clamp(utterance.x*1.32,0.,1.);
       float u=lip.x/(19.+4.*utterance.y);
       float curve=max(0.,1.-u*u);
       float v=lip.y-2.1*u*u;
       float span=jaw*curve;
       float lo=-2.6*span;
       float hi=9.4*span;
       float opening=smoothstep(lo-.74,lo+.72,v)*(1.-smoothstep(hi-.78,hi+.84,v));
       float rim=smoothstep(.0,.38,span);
       float teeth=(1.-smoothstep(1.2,2.13,v))*(1.-smoothstep(.53,.92,abs(u)));
       float seam=smoothstep(.04,.21,abs(fract(lip.x*.118+.015)-.5));
       vec3 shade=vec3(.009,.0017,.0021)+vec3(.046,.007,.005)*smoothstep(3.,10.,v);
       shade+=teeth*vec3(.27,.191,.125)*(.55+.45*seam)*smoothstep(-2.8,-.22,v);
       outgoingLight=mix(outgoingLight,shade,rim*opening);
       outgoingLight+=vec3(.082,.043,.026)*exp(-abs(v-hi-1.4)*1.9)*rim;
     }
     #include <opaque_fragment>
   `)
 }
 return {...eyeMotion(boss,aim),lips}
}

export function eyeMotion(boss,aim=new T.Vector2()){
 let blinkClock=0
 return {aim,update(dt,time,focus,lookDown,scanning,turn,portrait,jerk,dead){
   // Brief fixations interspersed with paired glances, then a blink.
   const t=(time+(boss?1.13:0))%5.84
   const glance=t<.86?-.42:t<1.71?1:t<2.06?.63:t<3.39?-.77:t<4.33?-.22:t<4.8?.81:-.11
   const lead=clamp(-turn*.59+Math.sin(scanning*2.33)*1.28,-2,2)
   const x=lead+glance*(1-focus)*1.52+Math.sin(portrait)*2.07
   const y=lookDown*3.19+Math.sin(2.21*time)*.33+jerk
   const follow=dt?1-Math.exp(-dt*34):1
   aim.x+=(clamp(x,-3.78,3.78)-aim.x)*follow
   aim.y+=(clamp(y,-1.69,3.46)-aim.y)*follow
   blinkClock=dt?Math.max(blinkClock-dt*8.2,jerk):0
   const blink=Math.max(0,1-Math.abs(t-1.69)*10.7,1-Math.abs(t-4.75)*12)
   return Math.min(1,Math.max(blinkClock,blink,dead*1.4))
 }}
}
