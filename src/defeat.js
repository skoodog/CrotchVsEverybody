import {V,PI,clamp} from './graphics.js'
import {high,floorY} from './rooftop.js'
import {feeding,snapTime} from './growl.js'
import {speak,hush,vocalFrame,sfx,growl,muteGrowl} from './audio.js'
import {lastWords} from './lines.js'

const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const callTime=1.82

// Choose a clear lane on the same patch of ground. A short blink masks
// the cut from the shooting distance to Earl walking up to the camera.
function approach(origin,enemy,canGo){
 const bearing=Math.atan2(enemy.x-origin.x,enemy.z-origin.z)
 let best=0,axis=V()
 for(let i=0;i<32;i++){
   const yaw=bearing+Math.ceil(i/2)*(i%2?-1:1)*PI/16
   const x=Math.sin(yaw),z=Math.cos(yaw)
   let room=0
   for(let j=1;j<=16;j++){
     if(!canGo(origin.x+x*j*.1,origin.z+z*j*.1,true))break
     room=j*.1
   }
   if(room>best){best=room;axis.set(x,0,z)}
   if(best>=1.6)break
 }
 if(!best)axis.set(Math.sin(bearing),0,Math.cos(bearing))
 return {axis,room:best}
}

export function lastLaugh(cam,player,earl,light,canGo,hud){
 const shade=hud.querySelector('#blackout'),subtitle=hud.querySelector('#earlLine')
 const skip=hud.querySelector('#skipScene')
 const eye=V(),target=V()
 let previous='',pool=[],active=false,offset=0
 function draw(){
   if(!pool.length)pool=Object.keys(lastWords)
   const choices=pool.filter(id=>id!==previous)
   const line=choices[Math.floor(Math.random()*choices.length)]
   pool.splice(pool.indexOf(line),1)
   previous=line
   return line
 }
 function begin(preview,infected=false){
   const line=infected?'feeding':draw(),[start,end,quote]=infected?[0,snapTime-callTime,'']:lastWords[line]
   const origin=player.root.position.clone()
   const elevated=infected&&origin.y>0
   const space=elevated?high:canGo
   const {axis,room}=approach(origin,earl.root.position,space)
   const cross=V(axis.z,0,-axis.x)
   const height=clamp(player.head.getWorldPosition(eye).y-origin.y+.125,.67,1.69)
   const angle=Math.random()<.5?-1:1
   const floor=origin.clone()
   // The lens lies at eye level on the ground, behind the point of impact.
   if(space(origin.x-.19*axis.x,origin.z-.19*axis.z))floor.addScaledVector(axis,-.19)
   if(elevated)floor.y=floorY(floor.z)
   const endpoint=Math.min(.81,room)
   hud.classList.remove('clean');hud.classList.add('lastLaugh')
   shade.style.opacity=0;skip.hidden=true
   subtitle.hidden=true;subtitle.classList.remove('heroLine')
   subtitle.querySelector('b').textContent='EARL'
   subtitle.querySelector('span').textContent=quote
   player.root.visible=false
   light.color.set(infected?0x9ac8c9:0xffb677)
   active=false;offset=0
   return {infected,elevated,t:0,line,start,end,duration:end-start,axis,cross,angle,height,floor,origin,room,endpoint,preview,mouth:0}
 }
 function silence(){
   muteGrowl()
   if(active)hush()
   active=false
 }
 function reset(){
   silence();light.color.set(0xff9138);light.intensity=0
   player.root.visible=true;hud.classList.remove('lastLaugh')
   shade.style.opacity=0;skip.hidden=true;subtitle.hidden=true;subtitle.style.opacity=''
 }
 function update(d,dt,time){
   const {origin,axis,cross,angle,height,floor,room,endpoint,start,end,duration}=d
   const before=d.t
   let t=before+dt,mouth=0
   const feedingNow=d.infected
   if(feedingNow){
     if(t>=snapTime)muteGrowl()
     else mouth=growl(feeding(t))
   }else if(t>=callTime&&t<callTime+duration){
     if(!active){
       offset=t-callTime
       active=!!speak(start+offset,end,0,.8,false,'gloat')
     }
     const frame=active?vocalFrame():null
     if(frame?.done)t=callTime+duration
     else if(frame)t=callTime+offset+Math.max(0,frame.t)
     mouth=frame?.mouth??(.38+.26*Math.sin(t*23)+.18*Math.cos(t*38))
   }
   d.t=t
   d.mouth+=(mouth-d.mouth)*(1-Math.exp(-dt*24))
   const age=t-callTime
   const fall=clamp(t/.78,0,1),impact=Math.max(0,t-.78)
   const bounce=Math.sin(impact*29)*Math.exp(-impact*12)
   const blink=smooth((t-.73)/.153)*(1-smooth((t-1.09)/.42))
   // Look down from shoulder to shoulder. Take a short breath, pull
   // back, then commit the head and torso together just before blackout.
   const inspect=feedingNow?angle*(.43*smooth((t-1.82)/.56)-.87*smooth((t-2.76)/.69)+.44*smooth((t-3.89)/.51)):0
   const pull=feedingNow?smooth((t-4.43)/.53):0
   const bite=feedingNow?.63*smooth((t-5.01)/.371):0
   const fade=feedingNow?(t>=snapTime?1:.43*smooth((t-3.6)/1.63)):smooth((age-duration+.89)/1.39)
   const step=smooth((t-1)/.92)
   const lean=smooth((t-1.39)/1.02)
   if(before<.78&&t>=.78)sfx('land')
   if(before<1.24&&t>=1.24)sfx('foot')
   if(before<1.77&&t>=1.77)sfx('foot')
   shade.style.opacity=Math.max(blink,fade)
   skip.hidden=t<1.35||fade>.62||feedingNow&&t>4.55
   subtitle.hidden=feedingNow||age<0||age>duration+.12
   subtitle.style.opacity=1-smooth((fade-.41)/.54)
   const clock=time+t
   cam.position.copy(origin).lerp(floor,smooth(fall))
   cam.position.y+=.135+(height-.135)*(1-fall*fall)+.091*bounce
   if(t<.98){
     // First person from the instant control is lost. The view tips up
     // as the head falls back and settles onto one side.
     const pitch=-.09+1.19*smooth(fall)+bounce*.13
     target.copy(cam.position).addScaledVector(axis,Math.cos(pitch))
     target.y+=Math.sin(pitch)
     cam.fov=61+6*fall
     light.intensity=0
   }else{
     const position=earl.root.position
     position.copy(origin).addScaledVector(axis,room+(endpoint-room)*step+.108*pull-.224*bite)
     if(d.elevated)position.y=floorY(position.z)
     earl.root.rotation.y=Math.atan2(axis.x,axis.z)
     const nod=.048*Math.sin(age*4.1)+.035*d.mouth+.26*Math.abs(inspect)-.14*pull+.47*bite
     const glance=inspect+angle*(.092*Math.sin(age*2.1)+.071)
     earl.pose({dt,time:clock,speed:Math.sin(step*PI)*.76,phase:step*2*PI,
       duck:1.34*lean+1.48*bite,speech:{mouth:Math.max(d.mouth,bite*1.76)},gloat:{lean,glance,nod,angle,inspect,bite,feedingNow}})
     earl.head.localToWorld(eye.set(0,.11,-.085))
     target.copy(origin).addScaledVector(axis,1.03).setY(origin.y+1.24)
     target.lerp(eye,.91*lean+.09*step)
     target.addScaledVector(cross,.035*angle*Math.cos(t*1.47))
     target.y-=.033+.045*lean+.073*bite
     target.addScaledVector(cross,.186*inspect+.024*angle*bite)
     const close=clamp((.93-cam.aspect)*28,0,14)
     cam.fov=62-(23-close)*lean-2*smooth(age/duration)-6*bite
     light.position.copy(cam.position).addScaledVector(cross,.44*angle).addScaledVector(axis,-.27)
     light.position.y+=.51
     light.intensity=(1.48+.045*Math.sin(13*t))*lean/(1+3.1*bite)
   }
   cam.lookAt(target)
   cam.rotateZ(angle*(.25*smooth(fall)-.146*lean+.079*bounce+.021*Math.sin(t*1.7)))
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   return age>duration+(feedingNow?.72:.87)
 }
 return {begin,update,silence,reset}
}
