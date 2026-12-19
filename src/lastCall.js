import {T,V,group,box,cyl,mat,PI,distance,clamp} from './graphics.js'
import {reachHand} from './motion.js'
import {sfx,lager} from './audio.js'
import lines from './banter.json'
import {at,routes} from './watchParty.js'

const ease=n=>{n=clamp(n,0,1);return n*n*(3-2*n)}
const $=id=>document.getElementById(id)
export function lastCall(scene,player,people,plan,cam,say,toast){
 const p=player.root.position,girls=[people[8],people[9]],maggie=people[10]
 const pint=group(scene),ale=group(pint),glass=mat(0xc8e3dd,{transparent:true,opacity:.32,shininess:92,depthWrite:false})
 cyl(pint,glass,0,0,0,.052,.224,.074,24)
 cyl(pint,glass,0,-.11,0,.057,.018)
 cyl(ale,0xea8811,0,.094,0,.051,.188,.068,24)
 cyl(ale,0xffedcc,0,.193,0,.068,.024,.07,24)
 ale.position.y=-.098
 const prop=group(scene,-17.07,1.284,-7.491)
 for(const z of [-.04,.037])box(prop,0xfbf9fa,0,0,z,.268,.009,.018)
 const spot=new T.PointLight(0xffd0a1,0,2.6)
 scene.add(spot)
 const hud=$('hud')
 const seat=()=>p.z< -1.82&&p.z> -3.88&&p.x> -6.12&&p.x<4.82
 const talk=(s,a,k)=>{say(a,k,lines[k]);s.heckle=Math.max(s.heckle,6)}
 function reset(s){
   Object.assign(s,{beers:0,cash:30,order:0,drunk:false,invited:false,ready:false,slow:false,scene:null,
     driftX:0,driftY:0,partyAge:0,dizzy:0,air:0,channel:'',program:null})
   for(const a of people){a.inviting=a.serving=false;a.forecast=null;a.reaction=0}
   prop.visible=pint.visible=false;spot.intensity=0
   hud.classList.remove('interlude','tipsy','focusMode')
   $('world').style.filter='';$('brace').hidden=true;$('brace').textContent='FOCUS'
   $('skipScene').hidden=true
 }
 function offer(s){
   if(s.alarm!==null||s.carrying||s.scene)return null
   if(s.drunk&&s.invited&&girls.some(a=>distance(p,a.pos)<2.42&&plan.clear(p,a.pos)))return {kind:'party',label:'Party with Kat & June'}
   if(s.beers<5&&seat())return s.order>0?{kind:'beer',label:'Buy beer  $6   /   $'+s.cash+' left'}:{kind:'talk',label:'Talk to Maggie  •  Bar'}
   return null
 }
 function choose(s,kind){
   if(kind==='talk'){
     s.order=8;talk(s,maggie,'talk')
     maggie.path=[];maggie.angle=0
     return
   }
   s.aiming=false;s.scan=false;s.duck=false;s.order=0;s.velocity.set(0,0,0)
   s.scene={kind,t:0,length:kind==='beer'?3.48:7.8,origin:p.clone(),yaw:s.yaw}
   if(kind==='beer'){
     s.cash-=6
     talk(s,maggie,s.beers===4?'fifth':'thanks')
     maggie.serving=true
   }else{
     sfx('door')
     s.scene.start=girls.map(a=>a.pos.clone())
   }
 }
 function complete(s){
   const b=s.scene
   if(!b)return
   s.scene=null;s.pitch=.12;s.boom=4
   if(b.kind==='beer'){
     s.beers++;s.yaw=0;maggie.serving=false
     if(s.beers===5){s.drunk=true;toast('Five deep   /   Unsteady aim',3.4)}
     else{toast('Sunny Hound   /   '+s.beers+' of 5   •   $'+s.cash+' left');s.order=9}
   }else{
     s.drunk=false;s.ready=true;s.slow=true;s.invited=false;s.dizzy=0
     p.set(-16.79,0,-5.79);s.yaw=1.31
     for(const [i,a] of girls.entries()){
       a.inviting=false;a.pos.set(-17.66+i*1.57,0,-4.64+i*.58)
       a.path=plan.route(a.pos,at(routes[a.i][0]));a.stop=0;a.wait=9
     }
     toast('Bullet time unlocked   /   F or FOCUS',4)
     talk(s,'CROTCH','after');sfx('scan')
   }
   pint.visible=prop.visible=false;spot.intensity=0
 }
 function frame(s,dt){
   s.order=Math.max(0,s.order-dt)
   if(!seat()||s.alarm!==null)s.order=0
   if(s.scene){
     const b=s.scene
     b.t+=dt
     if(b.kind==='beer'&&!b.gulp&&b.t>1.67){b.gulp=true;lager()}
     if(b.t>=b.length)complete(s)
     return
   }
   s.dizzy=s.drunk?Math.min(1,s.dizzy+dt):0
   s.driftX=s.dizzy*(.109*Math.sin(s.air*1.94)+.069*Math.sin(s.air*3.08))
   s.driftY=s.dizzy*(.083*Math.sin(s.air*2.28)+.037*Math.cos(s.air*3.24))
   if(s.drunk&&s.alarm===null){
     s.partyAge+=dt
     for(const [i,a] of girls.entries()){
       a.inviting=true
       const d=distance(a.pos,p)
       if(d>1.76||!plan.clear(a.pos,p)){
         a.repath-=dt
         if(a.repath<=0){
           a.path=plan.route(a.pos,p);a.repath=.47
         }
         plan.follow(a,2.26,dt)
       }else{
         a.moving=false
         a.angle=Math.atan2(p.x-a.pos.x,p.z-a.pos.z)
         if(!s.invited&&s.partyAge>2.5){
           s.invited=true;talk(s,a,'invite')
         }
       }
     }
   }else for(const a of girls)a.inviting=false
 }
 function serving(s,dt){
   maggie.pos.x+=(clamp(p.x,-5.37,4.27)-maggie.pos.x)*(1-Math.exp(-5*dt))
   maggie.pos.z=-5.27
   maggie.step+=dt*8;maggie.moving=Math.abs(maggie.pos.x-p.x)>.4
   maggie.angle=maggie.yaw=0
 }
 function cinematic(s,dt){
   const b=s.scene,t=b.t
   const beer=b.kind==='beer'
   const rush=!beer?ease((t-4.06)/1.04)*(1-ease((t-5.67)/.49)):0
   const lift=beer?ease((t-.97)/.89)*(1-ease((t-2.49)/.69)):0
   const spread=beer?ease((t-.24)/.48)*(1-ease((t-2.98)/.5)):0
   const walk=!beer&&t>1.21&&t<3.04
   s.strideSpeed=walk?.54:0
   pint.visible=beer
   if(beer){
     serving(s,dt)
     player.root.rotation.y=0
     spot.position.set(p.x+.33,1.99,p.z-.9);spot.intensity=.79
   }else if(t<3.05){
     const k=ease((t-1.2)/2.3)
     p.copy(b.origin).add(V(-.74,0,1.56).multiplyScalar(k))
     player.root.rotation.y=-b.yaw+(2.77+b.yaw)*ease(t/.96)
     for(const [i,a] of girls.entries()){
       a.pos.copy(b.start[i]).lerp(b.origin.clone().add(V(i?1:-1,0,.69)),ease(t/.88))
       a.pos.x-=k*.69;a.pos.z+=k*1.9
       a.yaw=Math.atan2(p.x-a.pos.x,p.z-a.pos.z)+k*1.65
       a.moving=walk;a.step=t*7
     }
   }else{
     p.set(-17.07,0,-6.715);player.root.rotation.y=0
     for(const [i,a] of girls.entries()){
       a.pos.set(-17.61+i*1.81,0,-4.99-i*.45)
       a.yaw=i?-2.45:2.85;a.moving=false
     }
     prop.visible=t<5.48
     if(!b.sting&&t>5.31){sfx('scan');b.sting=true}
     spot.position.set(-16.61,1.91,-7.61);spot.intensity=t>5.35&&t<5.65?5:.56
   }
   player.root.visible=true
   player.pose({dt,time:s.air,phase:t*7,speed:walk?.51:0,equip:3,duck:rush*.045})
   player.grip.visible=false
   const {limbs,upper,head}=player
   upper.rotation.x+=lift*.147-rush*.698
   head.rotation.x+=lift*.16-.35*rush
   head.rotation.y+=beer?.12*lift:.27*Math.sin(3.19*t)
   if(beer){
     reachHand(limbs[1],V(.256-.146*lift,.288+.315*lift,-.469+.204*lift),spread)
     reachHand(limbs[0],V(-.277,.182,-.461),.72)
     const wrist=limbs[1].hand.getWorldPosition(V()).add(V(-.057,.045,-.047))
     pint.position.set(p.x+.31,1.295,-4.42+ease(t/.6)*.52)
     pint.position.lerp(wrist,ease((t-.4)/.49))
     pint.rotation.x=lift*1.19
     ale.scale.y=1-.92*ease((t-1.78)/.79)
   }else{
     for(const arm of limbs)reachHand(arm,V(arm.s*.282,.619,-.249),rush)
   }
   cam.fov=innerWidth<innerHeight?73:49
   if(beer&&t<.64){
     cam.position.set(p.x-1.02,1.73,-2.35);cam.lookAt(maggie.pos.x,1.41,-5.09)
   }else if(beer){
     cam.position.set(p.x+1.18-t*.14,1.722,p.z-1.24)
     cam.lookAt(p.x+.05,1.439,p.z-.07)
   }else if(t<3.05){
     cam.position.set(p.x+1.04,1.93,p.z+3.03)
     cam.lookAt(p.x,1.28,p.z+.18)
   }else if(t<5.8){
     cam.position.set(-15.42-.1*(t-3),1.82,-7.4)
     cam.lookAt(-17.08,1.36,-7.03)
   }else{
     cam.fov=49-ease((t-5.8)/1.83)*16
     cam.position.set(-16.67,1.68,-7.71)
     cam.lookAt(-17.08,1.59,-6.56)
   }
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function ui(s){
   const b=s.scene
   hud.classList.toggle('interlude',!!b);hud.classList.toggle('tipsy',s.drunk&&!b)
   hud.classList.toggle('focusMode',s.slow)
   $('brace').hidden=!s.ready;$('brace').textContent=s.slow?'REALTIME':'FOCUS'
   $('skipScene').hidden=!b
   $('rounds').hidden=s.alarm!==null||!!b
   $('rounds').textContent=s.ready?(s.slow?'BULLET TIME   /   0.32×':'FOCUS READY'):(s.beers===5?'FIVE DEEP':'$'+s.cash+'    /    '+s.beers+(s.beers===1?' BEER':' BEERS'))
   $('cutTitle').hidden=!b
   if(b){
     $('cutTitle').textContent=b.kind==='beer'?'SUNNY HOUND   /   ROUND 0'+(s.beers+1):b.t<3.05?'AFTER HOURS':b.t<5.8?'WOMEN’S ROOM':'SUDDEN CLARITY'
     const fade=b.kind==='beer'?0:clamp(1-Math.abs(b.t-3.05)/.28,0,1)
     $('feedback').style.background='rgba(0,0,0,'+fade+')'
   }else $('feedback').style.background=''
   $('cross').style.left=50+s.driftX*50+'%'
   $('cross').style.top=50+s.driftY*50+'%'
 }
 return {reset,offer,choose,frame,complete,serving,cinematic,ui}
}
