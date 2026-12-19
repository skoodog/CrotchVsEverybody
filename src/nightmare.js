import {V,PI,clamp,distance} from './graphics.js'
import {buildRoof,high,foot,bait,low,lane,edge,climb,west,baseZ,roofY,floorY} from './rooftop.js'
import {ease,infectedSkin} from './undead.js'
import {sfx} from './audio.js'
import {sidestep,launchTime} from './dodge.js'

const $=id=>document.getElementById(id)
const bearing=v=>Math.atan2(-v.x,-v.z)
const arc=a=>Math.atan2(Math.sin(a),Math.cos(a))
const ready=n=>n.stage!=='rise'&&n.stage!=='down'&&n.stage!=='drop'
const level=a=>a.y>=roofY-.01
const zone=v=>v.y===0?0:level(v)?2:1
const top=V(west,roofY,-.76)
const rail=V(west,0,baseZ-.58)
const riseLength=2.5,revive=15

export function nightmare({scene,tex,player,earl,cam,route,canGo,hurt,toast,unobstructed,finish}){
 const deck=buildRoof(scene,tex),skin=infectedSkin(earl,tex)
 const p=player.root.position,e=earl.root.position
 const ground=(x,z)=>canGo(x,z,true)&&low(x,z)
 const board=$('nightBoard'),hint=$('nightHint'),dodge=sidestep(p,ground)
 function reset(s,enabled){
   deck.visible=!!enabled;skin.value=0
   $('hud').classList.toggle('night',!!enabled)
   $('hud').classList.toggle('drill',enabled==='drill')
   $('hud').classList.remove('turning','plunge')
   board.hidden=hint.hidden=$('roofPin').hidden=true
   if(!enabled)return
   s.night={stage:'rise',age:0,opening:true,downed:0,misses:0,armed:true,
     remaining:riseLength,lock:V(),cooldown:0,sniff:3.15,step:0}
   s.alert=true;s.welcome=true;s.direction=PI;s.drawn=false
   p.set(4.3,0,11.1);s.yaw=.34;s.pitch=.14
   $('hud').classList.add('turning')
   $('hints').innerHTML='<span><kbd>SHIFT</kbd> SPRINT</span><span><kbd>RMB</kbd> HEAD AIM</span><span><kbd>A D</kbd> SIDESTEP</span>'
   s.zone='';$('location').style.opacity=0
   if(enabled==='drill'){
     s.night.drill={attempt:0}
     $('hud').classList.remove('turning')
     readyDrill(s)
   }else sfx('wakeDead')
 }
 // Practice uses the campaign's actual ledge, launch path and timing window.
 function readyDrill(s){
   const n=s.night
   n.drill.attempt++
   skin.value=1;n.opening=false;n.remaining=0
   s.health=100;s.damage=0;s.hurt=0;s.yaw=PI;s.pitch=.105
   p.copy(bait);e.copy(bait);e.z+=6.15
   s.direction=earl.root.rotation.y=0
   stage(s,'hunt')
 }
 function stage(s,next){
   const n=s.night
   if(n.stage==='pounce')n.airTime=n.age
   n.launched=n.stage==='pounce'
   n.stage=next;n.age=0;s.routeTimer=0;s.path.length=0
   if(next==='circle'){
     n.flank=(e.x-p.x)*Math.cos(s.yaw)+(e.z-p.z)*Math.sin(s.yaw)>0?1:-1
     n.turnAt=0
     sfx('snarl')
   }
   if(next==='sniff'){n.armed=false;sfx('sniff')}
   if(next==='windup'){dodge.lock(s);sfx('snarl')}
   else if(next!=='pounce')n.dodge=null
   if(next==='land'){
     if(n.launched&&n.floor===roofY)e.y=floorY(e.z)
     sfx('land')
   }
   if(next==='pounce')sfx('lunge')
 }
 function contact(s,zone,id){
   const n=s.night
   if(!ready(n))return
   if(zone==='head'&&(id===0||id===2)){
     if(n.stage==='pounce')e.y=n.floor===roofY?floorY(e.z):0
     n.downed++;n.remaining=revive
     n.armed=true;s.enemyHP=0;s.pressure=Math.min(90,s.pressure+18)
     s.stun=0;s.impact=null;s.shake=.071
     stage(s,'down');sfx('deadHit')
     toast('HEADSHOT   /   15 seconds to move',1.42)
   }else{
     sfx('hit')
     toast(id===1?'Melee won’t stop him. Shoot his head.':'Body hits won’t stop him. Aim for the head.',1.04)
   }
 }
 // Replan independently on each level. The feet of both actors must cross
 // the actual end of the ramp, never the wall below an elevated point.
 function pursue(s,dt){
   const f=zone(e),to=zone(p)
   let goal=p,test=ground
   if(s.night.routing!==f*3+to){
     s.night.routing=f*3+to
     s.routeTimer=0;s.path.length=0
   }
   if(!f&&to)goal=foot
   if(f){test=high;if(!to)goal=rail}
   if(!f&&to&&distance(e,foot)<.86){goal=top;test=null}
   else if(f===1&&!to){goal=foot;test=null}
   if(test){
     s.routeTimer-=dt
     if(s.routeTimer<=0||!s.path.length){
       s.path=route(goal,test)
       s.routeTimer=.42
     }
     while(s.path.length&&distance(e,s.path[0])<.23)s.path.shift()
     if(s.path.length)goal=s.path[0]
   }
   const v=goal.clone().sub(e).setY(0)
   const amount=Math.min(v.length(),dt*(f===1?5.46:5.94))
   if(amount<.002)return 0
   v.normalize()
   const old=e.clone()
   climb(e,v.x*amount,v.z*amount,(x,z)=>canGo(x,z,true))
   if(distance(p,e)<.75&&Math.abs(p.y-e.y)<.8)e.copy(old)
   const len=distance(old,e)
   if(len<.003){s.routeTimer=0;return 0}
   s.direction=bearing(v)
   earl.root.rotation.y+=arc(s.direction-earl.root.rotation.y)*(1-Math.exp(-dt*17))
   s.enemyPhase+=len*2.89
   const step=Math.floor(s.enemyPhase/PI)
   if(step!==s.night.step&&distance(p,e)<10)sfx('foot')
   s.night.step=step
   return Math.min(1.14,len/(5.38*dt))
 }
 // A raised edge is a directional threat. He can still close from
 // outside the guard or when the player puts the blade down.
 function threatened(s,d){
   if(d>8.3||s.vault||s.cover||s.orbit||Math.abs(p.y-e.y)>1.09)return false
   if(!(s.guarding||s.held==='saw'&&s.shot>.025))return false
   const facing=((e.x-p.x)*Math.sin(s.yaw)-(e.z-p.z)*Math.cos(s.yaw))/Math.max(d,.001)
   if(facing<(s.held==='saw'?.14:.38))return false
   return unobstructed(e.clone().add(V(0,1.1,0)),p.clone().add(V(0,1.11,0)))
 }
 function circle(s,d,dt){
   const n=s.night
   const old=e.clone(),radius=s.held==='saw'?4.36:3.51
   const radial=clamp((radius-d)*1.63,-2.7,3.64)
   const lane=d<radius-.84?1.45:3.27
   const out=e.clone().sub(p).setY(0).normalize()
   const vx=out.x*radial-out.z*n.flank*lane
   const vz=out.z*radial+out.x*n.flank*lane
   climb(e,vx*dt,vz*dt,(x,z)=>canGo(x,z,true))
   const amount=distance(old,e)
   if(n.age>=n.turnAt&&amount<dt*.91){n.flank*=-1;n.turnAt=n.age+.44}
   s.direction=earl.root.rotation.y=Math.atan2(out.x,out.z)
   s.enemyPhase+=amount*3.72
   return Math.min(.69,amount/(dt*5.5+.00001))
 }
 // Don't interrupt a sprint with a prompt for a charge that would
 // immediately hit the ramp, a parked car or a rooftop vent.
 function clearRun(d){
   const onRoof=level(e)
   for(let offset=.105;offset<d;offset+=.105){
     const k=offset/d,x=e.x+(p.x-e.x)*k,z=e.z+(p.z-e.z)*k
     if(onRoof?!high(x,z):!ground(x,z)||z<baseZ&&lane(x)&&e.z>=baseZ)return false
   }
   return true
 }
 function launch(s,dt){
   const n=s.night
   const horizon=clamp(n.age/n.span,0,1)
   const travel=(horizon-n.travel)*n.length
   n.travel=horizon
   const count=Math.ceil(travel/.115)
   for(let i=0;i<count;i++){
     const x=e.x+n.lock.x*travel/count,z=e.z+n.lock.z*travel/count
     if(n.floor===roofY&&edge(x,z)){
       stage(s,'drop')
       n.origin=e.clone();n.origin.y=n.floor+Math.sin(horizon*PI)*.77
       n.rush=clamp(n.length/n.span*.44,3.6,6.3)
       s.shooting=s.aiming=false;s.pendingSwing=null
       sfx('plunge');$('hud').classList.add('plunge')
       return 0
     }
     // Surviving contact, hitting a wall or missing on flat ground
     // never counts as a finish, even if the player is next to a wall.
     if(n.floor===roofY?!high(x,z)&&!edge(x+n.lock.x*.55,z+n.lock.z*.55):!ground(x,z)||z<baseZ&&lane(x)&&e.z>=baseZ){
       e.y=n.floor;stage(s,'land');return 0
     }
     if(Math.hypot(x-p.x,z-p.z)<1.65&&threatened(s,distance(e,p))){
       e.y=n.floor;stage(s,'land');sfx('blade');toast('Deflected',.82)
       return 0
     }
     if(n.dodge?.result!=='clear'&&Math.hypot(x-p.x,z-p.z)<.85&&Math.abs(p.y-n.floor)<1){
       e.y=n.floor;stage(s,'land');hurt(34)
       return 0
     }
     e.x=x;e.z=z
   }
   e.y=n.floor+Math.sin(horizon*PI)*.77
   if(horizon>=1){n.misses++;e.y=n.floor;stage(s,'land')}
   return 0
 }
 function advance(s,dt){
   const n=s.night,step=n.stage
   n.age+=dt
   if(n.drill){
     if(step==='hunt'&&n.age<1.3)return 0
     if(step==='land'){
       if(n.age>.84)readyDrill(s)
       return 0
     }
     if(step==='pounce')n.drill.last=n.dodge?.result||'late'
   }
   if(step==='drop'){
     const t=n.age
     e.copy(n.origin).addScaledVector(n.lock,n.rush*t)
     e.y=Math.max(.04,n.origin.y+.76*t-5.81*t*t)
     if(e.y<=.04){
       s.pressure=100;s.enemyHP=0;sfx('bus')
       finish(true)
     }
     return 0
   }
   if(step==='rise'||step==='down'){
     n.remaining=Math.max(0,n.remaining-dt)
     if(step==='down'&&n.remaining<=riseLength+1e-6){
       stage(s,'rise');n.age=riseLength-n.remaining;sfx('wakeDead')
     }
     if(n.stage==='rise'&&n.opening)skin.value=ease(n.age/riseLength)
     if(n.remaining<=.000001){
       skin.value=1;n.remaining=0;s.enemyHP=100
       if(n.opening){
         $('hud').classList.remove('turning')
         toast('Shoot his head to buy time. Run for the west ramp.',3.2)
       }
       n.opening=false;stage(s,'hunt');n.cooldown=.2
     }
     return 0
   }
   if(step==='pounce')return launch(s,dt)
   if(step==='land'){
     if(n.age>=.93){stage(s,'hunt');n.cooldown=.29}
     return 0
   }
   if(step==='windup'){
     if(threatened(s,distance(e,p))){stage(s,'circle');return 0}
     if(n.age>=launchTime){
       stage(s,'pounce');n.travel=0;n.floor=e.y
       n.length=clamp(n.range+3.27,4.43,9.64);n.span=.433+.028*n.length
     }
     return 0
   }
   n.cooldown=Math.max(0,n.cooldown-dt)
   const d=distance(p,e)
   if(step==='sniff'){
     earl.root.rotation.y=s.direction+.49*Math.sin(n.age*3.78)
     if(n.age>=n.sniff||d<4.35){stage(s,'hunt');sfx('lunge')}
     return 0
   }
   if(threatened(s,d)){
     if(step!=='circle')stage(s,'circle')
     return circle(s,d,dt)
   }
   if(step==='circle'){stage(s,'hunt');n.cooldown=.19}
   if(d<11)n.armed=true
   if(d>=17.6&&n.armed){stage(s,'sniff');return 0}
   if(d<6.36&&Math.abs(e.y-p.y)<.35&&!n.cooldown&&!s.vault&&
     unobstructed(e.clone().add(V(0,1.04,0)),p.clone().add(V(0,1.04,0)))){
     if(zone(e)===1||zone(p)===1){
       if(d<1.24){hurt(22);stage(s,'land');return 0}
     }else if(zone(e)===zone(p)&&clearRun(d)){
       n.range=d;n.lock.copy(p).sub(e).setY(0).normalize()
       s.direction=earl.root.rotation.y=bearing(n.lock)
       stage(s,'windup')
       return 0
     }
   }
   return pursue(s,dt)
 }
 function frame(s){
   const n=s.night
   let point,focus
   if(n.opening){
     const t=n.age/2.5,k=ease((t-.1)/.82)
     point=V(e.x+1.57-k*.97,.79+k*.86,e.z+.37+1.19*k)
     focus=V(e.x,.19+k*1.22,e.z-.29+.47*k)
     cam.fov=innerWidth<innerHeight?69:49
   }else if(n.stage==='drop'){
     point=n.origin.clone().addScaledVector(n.lock,5.84).add(V(n.lock.z*3.6,0,-n.lock.x*3.6))
     point.y=3.39-.77*n.age
     focus=e.clone().add(V(0,.69,0))
     cam.fov=innerWidth<innerHeight?78:53
   }else return false
   cam.position.copy(point);cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld()
   return true
 }
 function ui(s,project){
   const n=s.night,place=zone(p),pin=$('roofPin'),d=distance(e,p)
   const rush=n.stage==='windup'||n.stage==='pounce'
   const status={circle:'FLANKING',rise:'REANIMATING',down:'REGENERATING',sniff:'SNIFFING',hunt:'HUNTING',land:'RECOVERING',windup:'LOCKED ON',pounce:'LUNGING',drop:'OVER THE EDGE'}
   const off=n.opening||n.stage==='drop'
   board.hidden=off;dodge.ui(n)
   board.dataset.danger=rush?'1':'0'
   $('nightStage').textContent=status[n.stage]
   $('nightValue').textContent=n.remaining?n.remaining.toFixed(1)+' s':n.stage==='sniff'?Math.max(0,n.sniff-n.age).toFixed(1)+' s':Math.round(d)+' m'
   const progress=n.remaining?n.remaining/15:n.stage==='sniff'?1-n.age/n.sniff:rush?n.stage==='pounce'?1:n.age/launchTime:1-d/32
   $('nightBar').style.width=clamp(progress,0,1)*100+'%'
   $('state').textContent='NIGHTMARE  /  '+n.downed+' DOWN'+(n.downed===1?'':'S')
   const close=distance(p,bait)<2.8
   $('task').textContent=place===0?'Reach the west ramp':place===1?'Climb to the roof':close?'Dodge at the edge':'Reach the open edge'
   $('extra').textContent=place===2?close?'Hit A or D when the ring reaches gold.':'Follow the lights or try another ledge.':'Headshot buys 15 seconds'
   if(n.stage==='circle')$('extra').textContent='He’s circling. Face him to keep him back.'
   if(n.drill){
     $('state').textContent='SIDESTEP  /  TRY '+n.drill.attempt
     $('task').textContent=n.stage==='land'?(n.drill.last==='early'?'Too early':'Too late'):n.stage==='hunt'?'Watch the white ring':'Dodge at the edge'
     $('extra').textContent=n.stage==='land'?'Resetting the charge…':'Press A or D once on gold'
   }
   const to=place===0?foot:bait
   pin.hidden=off||rush||distance(p,to)<1.48
   if(!pin.hidden){
     project(pin,to.clone().add(V(0,1.35,0)),true)
     pin.textContent=(place===0?'↑ RAMP':'↓ LEDGE')+'   '+Math.round(distance(p,to))+' M'
   }
   const marker=$('marker')
   project(marker,e.clone().add(V(0,n.stage==='down'?.87:2.26,0)),true)
   marker.style.setProperty('--mark',n.remaining?'#e5dd93':'#ff4827')
   if(!n.remaining&&d<2.7)marker.hidden=true
   $('weapons').innerHTML=['1 PISTOL','2 WRENCH',s.loot?'3 SHOTGUN':''].map((w,i)=>s.weapon===i?'<b>'+w+'</b>':w).filter(Boolean).join(' · ')
 }
 return {reset,advance,frame,contact,ui,skin,ready,climb,low,dodge}
}
