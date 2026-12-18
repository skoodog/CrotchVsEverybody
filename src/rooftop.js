import {V,group,mat,lit,paint,box,cyl,flat,halo,segment,batch,clamp} from './graphics.js'

export const roofY=4.56,west=-21.18,baseZ=14.65
export const foot=V(west,0,baseZ+.66),bait=V(west,roofY,-10.57)
export const floorY=z=>roofY*clamp(1-z/baseZ,0,1)
export const lane=x=>x> -23.67&&x< -18.85
export const low=(x,z)=>!(x< -18.21&&z<baseZ&&z> -12.4)
export const edge=(x,z)=>x< -24.04||x>18.18||z<(x< -18.15?-12.12:-14.19)||z>(x< -18.15?baseZ:.25)
export function high(x,z){
 if(z>0)return lane(x)&&z<baseZ+.56
 if(x< -23.72||x>17.75||z<(x< -17.9?-11.82:-13.74))return false
 if(z>-.18&&x>=-18.85||z> -1.9&&x>3.17&&x<15.03)return false
 for(const fan of [-17,-6,12]){
   if(Math.abs(fan-x)<1.63&&Math.abs(z+6.6)<1.57)return false
   if(Math.abs(fan+.54-x)<.55&&Math.abs(z+3)<.55)return false
 }
 return true
}
// Positions at the two levels overlap in plan view. Change decks only at
// the foot of the incline. Leaving an unguarded edge is reserved for Earl.
export function climb(who,dx,dz,ground){
 const test=(x,z)=>{
   if(who.y>0){
     if(z>=baseZ&&lane(x)&&who.z>baseZ-1)return ground(x,z)?0:-1
     return high(x,z)?floorY(z):-1
   }
   if(who.z>=baseZ&&z<baseZ&&lane(x))return floorY(z)
   return low(x,z)&&ground(x,z)?0:-1
 }
 let y=test(who.x+dx,who.z)
 if(y>=0){who.x+=dx;who.y=y}
 y=test(who.x,who.z+dz)
 if(y>=0){who.z+=dz;who.y=y}
}
export function buildRoof(scene,tex){
 const staging=group(scene),steel=group(staging)
 const beam=mat(0x324852,{map:tex.iron}),paintwork=mat(0xdf872c),dark=mat(0x181e23)
 const walk=mat(0x939fa1,{map:tex.iron,shininess:28})
 walk.tile=1.92
 const yellow=lit(0xef9a36),red=lit(0xff4314)
 const length=Math.hypot(baseZ,roofY)
 const ramp=group(steel,west,roofY/2,baseZ/2)
 ramp.rotation.x=Math.atan2(roofY,baseZ)
 box(ramp,walk,0,-.092,0,5.57,.18,length)
 box(steel,walk,west,roofY-.106,-6.07,5.95,.21,12.14)
 for(let j=0;j<32;j++){
   const z=length*.5-(j+.5)*length/32
   box(ramp,beam,0,.007,z,5.36,.019,.047)
   if(j%6===1)for(const side of [-1,1]){
     const b=box(ramp,yellow,side*.412,.023,z,.989,.017,.134)
     b.rotation.y=-side*.52
   }
 }
 for(const s of [-1,1]){
   const x=west+s*2.69
   for(let j=0;j<=9;j++){
     const z=baseZ*(1-j/9),h=roofY*j/9+.999
     box(steel,beam,x,h/2,z,.094,h,.094)
     box(steel,paintwork,x,h-.186,z,.103,.294,.103)
     if(j%3===0){
       box(steel,yellow,x,h+.067,z,.132,.164,.134)
       halo(staging,x,h+.11,z,0xff6411,.91,.47)
     }
   }
   for(let y of [.54,1.02])segment(steel,paintwork,V(x,y,baseZ),V(x,roofY+y,0),.035)
   for(const z of [-.16,-5.71,-11.94]){
     box(steel,beam,x,roofY*.5,z,.135,roofY,.135)
     segment(steel,beam,V(x,roofY-1.03,z),V(x-s*.81,roofY-.23,z),.061)
   }
   box(steel,beam,x,roofY-.27,-6,.14,.19,12.17)
   box(steel,paintwork,x,roofY+.008,-6,.145,.014,12.17)
   for(let j=0;j<6;j++)box(steel,yellow,x,roofY+.02,-.6-2*j,.145,.017,.314)
 }
 // Warning paint marks the open lip. Keep the middle of the deck clear.
 for(let i=0;i<18;i++){
   const x=west-2.76+.317*i
   box(steel,i%2?paintwork:dark,x,roofY+.008,-11.92,.283,.022,.382).rotation.y=.27
 }
 for(const x of [-23.69,-18.58]){
   cyl(steel,beam,x,roofY+.39,-11.91,.063,.78)
   box(steel,red,x,roofY+.817,-11.91,.138,.14,.138)
   halo(staging,x,roofY+.83,-11.91,0xf9370a,1.27,.73)
 }
 const sign=paint(768,158,(c,w,h)=>{
   c.fillStyle='#090e10';c.fillRect(0,0,w,h)
   c.strokeStyle=c.fillStyle='#ffb73d';c.lineWidth=7;c.strokeRect(9,8,w-18,h-16)
   c.font='98px Strong';c.textAlign='center';c.fillText('↑   ROOF ACCESS   ↑',w/2,111,w-58)
 })
 for(const side of [-1,1])box(steel,beam,west+side*2.72,2.06,baseZ,.093,4.12,.093)
 flat(steel,lit(0xffffff,{map:sign}),west,3.69,baseZ,5.42,1.11)
 box(steel,dark,west,3.69,baseZ-.085,5.54,1.15,.14)
 batch(steel)
 staging.traverse(m=>{if(m.isMesh&&m.material.isMeshPhongMaterial)m.castShadow=m.receiveShadow=true})
 staging.visible=false
 return staging
}
