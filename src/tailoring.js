import {T,V,clamp} from './graphics.js'

// The two halves of each garment share one surface. Rotate each ring around
// the elbow or knee with a smooth tangent, preserving its circumference.
export function bindCloth(surface,joint,width){
 const geo=surface.geometry,pt=geo.attributes.position,norm=geo.attributes.normal
 const fixed=pt.array.slice(),basis=norm.array.slice()
 const pivot=joint.position,identity=new T.Quaternion(),q=new T.Quaternion(),tmp=V()
 const sections=new Map()
 for(let i=0;i<pt.count;i++){
   const h=pt.getY(i)-pivot.y
   if(h>=width)continue
   if(!sections.has(h))sections.set(h,[])
   sections.get(h).push(i)
 }
 const rows=[...sections].map(([h,indices])=>{
   const k=clamp(.5-.5*h/width,0,1)
   return {h,indices,weight:k*k*(3-2*k)}
 })
 pt.setUsage(T.DynamicDrawUsage);norm.setUsage(T.DynamicDrawUsage)
 surface.frustumCulled=false
 const center=V(),dir=V(),last=new T.Quaternion()
 return ()=>{
   if(Math.abs(last.dot(joint.quaternion))>.999999)return
   last.copy(joint.quaternion)
   dir.set(0,1,0).applyQuaternion(last)
   for(const {h,weight,indices} of rows){
     q.slerpQuaternions(identity,last,weight)
     // A parabolic transition through the bend softens the inner crease.
     const u=h< -width?h:-.25*(width-h)**2/width
     center.copy(pivot).addScaledVector(dir,u)
     center.y+=h-u
     for(const i of indices){
       tmp.set(fixed[i*3],0,fixed[i*3+2]).applyQuaternion(q).add(center)
       pt.setXYZ(i,tmp.x,tmp.y,tmp.z)
       tmp.fromArray(basis,3*i).applyQuaternion(q)
       norm.setXYZ(i,tmp.x,tmp.y,tmp.z)
     }
   }
   pt.needsUpdate=true;norm.needsUpdate=true
 }
}

// Illuminate the uneven fibers against the moon and shop lights. Droplets
// live on the UVs so they follow the moving sleeves, including at the elbow.
export function raincoat(texture,boss){
 const cloth=new T.MeshPhongMaterial({color:boss?0xe5e3db:0xf7e9dc,map:texture,shininess:boss?21:54,specular:boss?0x25201f:0x40382e,bumpMap:texture,bumpScale:boss?.0032:.0061})
 const wetness={value:boss?.22:1},clock={value:0}
 cloth.userData.clock=clock
 cloth.userData.wetness=wetness
 cloth.onBeforeCompile=shader=>{
   shader.uniforms.saturationRain=wetness
   shader.uniforms.rainTime=clock
   shader.fragmentShader='uniform float saturationRain,rainTime;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 nWorld=normalize(normal*mat3(viewMatrix));
     vec3 toEye=normalize(vViewPosition);
     float graze=1.-clamp(dot(toEye,normal),0.,1.);
     float rim=pow(graze,2.45);
     float upward=smoothstep(-.42,.92,nWorld.y);
     vec3 key=normalize(vec3(-.7,.6,-.49));
     vec3 red=normalize(vec3(.75,.29,-.61));
     float cool=max(0.,dot(key,nWorld));
     float hot=max(0.,dot(red,nWorld));
     vec2 field=vMapUv*vec2(177.,209.);
     vec2 cell=floor(field);
     vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
     seed+=dot(seed,seed.yxz+33.33);
     seed=fract((seed.xxy+seed.yzz)*seed.zyx);
     vec2 bead=(fract(field)-.5)+(seed.xy-.5)*.58;
     bead.y*=.76;
     float dist=length(bead);
     float drop=(1.-smoothstep(.04,.19,dist))*smoothstep(.54,.9,seed.z);
     float shine=(1.-smoothstep(.008,.084,length(bead-vec2(.043,.059))))*smoothstep(.5,.96,seed.z);
     float micro=fract(dot(fract(vMapUv*484.),vec2(2.5,12.17)));
     float wet=saturationRain*(.64+.36*upward);
     vec2 dripUV=vMapUv*vec2(263.,39.);
     float column=floor(dripUV.x);
     float flow=fract(sin(mod(column*35.17,6.283))*216.83);
     float slide=rainTime*(.34+.4*flow)+31.*flow;
     dripUV.y+=floor(slide)+smoothstep(.47,.95,fract(slide));
     vec2 trail=fract(dripUV)-.5;
     trail.x+=sin(23.*flow+.63*dripUV.y)*.21;
     float rivulet=(1.-smoothstep(.019,.084,abs(trail.x)))*smoothstep(-.4,-.31,trail.y)*(1.-smoothstep(-.29,.32,trail.y))*smoothstep(.82,.96,flow);
     vec3 reflectDir=reflect(-normalize(toEye*mat3(viewMatrix)),nWorld);
     float strip=pow(max(0.,1.-abs(reflectDir.y-.38)),32.)*smoothstep(-.1,.72,-reflectDir.z);
     float neon=pow(max(0.,dot(reflectDir,normalize(vec3(.58,.28,-.75)))),7.);
     float rough=1.-smoothstep(.75,2.9,length(fwidth(field)));
     vec3 edge=vec3(.22,.46,.61)*cool+vec3(1.21,.139,.028)*hot;
     float glint=pow(max(dot(reflectDir,key),0.),49.)+pow(max(dot(reflectDir,red),0.),31.);
     float spread=.23+graze*.9+glint*.63;
     vec3 sheen=vec3(.56,.78,.96)*pow(max(0.,dot(reflect(-normalize(toEye*mat3(viewMatrix)),nWorld),key)),19.);
     sheen+=vec3(.99,.184,.046)*pow(max(0.,dot(reflect(-normalize(toEye*mat3(viewMatrix)),nWorld),red)),13.);
     outgoingLight=outgoingLight*(1.-.18*wet*rough*drop)+edge*(.28+wet)*rim;
     outgoingLight+=wet*sheen*(.055+.53*graze)*(.71+micro*.57);
     outgoingLight+=wet*spread*(vec3(.69,.53,.32)*strip*.54+vec3(.46,.055,.019)*neon*.47);
     outgoingLight+=rough*wet*spread*(vec3(.8,.84,.89)+edge)*(.19*rivulet+.085*drop+.68*shine);
     outgoingLight+=wet*rough*(.161*drop+.54*shine)*(.07+rim+.51*upward)*(vec3(.48,.57,.63)+edge);
     outgoingLight*=1.+.143*rough*(micro-.5);
     outgoingLight*=1.-.14*smoothstep(.52,1.63,outgoingLight.r);
     #include <opaque_fragment>
   `)
 }
 return cloth
}

// Sample the face surface itself for two curved eyelids. Each upper lid
// rolls down from the brow then recedes under it on the return stroke.
export function eyelids(head,face,skin,boss){
 const lids=[],ray=new T.Raycaster(),probe=V()
 const geo=face.geometry
 geo.computeBoundingSphere()
 const local=new T.Mesh(geo,skin)
 for(const side of [-1,1]){
   const surface=new T.PlaneGeometry(1,1,10,5),pts=surface.attributes.position
   const heights=[],lower=[],baseUV=surface.attributes.uv
   const base=boss?.138:.132
   for(let j=0;j<=5;j++)for(let i=0;i<=10;i++){
     const k=j*11+i,u=i/5-1,t=j/5,x=(boss?.036:.039)*side+u*.019
     const line=base+side*u*.0018
     const y=line+.0075*(1-u*u)*(1-1.8*t)
     ray.set(probe.set(x,y,-.25),V(0,0,1))
     const surfaceHit=ray.intersectObject(local,false)[0]
     pts.setXYZ(k,x,y,(surfaceHit?.point.z??-.093)-.0013)
     baseUV.setXY(k,((boss?947:934)+x*925)/1254,1-((boss?107:145)-t*4)/1254)
     heights.push(line+.0075*(1-u*u));lower.push(y)
   }
   const lid=new T.Mesh(surface,skin)
   lid.material.side=T.DoubleSide;head.add(lid)
   lids.push({lid,pts,heights,lower})
 }
 return amount=>{
   for(const {lid,pts,heights,lower} of lids){
     lid.visible=amount>.025
     if(!lid.visible)continue
     for(let k=0;k<pts.count;k++)pts.setY(k,heights[k]+(lower[k]-heights[k])*amount)
     pts.needsUpdate=true
     lid.geometry.computeVertexNormals()
   }
 }
}
