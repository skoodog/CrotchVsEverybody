import {PI,clamp} from './graphics.js'
export const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
// Earl keeps one animated skeleton. Front and back charts on the infected
// skin share the old suit's UVs, down to the name tape and fingers.
export function infectedSkin(earl,tex){
 const face=earl.head.getObjectByName('Face'),infection=face.morphTargetDictionary.Infection
 const phase={
   get value(){return face.morphTargetInfluences[infection]},
   set value(t){face.morphTargetInfluences[infection]=t}
 },seen=new Set()
 earl.root.traverse(obj=>{
   const m=obj.material
   if(!m||m.map!==tex.mechanic||seen.has(m))return
   seen.add(m)
   const paint=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'-undead'
   m.onBeforeCompile=shader=>{
     paint(shader)
     shader.uniforms.decay=phase
     shader.uniforms.rotMap={value:tex.undead}
     shader.fragmentShader='uniform float decay; uniform sampler2D rotMap;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
       #include <map_fragment>
       if(decay>0.){
         vec3 sick=texture2D(rotMap,vMapUv).rgb;
         float spread=(1.-vMapUv.y)*.28+.16*clamp(sick.r*2.,0.,1.);
         float t=smoothstep(spread,spread+.49,decay);
         diffuseColor.rgb=mix(diffuseColor.rgb,sick*vec3(.8,.98,.93),t);
       }`)
      .replace('float mask=(1.-smoothstep(12.,17.,abs(d.x)))*edge*closeUp;',
        'float mask=(1.-smoothstep(12.,17.,abs(d.x)))*edge*closeUp*(1.-decay);')
      .replace('float hi=9.4*span;', 'float hi=(9.4+6.45*decay)*span;')
      .replace('float lo=-2.6*span;', 'float lo=-(2.6+2.2*decay)*span;')
      .replace('shade+=teeth*vec3', `shade+=decay*vec3(.27,.18,.1)*rim*seam*(1.-smoothstep(.6,3.1,hi-v))*(1.-smoothstep(.62,.85,abs(u)));
       shade+=teeth*vec3`)
      .replace('#include <opaque_fragment>',`
        if(decay>0.){
          vec2 eyesAt=vec2(abs(vMapUv.x*1254.-941.)-35.,(1.-vMapUv.y)*1254.-107.);
          float pupil=exp(-dot(eyesAt*vec2(.103,.205),eyesAt*vec2(.103,.205)));
          outgoingLight+=pupil*decay*vec3(.62,.8,.69);
        }
        #include <opaque_fragment>`)
   }
 })
 return phase
}

export function viralMotion(n,body,upper,head,limbs,clock){
 const rising=n.stage==='rise',down=n.stage==='down'
 const crouch=n.stage==='windup'?ease(n.age/.35):n.stage==='pounce'?1-ease(n.age/.096):0
 const leap=n.stage==='pounce'?Math.sin(PI*clamp(n.age/n.span,0,1)):0
 const crash=n.stage==='drop'?ease(n.age/.58):0
 const sniff=n.stage==='sniff'?Math.sin(PI*clamp(n.age/n.sniff,0,1)):0
 const landing=n.stage==='land'?1-ease(n.age/.52):0
 const risingTime=n.age/2.5
 const up=rising?ease((risingTime-.12)/.82):down?1-ease(n.age/.36):1
 const prone=1-up
 const jolt=rising?Math.sin(PI*risingTime)*Math.sin(37*clock)*.12:0
 const coil=Math.sin(PI*up)
 const sway=.09*Math.sin(8.4*clock)+.036*Math.sin(clock*37)
 const hunch=.29+.38*crouch+.26*landing+.58*leap
 const bend=(obj,x,y,z,t)=>{
   const r=obj.rotation;r.x+=(x-r.x)*t;r.y+=(y-r.y)*t;r.z+=(z-r.z)*t
 }
 body.position.y+=.19*prone-.29*coil-.23*crouch-.195*landing
 body.rotation.x+=prone*1.55-crash*2.96
 body.rotation.z+=prone*.095+crash*1.49
 upper.rotation.x-=hunch*up+.49*coil
 upper.rotation.z+=sway*up-.11*prone+jolt
 upper.rotation.y+=.13*Math.sin(7.3*clock)*up+.15*coil
 head.rotation.x+=hunch*.83*up+.18*prone+.26*sniff+jolt+.069*Math.sin(clock*19)*up
 head.rotation.y+=sniff*.66*Math.sin(6.6*clock)+.26*prone
 head.rotation.z+=.145*up-.45*prone+.12*sway
 for(const l of limbs){
   const {s,shoulder,forearm,hand,thigh,calf,foot}=l
   const leading=s===1,reach=up*(1-crouch)
   shoulder.rotation.x+=reach*((leading?.86:.51)+1.45*leap+.15*sniff)-.71*crouch
   shoulder.rotation.z+=s*(.27+.28*crouch+.41*crash+.083*Math.sin(clock*13+s))
   forearm.rotation.x+=.31*sniff-.21*leap
   hand.rotation.x-=.58*up
   hand.rotation.z-=s*.37*up
   bend(shoulder,leading?-.24:-.15,.12*s,s*(leading?1.09:.67),prone)
   bend(forearm,leading?.19:.1,0,-s*.24,prone)
   bend(thigh,leading?.084:.165,0,s*.16,prone)
   bend(calf,leading?-.086:-.316,0,0,prone)
   bend(foot,.1,-s*.23,s*.15,prone)
   thigh.rotation.x+=coil*(leading?1.67:.81)+crouch*.72+landing*.61+leap*(leading?.83:-.68)
   calf.rotation.x-=coil*(leading?1.82:1.09)+crouch*1.34+landing*1.13+leap*.52
   foot.rotation.x+=crouch*.62+landing*.52
 }
}
