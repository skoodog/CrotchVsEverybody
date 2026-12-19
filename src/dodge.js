import {V,clamp} from './graphics.js'
import {high,roofY} from './rooftop.js'
import {leaveCover} from './cover.js'
import {sfx} from './audio.js'

// One simulation clock for Earl's crouch, the shrinking ring and input.
// The boundary radii are drawn by the same function used to judge the tap.
export const launchTime=1.5
const open=.76,close=1.20
const radius=age=>74-38*age
const phase=n=>n.age<open?'wait':n.age<=close?'now':'late'
const labels={wait:'WAIT',now:'NOW',early:'EARLY',late:'LATE',clear:'CLEAR'}
const $=id=>document.getElementById(id)
export function sidestep(p,ground){
 const ring=$('nightHint'),band=$('dodgeBand'),cursor=$('dodgeCursor')
 band.setAttribute('r',(radius(open)+radius(close))/2)
 band.setAttribute('stroke-width',radius(open)-radius(close))
 function lock(s){
   const n=s.night
   n.dodge={}
   s.velocity.set(0,0,0);s.toast=0
   $('hud').classList.remove('clean')
 }
 function press(s,code){
   const n=s.night,a=n?.dodge
   if(!a)return false
   if(['KeyF','KeyV','KeyC','KeyH'].includes(code))return true
   if(code!=='KeyA'&&code!=='KeyD')return false
   if(a.result||n.stage!=='windup')return true
   const state=phase(n)
   a.stop=n.age
   if(state!=='now'){
     a.result=state==='wait'?'early':'late'
     sfx('miss')
     return true
   }
   if(n.drill)n.drill.tap=n.age
   a.result='clear';a.from=p.clone();a.start=n.age
   a.side=code==='KeyA'?-1:1
   leaveCover(s)
   // Move perpendicular to the actual charge, choosing screen left or right
   // even if the camera was facing away when Earl locked his line.
   const axis=V(n.lock.z,0,-n.lock.x)
   if(axis.x*Math.cos(s.yaw)+axis.z*Math.sin(s.yaw)<0)axis.negate()
   const room=sign=>{
     for(let i=1;i<=18;i++){
       const x=p.x+axis.x*sign*i*.1,z=p.z+axis.z*sign*i*.1
       if(p.y===roofY?!high(x,z)||z>0:!ground(x,z))return (i-1)*.1
     }
     return 1.8
   }
   let travel=room(a.side)
   if(travel<1.05&&room(-a.side)>travel){a.side*=-1;travel=room(a.side)}
   a.end=p.clone().addScaledVector(axis,a.side*travel)
   a.tuck=travel<.96
   sfx('brace')
   return true
 }
 function move(s,dt){
   const n=s.night,a=n.dodge
   s.velocity.set(0,0,0);s.strideSpeed=0;s.bank=s.lean=s.load=s.rush=0
   if(!a?.from){s.crouch+=(Number(s.duck)-s.crouch)*(1-Math.exp(-dt*15));return}
   const age=n.age+dt+(n.stage==='pounce'?launchTime:0)-a.start
   const u=clamp(age/.39,0,1),weight=Math.sin(u*Math.PI)
   p.copy(a.from).lerp(a.end,u*u*(3-2*u))
   s.crouch=a.tuck?1.32:Math.max(Number(s.duck)*.5,.67*weight)
   s.lateral=a.side;s.forward=0;s.bank=a.side*weight*.94;s.lean=.36*weight
   s.strideSpeed=a.tuck?0:weight*1.23;s.phase+=s.strideSpeed*dt*14
 }
 function ui(n){
   const a=n.dodge
   ring.hidden=!a
   if(!a)return
   const state=a.result||phase(n)
   if(state==='now'&&ring.dataset.phase!=='now')sfx('click')
   ring.dataset.phase=state
   $('dodgeWord').textContent=labels[state]
   $('dodgeAction').textContent=state==='clear'?(a.tuck?'DUCKED':a.side<0?'DODGED LEFT':'DODGED RIGHT'):state==='early'||state==='late'?'MISSED':state==='now'?'SIDESTEP':'HIT ON GOLD'
   cursor.setAttribute('r',radius(a.stop??(n.stage==='windup'?n.age:launchTime)))
 }
 return {press,lock,ui,move}
}
