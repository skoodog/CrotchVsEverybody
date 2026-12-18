import {V,clamp} from './graphics.js'
const sin=Math.sin,cos=Math.cos
const damp=(a,b,n,dt)=>a+(b-a)*(1-Math.exp(-n*dt))
export function initializeController(){
 return {velocity:V(),strideSpeed:0,load:0,lean:0,bank:0,rush:0,shoulder:1,shoulderTarget:1,boom:4,recoil:0,roll:0}
}
// Integrate the exponential response over the frame. On release brake more
// quickly than we accelerate. Remove motion normal to a blocked edge.
export function drive(s,p,dt,fx,sx,run,move){
 const v=s.velocity,c=cos(s.yaw),sn=sin(s.yaw)
 const input=Math.hypot(fx,sx)
 const pace=s.duck?1.81:s.aiming?2.27:run?6.35:3.65
 const scale=s.orbit?0:pace/Math.max(1,input)
 const tx=scale*(sn*fx+c*sx),tz=scale*(-c*fx+sn*sx)
 const reverse=tx*v.x+tz*v.z<-.1
 const k=s.orbit?84:!input?31:reverse?26:s.aiming?24:run?13.5:19
 const w=1-Math.exp(-k*dt)
 const dx=tx*dt+(v.x-tx)*w/k,dz=tz*dt+(v.z-tz)*w/k
 const ax=(tx-v.x)*w/Math.max(.001,dt),az=(tz-v.z)*w/Math.max(.001,dt)
 v.x+=(tx-v.x)*w;v.z+=(tz-v.z)*w
 if(v.lengthSq()<.0004)v.set(0,0,0)
 const x=p.x,z=p.z
 if(!s.orbit)move(dx,dz)
 const mx=p.x-x,mz=p.z-z,distance=Math.hypot(mx,mz)
 if(mx===0)v.x=0
 if(mz===0)v.z=0
 const speed=distance/Math.max(.0001,dt)
 s.crouch=damp(s.crouch,Number(s.duck),13,dt)
 if(distance>.0001){
   s.forward=damp(s.forward,(mx*sn-mz*c)/distance,19,dt)
   s.lateral=damp(s.lateral,(mx*c+mz*sn)/distance,19,dt)
 }
 s.lean=damp(s.lean,clamp((ax*sn-az*c)*.027,-1,1),13,dt)
 s.bank=damp(s.bank,clamp((ax*c+az*sn)*.032,-1,1),12,dt)
 s.load=damp(s.load,Math.max(Math.abs(s.lean),Math.abs(s.bank)),13,dt)
 s.rush=damp(s.rush,clamp((speed-3.85)/2.5,0,1),5.3,dt)
 const fast=clamp((speed-3.65)/2.7,0,1)
 s.phase+=distance*(s.duck?5.46:s.aiming?4.52:4.16-1.88*fast)
 s.strideSpeed=damp(s.strideSpeed,speed/5,19,dt)
 if(s.strideSpeed<.001)s.strideSpeed=0
}

export function frameCamera(s,dt,zoom,cam,anchor,side,desired,ray){
 const len=desired.length()
 const stop=ray(anchor,desired.normalize(),len,.155)
 // Preserve shoulder offset in open space. Stop immediately before solid
 // geometry and ease away after the camera clears the obstacle.
 const room=stop.block?Math.max(.05,stop.d-.055):len
 s.boom=dt&&!s.orbit?Math.min(room,damp(s.boom,room,10.8,dt)):room
 const stride=s.strideSpeed
 const stabilize=(1-.86*zoom)*(s.orbit?0:1)
 cam.position.copy(anchor).addScaledVector(desired,s.boom)
 cam.position.y+=s.shake*(Math.random()-.5)+stabilize*(cos(s.phase*2)*.013*stride-.035*s.load)
 cam.position.addScaledVector(side,stabilize*(.023*stride*cos(s.phase)-.048*s.bank))
 s.roll=damp(s.roll,stabilize*(-.021*s.bank+.004*stride*sin(s.phase)),8,dt)
 const spring=s.recoil*Math.sin(Math.PI*s.kick)*s.kick**1.5
 cam.rotation.set(-s.pitch+s.shake*(Math.random()-.5)*.32+spring,-s.yaw,s.roll+spring*.14,'YXZ')
 const pulse=Math.sin(Math.PI*(s.finishPulse||0))
 cam.fov=(s.orbit?49:innerWidth<innerHeight?69:56)-zoom*18-pulse*5.6+stabilize*s.rush*4.6
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
