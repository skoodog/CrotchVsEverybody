import {V,clamp,distance} from './graphics.js'
import {sfx,crunch} from './audio.js'
const beats=[['KeyA','A','Stagger'],['KeyD','D','Recoil'],['Space','SPACE','Finish']]
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
export function surprise(p,e,earl,canGo,clearSight,dialogue,burst,kill,alertEarl,toast){
 const choice=document.getElementById('choice')
 const slow=document.getElementById('slowFinish')
 const fast=document.getElementById('fastFinish'),timing=document.getElementById('timing')
 function opportunity(s){
   if(s.night||s.alert||s.dead||s.cower||s.ambush||s.held&&s.held!=='cleaver'||s.weapon!==1||s.orbit||s.vault||s.cover||s.pendingSwing||s.bagging||s.shot>.18)return
   const range=distance(p,e)
   if(range<.68||range>2.24||!clearSight(p,e))return
   const n=e.clone().sub(p).setY(0).normalize(),yaw=Math.atan2(n.x,-n.z)
   if(Math.cos(yaw-s.yaw)<.59||Math.cos(yaw+earl.root.rotation.y)<.45)return
   const dest=e.clone().addScaledVector(n,-.997)
   for(let j=1;j<=7;j++){
     const a=p.clone().lerp(dest,j/7)
     if(!canGo(a.x,a.z))return
   }
   return {n,yaw,dest}
 }
 function ui(s){
   const a=s.ambush
   const cut=a?.cut
   choice.hidden=a?!!a.quick||cut:!opportunity(s)
   timing.hidden=!cut
   if(a)document.getElementById('cross').hidden=true
   if(cut){
     const [,key,name]=beats[a.count]
     const waiting=a.t<a.ready||a.swing
     timing.dataset.wait=waiting?'yes':'no'
     document.getElementById('cue').textContent=key
     document.getElementById('beat').textContent=(a.count+1)+' / 3    '+name
     document.getElementById('countdown').style.transform='scaleX('+clamp((a.ready+1.92-a.t)/1.92,0,1)+')'
     for(const btn of timing.querySelectorAll('button'))btn.classList.toggle('required',btn.textContent===key&&!waiting)
   }else if(!choice.hidden){
     slow.hidden=s.held==='cleaver'
     fast.innerHTML=slow.hidden?'<kbd>E</kbd> Cleaver ambush':'<kbd>E</kbd> Quick finish'
     slow.innerHTML=a?'<kbd>G</kbd> Hit again · '+a.count+' / 4':'<kbd>G</kbd> Beatdown'
   }
 }
 function begin(s,quick){
   const start=opportunity(s)
   if(!start)return false
   const cut=s.held==='cleaver'
   s.ambush={...start,quick:quick&&!cut,cut,t:0,count:0,from:p.clone(),start:s.yaw,pitch:s.pitch,ready:cut?.46:.32,queued:!cut,hold:0,drop:0}
   document.getElementById('hud').classList.remove('clean')
   if(cut)sfx('scan')
   s.velocity.set(0,0,0);s.shot=s.reload=s.kick=s.stun=s.aim=s.toast=0
   s.duck=s.drawn=s.aiming=s.shooting=false;s.call='';s.found=false;s.impact=null
   s.lean=s.bank=s.rush=s.load=0
   dialogue.stop()
   return true
 }
 function command(s,key){
   const a=s.ambush
   if(!a){
     if(key==='KeyE'||key==='KeyG')return begin(s,key==='KeyE')
     return false
   }
   if(a.cut){
     if(a.swing||a.queued||a.t<a.ready)return true
     if(key===beats[a.count][0])a.queued=true
     else if(beats.some(b=>b[0]===key))escape(s)
     return true
   }
   if(key==='KeyS'&&!a.quick&&a.count&&!a.swing){
     s.ambush=null;s.cower=0;s.stun=.42
     alertEarl();toast('You let him go.',1)
   }else if(key==='KeyE'){a.quick=true;a.queued=true}
   else if(key==='Space'||key==='KeyG')a.queued=true
   return true
 }
 function escape(s){
   s.ambush=null;s.stun=s.cower=0;s.duck=s.shooting=false
   s.shot=.46;alertEarl();s.retreat=.91
   toast('Missed the cue. Earl broke free.',1.57)
 }
 function update(s,dt,holding){
   const a=s.ambush
   const t=a.t+=dt,f=ease(t/.32)
   s.yaw=a.start+turn(a.start,a.yaw)*f
   s.pitch=a.pitch+(.092-a.pitch)*f
   p.copy(a.from).lerp(a.dest,f)
   s.crouch*=1-f;s.strideSpeed=Math.sin(f*Math.PI)*.51
   s.forward=1;s.lateral=0;s.phase+=s.strideSpeed*dt*20
   s.cower=a.count?.88:0
   a.hold=f;a.drop=a.count?.47:0
   if(a.cut&&!a.swing&&!a.queued&&t>a.ready+1.92){escape(s);return}
   if(t>=a.ready&&!a.swing&&(a.queued||!a.cut&&holding)){
     const final=a.cut?a.count===2:a.quick||a.count===3
     const zone=a.cut?['chest','gut','chest'][a.count]:final?'head':['leg','gut','arm'][a.count]
     s.strike=zone;s.shots++;s.kick=1
     s.strikePoint=e.clone().addScaledVector(a.n,-.166).setY(({leg:.52,gut:.92,arm:1.11,chest:a.count?1.17:1.35,head:a.count?1.37:1.61})[zone])
     a.swing={at:t+(a.cut?.148:.193),zone,final}
     a.ready=t+(a.cut?.67:.71);a.queued=false;sfx(a.cut?'blade':'swing')
   }
   if(a.swing&&t>=a.swing.at){
     const {zone,final}=a.swing
     a.swing=null;a.count++;s.blows++
     s.pressure=final&&a.count>1?100:Math.min(96,s.pressure+23)
     if(a.cut){
       burst(s.strikePoint,7+a.count*4,2);sfx('cut')
       s.spill={time:0,count:a.count,pos:s.strikePoint.clone(),next:.07}
     }else{burst(s.strikePoint,14,2);crunch(zone,final)}
     s.hit=.17;s.shake=final?.115:.069
     s.enemyHP=final?0:Math.max(1,s.enemyHP-23)
     s.impact={zone,side:a.count%2?1:-1,weapon:1,age:0,duration:.67}
     if(final){
       s.ambush=null;s.cower=0;s.shot=.48
       s.customFinish=a.cut?{name:'Cut to the chase',line:'That’s one way to split the bill.'}:a.count===1?{name:'After hours',line:'In and out. No appointment necessary.'}:{name:'Overtime',line:'Every swing was on the clock.'}
       kill(1);if(!a.cut)dialogue.wrench(s)
     }else{
       dialogue.queue(['hurt','mercy','gurgle'][a.count-1])
       if(!a.cut&&a.count===1)toast('Keep swinging or back away to release Earl.',2)
     }
   }
 }
 return {ui,command,update}
}
