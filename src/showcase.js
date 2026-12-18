import {V,clamp,PI} from './graphics.js'

import {tune} from './audio.js'
import {collapse} from './fall.js'
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
export const scenes=['Under the neon','Footwork','Aim and reload','The low blow','After hours','Ten grand','Pump action','Off balance','Crotchcrickets','Under cover','Bay 02  •  VHS']
export function showcase(scene,cam,world,player,earl,render,debrisFX,hitLight){
 let lastShot=-1,prev=-1,fall=null
 const p=player.root.position,e=earl.root.position
 // Same rig, materials, environment and frame pipeline as the playable level.
 return function draw(dt,shot,t,studio=null){
   const u=t/5.6,view=V(),look=V()
   let hero={dt,time:t},mechanic={dt,time:t},close=false
   if(shot!==lastShot||t<prev){debrisFX.reset();prev=-1;fall=null}
   lastShot=shot
   player.root.visible=true
   e.set(9.62,0,-3.87);earl.root.rotation.y=PI
   player.root.rotation.y=0
   cam.fov=innerWidth<innerHeight?68:45
   if(shot===0){
     p.set(6.55,0,11.96)
     player.root.rotation.y=PI+.91
     hero.equip=1;hero.pitch=.178;hero.portrait=-.57+.076*Math.cos(t)
     view.set(p.x+.24-.53*u,1.45+.11*u,p.z+1.48-.29*u)
     look.set(p.x+.24,1.46+.055*u,p.z)
     close=true
   }else if(shot===1){
     // Travel along the clear center lane. Integrate the speed ramp so
     // stride and camera stay synchronized at different display frame rates.
     const ramp=(x,w)=>x<=0?0:x>=w?x-w*.5:x**3/(w*w)-.5*x**4/(w*w*w)
     const run=ramp(t-1.13,.54)-ramp(t-2.4,.58)
     const walk=ramp(t,.33)-ramp(t-1.13,.54)
     const slow=ramp(t-2.4,.58)-ramp(t-4.56,.56)
     const speed=3.65*(ease(t/.33)-ease((t-1.13)/.54))+6.35*(ease((t-1.13)/.54)-ease((t-2.4)/.58))+1.81*(ease((t-2.4)/.58)-ease((t-4.56)/.56))
     hero.phase=walk*3.65*4.16+run*6.35*2.28+slow*1.81*5.46
     hero.speed=speed/5;hero.duck=ease((t-2.48)/.61)
     p.set(5.32,0,20.57-walk*3.65-run*6.35-slow*1.81)
     view.set(p.x+2.92,1.12+.37*u,p.z-1.68+3.48*u)
     look.set(p.x,.89-.14*hero.duck,p.z-.17)
   }else if(shot===2){
     p.set(7.25,0,7.62);hero.aim=t>.55&&t<4.89
     hero.kick=Math.max(0,...[1.38,1.89,4.36].map(a=>t>=a?1-(t-a)*4.8:0))
     hero.reload=t>=2.52?Math.max(0,3.64-t):0
     hero.pitch=.038
     view.set(p.x+1.57-.67*u,1.59,p.z-.73+1.88*u)
     look.set(p.x,1.36,p.z-.245)
     close=true
   }else if(shot===3){
     p.set(9.62,0,-2.59)
     hero.equip=1;hero.strike='groin';hero.strikePoint=e.clone().setY(.87)
     const age=t-1.34
     hero.kick=clamp(1-(age+.176)*2.22,0,1)*(age>=-.176?1:0)
     if(age>0)mechanic.impact={zone:'groin',side:1,age,duration:2.94}
     view.set(12.42-.22*u,1.27+.13*u,-2.41-.41*u)
     look.set(9.61,.965,-3.33)
   }else if(shot===4){
     const pane=world.panes[4]
     const x=(pane.min.x+pane.max.x)*.5
     // Half-speed at the window so the glass, leading knee and landing
     // stay legible from the side. Play at normal speed on approach.
     const a=ease((t-1.34)/1.28),b=ease((t-4.46)/1.04)
     const v=clamp((t-2.53)/1.99,0,1),step=ease(v)
     p.set(x,.405*Math.sin(PI*step),3.48-2.28*a-2.25*step-1.31*b)
     hero.phase=(2.28*a+1.31*b)*4.16
     hero.speed=.56*(Math.sin(PI*a)+Math.sin(PI*b))
     hero.aim=t<1.41
     hero.kick=t<.79?0:clamp(1-(t-.79)*4.8,0,1)
     if(t>=.79&&!pane.broken)debrisFX.shatter(pane,V(x+.118,1.47,0),V(0,0,-1))
     if(v>0&&v<1)hero.vault={x,t:v,exit:-1.05}
     if(t<3.44){
       view.set(x+1.84+.42*u,1.28+.14*u,4.82-3.53*ease(t/3.44))
       look.set(x,1.28-.18*a,Math.max(.08,p.z-.96))
     }else{
       view.set(x+1.26+.53*b,1.23,-2.68-.12*b)
       look.set(x,1.06,p.z)
     }
   }else if(shot===5){
     p.set(4.03,0,14.88)
     player.root.rotation.y=-1.79-.084*ease(u)
     hero.equip=1;hero.rest=1;hero.pitch=.165
     hero.portrait=-.15-.81*ease((t-.48)/1.29)+.033*Math.cos(2.21*t)
     view.set(p.x+.219-.176*u,1.606-.039*u,p.z+1.279-.194*u)
     look.set(p.x+.247,1.535+.012*u,p.z)
     cam.fov=innerWidth<innerHeight?71:39.1
     close=true
   }else if(shot===6){
     const age=(t-1.14)*.69
     p.set(7.25,0,7.62)
     hero.equip=2;hero.aim=true;hero.pitch=.038
     hero.kick=age<0?0:clamp(1-age*4.8,0,1)
     hero.pump=Math.sin(PI*clamp((age-.17)/.396,0,1))**2
     hero.reload=t>=2.5?Math.max(0,1.77-(t-2.5)*.8):0
     const low=ease((t-2.36)/.65)-ease((t-4.58)/.63)
     view.set(p.x-1.29+.29*low,1.44-.23*low,p.z-.95+1.2*u)
     look.set(p.x+.057,1.369-.153*low,p.z-.56+.19*low)
     close=true
   }else if(shot===7){
     const age=(t-1.13)*.49
     p.set(9.61,0,.16)
     hero.aim=true;hero.pitch=.077
     hero.kick=age<0?0:clamp(1-age*4.8,0,1)
     mechanic.speed=.24;mechanic.phase=t*4.34
     if(age>=0){
       if(!fall){
         earl.pose({...mechanic,phase:1.13*4.34})
         fall=collapse(earl,world,{method:0,impact:{zone:'chest',side:-1},impulse:V(-.22,0,-1),tank:true})
         mechanic.dt=age
       }else mechanic.dt=Math.max(0,(t-prev)*.49)
       mechanic.dead=clamp(age*1.8,0,1)
       mechanic.fall=fall
     }
     const low=ease((age-.3)/.56)
     view.set(12.34-.57*u,1.27-.51*low,-2.46-1.11*u)
     look.set(9.6,1.01-.61*low,-3.89-.44*low)
   }else if(shot===9){
     // Follow the same low stance, hand contact and shoulder lift as the
     // pickup in play, seen from just off the corner of the tailgate.
     const raise=ease((t-2.09)/.53)-ease((t-3.8)/.48)
     const slide=ease((t-.39)/1.15),move=Math.sin(Math.PI*clamp((t-.39)/1.15,0,1))
     const c=world.recovery.chassis
     hero.brace=1-raise;hero.duck=1.97*hero.brace
     hero.cover={n:V(0,0,1),t:V(1,0,0),plane:c.max.z,box:c,low:true,edge:0,peek:raise}
     p.set(10.95-slide*.87,0,c.max.z+.665+.035*hero.brace)
     hero.phase=slide*4.65;hero.strafe=-1;hero.back=0;hero.speed=move*.315
     hero.aim=raise>.18;hero.pitch=.018;hero.kick=t<3.08?0:clamp(1-(t-3.08)*4.8,0,1)
     const follow=ease((t-1.24)/1.57)-ease((t-3.44)/1.65)
     player.root.rotation.y=.054*raise
     const angle=-1.38+.42*u+1.42*follow
     cam.fov=innerWidth<innerHeight?63:43
     view.set(p.x+Math.sin(angle)*(2.13-.57*follow),.786+.946*follow+.19*u,p.z+Math.cos(angle)*(2.13-.57*follow))
     look.set(p.x+.096*follow,.688+.731*raise,p.z-.27-.34*follow)
     close=follow<.72
   }else if(shot===10){
     const mix=studio?.sound?tune(2.26,0,false,false,world.tv.video.currentTime):undefined
     world.tv.update(t,mix?.playhead);world.radio.update(mix?.levels)
     player.root.visible=false
     p.set(6.17,0,9.1)
     const a=.66+.095*Math.sin(t*.21),radius=(2.33+.083*Math.sin(t*.38))*Math.max(1,1.42/cam.aspect)
     view.set(7.88+radius*Math.sin(a),2.29+.075*Math.cos(t*.24),-1.8+radius*Math.cos(a))
     look.set(7.86,2.624,-1.829)
     cam.fov=34
   }else{
     p.set(6.26,0,10.7)
     player.root.rotation.y=PI
     const lens=studio?.zoom||0
     const angle=studio?.angle??(.54-u*2*PI)
     hero.equip=studio?.gear??1;hero.rest=1;hero.pitch=.084
     hero.portrait=-.124+.063*Math.cos(t*1.19)
     hero.aim=hero.equip!==1
     if(!dt||prev<0)hero.dt=.41
     const height=.835+.759*lens
     const radius=(3.08-2.09*lens)*Math.max(1,.52/cam.aspect)
     cam.fov=43
     view.set(p.x+radius*Math.sin(angle),height+.252-.23*lens,p.z+radius*Math.cos(angle))
     look.set(p.x,height,p.z+.056)
     close=lens>.64
   }
   player.pose(hero);earl.pose(mechanic)
   const passed=at=>prev>=0&&t-prev<.15&&prev<at&&t>=at
   if(shot===2&&[1.38,1.89,4.36].some(passed)||shot===4&&passed(.79)||shot===7&&passed(1.13)||shot===9&&passed(3.08)){
     debrisFX.fire(player,false);debrisFX.eject(player)
   }
   if(shot===6&&passed(1.14))debrisFX.fire(player,true)
   if(shot===6&&passed(1.68))debrisFX.eject(player,true)
   hitLight.intensity=0
   if(hero.equip!==1&&hero.kick>.6){
      hitLight.position.copy(player.grip.localToWorld(V(0,.11,hero.equip===2?-.77:-.28)))
      hitLight.intensity=hero.kick**3*(hero.equip===2?17:9)
   }
   prev=t
   cam.position.copy(view);cam.lookAt(look);cam.updateProjectionMatrix();cam.updateMatrixWorld()
   debrisFX.update(shot===4?dt*.57:shot===6?dt*.69:dt,cam)
   if(shot!==10)world.tv.update(t)
   world.weather(dt,cam)
   render(scene,cam,t,0,close)
 }
}
