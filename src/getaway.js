import {T,PI,V,clamp,group,radial} from './graphics.js'
import {road,angle,routes,district} from './district.js'
import {sfx,engine} from './audio.js'

const $=id=>document.getElementById(id)
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const follow=(from,to,k,dt)=>T.MathUtils.damp(from,to,k,dt)
const start=V(.67,0,18.29),seatTime=2.1

function spray(scene){
 const cloud=group(scene)
 const buffers=new T.BufferGeometry(),points=new Float32Array(150*3)
 buffers.setAttribute('position',new T.BufferAttribute(points,3))
 const mist=new T.Points(buffers,new T.PointsMaterial({color:0xa3ccdb,map:radial(),transparent:true,opacity:0,size:.47,depthWrite:false,blending:T.AdditiveBlending}))
 mist.frustumCulled=false;cloud.add(mist)
 return (state,time)=>{
   cloud.visible=!!state&&state.speed>2
   if(!cloud.visible)return
   const power=state.speed/26
   mist.material.opacity=.075*power
   for(let i=0;i<150;i++){
     const t=(i*.61803+time*2.33)%1,s=i%2?1:-1
     const p=state.trail[Math.round(t*(state.trail.length-1))]
     const width=s*(.91+t*Math.sin(i*21.1)*.79)
     points[3*i]=p.x-width*Math.cos(p.yaw)
     points[3*i+1]=.063+Math.sin(PI*t)*power*(.62+Math.cos(i*8.25)*.41)
     points[3*i+2]=p.z+width*Math.sin(p.yaw)
   }
   buffers.attributes.position.needsUpdate=true
 }
}

export function getaway(scene,tex,world,player,cam,finish){
 const {rig,gate,edges,moving}=world,car=rig.chassis
 const plume=spray(scene)
 let town
 function reset(){
   rig.active=false
   if(town)town.root.visible=false
   edges.visible=true;gate.position.y=0
   moving.forEach(c=>c.visible=true)
   car.position.copy(start);car.rotation.set(0,0,0,'YXZ')
   rig.door.rotation.y=0
   for(const w of rig.wheels)w.wheel.rotation.x=w.pivot.rotation.y=0
   for(const {tail,glow} of rig.tails){tail.color.set(0xfd1903).multiplyScalar(3);glow.material.opacity=.61}
   player.root.visible=true
   $('hud').classList.remove('driving')
   plume(null);engine(null)
 }
 function enter(s,practice=false){
   town??=district(scene,tex)
   town.root.visible=true;town.stream(0)
   rig.active=true;edges.visible=false
   moving.forEach(c=>c.visible=false)
   $('hud').classList.add('driving')
   $('driveSkip').hidden=practice
   s.ride={practice,age:0,clock:0,route:0,speed:0,skid:0,steer:0,turn:0,yaw:0,lane:2.23,
     progress:0,contacts:0,bump:0,flash:0,camYaw:0,trail:[],
     from:player.root.position.clone(),facing:player.root.rotation.y,eye:cam.position.clone(),
     look:cam.getWorldDirection(V()).multiplyScalar(3.7).add(cam.position)}
   for(const c of town.cars)c.visible=false
   ui(s.ride)
 }
 function report(r,skip=false){
   engine(null)
   finish({practice:r.practice,skip,road:skip?'':routes[r.route].name,time:r.clock,contacts:r.contacts})
 }
 function press(r,code){
   if(code==='Enter'&&!r.practice){report(r,true);return}
   if(r.turn>=1)return
   const route=code==='KeyA'||code==='ArrowLeft'?1:code==='KeyD'||code==='ArrowRight'?-1:0
   if(route&&!r.route){
     r.route=route;r.lock=code
     sfx('click')
     // Each route gets the same reproducible traffic on every attempt.
     r.traffic=[[48,2.21,8],[54,-2.16,-12],[111,2.2,7],[r.route>0?173:181,-2.21,-11]]
       .map(([x,lane,speed],i)=>({x,lane,speed,car:town.cars[i],hit:false}))
   }
 }
 function board(r,time,dt){
   const t=r.age
   const approach=smooth(t,0,.57),open=smooth(t,.54,.94),seat=smooth(t,.93,1.56)
   const reach=smooth(t,.32,.58)*(1-smooth(t,.85,1.24))
   const tuck=smooth(t,1.26,1.62)
   gate.position.y=-1.18*smooth(t,.5,1.76)
   rig.door.rotation.y=-1.08*(open-smooth(t,1.54,1.91))
   const p=player.root.position
   player.root.visible=t<1.56
   if(player.root.visible){
     p.copy(r.from).lerp(V(2.04,0,18.21),approach).addScaledVector(V(.24,0,-.42),open)
     p.lerp(V(1.09,-.09,18.4),seat)
     const delta=PI/2-r.facing
     player.root.rotation.y=r.facing+approach*Math.atan2(Math.sin(delta),Math.cos(delta))+1.56*seat
     player.pose({time,dt,enter:{reach,seat,tuck},speed:.66*Math.sin(approach*PI),phase:7*approach,duck:.18*reach+.95*seat,lean:.46*reach})
   }
   if(t>=.55&&t-dt<.55)sfx('click')
   if(t>=1.9&&t-dt<1.9)sfx('door')
 }
 function impact(r,side){
   if(r.bump>0)return
   r.contacts++;r.bump=.82;r.flash=.18;r.speed*=.59
   r.skid=side*3.8
   sfx('scrape')
 }
 function traffic(r,dt){
   const dir=r.route
   for(const a of r.traffic){
     const car=a.car
     if(r.turn>=1)a.x+=a.speed*dt
     const delta=a.x-r.progress
     car.visible=delta<92&&delta>-22
     if(!car.visible)continue
     const gap=r.lane-a.lane
     if(!a.hit&&Math.abs(delta)<4.68&&Math.abs(gap)<1.92){
       a.hit=true
       const side=Math.abs(gap)<.9?-Math.sign(a.lane):Math.sign(gap)
       impact(r,side)
       // Contact deflects the other car onto the shoulder, keeping the exit open.
       r.lane=clamp(a.lane+side*1.96,-3.84,3.84)
       a.lane=clamp(a.lane-side*.33,-3.83,3.83)
     }
     const x=a.x*dir
     car.position.set(x,0,road(x)+dir*a.lane)
     car.rotation.y=dir*PI/2-angle(x)+(a.speed<0?PI:0)
   }
 }
 function drive(r,dt,keys){
   const down=(a,b)=>Number(keys.has(a)||keys.has(b))
   const gas=down('KeyW','ArrowUp'),brake=down('KeyS','ArrowDown')||+keys.has('Space')
   if(!keys.has(r.lock))r.lock=null
   if(!r.route||r.age<seatTime)return
   const dir=r.route,oldSpeed=r.speed
   r.clock+=dt
   r.bump=Math.max(0,r.bump-dt);r.flash=Math.max(0,r.flash-dt)
   if(r.turn<1){
     // A tangent quarter circle clears the narrow gate even at low frame rates.
     r.turn=Math.min(1,r.turn+dt/2.27)
     const length=32+dir*r.lane-start.z,radius=length-6.2
     const path=6.2+PI*radius/2
     const dist=path*r.turn*r.turn*(1.75-.75*r.turn)
     const a=clamp((dist-6.2)/radius,0,PI/2)
     car.position.set(start.x+dir*radius*(1-Math.cos(a)),0,start.z+Math.min(6.2,dist)+radius*Math.sin(a))
     r.progress=car.position.x*dir;r.yaw=dir*a
     r.speed=path*r.turn*(3.5-2.25*r.turn)/2.27
     r.steer=a>0&&r.turn<.98?-dir*.91:0
   }else{
     const steer=r.lock?0:down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
     r.speed=clamp(r.speed+dt*(brake?-17.4:gas?10.9-.365*r.speed:-2.32-.094*r.speed),0,27.5)
     r.steer=follow(r.steer,steer,10,dt)
     const lateral=r.steer*Math.min(r.speed*.64,7.18)
     r.skid=follow(r.skid,lateral,7.1,dt)
     r.lane+=r.skid*dt
     if(Math.abs(r.lane)>3.82){
       r.lane=Math.sign(r.lane)*3.82
       if(r.speed>3.2)impact(r,-Math.sign(r.lane))
     }
     const slope=angle(dir*r.progress)
     r.progress+=Math.max(0,r.speed*Math.cos(slope)*dt)
     const x=dir*r.progress
     car.position.set(x,0,road(x)+dir*r.lane)
     r.yaw=dir*PI/2-angle(x)-Math.atan2(r.skid,Math.max(10,r.speed))
   }
   r.accel=follow(r.accel||0,clamp((r.speed-oldSpeed)/Math.max(dt,.001),-14,10),8,dt)
   r.gas=gas;r.brake=brake
   traffic(r,dt)
   if(r.progress>=routes[dir].end)report(r)
 }
 function camera(r,dt){
   const x=car.position.x,z=car.position.z
   const base=r.turn===1?r.route*PI/2-angle(x+4*r.route):r.yaw
   r.camYaw=follow(r.camYaw,base,r.turn<1?6:8,dt)
   const wide=innerWidth/innerHeight,portrait=wide<1
   const distance=6.35+Math.max(0,1.55-wide)*2.04+.031*r.speed
   const eye=V(x-distance*Math.sin(r.camYaw),2.86+.012*r.speed,z-distance*Math.cos(r.camYaw))
   const look=V(x+Math.sin(base)*4.5,.51,z+Math.cos(base)*4.5)
   if(r.age<2.42){
     const show=smooth(r.age,0,.66),settle=smooth(r.age,1.07,2.42)
     const a=(1-settle)*1.07
     eye.set(start.x+Math.sin(a)*(4.58+Number(portrait)),1.51+1.35*settle,start.z-Math.cos(a)*distance)
     eye.lerp(r.eye,1-show)
     look.lerp(V(1.83,1.03,18.26),1-settle).lerp(r.look,1-show)
   }
   cam.position.copy(eye)
   cam.position.y+=r.flash*.61*Math.sin(126*r.age)
   cam.fov=(portrait?69:53)+r.speed*.29
   cam.lookAt(look);cam.rotateZ(-r.flash*.123*Math.cos(95*r.age))
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function ui(r){
   const choice=!r.route,miles=Math.round(r.speed*2.237)
   const route=routes[r.route]
   $('driveFork').hidden=!choice
   $('driveCue').hidden=true
   $('driveNav').hidden=choice
   $('driveControls').hidden=choice||r.turn<1
   $('driveReadout').hidden=choice
   if(choice)return
   $('driveRoad').textContent=route.name
   $('driveDist').textContent=Math.max(0,Math.ceil(route.end-r.progress))+' m'
   $('driveBar').style.width=clamp(100*r.progress/route.end,0,100)+'%'
   $('driveSpeed').textContent=String(miles).padStart(2,'0')
   $('driveGear').textContent=r.brake?'BRAKE':miles>41?'D3':miles>21?'D2':'D1'
   $('driveTime').textContent=r.clock.toFixed(2)+' s'
   const tip=$('driveCue')
   tip.hidden=false
   if(r.turn<1)tip.textContent='Turning onto '+route.name
   else if(r.bump>.31)tip.textContent='Paint traded'
   else if(r.speed<4&&!r.gas)tip.textContent=matchMedia('(pointer:coarse)').matches?'Hold GAS to drive':'Hold W to drive'
   else if(r.lane<.12&&r.traffic.some(a=>!a.hit&&a.speed<0&&a.x>r.progress&&a.x-r.progress<44))tip.textContent='Keep right  ›'
   else if(r.lane>.1&&r.traffic.some(a=>!a.hit&&a.speed>0&&a.x>r.progress&&a.x-r.progress<27)&&!r.traffic.some(a=>a.speed<0&&a.x>r.progress-4&&a.x-r.progress<39))tip.textContent='‹  Pass left'
   else tip.hidden=true
 }
 function update(s,dt,keys){
   const r=s.ride
   r.age+=dt
   if(r.age<seatTime+.1)board(r,s.time,dt)
   drive(r,dt,keys)
   if(!s.running)return
   const speed=r.speed
   car.rotation.set((r.accel||0)*-.00173,r.yaw,r.steer*speed*.00176,'YXZ')
   car.position.y=.005*Math.sin(s.time*17)*speed/19
   for(const w of rig.wheels){
     w.pivot.rotation.y=w.front?-r.steer*.42:0
     w.wheel.rotation.x+=speed*dt/w.r
   }
   for(const {tail,glow} of rig.tails){
     tail.color.set(0xff2109).multiplyScalar(r.brake?7:2.1)
     glow.material.opacity=r.brake?.99:.51;glow.scale.x=r.brake?2.66:1.63
   }
   r.trail.unshift({x:car.position.x-1.41*Math.sin(r.yaw),z:car.position.z-1.41*Math.cos(r.yaw),yaw:r.yaw})
   if(r.trail.length>Math.max(4,Math.round(.29/Math.max(dt,.01))))r.trail.pop()
   if(r.age>1.7)engine(speed,r.gas||0,Math.abs(r.skid)*.14)
   plume(r,s.time);town.stream(car.position.x);camera(r,dt);ui(r)
 }
 return {reset,enter,update,press}
}
