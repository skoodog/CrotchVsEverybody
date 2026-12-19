import {T,V,clamp,distance,PI,mesh,lit,halo,lamp,textures,group,box,cyl,shade} from './graphics.js'
import {initializeController,drive,frameCamera} from './controller.js'
import {checkout} from './checkout.js'
import {groceryBag,grab,struggle,canGrab,answer} from './bag.js'
import {scars} from './scars.js'
import {findCover,takeCover,leaveCover,driveCover} from './cover.js'
import {collapse} from './fall.js'
import {debris} from './debris.js'
import {ignition} from './pyro.js'
import {cinema} from './film.js'
import {showcase} from './showcase.js'
import {actor,loadMechanic} from './actors.js'
import {swingAssist,takeHit} from './impacts.js'
import {backRoom} from './backroom.js'
import {loadSeats} from './shed.js'
import {getaway} from './getaway.js'
import {plaza} from './plaza.js'
import {calls} from './growl.js'
import {sfx,engine,crunch,crinkle,tune,quietBay,quietParty,muteGrowl,growl} from './audio.js'
import {voiceTrack} from './lines.js'
import {searchMode} from './savvy.js'
import {stock} from './stock.js'
import {inShop,entrance} from './pawn.js'
import {surprise} from './ambush.js'
import {nightmare} from './nightmare.js'
import {lastLaugh} from './defeat.js'
import {addPressure,closeBill,instrument} from './revenge.js'
const $=id=>document.getElementById(id), sin=Math.sin,cos=Math.cos
const escapePoint=V(2.15,1.2,18.39),tankPoint=V(12.73,.68,-6.68)
const tools=['9 mm pistol','Pipe wrench','12 gauge','Plastic bag']
const finishes=[
 {name:'Final notice',rating:2,line:'One way to stop the collection calls.'},
 {name:'Percussive maintenance',rating:4,line:'He said the parts were extra.'},
 {name:'Full spread',rating:3,line:'That ought to clear the blockage.'},
 {name:'Going down',rating:5,line:'The lift was due for inspection.'},
 {name:'Premium unleaded',rating:5,line:'There goes the security deposit.'},
 {name:'Paper or plastic?',rating:5,line:'He always said the bag was extra.'}
]
const boxHit=new T.Box3(),probe=new T.Ray(),hit=V()
export function timeText(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}

export async function createGame(end){
 const el=$('world')
 const renderer=new T.WebGLRenderer({canvas:el,antialias:false,powerPreference:'high-performance',alpha:false})
 const render=cinema(renderer)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(56,1,.041,151)
 const [tex,seats,mechanic]=await Promise.all([textures(),loadSeats(),loadMechanic()])
 tex.seven=seats
 const world=plaza(scene,tex),player=actor(scene,tex.jacket,false,tex.iron,tex),earl=actor(scene,tex.mechanic,true,null,mechanic)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.traverse(o=>{if(o.isMesh&&o.material.isMeshPhongMaterial&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}})
 const p=player.root.position,e=earl.root.position,keys=new Set()
 const dialogue=voiceTrack($('earlLine')),dial=instrument($('revenge'))
 const plastic=groceryBag(scene)
 const marks=scars(scene,world.surfaces)
 const pyro=ignition(scene,tankPoint),debrisFX=debris(scene,world.panes)
 const hitLight=lamp(scene,0,0,0,0xff9138,0,6),flare=halo(scene,0,0,0,0xff921d,1)
 const table=backRoom(world.door,renderer,tex,()=>{
   clear();p.set(21.6,0,-12.97);s.yaw=-PI/2;s.pitch=.11;s.active=null
   s.velocity.set(0,0,0);s.strideSpeed=0;s.aim=0;zoom=0;player.root.rotation.y=-s.yaw
   camera(0);interfaceFrame();toast('Busted.  /  Turn around.',4.2)
 })
 const ride=getaway(scene,tex,world,player,cam,trip=>{s.trip=trip;finish(true)})
 const nights=nightmare({scene,tex,player,earl,cam,route,canGo,hurt,toast,unobstructed,finish})
 const savvy=searchMode(scene,world,player,earl,cam,select,toast,clearSight)
 const claim=checkout(scene,p,e,earl,select,toast,clearSight)
 const ambush=surprise(p,e,earl,canGo,clearSight,dialogue,burst,kill,alertEarl,toast)
 const defeat=lastLaugh(cam,player,earl,hitLight,canGo,$('hud'))
 const front=V(),side=V(),particles=[],trace=mesh(new T.CylinderGeometry(.009,.009,1,5),lit(0xffd499))
 scene.add(trace)
 const effects=group(scene),map=$('map').getContext('2d')
 const items=[
   ['lift',world.panel,'Service lift'],['tank',tankPoint,'Fuel drum'],['phone',V(-6.33,1,-3.54),'Call bay 02'],
   ['paper',world.receipt.position,'Take original invoice'],['loot',world.loot.position,'Take shotgun'],['kit',world.kit.position,'First aid'],
   ['escape',escapePoint,'Drive the getaway']
 ].map(([id,pos,label])=>{
   const node=document.createElement('div');node.className='interest';$('points').append(node)
   return {id,pos,label,node}
 })
 let s,zoom=0,tracking=false,quality=1,frames=0,spent=0,stick=[0,0]
 const presets=['Auto','Fidelity','Performance']
 let preset=0
 try{preset=Math.max(0,presets.indexOf(localStorage.getItem('cc-render')))}catch{}
 function renderMode(advance=false){
   if(advance){
    preset=(preset+1)%presets.length;quality=1;spent=frames=0
    try{localStorage.setItem('cc-render',presets[preset])}catch{}
    resize()
   }
   return presets[preset]
 }
 // Keep one skeleton and controller when changing geometry. Hair cards are
 // shaded against the scalp and need no additional shadow pass.
 player.head.getObjectByName('Hairline').castShadow=false
 const resize=()=>{
  player.garment.userData.detail(preset===2||preset===0&&quality<.78)
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  const pixels=[2640000,8294400,1260000][preset]
  const dpr=Math.min(preset===1?Math.max(devicePixelRatio,1.26):devicePixelRatio,2,Math.sqrt(pixels/innerWidth/innerHeight))
  renderer.setPixelRatio(dpr*quality)
  renderer.setSize(innerWidth,innerHeight,false)
 }
 window.addEventListener('resize',resize);resize()
 function reset(nightMode=false,shopStart=false,practice=false){
   s={...initializeController(),pressure:0,blows:0,brace:0,cover:null,pump:0,rest:0,memory:V(),lost:0,search:0,everAlert:false,time:0,crouch:0,lateral:0,forward:1,impact:null,stun:0,limp:0,badArm:0,retreat:0,strike:'',yaw:.168,pitch:.128,health:100,enemyHP:100,weapon:0,ammo:[12,0,4],reload:0,shot:0,phase:0,enemyPhase:0,patrol:0,wait:3,attack:0,alert:false,duck:false,loot:false,paper:false,kit:false,lift:0,call:'',callTime:0,tank:true,hurt:0,dead:0,aim:0,kick:0,enemyKick:0,shake:0,tracer:0,hit:0,glow:0,toast:0,shooting:false,aiming:false,found:false,running:true,path:[],routeTimer:0,miss:0,damage:0,shots:0,anger:0,active:null,direction:PI}
   clear();table.reset();ride.reset();player.grip.visible=true;defeat.reset();plastic.reset();dialogue.reset();dial(s,0)
   $('hud').classList.remove('clean')
   zoom=0;p.set(5.12,0,16.35);e.set(9.62,0,-3.87)
   for(let g of [world.loot,world.receipt,world.kit,world.barrel])g.visible=true
   world.lift.position.y=world.liftBox.min.y=1.76;world.liftBox.max.y=3.26
   hitLight.intensity=0;trace.visible=flare.visible=false;pyro.reset();debrisFX.reset();marks.reset()
   $('toast').hidden=true;$('area').textContent='The $10,000 Fix';$('location').style.opacity=1
   $('hints').innerHTML='<span><kbd>W A S D</kbd> MOVE</span><span><kbd>RMB</kbd> AIM</span><span><kbd>LMB</kbd> ATTACK</span><span><kbd>F</kbd> COVER</span><span><kbd>Q</kbd> SWAP</span><span><kbd>T</kbd> TAUNT</span><span><kbd>E</kbd> USE</span>'
   particles.length=0;effects.clear()
   nights.reset(s,nightMode);savvy.reset(s);claim.reset(s)
   if(shopStart&&!nightMode){p.set(26.8,0,2.52);s.yaw=0;s.pitch=.105;s.welcome=true;claim.locate(s)}
   if(shopStart==='shed'&&!nightMode){p.set(21.95,0,-12.97);s.yaw=PI/2;s.pitch=.05}
   if(!nightMode)$('hints').insertAdjacentHTML('afterbegin','<span><kbd>TAB</kbd> SAVVY</span>')
   if(practice){p.set(2.77,0,17.49);s.yaw=-2.17}
   player.root.rotation.y=-s.yaw;earl.root.rotation.y=s.night?.drill?0:PI
   player.pose({});earl.pose({viral:s.night});camera(0);interfaceFrame()
   if(practice)startCar(true)
 }
 function orbitEnd(){
   if(s?.orbit){s.yaw=s.orbit.yaw;s.pitch=s.orbit.pitch;s.orbit=null}
 }
 function release(key){if(key==='KeyV')orbitEnd();keys.delete(key)}
 function clear(){
   defeat.silence();muteGrowl();quietParty();engine(null)
   dialogue.stop();quietBay();world.tv.pause();orbitEnd();keys.clear();stick=[0,0];tracking=false
   if(s){s.shooting=false;s.aiming=false
     if(s.cover){s.cover.pending=false;s.cover.pop=0}
   }
 }
 function toast(message,life=3){$('toast').textContent=message;s.toast=life;$('toast').hidden=false}
 function look(x,y){
   if(table.active||s.ride||s.night?.drill||s.defeat||s.ambush||s.night?.opening||s.night?.stage==='drop'||s.vault||s.bagging)return
   const k=(s.aiming?.00142:.0025)
   s.yaw+=clamp(x,-220,220)*k;s.pitch=clamp(s.pitch+y*k,-.93,.98)
   tracking=false
 }
 function select(i,held=null){
   if(held&&!s.pack.has(held)||s.ambush)return
   if(i===3&&s.night){toast('Only a headshot can put him down.');return}
   if(s.pendingSwing||s.bagging||i===3&&s.method===5)return
   if(i===3&&!s.bag){claim.locate(s);return}
   if(i===2&&!s.loot){toast('Find the shotgun in the tax office.');return}
   if(i===s.weapon&&held===s.held)return
   s.held=held;s.guard=0;s.guarding=false;tracking=false
   if(s.cover){s.cover.pending=false;s.cover.pop=0}
   if(i===3){leaveCover(s);s.routeTimer=0;crinkle();toast('Look for Earl at work in Bay 01.',2.35)}
   s.weapon=i;s.reload=0;s.pump=0;s.pumpDue=s.wantLoad=false;s.shot=.18;s.kick=s.recoil=0;sfx('reload')
 }
 function reload(){
   if(s.weapon===1||s.weapon===3||s.reload||s.ammo[s.weapon]>=(s.weapon===2?4:12))return
   if(s.pumpDue||s.weapon===2&&s.shot>.092){s.wantLoad=true;return}
   s.reload=s.weapon===2?(4-s.ammo[2])*.4425:1.12
   sfx(s.weapon===2?'shell':'reload')
 }
 function press(code){
   if(table.active){table.command(code);return}
   if(s.ride){keys.add(code);ride.press(s.ride,code);return}
   if(s.defeat){
     if((code==='Space'||code==='Enter')&&s.defeat.t>.4)finish(false)
     return
   }
   if(s.night?.stage==='drop')return
   if(s.bagging){answer(s,code);return}
   if(s.night?.dodge&&nights.dodge.press(s,code))return
   if(s.night?.drill)return
   keys.add(code)
   if(s.night?.opening)return
   if(s.vault)return
   if(ambush.command(s,code)){tracking=false;return}
   if(code==='Tab'){savvy.switchMode(s);return}
   if(code==='Digit5'){
     if(s.pack.has('quiet'))select(0,'quiet')
     else toast('Use Savvy Mode behind the Lucky 7 register.',2)
     return
   }
   if(code==='Digit6'){
     const rack=[...s.pack].filter(k=>k!=='quiet')
     if(rack.length)select(1,rack[(rack.indexOf(s.held)+1)%rack.length])
     else toast('Visit Lucky 7 Pawn, east of Bay 03.',2)
     return
   }
   if(code==='KeyT'){
     if(dialogue.taunt(s,distance(p,e))){s.welcome=true;if(s.time<5&&$('toast').textContent.startsWith('“Ten grand'))s.toast=0}
     return
   }
   if(code==='KeyF'&&!s.orbit&&!s.pendingSwing&&p.y===0){
     if(s.cover)leaveCover(s)
     else{
       const c=findCover(world,p,s.yaw,canGo)
       if(!c)toast('Face a nearby car, tool chest or wall to take cover.',2.25)
       else {takeCover(s,c);sfx('brace')}
     }
     return
   }
   if(code==='KeyV'||code==='KeyC'||code==='KeyE'&&s.active)leaveCover(s)
   if(code==='KeyV'&&!s.orbit){
    s.orbit={yaw:s.yaw,pitch:s.pitch};s.yaw+=Math.PI+.87;s.pitch=.126
    s.aiming=false;s.shooting=false;tracking=false
   }
   if(code==='KeyX'&&!s.orbit){
     if(s.cover)s.cover.shoulder*=-1
     else s.shoulderTarget*=-1
   }
   if(code==='KeyC')s.duck=!s.duck
   if(code==='KeyH')$('hud').classList.toggle('clean')
   if(code==='KeyQ'){
     const ids=[0,1,...(s.loot?[2]:[]),...(s.bag?[3]:[]),...s.pack]
     const id=ids[(ids.indexOf(s.held||s.weapon)+1)%ids.length]
     if(typeof id==='string')select(stock[id].gun?0:1,id)
     else select(id)
   }
   if(['Digit1','Digit2','Digit3','Digit4'].includes(code))select(+code.slice(-1)-1)
   if(code==='KeyR')reload()
   if(code==='KeyE'&&!s.orbit)interact()
   if(code==='Space')attack()
 }
 function pointer(which,down){
   if(table.active||s.ride||s.night?.drill)return
   if(s.defeat){
     if(which===0&&down&&s.defeat.t>1.35)finish(false)
     return
   }
   if(s.ambush){if(which===0){s.shooting=down;if(down)ambush.command(s,'Space')}return}
   if(s.orbit||s.vault||s.bagging||s.night?.opening||s.night?.stage==='drop')return
   if(which===2){
     s.aiming=down
     if(down&&!s.dead){
      const v=e.clone().sub(p),delta=Math.atan2(v.x,-v.z)-s.yaw
      if(Math.abs(Math.atan2(sin(delta),cos(delta)))<(s.weapon===1?.77:s.cover?.57:.36)&&v.length()<(s.weapon===1?3.5:18)&&(s.cover||clearSight(p,e)))tracking=true
     }else tracking=false
   }else if(which===0){s.shooting=down;if(down)attack()}
 }
 function collides(a,x,z,r,enemy=false){
  if(a.broken||a===world.tankBox&&!s.tank)return false
  if(a===world.liftBox&&enemy&&s.lift===0)return false
  if(a.min.y>1.85||a.max.y<.15)return false
  return x>a.min.x-r&&x<a.max.x+r&&z>a.min.z-r&&z<a.max.z+r
 }
 function canGo(x,z,enemy=false){
   if(x< -24.35||x>33.1||z< -20.07||z>22.52)return false
   return !world.obstacles.some(a=>collides(a,x,z,enemy?.344:.355,enemy))
 }
 function move(v,dx,dz,enemy=false){
   if(canGo(v.x+dx,v.z,enemy))v.x+=dx
   if(canGo(v.x,v.z+dz,enemy))v.z+=dz
 }
 function ray(origin,dir,max=99,r=0,skip=null){
   probe.set(origin,dir)
   let block=null
   for(const a of world.obstacles){
     if(a.broken||a===skip||a===world.tankBox&&!s.tank)continue
     const b=r?boxHit.copy(a).expandByScalar(r):a
     if(!probe.intersectBox(b,hit))continue
     const d=hit.distanceTo(origin)
     if(d<max){max=d;block=a}
   }
   return {d:max,block}
 }
 function unobstructed(from,to){
   const dir=to.clone().sub(from),len=dir.length()
   return !ray(from,dir.normalize(),len-.036).block
 }
 function clearSight(a,b){
   const from=a.clone().setY(1.41+a.y),dir=b.clone().setY(1.31+(b===e||b===p?b.y:0)).sub(from)
   return !ray(from,dir.clone().normalize(),dir.length()-.04).block
 }
 // Replan on a 0.48 m grid only if the direct route is blocked.
 function route(goal,test=(x,z)=>canGo(x,z,true)){
   const step=.48,dx=goal.x-e.x,dz=goal.z-e.z,len=Math.hypot(dx,dz)
   let open=true
   for(let j=.19;j<len;j+=.19)if(!test(e.x+dx*j/len,e.z+dz*j/len)){open=false;break}
   if(open)return [goal.clone()]
   const size=125,N=size*94,prev=new Int32Array(N),q=new Int32Array(N)
   const pos=i=>V((i%size-52)*step,0,(Math.floor(i/size)-43)*step)
   let at=(Math.round(e.z/step)+43)*size+52+Math.round(e.x/step)
   prev.fill(-1);prev[at]=at;q[0]=at
   let best=at,dmin=len,n=1
   for(let k=0;k<n;k++){
     let i=q[k],v=pos(i),d=distance(v,goal)
     if(d<dmin){dmin=d;best=i}
     if(dmin<.4)break
     for(const j of [i+1,i-1,i+size,i-size]){
       if(j<0||j>=N||prev[j]!==-1)continue
       let w=pos(j)
       if(test(w.x,w.z)){prev[j]=i;q[n++]=j}
     }
   }
   const path=[]
   for(let i=best;i!==at;i=prev[i])path.unshift(pos(i))
   return path
 }
 const patrol=[V(10.6,0,-9.5),V(6.3,0,-9.87),V(6.33,0,-3.63),V(9.62,0,-3.87)]
 function ai(dt){
   if(s.dead||s.stun>0||s.cower>0||s.bagging||s.ambush)return 0
   const d=distance(p,e),v=p.clone().sub(e)
   const muzzle=e.clone().setY(1.478)
   const center=p.clone().setY(p.y+Math.max(.62,1.31-.374*s.crouch))
   const visible=unobstructed(muzzle,center)
   const facing=v.dot(V(-sin(s.direction),0,-cos(s.direction)))/Math.max(d,.01)
   const seen=visible&&(s.lost<1.33||facing>-.15||d<3.1)
   const job=s.weapon===3&&s.bag&&!s.alert&&!s.lift&&!s.call
   const atCar=job&&Math.hypot(e.x-3.67,e.z+3.28)<.089
   s.working=!!atCar
   const notice=!s.call&&seen&&(!atCar||facing>-.1)&&(d<(s.duck?1.35:2.5)||facing>.4&&d<(s.duck?3.6:7.3))
   if(!s.alert){
    s.anger=clamp(s.anger+(notice?dt*(s.duck?.38:.74):-dt*.49),0,1)
    if(s.anger>=1)alertEarl()
   }
   let goal=job?V(3.67,0,-3.28):patrol[s.patrol],speed=job?1.76:1.15
   if(s.call){
     goal=s.call==='lift'?V(3.67,0,-5.52):V(11.56,0,-6.68)
     speed=2.15
   }
   if(s.alert){
     speed=s.limp?1.12:2.6
     if(seen&&d<20){
       if(s.lost>.15){s.routeTimer=0;s.attack=Math.max(.65,s.attack)}
       s.memory.copy(p).setY(0);goal=s.memory;s.lastSightHeight=center.y
       s.lost=0;s.search=0
       s.direction=Math.atan2(-v.x,-v.z)
       if(s.retreat>0){
         const k=1.07+.38*cos(s.enemyPhase)*s.limp
         move(e,-v.x/d*k*dt,-v.z/d*k*dt,true)
         s.retreat=Math.max(0,s.retreat-dt);s.enemyPhase+=dt*5.55
         earl.root.rotation.y+=Math.atan2(sin(s.direction-earl.root.rotation.y),cos(s.direction-earl.root.rotation.y))*Math.min(1,dt*9)
         return .48
       }
       s.attack-=dt
       if(s.attack<=0){
         s.attack=(s.badArm?1.87:1.19)+Math.random()*.48;s.enemyKick=1;sfx('enemy')
         const hit=Math.random()<(s.badArm?(s.duck?.23:.46):(s.duck?.52:.77))||d<(s.badArm?2:5)
         if(hit)hurt(12+Math.random()*6)
         else{
           const miss=Math.random()<.5?-.68:.68
           center.x+=v.z*miss/d;center.z-=v.x*miss/d
           const line=center.clone().sub(muzzle).normalize()
           const wall=ray(muzzle,line,d+7)
           center.copy(muzzle).addScaledVector(line,wall.d)
           if(wall.block?.panel)debrisFX.shatter(wall.block,center,line)
           else if(wall.block)strikeSurface(wall.block,muzzle,center,6)
         }
         s.ejectEnemy=true
         tracer(muzzle,center,earl)
       }
       if(d<8)goal=null
     }else{
       // If Earl has already committed to a shot as the player dips away,
       // finish the shot at the last visible position. Never update memory
       // from hidden movement or apply damage through the obstacle.
       if(!s.lost){
         s.routeTimer=0
         if(s.cover&&!visible&&s.attack<=.35&&d<20&&s.lastSightHeight){
           const line=s.memory.clone().setY(Math.min(s.lastSightHeight,.89)).sub(muzzle)
           const wall=ray(muzzle,line.normalize(),d+1)
           if(wall.block&&!wall.block.panel&&wall.block!==world.tankBox){
             const stop=muzzle.clone().addScaledVector(line,wall.d)
             s.attack=s.badArm?1.87:1.24;s.enemyKick=1;s.ejectEnemy=true;sfx('enemy')
             tracer(muzzle,stop,earl);strikeSurface(wall.block,muzzle,stop,9)
           }
         }
       }
       s.lost+=dt
       goal=s.memory
       speed*=.84
       // Search the last contact. Hidden movement cannot move this goal.
       if(distance(e,s.memory)<.79||s.lost>9.6){
         goal=null
         if(!s.search)s.scanStart=s.direction
         s.search+=dt
         s.direction=s.scanStart+Math.sin(s.search*2.33)*1.38
         if(s.search>3.46){
           s.alert=false;s.lost=s.search=s.anger=0
           s.routeTimer=0;s.patrol=0
           toast('Earl lost you. The service bell works again.',2.8)
         }
       }
     }
   }
   let walking=0
   if(goal){
     if(distance(e,goal)<(job?.089:.46)){
       if(s.call){
        if(!s.found){s.found=true;s.callTime=6;toast(s.call==='lift'?'Earl is under the car. Hit the lift switch!':'Earl is by the fuel drum. Shoot the drum!',4)}
        if((s.callTime-=dt)<=0){s.call='';s.found=false;s.routeTimer=0}
       }else if(job){s.direction=0;s.path=[]}
       else if(!s.alert&&(s.wait-=dt)<=0){s.patrol=(s.patrol+1)%patrol.length;s.wait=2.5;s.routeTimer=0}
     }else{
       s.routeTimer-=dt
       if(s.routeTimer<=0||!s.path.length){s.path=route(goal);s.routeTimer=s.alert?.65:2}
       while(s.path.length&&distance(e,s.path[0])<(job&&s.path.length===1?.075:.15))s.path.shift()
       if(s.path.length){
        const dir=s.path[0].clone().sub(e).normalize()
        if(!s.alert||!seen)s.direction=Math.atan2(-dir.x,-dir.z)
        move(e,dir.x*speed*dt,dir.z*speed*dt,true)
        s.enemyPhase+=speed*dt*3.92;walking=speed/3
       }
     }
   }
   const delta=s.direction-earl.root.rotation.y
   earl.root.rotation.y+=Math.atan2(sin(delta),cos(delta))*Math.min(1,9*dt)
   return walking
 }
 function alertEarl(){
   if(s.dead)return
   s.memory.copy(p).setY(0);s.lost=s.search=s.routeTimer=0
   if(s.alert)return
   claim.lost(s)
   s.everAlert=true;s.alert=true;s.call='';s.attack=1.25;s.routeTimer=0;dialogue.queue('sales')
 }
 function hurt(damage){
   if(!s.running||s.dead||s.defeat)return
   s.health=Math.max(0,s.health-damage);s.damage+=damage;s.hurt=.54;s.shake=.051;sfx('hit')
   if(s.health<=0)beginDefeat(false)
 }
 function beginDefeat(preview=true){
   clear()
   if(preview){
     if(s.night){
       s.night.opening=false;s.night.stage='hunt';s.night.remaining=0
       nights.skin.value=1;$('hud').classList.remove('turning')
     }
     p.set(9.64,0,-2.56)
     player.pose({});earl.pose({aim:true,drawn:true})
   }
   s.pendingSwing=null;s.shot=0;s.cover=null;s.health=0
   trace.visible=flare.visible=false;plastic.reset()
   s.defeat=defeat.begin(preview,!!s.night)
   s.defeat.began=s.time
 }
 function playDefeat(dt){
   trace.visible=false
   const d=s.defeat
   const done=defeat.update(d,dt,d.began)
   if(done){finish(false);return}
   world.weather(dt,cam);pyro.update(dt);debrisFX.update(dt,cam)
   drawWorld()
 }
 const sparkGeo=new T.BoxGeometry(.013,.013,.083),dropGeo=new T.SphereGeometry(1,7,5)
 const axisZ=V(0,0,1),velocityDir=V()
 const sparks=[lit(0xff7b1d),lit(0xffe49c),lit(0x75150c),lit(0x410908),lit(0x5b5250),lit(0xada390)]
 function strikeSurface(block,origin,where,count){
   marks.mark(block,origin,where)
   burst(where,count,block.kind==='wall'||block.kind==='desk'?4:0)
 }
 function burst(v,count,type=0){
   for(let i=0;i<(type?count*2:count);i++){
     const m=mesh(type?dropGeo:sparkGeo,sparks[type+Math.round(Math.random())])
     m.position.copy(v);m.rotation.set(Math.random()*5,Math.random()*5,1)
     m.userData={life:.27+Math.random()*.54,v:V(Math.random()-.5,Math.random()-.26,Math.random()-.5).multiplyScalar(type?3:7)}
     if(type){
       m.userData.radius=.003+Math.random()**2*.012
       m.userData.v.addScaledVector(front,.5+Math.random()*.6)
       m.userData.life=.2+Math.random()*.33
     }
     particles.push(m);effects.add(m)
   }
 }
 function tracer(a,b,owner=player){
   s.tracerActor=owner;s.tracerEnd=b
   const path=b.clone().sub(a);trace.position.copy(a).lerp(b,.5)
   trace.quaternion.setFromUnitVectors(V(0,1,0),path.clone().normalize())
   trace.scale.y=path.length();trace.visible=true;s.tracer=.055
 }
 function kill(method){
   if(s.night)return
   if(s.dead)return
   if(method>=3){s.impact=null;s.limp=0;s.badArm=0}
   s.cower=0;s.stealth=!s.everAlert;s.enemyHP=0;s.dead=.001;s.method=method;s.call='';s.alert=false
   s.finishPulse=1;s.shake=.115;s.hit=.26;s.aiming=false;tracking=false
   const impact=method===4?e.clone().sub(tankPoint):e.clone().sub(p)
   impact.y=0
   s.impulse=impact.normalize()
   debrisFX.drop(earl,s.impulse);s.drawn=false
   s.waitForFall=method===3?0:s.impact?.zone==='groin'?.43:s.impact?.zone==='leg'?.18:0
   s.pools=[]
   s.contactShadows=[]
   dialogue.silenceEarl()
   closeBill(s,method,s.customFinish||finishes[method])
   const fin=s.verdict
   if(method===3){crunch('chest',true);sfx('liftDrop')}
   toast(fin.name.toUpperCase()+(s.impact?'   /   '+s.impact.zone.toUpperCase():'')+'   /   BRUTALITY  '+fin.rating+' OF 5',4.2)
   for(let i=0;i<(method===5?0:6);i++){
     const pool=shade(effects,e.x,e.z,.53+Math.random(),.72,.82,.042+i*.0004)
     pool.material.color.set(0x680908);pool.visible=false
     s.pools.push({pool,size:pool.scale.clone(),x:Math.random()*.49-.245,z:Math.random()*.46-.23})
   }
   sfx('hit')
 }
 function blast(){
   s.tank=false;world.barrel.visible=false;s.shake=.19;s.glow=.73;pyro.start()
   flare.position.copy(tankPoint);hitLight.position.copy(tankPoint);sfx('crash');burst(tankPoint,76)
   if(distance(p,tankPoint)<4.4)hurt(62)
   if(!s.running||s.defeat)return
   if(s.night){toast('Fire won’t keep him down.');return}
   if(distance(e,tankPoint)<4.65)kill(4)
   else{alertEarl();toast('Earl was outside the blast. He heard that.')}
 }
 function target(origin,dir,wall,d){
   if(s.night&&!nights.ready(s.night))return null
   if(s.dead||s.orbit||s.vault||s.bagging||s.ambush||s.cover&&!s.cover.ready)return null
   if(s.weapon===3)return canGrab(s,p,e,earl)&&clearSight(p,e)?{zone:'bag'}:null
   const melee=s.weapon===1
   if(melee&&(d>(stock[s.held]?.reach||2.14)||e.clone().sub(p).dot(front)/d<=.1))return null
   if(!clearSight(p,e))return null
   const contact=earl.trace(origin,dir,wall.d,d,s.weapon)
   if(contact){
     const muzzle=p.clone().setY(p.y+1.47-.38*s.crouch).addScaledVector(side,.14)
     if(!melee&&!unobstructed(muzzle,contact.point))return null
     return contact
   }
   if(melee&&!s.aiming)return swingAssist(origin,dir,e)
   return null
 }
 function attack(){
   if(s.night?.opening||s.night?.stage==='drop')return
   if(!s.running||s.ambush||s.defeat||s.shot>0||s.orbit||s.vault||s.bagging)return
   if(s.weapon===3){
     if(s.dead)return
     leaveCover(s)
     const b=clearSight(p,e)&&grab(s,p,e,earl,canGo)
     if(!b){s.shot=.39;crinkle();toast(s.working?'Approach Earl from behind.':'Wait for Earl to start work in Bay 01.',1.45);return}
     s.bagging=b;b.head=earl.head;keys.clear();s.working=false
     $('hud').classList.remove('clean');savvy.switchMode(s,false)
     s.drawn=s.aiming=s.shooting=tracking=false;s.toast=s.stun=s.aim=s.kick=s.cower=0
     s.impact=null;s.velocity.set(0,0,0);s.call='';s.shots++
     s.lean=s.bank=s.load=s.rush=0
     dialogue.stop();dialogue.queue('panic','cry','gurgle')
     return
   }
   if(s.cover&&s.weapon===1)leaveCover(s)
   if(s.cover&&!s.cover.ready){
     if(!s.reload&&s.cover.expose)s.cover.pending=true
     return
   }
   if(s.reload>0){
     if(s.weapon!==2||!s.ammo[2])return
     s.reload=0
   }
   const id=s.weapon,melee=id===1,tool=stock[s.held],quiet=s.held==='quiet'
   if(!melee&&!s.ammo[id])return reload()
   if(s.cover){s.cover.pending=false;s.cover.pop=.24}
   s.shots++;s.kick=1;s.recoil=quiet?.017:[.032,0,.093][id];s.aim=.84;s.shot=tool?.delay||[.246,.56,.72][id]
   if(!melee){s.discharge=!quiet;s.ammo[id]--;s.shake=quiet?.017:id===2?.087:.038;sfx(quiet?'quiet':id===2?'shotgun':'gun')}
   const dir=cam.getWorldDirection(V()),origin=cam.position.clone(),wall=ray(origin,dir)
   const d=Math.max(.01,distance(e,p)),contact=target(origin,dir,wall,d)
   s.strike=contact?.zone||''
   s.strikePoint=melee&&contact?contact.point.clone():null
   if(melee){
     // Keep the chosen zone from the wind-up. Check the distance and cover
     // once more on the frame the wrench reaches the forward part of its arc.
     const glass=wall.block?.panel?wall.block:null
     const point=glass?origin.clone().addScaledVector(dir,wall.d):null
     const pane=point&&distance(point,p)<1.68&&point.y<2.04?glass:null
     if(pane&&!contact)s.strikePoint=point.clone()
     s.pendingSwing={time:tool?tool.delay*.34:.177,contact,start:e.clone(),pane,point,dir}
     if(tool)sfx(s.held==='saw'?'saw':tool.sharp?'blade':'swing')
     return
   }
   const hand=p.clone().setY(p.y+1.47-.38*s.crouch).addScaledVector(side,.14)
   const dest=contact?.point||origin.clone().addScaledVector(dir,Math.min(57,wall.d))
   if(!contact){
     const v=dest.clone().sub(hand),span=v.length()
     const nearer=ray(hand,v.normalize(),span-.02)
     if(nearer.block){
       wall.block=nearer.block
       dest.copy(hand).addScaledVector(v,nearer.d)
     }
   }
   if(!quiet)tracer(hand,dest)
   if(id===2)s.pumpDue=true
   else s.eject=1
   if(!contact&&wall.block?.panel){
     debrisFX.shatter(wall.block,dest,dir)
     alertEarl()
     return
   }
   if(wall.block===world.tankBox&&!contact&&s.tank){blast();return}
   if(!contact&&wall.block)strikeSurface(wall.block,hand,dest,10)
   resolveHit(contact,id,d)
 }
 function resolveHit(contact,id,d){
   const melee=id===1
   if(contact){
    s.hit=.19;burst(contact.point,melee?13:8,2)
    if(s.night){
      if(melee){crunch(contact.zone,false);if(!s.held)dialogue.wrench(s)}
      nights.contact(s,contact.zone,id);return
    }
    const tool=stock[s.held]
    const message=takeHit(s,contact,id,d,tool?.force||1,!!s.held)
    addPressure(s,id,contact.zone)
    if(melee){
      if(tool?.sharp)sfx('cut')
      else crunch(contact.zone,s.enemyHP<=0)
      s.shake=tool?.sharp?.045:.086
    }
    if(s.enemyHP<=0){
      if(tool)s.customFinish={name:tool.name,line:tool.gun?'No complaints from the neighbors.':'All sales final at Lucky 7.'}
      kill(id)
      if(melee&&!tool)dialogue.wrench(s)
      return
    }
    sfx('hit');alertEarl();toast(message,Math.max(1.25,s.stun))
    if(melee){
      if(!tool){dialogue.wrench(s);s.cower=8.91}
      else{dialogue.queue('hurt');s.cower=Math.max(.35,tool.delay*.92)}
    }else if(s.enemyHP<=40){dialogue.queue('mercy','cry');s.cower=2.3}
    else dialogue.queue(contact.zone==='groin'?'refund':'hurt')
    return
   }else if(melee)sfx('miss')
   if(s.held==='quiet'){if(d<2.45)alertEarl()}
   else if(!melee||d<3||s.held==='saw'&&d<12)alertEarl()
 }
 function visibleItem(id){
   if(s.night&&(p.y>0||id==='lift'||id==='phone'||id==='escape'))return false
   if(id==='escape')return !!s.dead
   if(id==='lift')return !s.dead&&!s.lift
   if(id==='tank'||id==='phone')return !s.dead&&s.tank
   return !s[id]
 }
 function interact(){
   const id=s.active
   if(id==='knock'){
     clear()
     table.enter()
     if(document.pointerLockElement)document.exitPointerLock()
     return
   }
   if(id==='claim'){claim.collect(s);return}
   if(id?.startsWith('collect:')){savvy.collect(s,id.slice(8));return}
   if(id==='vault'&&s.sill&&!s.vault){
     const pane=s.sill
     const x=(pane.min.x+pane.max.x)*.5
     const exit=-Math.sign(p.z)*1.05
     if(!canGo(x,exit))return
     s.vault={t:0,x,z:p.z,from:p.x,exit,start:s.yaw,angle:p.z>0?0:PI}
     s.aiming=s.shooting=s.duck=tracking=false
     s.aim=s.reload=s.kick=s.pump=0;s.wantLoad=s.pumpDue=false;s.strideSpeed=0;s.velocity.set(0,0,0)
     sfx('foot')
     return
   }
   if(!id||!visibleItem(id))return
   if(id==='escape'){startCar(false);return}
   if(id==='lift'||id==='phone'){
     if(s.alert)return toast('Earl is in a fight. He won’t answer.')
     if(id==='lift'&&s.call==='lift'){
       if(!s.found)return toast('Wait until Earl is under the car.')
       if(s.weapon===3)select(1)
       claim.reset(s)
       s.lift=.001;sfx('crash');return
     }
     s.call=id;s.routeTimer=0;s.found=false;sfx('ring')
     toast(id==='lift'?'Service bell rung. Wait here for Earl.':'Earl is heading to bay 02. Look for the red drum.',3.1)
     return
   }
   if(id==='kit'){
     if(s.health>=100)return toast('Health is full.')
     s.health=100;toast('Patched up. Good as new.')
   }
   if(id==='paper')toast('Wiper blade   $8.99     /     Labor   $9,991.01     /     +500')
   if(id==='loot'){s.loot=true;select(2);toast('12 gauge acquired. Press 3 to equip.')}
   s[id]=true;world[id==='paper'?'receipt':id].visible=false;sfx('click')
 }
 function startCar(practice){
   clear();savvy.switchMode(s,false);plastic.reset();zoom=0
   $('hud').classList.remove('clean')
   player.grip.visible=false
   ride.enter(s,practice)
 }
 function finish(win){
   if(!s.running)return
   s.running=false
   if(s.night){
     muteGrowl()
     const {downed,misses,stage}=s.night
     if(win&&stage!=='drop')throw Error('Nightmare requires a fall')
     end({night:true,win,drill:s.night.drill,preview:!!s.defeat?.preview,time:timeText(s.defeat?.began??s.time),downed,misses,damage:s.damage,paper:s.paper})
     return
   }
   if(s.trip?.practice){end({trip:s.trip});return}
   const fin=s.verdict
   const bonus=s.trip&&!s.trip.skip?(s.trip.contacts?100:500):0
   const score=win?bonus+fin.rating*400+(s.paper?500:0)+(s.damage===0?250:0)+(s.stealth?500:0)+Math.max(0,600-Math.floor(s.time)*4):0
   if(s.defeat)defeat.silence()
   end({win,fin,score,trip:s.trip,bonus,preview:!!s.defeat?.preview,zone:s.impact?.zone,time:timeText(s.defeat?.began??s.time),paper:s.paper,stealth:s.stealth,damage:s.damage})
 }

 function camera(dt){
   if(s.night&&nights.frame(s))return
   if(s.bagging||s.ambush){
     const b=s.bagging||s.ambush
     const lateral=V(-b.n.z,0,b.n.x)
     const anchor=e.clone().addScaledVector(b.n,-.31).setY(1.33-.32*b.drop)
     const push=s.bagging?.35*Math.sin(clamp(b.t/2.9,0,1)*PI)+.16*Math.sin(b.t*.7):s.kick*.19
     const arm=sign=>lateral.clone().multiplyScalar(sign*(2.09+.28*b.drop-push)).addScaledVector(b.n,-1.2+.69*b.hold+(s.bagging?.26*Math.sin(b.t*.52):0)).setY(.17+.22*b.drop)
     if(!b.side){
       const reach=sign=>{const a=arm(sign);return ray(anchor,a.clone().normalize(),a.length(),.16).d}
       b.side=reach(1)+.01>=reach(-1)?1:-1
       b.eye=cam.position.clone()
     }
     const mix=clamp(b.t/.39,0,1)
     const dest=b.eye.clone().sub(anchor).lerp(arm(b.side),mix*mix*(3-2*mix))
     frameCamera(s,dt,0,cam,anchor,lateral,dest,ray)
     cam.fov=innerWidth<innerHeight?70:s.ambush?54+2*Math.sin(b.t*3):46
     if(s.ambush)anchor.y-=s.shake*.31
     cam.lookAt(anchor);cam.updateProjectionMatrix();cam.updateMatrixWorld()
     player.root.visible=true
     return
   }
   const cover=s.cover
   zoom+=((s.aiming&&(!cover||cover.expose&&!s.reload)?(s.weapon===1||s.weapon===3?.67:1):0)-zoom)*(1-Math.exp(-dt*16.8))
   const height=1.66-.35*Math.min(s.crouch,1)+.055*zoom+p.y*(s.night?1:.32)+.29*s.brace
   const shift=s.shoulder
   s.shoulder+=(s.shoulderTarget-s.shoulder)*(1-Math.exp(-dt*12))
   const offset=s.orbit?0:(.59-zoom*.18+(cover?.edge ? .31*s.brace : 0))*s.shoulder
   if(!cover&&!tracking&&s.aiming&&Math.abs(shift-s.shoulder)>.00001){
     // Counter-rotate around the sight line so a shoulder swap preserves aim.
     const range=distance(p,e)
     const d=!s.dead&&range>.66&&clearSight(p,e)?range:11
     s.yaw+=Math.asin(shift*(.59-zoom*.18)/d)-Math.asin(offset/d)
   }
   if(tracking&&(!cover||cover.ready)&&!clearSight(p,e))tracking=false
   if(tracking&&!s.dead&&(!cover||cover.expose&&cover.peek>.43)){
     const headAim=s.night||s.held==='quiet'&&!s.alert
     const lock=headAim?earl.head.localToWorld(V(0,.119,0)):e
     const d=Math.max(Math.abs(offset)+.03,.65,distance(lock,p)),phi=Math.atan2(lock.x-p.x,p.z-lock.z)-Math.asin(offset/d)
     s.yaw+=Math.atan2(sin(phi-s.yaw),cos(phi-s.yaw))*Math.min(1,dt*15)
     s.pitch+=(Math.atan2(height-(headAim?lock.y:1.31),Math.sqrt(d*d-offset*offset))-s.pitch)*Math.min(1,dt*15)
   }
   front.set(sin(s.yaw),0,-cos(s.yaw));side.set(cos(s.yaw),0,sin(s.yaw))
   let anchor=p.clone().setY(height),dir=front.clone().multiplyScalar(-cos(s.pitch)).setY(sin(s.pitch))
   const distanceBack=s.orbit?1.33:3.78-zoom*2.41
   const desired=dir.multiplyScalar(distanceBack).addScaledVector(side,offset)
   if(desired.y<.22-height)desired.y=.22-height
   frameCamera(s,dt,zoom,cam,anchor,side,desired,ray)
   player.root.visible=s.boom>.67
 }
 function radar(){
   const m=map
   m.setTransform(1,0,0,1,0,0)
   m.fillStyle='#071116da';m.fillRect(0,0,392,392)
   m.translate(196,196);m.rotate(-s.yaw)
   const unit=7.8
   m.scale(unit,unit);m.translate(-p.x,-p.z)
   m.fillStyle='#575d59';m.fillRect(-18,-14,36,14)
   m.fillStyle='#424b4d';m.fillRect(-18,-14,18,14)
   m.fillStyle='#35494a';m.fillRect(18,-10.65,11.8,10.65)
   m.fillStyle='#ffbf55';m.fillRect(entrance.x-.79,-.28,1.58,.55)
   if(s.savvy&&inShop(p)){
     for(const k of savvy.kit)if(k.root.visible){
       m.fillStyle=k.id==='quiet'?'#ffbd4f':'#7bffdc'
       m.beginPath();m.arc(k.pos.x,k.pos.z,.5,0,2*PI);m.fill()
     }
   }
   m.fillStyle='#aaa9a0'
   for(const b of world.walls)m.fillRect(b.x-b.w/2-.057,b.z-b.d/2-.057,b.w+.114,b.d+.114)
   for(const b of world.obstacles){
     if(b.broken||b.kind==='wall'||b.min.y>1.8)continue
     m.fillStyle='#151e22';m.fillRect(b.min.x,b.min.z,b.max.x-b.min.x,b.max.z-b.min.z)
   }
   for(let item of items)if(visibleItem(item.id)){
    m.fillStyle=item.id==='escape'?'#91ffb9':'#ffd37b'
    m.beginPath();m.arc(item.pos.x,item.pos.z,item.id==='escape'?1.12:.48,0,2*PI);m.fill()
   }
   if(s.night){
    m.fillStyle='#ffcb4c88';m.fillRect(-23.97,-12,5.6,26.65)
    m.fillStyle='#9fffc6';m.fillRect(-23.95,-12,5.6,.78)
    const facing=s.night.lock
    if(['windup','pounce'].includes(s.night.stage)){
      m.strokeStyle='#ff5325';m.lineWidth=.55;m.beginPath();m.moveTo(e.x,e.z);m.lineTo(e.x+facing.x*8,e.z+facing.z*8);m.stroke()
    }
    m.fillStyle=s.night.remaining?'#a0997b':'#ff3316';m.beginPath();m.arc(e.x,e.z,1.06,0,2*PI);m.fill()
   }else if(!s.dead){
    if(s.lost>.22){
      m.strokeStyle='#ffc065';m.lineWidth=.21;m.beginPath();m.arc(s.memory.x,s.memory.z,1.29,0,2*PI);m.stroke()
    }
    const tint=s.lost>.22?'#ffb44d':'#ff4424'
    const eye=e.clone().setY(1.48),span=s.alert?.91:1.16
    m.fillStyle=tint+'40';m.beginPath();m.moveTo(e.x,e.z)
    for(let i=-10;i<=10;i++){
      const a=s.direction+span*i*.1
      const direction=V(-sin(a),0,-cos(a))
      const reach=ray(eye,direction,s.alert?12:s.duck?3.6:7.3).d
      m.lineTo(e.x+direction.x*reach,e.z+direction.z*reach)
    }
    m.closePath();m.fill()
    m.fillStyle=tint;m.beginPath();m.arc(e.x,e.z,1.03,0,2*PI);m.fill()
   }
   m.setTransform(1,0,0,1,196,196);m.fillStyle='#fffcf0';m.strokeStyle='#15191a';m.lineWidth=3;m.beginPath()
   m.moveTo(0,-18);m.lineTo(12,14);m.lineTo(0,9);m.lineTo(-12,14);m.closePath();m.stroke();m.fill()
 }
 function project(node,pos,edge=false){
   const a=pos.clone().project(cam)
   let x=a.x,y=-a.y
   if(a.z>1){if(!edge){node.hidden=true;return}x=-Math.sign(x||.1)*1.5;y=0}
   node.hidden=false;node.style.left=(50+clamp(x,-.91,.91)*50)+'%';node.style.top=(50+clamp(y,-.83,.83)*50)+'%'
 }
 function interfaceFrame(){
   const t=s.dead?escapePoint:e
   const marker=$('marker'),d=distance(p,t)
   marker.style.setProperty('--mark',s.dead?'#79ffb2':'#ff4827')
   marker.textContent=d>3.2?Math.round(d)+' m':''
   project(marker,t.clone().setY(s.dead?2:2.36),true)
   $('state').textContent=s.bagging?'PAPER OR PLASTIC?':s.dead?'TARGET DOWN':s.alert&&s.lost>.22?'EARL  /  SEARCHING':s.alert?'EARL  /  '+Math.ceil(s.enemyHP)+' HP':s.anger>.05?'SUSPICION  '+Math.ceil(s.anger*100)+'%':s.cover?(s.cover.ready?'EXPOSED':'IN COVER'):s.duck?'CROUCHED':'CHAPTER 01'
   $('task').textContent=s.dead?'Get back to your car':s.call==='lift'?(s.found?'Drop the lift':'Wait for Earl'):s.call==='phone'?'Shoot the red drum':'Eliminate Earl'
   $('extra').textContent=s.dead?s.verdict.name+'  '+s.verdict.rating+'/5':s.paper?'✓  INVOICE RECOVERED':'OPTIONAL  /  RECOVER THE INVOICE'
   $('health').firstElementChild.nextElementSibling.firstElementChild.style.width=s.health+'%'
   $('ammo').innerHTML=s.reload&&s.weapon!==2?'Reloading':s.reload?'Load  '+s.ammo[2]+' <span>/ 04</span>':s.weapon===1||s.weapon===3?'':s.ammo[s.weapon]+' <span>/ '+(s.weapon===2?'04':'12')+'</span>'
   $('weapon').textContent=tools[s.weapon]
   $('weapons').innerHTML=['1 PISTOL','2 WRENCH',s.loot?'3 SHOTGUN':'',s.bag?'4 BAG':s.dead||s.night||s.lift?'':'4 FIND BAG'].map((w,i)=>s.weapon===i?'<b>'+w+'</b>':w).filter(Boolean).join(' · ')
   $('hit').style.opacity=s.hit>0?'1':'0'
   $('feedback').style.background=s.hurt>0?'radial-gradient(ellipse,transparent 31%,rgba(170,10,0,'+s.hurt+'))':'none'
   $('toast').hidden=s.toast<=0
   $('hints').style.opacity=s.time>14||s.cover?'0':'.92'
   const zone=inShop(p)?'Lucky 7 Pawn':p.z>=0||p.x< -18||p.x>18||p.z< -14?(p.z<0?'Service alley':'Parking lot'):p.x< -9?'Volunteer Tax & Title':p.x<0?'Service office':'Earl’s Motor Co.'
   if(s.zone!==zone){s.zone=zone;s.zoneTime=s.time;$('area').textContent=zone}
   $('location').style.opacity=s.time-s.zoneTime<3?'1':'0'
   const cross=$('cross'),dir=cam.getWorldDirection(V())
   const onTarget=!s.dead&&!s.orbit&&(s.aiming||d<24)?target(cam.position,dir,ray(cam.position,dir),Math.max(.01,d)):null
   cross.hidden=!!s.bagging||!!s.orbit||!!s.vault||!!s.cover&&!s.cover.ready
   cross.style.color=onTarget?'#ff591a':'white'
   cross.dataset.zone=s.aiming&&onTarget?onTarget.zone:''
   let best=2.19,choice=''
   s.active=null
   for(const item of items){
    const {id,pos,node}=item
    const range=distance(pos,p)
    node.hidden=true
    if(!visibleItem(id))continue
    if(id!=='escape'&&range<12&&range>1.8){
      let v=pos.clone();v.y+=.69
      const screen=v.clone().project(cam)
      if(Math.max(Math.abs(screen.x),Math.abs(screen.y))<.93&&screen.z<1&&clearSight(p,v)){
       node.textContent=range<6?(id==='tank'?'FUEL DRUM':item.label):''
       project(node,v)
      }
    }
    if(id==='tank')continue
    if(range<(id==='escape'?2.08:best)&&clearSight(p,pos)){
      best=range;s.active=id;choice=item.label
      if(id==='lift')choice=s.call==='lift'?(s.found?'Drop lift':'Wait for Earl'):'Ring service bell'
    }
   }
   s.sill=null
   if(p.y===0&&!s.vault&&!s.orbit&&!s.pendingSwing&&Math.abs(p.z)<1.56&&Math.abs(p.z)>.38&&p.z*front.z<-.31){
     for(const pane of world.panes){
       if(!pane.broken||Math.abs(p.x-(pane.min.x+pane.max.x)*.5)>.755)continue
       s.sill=pane;s.active='vault';choice='Vault window';break
     }
   }
   const touch=matchMedia('(pointer:coarse)').matches
   const near=!p.y&&!s.bagging&&!s.cover&&!s.orbit&&!s.vault&&!s.pendingSwing&&findCover(world,p,s.yaw,canGo)
   const prompt=$('interact')
   prompt.classList.toggle('coverHint',!s.active&&!!(near||s.cover))
   $('brace').hidden=!(s.cover||near)
   $('brace').textContent=s.cover?'EXIT':'COVER'
   prompt.hidden=!!s.vault||!!s.orbit||!s.active&&!near&&(!s.cover||s.cover.peek>.05||!!s.reload)
   if(s.active)prompt.innerHTML='<kbd>'+(touch?'USE':'E')+'</kbd>'+choice
   else if(near)prompt.innerHTML='<kbd>'+(touch?'COVER':'F')+'</kbd>Take cover'
   else if(s.cover&&!prompt.hidden){
     const c=s.cover
     prompt.innerHTML=(touch?'Slide':'<kbd>A D</kbd> Slide')+
       (c.expose?(s.weapon===1?' · Swing to leave':touch?' · Aim to peek':'<kbd>RMB</kbd> Peek'):c.low?' to hood or edge':' to a corner')+
       (touch?'':'<kbd>F</kbd> Leave')
   }
   if(s.bagging){
     prompt.hidden=marker.hidden=true
     $('hints').style.opacity=0
     for(const item of items)item.node.hidden=true
   }else if(s.weapon===3&&onTarget&&!s.active&&!s.orbit){
     prompt.hidden=false;prompt.classList.add('coverHint')
     prompt.innerHTML='<kbd>'+(touch?'FIRE':'LMB')+'</kbd> Bag Earl'
   }
   if(s.night)nights.ui(s,project)
   savvy.ui(s,project);ambush.ui(s);claim.ui(s,project)
   table.hint(s,p,project)
   radar()
 }
 function step(dt){
   if(!s.running)return
   if(table.active){table.step(Math.min(dt,.1));return}
   dt=Math.min(.067,dt);s.time+=dt
   if(s.ride){
     ride.update(s,dt,keys)
     if(s.running){world.weather(dt,cam);drawWorld()}
     return
   }
   if(s.defeat)return playDefeat(dt)
   if(s.finishPulse>0){
      s.finishPulse=Math.max(0,s.finishPulse-dt*1.05)
      dt*=1-.58*Math.sin(Math.PI*s.finishPulse)
   }
   if(s.time>.62&&!s.welcome&&!s.toast&&!s.shots&&s.time<1.5){s.welcome=true;toast('“Ten grand for a wiper blade? You picked the wrong guy, Earl.”',4)}
   if(!preset&&s.time>1){
     spent+=dt;frames++
     if(spent>2.35){
      const old=quality,fps=frames/spent
      if(fps<33)quality=Math.max(.665,quality*.84)
      else if(fps>53)quality=Math.min(1,quality+.065)
      if(Math.abs(old-quality)>.002)resize()
      spent=frames=0
     }
   }
   for(const name of ['aim','shot','hurt','tracer','hit','glow','toast'])s[name]=Math.max(0,s[name]-dt)
   s.kick=Math.max(0,s.kick-dt*(stock[s.held]?.delay?1.2/stock[s.held].delay:s.weapon===1?2.22:4.8));s.enemyKick=Math.max(0,s.enemyKick-dt*5)
   s.shake=Math.max(0,s.shake-dt*.47)
   if(s.weapon===2){
     const t=clamp((.55-s.shot)/.396,0,1)
     s.pump=Math.sin(PI*t)**2
     if(s.pumpDue&&t>.4){s.eject=3;s.pumpDue=false;sfx('pump')}
     if(s.wantLoad&&s.shot<=.092){s.wantLoad=false;reload()}
   }
   if(s.reload){
     s.reload=Math.max(0,s.reload-dt)
     if(s.weapon===2){
       // Commit each shell when the thumb presses it into the loading gate.
       const seated=4-Math.ceil((s.reload-.121)/.4425)
       if(seated>s.ammo[2]){s.ammo[2]=seated;sfx('shell')}
     }else if(!s.reload)s.ammo[0]=12
   }
   s.cower=Math.max(0,(s.cower||0)-dt)
   s.stun=Math.max(0,s.stun-dt)
   if(s.impact)s.impact.age+=dt
   if(s.dead&&s.dead<1){
    if(s.waitForFall>0)s.waitForFall=Math.max(0,s.waitForFall-dt)
    else s.dead=Math.min(1,s.dead+dt*(s.method===3?3.1:1.49))
   }
   if(s.lift&&s.lift<1){
    s.lift=Math.min(1,s.lift+dt*2.27)
    world.lift.position.y=world.liftBox.min.y=1.76-1.71*s.lift*s.lift
    world.liftBox.max.y=world.liftBox.min.y+1.49
    if(s.lift>.44&&!s.dead&&!s.checkedLift){
       s.checkedLift=true
       if(Math.abs(e.x-3.67)<1.27&&Math.abs(e.z+5.9)<2.36){kill(3);burst(e.clone().setY(.31),42)}
       else{toast('Earl got clear of the lift.');alertEarl()}
     }
   }
   const is=k=>Number(keys.has(k))
   if(is('ArrowRight')||is('ArrowLeft')||is('ArrowUp')||is('ArrowDown'))tracking=false
   s.yaw+=(is('ArrowRight')-is('ArrowLeft'))*dt*(s.aiming?1.05:2.1)
   s.pitch=clamp(s.pitch+(is('ArrowDown')-is('ArrowUp'))*dt*1.35,-.93,.98)
   const fx=is('KeyW')-is('KeyS')-stick[1],sx=is('KeyD')-is('KeyA')+stick[0]
   const run=is('ShiftLeft')||is('ShiftRight')||Math.hypot(...stick)>.95
   const stride=s.phase
   if(s.cover&&(Math.abs(fx)>.39||is('ShiftLeft')||is('ShiftRight')))leaveCover(s)
   if(!s.cover)s.brace=Math.max(0,s.brace-dt*6)
   if(s.night?.opening||s.night?.stage==='drop'){s.velocity.set(0,0,0);s.strideSpeed=0}
   else if(s.night?.dodge)nights.dodge.move(s,dt)
   else if(s.night?.drill){s.velocity.set(0,0,0);s.strideSpeed=0}
   else if(s.ambush)ambush.update(s,dt,s.shooting||keys.has('Space')||keys.has('KeyG'))
   else if(s.bagging){
     const outcome=struggle(s,p,earl,dt)
     if(outcome){
       s.bagging=null;s.weapon=1;s.shot=.35;crinkle()
       s.strideSpeed=0;s.duck=false;s.direction=earl.root.rotation.y
       s.bag=false;s.errand=0
       if(outcome==='done')kill(5)
       else{
         s.retreat=.61;alertEarl();dialogue.queue('shop');s.shake=.095
         toast('Earl broke free! Get to cover and switch weapons.',2.8)
       }
     }
   }else if(s.vault){
     const v=s.vault
     v.t=clamp(v.t+dt/.91,0,1)
     const smooth=u=>u*u*(3-2*u)
     const step=smooth(v.t),align=smooth(Math.min(1,v.t*3.3))
     s.yaw=v.start+Math.atan2(sin(v.angle-v.start),cos(v.angle-v.start))*align
     s.pitch+=(.11-s.pitch)*(1-Math.exp(-dt*8))
     p.set(v.from+(v.x-v.from)*align,.405*Math.sin(PI*step),v.z+(v.exit-v.z)*step)
     s.crouch=Math.max(0,s.crouch-dt*6)
     if(v.t===1){s.vault=null;p.y=0;sfx('land')}
   }else if(s.cover)driveCover(s,p,dt,sx,s.shooting||keys.has('Space'),
      (x,z)=>canGo(x,z)&&(!s.night||nights.low(x,z))&&(s.dead||Math.hypot(e.x-x,e.z-z)>=.72),ray)
   else drive(s,p,dt,fx,sx,run,(dx,dz)=>{
     const before=p.clone()
     if(s.night)nights.climb(p,dx,dz,canGo)
     else move(p,dx,dz)
     if(distance(e,p)<.72&&!s.dead&&(!s.night||nights.ready(s.night)&&Math.abs(p.y-e.y)<.86))p.copy(before)
   })
   const landed=Math.floor(stride/PI)!==Math.floor(s.phase/PI)
   if(landed)sfx('foot')
   if(s.pendingSwing&&(s.pendingSwing.time-=dt)<=0){
     const {contact,start,pane,point,dir}=s.pendingSwing
     s.pendingSwing=null
     const d=distance(p,e)
     if(contact)contact.point.add(e).sub(start)
     if(!contact&&pane&&distance(p,point)<1.78){
       debrisFX.shatter(pane,point,dir)
       if(distance(p,e)<9)alertEarl()
     }else resolveHit(!s.dead&&d<=(stock[s.held]?.reach||2.14)&&clearSight(p,e)?contact:null,1,d)
   }
   s.guarding=!!(stock[s.held]?.sharp&&s.aiming&&!s.vault&&!s.cover&&!s.orbit&&!s.kick)
   s.guard+=((s.guarding?1:0)-s.guard)*(1-Math.exp(-dt*22))
   s.working=false
   const walk=s.night?nights.advance(s,dt):ai(dt)
   s.service+=((s.working?1:0)-s.service)*(1-Math.exp(-dt*7))
   if(!s.running)return
   if(s.defeat)return playDefeat(dt)
   camera(dt)
   if(s.shooting||keys.has('Space')||s.cover?.pending)attack()
   if(s.defeat)return playDefeat(dt)
   player.root.rotation.y=-(s.orbit?.yaw??s.yaw)
   s.rest+=((s.weapon===1&&!s.aiming&&!s.kick&&!s.vault?1:0)-s.rest)*(1-Math.exp(-dt*6.4))
   const speech=dialogue.update(s,dt,inShop(p)&&!inShop(e)?99:distance(p,e),clamp(e.clone().sub(p).normalize().dot(side),-1,1))
   player.pose({dt,guard:s.guard,tool:stock[s.held],speech:speech.hero?speech:null,grab:s.bagging,cover:s.cover,brace:s.brace,pump:s.pump,empty:s.ammo[0]===0,rest:s.rest,vault:s.vault,lean:s.lean,bank:s.bank,load:s.load,flinch:s.hurt,strikePoint:s.strikePoint,portrait:s.orbit?Math.sin(s.yaw-s.orbit.yaw)*.72:0,strike:s.strike,speed:s.strideSpeed,strafe:s.lateral,reload:s.reload,phase:s.phase,back:s.forward,aim:s.weapon===2&&s.reload>0||!s.reload&&(s.cover?s.cover.peek>.17:s.aiming||s.aim>0),pitch:s.orbit?.pitch??s.pitch,duck:s.crouch,kick:s.kick,equip:s.weapon,time:s.time})
   savvy.wear(s)
   if(landed&&(p.z>.25||Math.abs(p.x)>18||p.z< -14)){
     const foot=player.limbs[Math.floor(s.phase/PI)%2?0:1].foot
     const contact=foot.getWorldPosition(V())
     world.step(contact,s.strideSpeed);debrisFX.splash(contact,s.strideSpeed)
   }
   if(s.dead&&s.method!==3&&!s.waitForFall&&!s.fall){
     s.fall=collapse(earl,world,s)
     for(const joint of [s.fall.face,s.fall.chest,...s.fall.sides.flatMap(l=>[l.elbow,l.knee,l.ankle])]){
       const size=joint.r*5.1
       s.contactShadows.push({joint,patch:shade(effects,e.x,e.z,size,size,0,.04)})
     }
   }
   if(s.night||!s.alert||s.dead||s.cower||s.bagging)s.drawn=false
   else if(!s.stun)s.drawn=true
   if(s.night){
     const n=s.night,source=e.clone().sub(p)
     const spatial=!n.opening&&n.stage!=='drop'
     n.mouth=growl(calls(n,walk,dt),spatial?source.length():0,spatial?source.normalize().dot(side):0,spatial&&!clearSight(p,e))
   }
   earl.pose({dt,service:s.service,viral:s.night,grab:s.bagging,duck:s.bagging?1.21*(s.bagging.drop||0):0,speech:s.night?{mouth:s.night.mouth}:speech.hero?null:speech,cower:Math.min(1,s.cower*4),drawn:s.drawn,fall:s.fall,phase:s.enemyPhase,speed:walk,back:s.retreat>0?-1:1,impact:s.impact,limp:s.limp,badArm:s.badArm,aim:!s.night&&s.alert&&!s.bagging&&!s.stun&&!s.cower&&s.lost<1.04,scanning:s.search,kick:s.enemyKick,dead:s.waitForFall>0?0:s.dead,method:s.method,time:s.time})
   if(s.dead){
     for(const {joint,patch} of s.contactShadows){
       patch.position.x=joint.pos.x;patch.position.z=joint.pos.z
       patch.material.opacity=.93*clamp(1-(joint.pos.y-joint.r)*3.75,0,1)
     }
     const ground=s.method===3?s.dead>.67:s.fall?.landed
     if(ground){
       const base=s.fall?.chest.pos||e
       s.poolAge=(s.poolAge||0)+dt
       for(const {pool,size,x,z} of s.pools){
         pool.visible=true
         pool.position.x=base.x+x;pool.position.z=base.z+z
         pool.scale.copy(size).multiplyScalar(Math.min(1,.17+Math.sqrt(s.poolAge)*.41))
       }
     }
   }
   plastic.update(s,player,earl)
   if(s.discharge){debrisFX.fire(player,s.weapon===2);s.discharge=false}
   if(s.eject){debrisFX.eject(player,s.eject===3);s.eject=0}
   if(s.ejectEnemy){debrisFX.fire(earl);debrisFX.eject(earl);s.ejectEnemy=false}
   debrisFX.update(dt,cam)
   trace.visible=s.tracer>0
   if(trace.visible&&s.tracerActor){
     const source=s.tracerActor
     const start=source.grip.localToWorld(V(0,.11,source===player&&s.weapon===2?-.72:-.21))
     const ttl=s.tracer
     tracer(start,s.tracerEnd,source)
     s.tracer=ttl
   }
   pyro.update(dt)
   const muzzle=s.weapon!==1&&s.held!=='quiet'&&s.aim>0&&s.kick>.6
   if(!s.glow&&(muzzle||s.enemyKick>.6)){
      const source=muzzle?player:earl
      source.grip.updateWorldMatrix(true,false)
      hitLight.position.set(0,.11,muzzle&&s.weapon===2?-.77:-.28).applyMatrix4(source.grip.matrixWorld)
      hitLight.intensity=(muzzle?s.kick:s.enemyKick)**3*(muzzle&&s.weapon===2?17:9)
   }else if(s.night&&e.y>3.8&&!s.glow){
     // Bounce the deck's amber beacon light across the oncoming face.
     hitLight.position.copy(e).add(V(-1.35,2,-1.94))
     hitLight.intensity=2.64+.39*Math.sin(s.time*6)
   }else hitLight.intensity=s.glow*160
   flare.visible=s.glow>0;flare.scale.setScalar((.78-s.glow)*10);flare.material.opacity=s.glow*.39
   if(s.spill){
     const spill=s.spill
     spill.time+=dt
     if(spill.time>=spill.next&&spill.time<.42){
       spill.next+=.081
       spill.pos.y=Math.max(.08,spill.pos.y-dt*4)
       burst(spill.pos,spill.count,2)
     }
     if(spill.time>.49){
       const patch=shade(effects,spill.pos.x,spill.pos.z,.39+spill.count*.16,.27+spill.count*.13,.8,.0425+.00023*spill.count)
       patch.material.color.setHex(0x590808)
       s.spill=null
     }
   }
   for(let i=particles.length-1;i>=0;i--){
    const m=particles[i],state=m.userData
    state.v.y-=9.81*dt;m.position.addScaledVector(state.v,dt)
    m.quaternion.setFromUnitVectors(axisZ,velocityDir.copy(state.v).normalize())
    if(state.radius){
       const r=state.radius*Math.min(1,state.life*8)
       m.scale.set(r,r,r*(1+state.v.length()*.6))
    }
    if((state.life-=dt)<0||m.position.y<0){effects.remove(m);particles.splice(i,1)}
   }
   const speaker=world.radio.pos
   const ear=p.clone().setY(p.y+1.54-.297*s.crouch)
   const offset=speaker.clone().sub(ear)
   const pan=offset.clone().normalize().dot(V().setFromMatrixColumn(cam.matrixWorld,0))
   const blocked=offset.lengthSq()<280&&!unobstructed(ear,speaker)
   const playing=tune(offset.length(),pan,blocked,!!dialogue.line,world.tv.video.currentTime)
   world.tv.update(s.time,playing?.playhead)
   world.radio.update(playing?.levels)
   dial(s,dt);interfaceFrame()
   world.weather(dt,cam)
   drawWorld()
 }
 function drawWorld(){
   if(preset===2)renderer.render(scene,cam)
   else render(scene,cam,s.time,zoom,s.orbit||s.defeat)
 }
 return {step,reset,press,look,beginDefeat,stopTape:()=>{world.tv.pause();quietBay()},renderMode,preview:showcase(scene,cam,world,player,earl,render,debrisFX,hitLight),pointer,clear,release,stick:(x,y)=>stick=[x,y],get seated(){return table.active},get drill(){return !!s?.night?.drill},get practicing(){return !!s?.ride?.practice},get driving(){return !!s?.ride},get nightMode(){return !!s?.night}}
}
