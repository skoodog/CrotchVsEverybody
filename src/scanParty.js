import {T,PI,V,lit,mesh,distance} from './graphics.js'
import {at,routes} from './watchParty.js'

// Draw the same range and facing used by witness checks. Shorten every ray
// independently, so a door casts a narrow wedge of sight into the next room.
export function scanParty(scene,people,world,plan){
 const rays=63
 const tall=world.boxes.filter(o=>o.h>=1.22)
 const meshes=people.map(a=>{
   const fan=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array((rays+2)*3),3),faces=[]
   for(let i=0;i<rays;i++)faces.push(0,i+1,i+2)
   fan.setAttribute('position',pos);fan.setIndex(faces)
   const color=a.target?0xffc642:a.staff?0xb685ff:a.cop?0xff273b:0xff8752
   const cone=mesh(fan,lit(color,{side:T.DoubleSide,transparent:true,depthWrite:false,opacity:a.target?.073:.049}))
   const vertices=new T.BufferAttribute(new Float32Array(360*3),3),trail=new T.BufferGeometry()
   trail.setAttribute('position',vertices)
   const dots=new T.LineSegments(trail,new T.LineBasicMaterial({color:a.target?0xffe39a:a.cop?0xff6250:0x77ffe6,transparent:true,opacity:.91,depthWrite:false}))
   const border=new T.LineLoop(fan.clone().setIndex(null).setAttribute('position',pos),new T.LineBasicMaterial({color,transparent:true,depthWrite:false,opacity:.38}))
   dots.frustumCulled=cone.frustumCulled=border.frustumCulled=false
   scene.add(cone,border,dots)
   return {cone,border,dots,pos,vertices}
 })
 function span(a,dx,dz,len){
   for(const o of tall){
     const x=o.x-a.pos.x,z=o.z-a.pos.z,w=o.w/2,d=o.d/2
     const l=(x-w)/dx,r=(x+w)/dx,t=(z-d)/dz,b=(z+d)/dz
     const near=Math.max(0,Math.min(l,r),Math.min(t,b)),far=Math.min(len,Math.max(l,r),Math.max(t,b))
     if(far>=near)len=near
   }
   return len
 }
 return s=>{
   for(const a of people){
     const {cone,border,dots,vertices,pos}=meshes[a.i]
     const visible=s.scan&&a.active&&!a.dead&&!s.scene
     cone.visible=border.visible=dots.visible=visible
     if(!visible)continue
     dots.renderOrder=4;cone.renderOrder=1;border.renderOrder=2
     const range=a.cop?14:s.cheer?1.96:9.8,arc=Math.acos(.28)
     pos.setXYZ(0,a.pos.x,.061,a.pos.z)
     a.sight=[]
     for(let i=0;i<=rays;i++){
       const angle=a.yaw+arc*(2*i/rays-1)
       const dx=Math.sin(angle)||1e-8,dz=Math.cos(angle)||1e-8,len=span(a,dx,dz,range)
       const x=a.pos.x+dx*len,z=a.pos.z+dz*len
       pos.setXYZ(i+1,x,.061,z)
       a.sight.push([x,z])
     }
     pos.needsUpdate=true
     let path=a.path
     if(!a.cop&&!a.fear&&!path.length&&(!a.forecast||a.forecast.stop!==a.stop||distance(a.forecast.origin,a.pos)>.08)){
       const points=routes[a.i]
       a.forecast={stop:a.stop,origin:a.pos.clone(),path:plan.route(a.pos,at(points[(a.stop+1)%points.length]))}
     }
     if(!path.length&&!a.cop&&!a.fear)path=a.forecast.path
     if(a.fear||s.cheer&&!a.target&&!a.staff&&!a.cop)path=[]
     a.preview=path
     let prev=a.pos,k=0
     for(const next of path){
       const dx=next.x-prev.x,dz=next.z-prev.z,len=Math.hypot(dx,dz)
       for(let u=(s.time*.84)%.46;u<len&&k<vertices.count-2;u+=.46){
         for(let v of [u,Math.min(u+.275,len)])vertices.setXYZ(k++,prev.x+dx*v/len,.075,prev.z+dz*v/len)
       }
       prev=next
     }
     dots.geometry.setDrawRange(0,k);vertices.needsUpdate=true
   }
 }
}
