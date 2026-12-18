import {T,V,PI,clamp,group,shade,oval} from './graphics.js'
import {handRig} from './hands.js'
import {raincoat} from './tailoring.js'
import {drape} from './fabric.js'
import {eyeMotion} from './gaze.js'

// The GLB is a static T-pose. Its surfaces are packed once by tools/fit.cjs.
// Fit its measured landmarks to the same joints used for footsteps, aiming,
// reloading, camera focus, wrench contacts and window traversal.
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
const bell=(x,w)=>Math.exp(-((x/w)**2))
function geometry(encoded){
 const input=atob(encoded)
 const bytes=new Uint8Array(input.length)
 for(let i=0;i<input.length;i++)bytes[i]=input.charCodeAt(i)
 const view=new DataView(bytes.buffer)
 if(view.getUint32(0,false)!==0x43434731)throw Error('Invalid Crotchcrickets model')
 const count=view.getUint32(4,true),indices=view.getUint32(8,true)
 const geo=new T.BufferGeometry(),P=new Float32Array(count*3),N=new Float32Array(P.length)
 const texcoord=new Float32Array(count*2),skin=new Uint8Array(count*4),weight=new Float32Array(count*4)
 const follow=new Float32Array(P.length),fold=new Float32Array(P.length)
 const baseNormal=V(),value=new Uint8Array(count)
 for(let i=0;i<count;i++){
   const off=16+i*16,j=i*3,k=i*4
   const x=view.getInt16(off,true)/16000,y=view.getInt16(off+2,true)/16000,z=view.getInt16(off+4,true)/16000
   const a=Math.abs(x),s=x<0?-1:1
   value[i]=view.getUint8(off+9)
   const nx=view.getInt8(off+6),ny=view.getInt8(off+7),nz=view.getInt8(off+8)
   baseNormal.set(nx,ny,nz).normalize().toArray(N,j)
   texcoord[2*i]=view.getUint16(off+10,true)/65535
   texcoord[2*i+1]=view.getUint16(off+12,true)/65535
   // Bone order 0 pelvis, 1 spine, 2 head, 3..7 left, 8..12 right.
   const arm=s<0?3:8,hip=arm+2
   let X=x,Y=y,Z=z-.039
   if(y<.973){
      const thigh=(1-smooth(.789,.963,y))*smooth(.002,.075+(y-.8)*.042,a+Math.max(0,.785-y))
      const knee=1-smooth(.355,.571,y),boot=1-smooth(.073,.172,y)
      skin[k]=0;skin[k+1]=hip;skin[k+2]=hip+1;skin[k+3]=hip+2
      weight[k]=1-thigh;weight[k+1]=thigh*(1-knee);weight[k+2]=thigh*knee*(1-boot);weight[k+3]=thigh*boot
      // The scan's feet are spread further apart than its hip sockets.
      X-=s*(.011+.025*(1-smooth(.13,.79,y)))*thigh
      Z+=.015*boot
      Y-=.002*(1-smooth(.03,.168,y))
   }else{
      const collar=smooth(1.498,1.596,y)
      const chin=smooth(1.53,1.577,y)*smooth(.032,.091,-z)
      const neck=Math.max(collar,chin)
      const upper=smooth(.971,1.251,y)
      const armpit=smooth(1.282,1.405,y)
      const sleeve=smooth(.191-armpit*.077,.255+armpit*.058,a)*smooth(1.226,1.313,y)*(1-smooth(1.505,1.53,y))
      const elbow=smooth(.385,.605,a)
      skin[k]=0;skin[k+1]=1;skin[k+2]=sleeve>0?arm:2;skin[k+3]=arm+1
      weight[k]=(1-upper)*(1-sleeve)
      weight[k+2]=sleeve>0?sleeve*(1-elbow):neck
      weight[k+3]=sleeve*elbow;weight[k+1]=1-weight[k]-weight[k+2]-weight[k+3]
      if(a>.188){
        const t=smooth(.188,.335,a)
        X+=s*t*(.009+.045*Math.max(0,(a-.497)/.272))
        Z-=t*(.048-.047*clamp((a-.26)/.51,0,1))
        const height=1.409+.01*smooth(.524,.722,a)
        const r=drape(-a+.214,y-height,Z,true)*t*.37
        Y+=(y-height)*r-(height-1.409)*t
        Z+=Z*r
      }
      if(a<.27&&y<1.477){
        const h=y-.91,w=1-smooth(.176,.258,a)
        const extra=drape(h,x*4.4,Z*6,false)*.29*w
        X+=x*extra;Z+=Z*extra
        const waist=w*smooth(.973,1.028,y)*(1-smooth(1.046,1.364,y))
        const wave=Math.sin(y*77+14*x+1.87*Math.sin(18*x))
        follow[j]=Z*.25*waist;follow[j+1]=-.049*x*waist;follow[j+2]=-X*.25*waist
        fold[j]=.084*x*wave*waist;fold[j+1]=(.026+.004*wave)*waist
        fold[j+2]=(.048+.014*wave)*waist
      }
   }
   P[j]=X;P[j+1]=Y;P[j+2]=Z
 }
 const attr=(name,data,n=3)=>geo.setAttribute(name,new T.BufferAttribute(data,n))
 attr('position',P);attr('normal',N);attr('uv',texcoord,2)
 attr('skinIndex',skin,4);attr('skinWeight',weight,4)
 geo.setIndex(new T.BufferAttribute(new Uint32Array(bytes.buffer,16+count*16,indices),1))
 // Add the folds' surface variation without throwing away Blender's
 // smooth face normals or introducing seams along the texture islands.
 const source=N.slice()
 geo.computeVertexNormals()
 for(let i=0;i<count;i++){
    const j=i*3,h=P[j+1]
    const k=.62*smooth(.923,1.031,h)*(1-smooth(1.47,1.548,h))
    baseNormal.fromArray(N,j).multiplyScalar(k)
    baseNormal.x+=source[j]*(1-k);baseNormal.y+=source[j+1]*(1-k);baseNormal.z+=source[j+2]*(1-k)
    baseNormal.normalize().toArray(N,j)
 }
 geo.morphAttributes.position=[follow,fold].map(a=>new T.BufferAttribute(a,3))
 geo.morphTargetsRelative=true
 geo.userData.value=value
 geo.userData.source='T_Pose.glb'
 return geo
}

export function fittedHero(scene,root,body,upper,texture,maps){
 const shadow=shade(scene,0,0,1.45,1.04,.92,.045)
 const head=group(upper,0,.624,-.042),size=1.075
 const limbs=[],bend=[],bones=[body,upper,head],bind=[]
 function inverse(x,y,z,angle=0){
   const m=new T.Matrix4().makeRotationZ(angle)
   bind.push(m.setPosition(x,y,z).invert())
 }
 inverse(0,0,0);inverse(0,.91,0);inverse(0,1.534,-.042)
 for(const s of [-1,1]){
   const shoulder=group(upper,.21*size*s,.499,-.005)
   const forearm=group(shoulder,0,-.299,0)
   const hand=group(forearm,0,-.33,0)
   oval(forearm,0x945b42,0,-.305,0,.032,.051,.035)
   const fingers=handRig(hand,texture,false,s)
   const thigh=group(body,.098*s,.902,0)
   const calf=group(thigh,0,-.435,0),foot=group(calf,0,-.384,0)
   limbs.push({s,shoulder,forearm,hand,thigh,calf,foot,fingers})
   bones.push(shoulder,forearm,thigh,calf,foot)
   inverse(s*.215,1.409,-.005,s*PI/2)
   inverse(s*.514,1.409,-.005,s*PI/2)
   inverse(s*.098,.902,0);inverse(s*.098,.467,0);inverse(s*.098,.083,0)
 }
 const gaze=eyeMotion(false)
 const expression=new T.Vector4()
 const fabric=surface(maps,gaze,expression)
 const fine=geometry(ASSETS.model),garment=new T.SkinnedMesh(fine,fabric)
 let light=null
 garment.name='Crotchcrickets • T_Pose'
 garment.boundingSphere=new T.Sphere(V(0,.94,0),1.71)
 garment.castShadow=garment.receiveShadow=true
 garment.bind(new T.Skeleton(bones,bind),new T.Matrix4())
 root.add(garment)
 const fibers=groom(head,fine)
 delete fine.userData.value
 garment.userData.detail=lean=>{
   if(lean&&!light){
     light=geometry(ASSETS.lightModel)
     delete light.userData.value
   }
   garment.geometry=lean?light:fine
   fibers.visible=!lean
 }
 const prints=limbs.map(()=>shade(scene,0,0,.38,.54,.77,.028))
 const boot=V()
 bend.push(()=>{
   for(const [i,l] of limbs.entries()){
     const foot=prints[i]
     const tilt=clamp((l.foot.getWorldDirection(boot).y-.32)*2.23,0,1)
     l.foot.localToWorld(boot.set(0,-.08+.029*tilt,-.052-.169*tilt))
     foot.position.x=boot.x;foot.position.z=boot.z;foot.position.y=root.position.y+.028
     foot.rotation.order='YXZ';foot.rotation.y=root.rotation.y-.082*l.s
     foot.material.opacity=.87*clamp(1-(boot.y-root.position.y-.032)*6,0,1)
   }
   fibers.visible=garment.geometry===fine
 })
 let tail=0
 const settle=(dt,torsion,compression)=>{
   tail=dt?tail+(torsion-tail)*(1-Math.exp(-dt*11)):0
   garment.morphTargetInfluences[0]=clamp(tail,-.86,.86)
   garment.morphTargetInfluences[1]=clamp(compression,0,1)
 }
 const blink=w=>expression.x=w
 const emote=(squint,breath,flinch)=>{expression.y=squint;expression.z=breath;expression.w=flinch}
 return {fabric,shadow,size,garment,settle,head,blink,emote,gaze,limbs,bend}
}

function surface(maps,gaze,face){
 const m=raincoat(maps.hero,false)
 const shade=m.onBeforeCompile
 m.color.setRGB(.802,.727,.69)
 m.bumpScale=.0014;m.specular.setRGB(.067,.062,.055)
 m.onBeforeCompile=shader=>{
   shade(shader)
   shader.uniforms.heroSurface={value:maps['hero-material']}
   shader.uniforms.focusEyes={value:gaze.aim}
   shader.uniforms.expression={value:face}
   const shared='varying vec3 restPoint; uniform vec4 expression;\n'
   shader.vertexShader=shared+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     restPoint=position;
     if(position.y>1.553 && position.z<-.059){
       vec2 q=vec2(abs(position.x),position.y);
       float brow=exp(-length((q-vec2(.029,1.694))/vec2(.031,.012)));
       float jaw=exp(-abs(q.y-1.574)*29.);
       transformed.y-=.007*brow*expression.y+.005*jaw*expression.z;
       transformed.x-=sign(position.x)*.003*brow*expression.y;
       transformed.z-=.003*brow*expression.y;
     }
   `)
   shader.fragmentShader=shared+'uniform sampler2D heroSurface; uniform vec2 focusEyes;\n'+shader.fragmentShader
    .replace('#include <specularmap_fragment>',`
      #include <specularmap_fragment>
      float coatZone=smoothstep(.915,.956,restPoint.y)*(1.-smoothstep(1.50,1.556,restPoint.y));
      vec2 pbr=texture2D(heroSurface,vMapUv).gb;
      specularStrength*=mix(.12,1.,coatZone)*(.27+1.45*(1.-pbr.x)+.37*pbr.y);
    `)
    .replace('vec2(177.,209.)','vec2(345.,381.)')
    .replace('float wet=saturationRain*','float wet=saturationRain*coatZone*.81*')
    .replace('edge*(.28+wet)*rim','edge*(.074+.206*coatZone+wet)*rim')
    .replace('#include <opaque_fragment>',`
      vec3 p=restPoint;
      float lampFalloff=1.-smoothstep(1.7,5.1,length(vViewPosition));
      float faceZone=smoothstep(1.534,1.593,p.y);
      vec3 pigment=diffuseColor.rgb;
      outgoingLight+=pigment*vec3(.162,.134,.123)*faceZone;
      outgoingLight+=vec3(.018,.003,.001)*coatZone*max(0.,.87-nWorld.y);
      float wrapped=smoothstep(.08,.39,pigment.r)*faceZone;
      outgoingLight+=wrapped*vec3(.169,.043,.018)*max(0.,dot(nWorld,normalize(vec3(.78,.24,-.25))))*pow(graze,.85);
      outgoingLight+=wrapped*vec3(.04,.093,.127)*max(0.,dot(nWorld,normalize(vec3(-.81,.37,-.36))))*pow(graze,.9);
      outgoingLight+=faceZone*rim*edge*.185;
      // Retain the GLB denim and footwear under the cold parking lot key.
      outgoingLight*=mix(mix(.58,.82,smoothstep(.07,.162,p.y)),1.,smoothstep(.858,.94,p.y));
      outgoingLight+=pigment*vec3(.026,.058,.071)*(1.-smoothstep(.08,.956,p.y));
      if(p.y>1.547&&p.z<-.058){
        vec2 d=vec2(abs(p.x)-.0336,p.y-1.677)*1000.;
        float noise=fract(dot(seed,vec3(17.13,47.62,7.35)));
        outgoingLight*=1.+(noise-.5)*.18*lampFalloff;
        vec3 shineSeed=fract(floor(p*812.)*vec3(.2113,.1469,.1381));
        shineSeed+=dot(shineSeed,shineSeed.yzx+19.55);
        float speck=fract((shineSeed.x+shineSeed.z)*shineSeed.y);
        outgoingLight+=smoothstep(.972,1.,speck)*(.026+.28*rim+.09*glint)*wrapped*lampFalloff;
        float sweat=pow(max(0.,dot(reflectDir,key)),28.);
        outgoingLight+=vec3(.061,.048,.034)*sweat*smoothstep(.22,.66,pigment.r);
        if(abs(d.x)<19.&&abs(d.y)<10.){
           float lid=1.-pow(min(1.,abs(d.x)/15.25),1.8);
           float y=d.y-.069*d.x;
           float blink=clamp(expression.x,0.,1.);
           float top=(3.89-2.13*expression.y)*lid+.11;
           float bottom=-3.51*lid;
           float shape=smoothstep(bottom-1.,bottom+.43,y)*(1.-smoothstep(top-.51,top+1.3,y));
           float cover=1.-smoothstep(mix(top+2.,bottom-.6,blink)-.87,mix(top+2.,bottom-.6,blink)+.76,y);
           vec2 rel=vec2(sign(p.x)*d.x,y)-vec2(-focusEyes.x,-focusEyes.y+.43);
           float r=length(rel);
           float streak=sin(atan(rel.y,rel.x)*56.+r*.46);
           vec3 brown=mix(vec3(.003,.002,.003),vec3(.072,.03,.011)*(.94+.19*streak),smoothstep(2.28,3.17,r));
           brown*=1.-.76*smoothstep(4.6,5.83,r);
           vec3 eye=mix(brown,vec3(.119,.116,.112),smoothstep(5.7,6.52,r));
           eye*=.74-.31*smoothstep(-1.6,3.,y);
           eye+=vec3(.49,.59,.72)*exp(-pow(length(rel-vec2(-1.65,1.37)),2.)*1.13);
           eye+=vec3(.41,.218,.11)*exp(-pow(length(rel-vec2(2.,.65)),2.)*2.13);
           vec3 skin=vec3(.145,.052,.034)*(.71+.32*max(0.,nWorld.y));
           outgoingLight=mix(outgoingLight,mix(skin,eye,cover),shape*lampFalloff);
           outgoingLight*=1.-.57*blink*exp(-abs(y-bottom))*lid;
        }
      }
      #include <opaque_fragment>
    `)
 }
 return m
}

// Tapered strands grow directly from the dark part of the supplied scalp.
// Keep the existing sculpt underneath for the hair mass and silhouette.
function groom(head,geo){
 const {position:P,normal:N}=geo.attributes,{value}=geo.userData
 const n=V(),root=V(),end=V(),side=V(),along=V(),points=[],colors=[]
 let seed=99
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<P.count;i++){
   root.fromBufferAttribute(P,i)
   const {x,y,z}=root
   if(y<1.586||value[i]>105)continue
   const front=clamp((-z+.016)*7,0,1)
   if(y<1.602+.112*front||y<1.724&&z<-.087||y<1.703&&z<-.055)continue
   n.fromBufferAttribute(N,i)
   if(n.y<-.47)continue
   root.add(V(0,-1.534,.042))
   const density=clamp(1.2-value[i]*.009,.23,1)
   const count=Math.ceil(density*(z<.068?3.25:5.47))
   for(let j=0;j<count;j++){
     along.set(.22+random()*.62,-.81+random()*.37,.74+random()*.49)
     along.addScaledVector(n,-n.dot(along)).normalize()
     side.crossVectors(n,along).normalize().applyAxisAngle(n,random()*PI)
     const length=(.003+.005*random())*clamp(1+(y-1.748)*6,.42,1)
     const base=root.clone().addScaledVector(n,-.00047).addScaledVector(side,(random()-.5)*.0038)
     end.copy(base).addScaledVector(n,length*(.37+.34*random())).addScaledVector(along,length)
     const w=.00033+.00051*random(),c=.016+.075*random()**3
     for(const sign of [-1,1])points.push(base.x+side.x*sign*w,base.y+side.y*sign*w,base.z+side.z*sign*w)
     points.push(end.x,end.y,end.z)
     colors.push(.006,.004,.004,.009,.005,.005,c,c*.7,c*.55)
   }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals()
 const hair=new T.Mesh(geometry,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x2d2522,shininess:18}))
 hair.name='Hairline'
 head.add(hair)
 return hair
}
