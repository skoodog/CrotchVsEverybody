import {T,V,PI,clamp,distance,group,mat,box,cyl,halo,lamp,textures} from './graphics.js'
import {actor} from './actors.js'
import {stock,carried,stockModel} from './stock.js'
import {groceryBag} from './bag.js'
import {initializeController,drive} from './controller.js'
import {cinema} from './film.js'
import {encore} from './encore.js'
import {firePit,patioAccident} from './patio.js'
import {taproom,zone} from './taproom.js'
import {party} from './party.js'
import {stage} from './band.js'
import {programming} from './broadcast.js'
import {lastCall} from './lastCall.js'
import {at,forward,floorPlan,routes} from './watchParty.js'
import {barVoice,silenceRoom,barBed,quietParty,crinkle,sfx,crunch} from './audio.js'
import {scanParty} from './scanParty.js'
import {barDisplay} from './barDisplay.js'
import lines from './banter.json'

const $=id=>document.getElementById(id),{sin,cos,atan2}=Math
const turn=(a,b)=>atan2(sin(b-a),cos(b-a))
const names={wrench:'Pipe wrench',gun:'9 mm',bag:'Plastic bag',knife:'Kitchen knife',bat:'Baseball bat',bottle:'Beer bottle'}
const door=V(0,0,9.45),ice=V(12.59,0,-2.28)
function household(parent,id){
 if(id==='bat')return stockModel(id,parent)
 const g=group(parent)
 if(id==='bottle'){
   const green=mat(0x194322,{shininess:85})
   cyl(g,green,0,.111,0,.046,.21)
   cyl(g,green,0,.232,0,.046,.059,.022)
   cyl(g,green,0,.29,0,.022,.073)
   cyl(g,0xe1cc80,0,.117,0,.048,.109)
 }else if(id==='knife'){
   box(g,0x30130c,0,0,0,.035,.152,.032)
   box(g,0xcad7d6,0,.19,0,.055,.238,.007)
   box(g,0xffffec,-.027,.19,0,.006,.235,.008)
   cyl(g,0xcad7d6,0,.33,0,.028,.052,.001,5).scale.z=.15
 }else{
   const linen=mat(0xf1e7cd)
   box(g,linen,0,0,0,.34,.04,.33)
   for(const s of [-1,1])box(g,linen,s*.132,0,-.203,.074,.039,.096)
   box(g,0xac2220,0,.022,0,.2,.003,.056)
 }
 return g
}
export async function createBar(end){
 const renderer=new T.WebGLRenderer({canvas:$('world'),powerPreference:'high-performance',antialias:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const render=cinema(renderer),scene=new T.Scene(),cam=new T.PerspectiveCamera(61,1,.035,75)
 const tex=await textures(),world=taproom(scene,tex)
 const flames=firePit(scene,world.boxes),plan=floorPlan(world.boxes)
 const player=actor(scene,tex.jacket,false,tex.iron,tex),p=player.root.position
 player.root.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true})
 const hold=carried(player),plastic=groceryBag(scene)
 const hand={knife:household(player.grip,'knife'),bottle:household(player.grip,'bottle')}
 const people=await party(scene,tex),fans=people.slice(0,5),barmaid=people[10]
 const items=[['bag',-13.34,.93,-2.33],['knife',8.96,1.107,-7.06],['bat',10.73,.17,7.81],['bottle',-9.87,1.031,5.86]]
 .map(([id,x,y,z])=>{
   const obj=household(scene,id);obj.position.set(x,y,z)
   if(id==='knife')obj.rotation.set(0,.3,PI/2)
   if(id==='bat')obj.rotation.z=-1.03
   return {id,label:names[id],obj,pos:obj.position,glow:halo(scene,x,y+.12,z,0xffde75,1.01,.68)}
 })
 const members=people.splice(16),band=stage(scene,members)
 const duet=encore(scene,player,members[3],cam,say)
 const rounds=lastCall(scene,player,people,plan,cam,say,toast)
 const accident=patioAccident(scene,player,people,cam,say,finish)
 const scan=scanParty(scene,people,world,plan)
 const display=barDisplay(world,people,items,door,ice),keys=new Set()
 const fire=lamp(scene,0,0,0,0xff8323,0,4)
 const blockers=world.boxes.filter(b=>b.h>1.35).map(b=>new T.Box3(V(b.x-b.w/2-.1,b.y,b.z-b.d/2-.1),V(b.x+b.w/2+.1,b.h,b.z+b.d/2+.1)))
 const ray=new T.Ray(),hit=V()
 const presets=['Auto','Fidelity','Performance']
 let s,stick=[0,0],preset=0,budget=1,frames=0,total=0
 try{preset=Math.max(0,presets.indexOf(localStorage.getItem('cc-render')))}catch{}
 function resize(){
   const dpr=Math.min(preset===1?Math.max(1.18,devicePixelRatio):devicePixelRatio,2,Math.sqrt([2260000,8294400,975000][preset]/innerWidth/innerHeight))
   player.garment.userData.detail(preset===2||!preset&&budget<.8)
   renderer.setPixelRatio(dpr*budget);renderer.setSize(innerWidth,innerHeight,false)
   cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 }
 window.addEventListener('resize',resize);resize()
 function renderMode(advance=false){
   if(advance){
     preset=(preset+1)%3;budget=1;frames=total=0
     try{localStorage.setItem('cc-render',presets[preset])}catch{}
     resize()
   }
   return presets[preset]
 }
 function clear(){
   silenceRoom();world.stop();if(s)s.channel='';keys.clear();stick=[0,0]
   if(s){s.aiming=false;s.velocity.set(0,0,0)}
 }
 function reset(_night=false,concert=false){
   clear()
   s={...initializeController(),yaw:0,pitch:.117,phase:0,time:0,forward:1,lateral:0,crouch:0,duck:false,aiming:false,
     running:true,health:100,inventory:['wrench','gun'],held:'wrench',ammo:12,kick:0,delay:0,hurt:0,foot:0,
     tally:0,hidden:0,alarm:null,call:'',scan:false,cheer:0,chant:0,cooldown:0,heckle:3.2,line:0,beat:0,
     subtitle:0,toast:0,lid:0,danger:0,score:0,zoom:0,carrying:null,focus:null,action:null,hit:0,combo:[]}
   p.set(.78,0,7.8)
   for(const a of people){
     const stop=routes[a.i]?.[0]||[(a.i-13)*.77,9.26,.5,PI]
     a.pos.copy(at(stop))
     Object.assign(a,{active:!a.cop,carried:false,stored:false,dead:false,step:0,angle:stop[3],yaw:stop[3],path:[],wait:stop[2],stop:0,
       aim:false,call:false,fear:false,speaking:false,moving:false,flash:0,repath:0,draw:0,fire:1.27+(a.i%5)*.314})
   }
   for(const item of items)item.obj.visible=true
   rounds.reset(s);display.reset();plastic.reset();accident.reset();duet.reset();sfx('door')
   if(concert==='banjo'){p.set(-9.55,0,6.55);s.yaw=PI;duet.start(s);return}
   if(concert==='patio'){accident.begin(s,true);return}
   if(concert){
     p.set(-8.72,0,6.96);s.yaw=-2.1;s.concert=true
     return
   }
   toast('Scan for routes   •   Order a beer at the bar',3.1)
 }
 function toast(text,d=2.45){s.notice=text;s.toast=d}
 function say(a,k,text){
   s.speaker=a;s.lineText=text
   const pan=a?.pos?clamp((a.pos.x-p.x)*.063,-.71,.71):0
   s.subtitle=barVoice(k,pan,a?.target?.884+a.i*.038:1)+.16
 }
 function chant(){
   s.cheer=8.5
   say('VOL NATION','chant','Hey! Go home, corn boy! Go Vols!')
 }
 function callPolice(reason){
   if(s.alarm!==null)return
   s.alarm=60;s.concert=false;s.call=reason;s.cheer=0;s.chant=0
   say(barmaid,'dispatch',lines.dispatch);sfx('ring')
   toast(reason+'  •  Maggie called 911',3)
 }
 function witness(pos,except,body=false){
   return people.find(a=>{
     if(a.dead||a===except||a.cop)return false
     const d=distance(a.pos,pos)
     if(d> (body?6.5:9.8)||s.cheer>0&&d>1.96)return false
     if(d>1.57&&forward(a,pos)<(body?.56:.28))return false
     return plan.clear(a.pos,pos,0,1.57,body?.36:1.22)
   })
 }
 function watch(dt){
   if(s.alarm!==null)return
   const evidence=s.carrying?witness(p):fans.filter(a=>a.dead&&!a.stored&&s.time-a.deadAt>1.45).map(a=>witness(a.pos,null,true)).find(Boolean)
   s.danger=clamp(s.danger+dt*(evidence?.6:-.92),0,1)
   if(s.danger>=1)callPolice(evidence.label+' saw a body')
 }
 function sendOfficers(){
   for(const a of people)if(a.cop)a.active=true
   say('POLICE','police',lines.police)
   toast('Front door breached',2.8)
 }
 function pursuit(a,dt){
   const gap=distance(a.pos,p)
   a.flash=Math.max(0,a.flash-dt*8)
   a.aim=gap<=14&&plan.clear(a.pos,p,0,1.46,s.duck?.93:1.32)
   a.moving=false
   if(!a.aim||gap>5.5+(a.i%3)){
     a.repath-=dt
     if(a.repath<=0){
       a.path=plan.route(a.pos,p)
       a.repath=.46+.078*(a.i%3)
     }
     plan.follow(a,a.aim?1.68:2.77,dt)
   }
   if(!a.aim){a.draw=0;return}
   a.angle=atan2(p.x-a.pos.x,p.z-a.pos.z)
   a.draw+=dt
   if(a.draw<.67||Math.abs(turn(a.yaw,a.angle))>.24)return
   a.fire-=dt
   if(a.fire<=0){
     a.fire=1.49+.17*((a.i+Math.floor(s.time))%5)
     a.flash=1;sfx('enemy');s.hurt=.47
     s.health=Math.max(0,s.health-(gap<6?9:6))
   }
 }
 function finish(win){
   if(!s.running)return
   s.running=false
   const clean=s.alarm===null
   end({bar:true,accident:s.accident,win,clean,count:s.tally,hidden:s.hidden,score:s.score+s.hidden*300+(clean?2500:0),time:Math.floor(s.time),combo:[...new Set(s.combo)]})
 }
 function equip(id){
   if(!s.inventory.includes(id)||s.carrying)return
   s.held=id;s.kick=0;sfx('sheet')
 }
 function special(a){
   if(a.pos.z< -5.48&&a.pos.x>10.63)return 'Fryer'
   if(a.pos.z< -5.36&&a.pos.x< -8&&s.inventory.includes('bag'))return 'Urinal • bag'
   if(a.pos.x>11.58&&a.pos.z>5.38&&s.inventory.includes('bat'))return 'Rain delay • bat'
   if(a.pos.x< -11.56&&a.pos.z>1&&s.inventory.includes('bottle'))return 'Last call • bottle'
   return ''
 }
 function close(a,d=1.84){
   return distance(a.pos,p)<d&&plan.clear(p,a.pos,0,1.2)
 }
 function action(){
   if(s.carrying){
     if(distance(p,ice)<2.12&&zone(p)==='Kitchen')return {label:'Stash in deep freezer',kind:'ice'}
     return {label:'Drop '+s.carrying.label,kind:'drop'}
   }
   if(s.tally===5&&distance(p,door)<1.83)return {label:'Leave the bar',kind:'exit'}
   const option=rounds.offer(s)
   if(option&&option.kind!=='talk')return option
   const targets=fans.filter(a=>!a.dead&&close(a)).sort((a,b)=>distance(p,a.pos)-distance(p,b.pos))
   const take=targets[0]
   if(!take&&p.z>6.02&&p.x< -7.39&&s.alarm===null&&Math.cos(s.yaw)<-.48){
     return s.cheered?{kind:'show',label:'Watch the Palace Players'}:{kind:'duet',label:'Catch the banjo player’s eye'}
   }
   const item=items.find(a=>a.obj.visible&&close(a,1.76))
   if(item&&(!take||distance(p,item.pos)<distance(p,take.pos)))return {kind:'item',item,label:'Take '+item.label}
   if(option&&(!take||p.z< -2.28&&Math.cos(s.yaw)>.5))return option
   if(take){
     const trick=special(take),risk=witness(take.pos,take)||witness(p,take)
     const behind=forward(take,p)<-.13||s.cheer>0
     const text=trick|| (s.held==='gun'?'Pistol whip':names[s.held])
     return {kind:'hit',take,trick,behind,risk,label:(risk?'Exposed':behind?'Unseen':'Face to face')+'  /  '+text}
   }
   const body=fans.find(a=>a.dead&&!a.stored&&s.time-a.deadAt>.8&&close(a,1.91))
   if(body)return {kind:'body',body,label:'Carry '+body.label}
   if(item)return {kind:'item',item,label:'Take '+item.label}
   if(p.z>5.86&&p.x< -7.39&&s.alarm===null)return {kind:'show',label:'Watch the Palace Players'}
   return null
 }
 function down(a,method,stealth=false){
   if(a.dead)return
   a.dead=true;a.deadAt=s.time;a.fallAt=s.motion||0;a.method=method;a.moving=false
   s.hit=.26;s.tally++;s.score+=stealth?850:450;s.combo.push(method)
   if(method.includes('bag')){s.wrap=a;crinkle()}
   if(method==='Fryer'){sfx('crash');s.steam=1.25}
   if(method!=='9 mm')crunch('gut',true)
   const seen=witness(a.pos,a)||witness(p,a)
   if(seen&&s.alarm===null)callPolice(seen.label+' spotted you')
   else toast((stealth?'Unseen   /   ':'')+a.label+'   •   '+method)
 }
 function use(){
   if(s.delay>0)return
   const act=action()
   if(!act){toast(distance(p,door)<1.83?'Five Iowa fans. Then the door.':'Scan the room with Savvy Mode');return}
   switch(act.kind){
     case 'duet':duet.start(s);break
     case 'show':concertView();break
     case 'talk':case 'beer':case 'party':rounds.choose(s,act.kind);break
     case 'item':
       act.item.obj.visible=false;s.inventory.push(act.item.id);equip(act.item.id)
       toast(act.item.label+' picked up');break
     case 'hit':{
       const a=act.take
       s.yaw=atan2(a.pos.x-p.x,p.z-a.pos.z)
       s.delay=.88;s.kick=1
       if(s.held==='gun')equip('wrench')
       if(act.trick.includes('bag'))equip('bag')
       if(act.trick.includes('bat'))equip('bat')
       if(act.trick.includes('bottle'))equip('bottle')
       s.kick=1
       down(a,act.trick||names[s.held],act.behind&&!act.risk)
       break
     }
     case 'body':
       s.carrying=act.body;act.body.carried=true;s.aiming=false;s.duck=false;sfx('scrape');break
     case 'ice':
       s.carrying.stored=true;s.carrying.carried=false;s.carrying=null;s.hidden++
       s.lid=1.36;sfx('door');toast('Deep freeze   /   '+s.hidden+' stashed');break
     case 'drop':
       s.carrying.pos.copy(p);s.carrying.carried=false;s.carrying.deadAt=s.time-1;s.carrying.fallAt=s.motion-1
       s.carrying=null;sfx('land');break
     case 'exit':finish(true)
   }
 }

 function acquire(gun){
   let closest=null,limit=Infinity
   for(const a of fans){
     if(a.dead||!plan.clear(p,a.pos))continue
     const d=distance(p,a.pos)
     const screen=a.pos.clone().setY(1.15).project(cam)
     const error=Math.hypot((screen.x-s.driftX)*cam.aspect,Math.max(0,Math.abs(screen.y+s.driftY)-.88/Math.max(1,d)))
     if(gun){
       if(screen.z>1||screen.z<0||error>Math.max(.055,.58/d))continue
     }else if(d>(stock[s.held]?.reach||1.91)||Math.abs(turn(s.yaw,atan2(a.pos.x-p.x,p.z-a.pos.z)))>1.26)continue
     const score=gun?error+d*.003:d
     if(score<limit){limit=score;closest=a}
   }
   return closest
 }
 function attack(){
   if(s.encore||s.accident||s.delay>0||s.carrying||s.concert||s.scene||!s.running)return
   const gun=s.held==='gun',a=acquire(gun)
   if(gun){
     if(s.ammo<=0){toast('Empty   /   Switch gear');return}
     s.ammo--;sfx('gun');callPolice('Gunfire')
   }else sfx('swing')
   s.kick=1;s.delay=gun?.29:.69
   if(a)down(a,names[s.held])
 }
 function concertView(){
   if(s.scene||s.alarm!==null||s.carrying)return
   s.concert=!s.concert
   s.velocity.set(0,0,0);s.aiming=s.scan=false;keys.clear();stick=[0,0]
   s.subtitle=s.toast=s.cheer=s.chant=0
   quietParty()
   s.heckle=5.91
 }
 function press(key){
   if(!s.running)return
   if(s.encore){if(key==='Space')duet.stop(s);return}
   if(s.concert&&key==='KeyQ'){duet.start(s);return}
   if(s.accident){if(key==='Space')finish(false);return}
   if(s.scene){if(key==='Space')rounds.complete(s);return}
   if(s.concert||key==='KeyV'){
     if(['KeyV','KeyE','Space','KeyW','KeyA','KeyS','KeyD'].includes(key))concertView()
     return
   }
   keys.add(key)
   if(key==='KeyF'&&s.ready){s.slow=!s.slow;sfx('scan')}
   if(key==='Tab'){s.scan=!s.scan;sfx('scan')}
   if(key==='KeyH')$('hud').classList.toggle('clean')
   if(key==='KeyC'&&!s.carrying)s.duck=!s.duck
   if(key==='KeyQ')equip(s.inventory[(s.inventory.indexOf(s.held)+1)%s.inventory.length])
   if(key==='Digit1')equip('wrench')
   if(key==='Digit2')equip('gun')
   if(key==='KeyE')use()
   if(key==='Space')attack()
   if(key==='KeyT'){
     if(s.alarm!==null)return toast('The watch party’s over')
     if(s.cooldown>0)return toast('Chant ready in '+Math.ceil(s.cooldown)+'s')
     chant();s.cooldown=21;s.chant=0;s.heckle=14
   }
 }
 const look=(x,y)=>{
   if(s.encore||s.accident||s.scene||s.concert)return
   const v=s.aiming?.00161:.00335
   s.yaw+=x*v;s.pitch=clamp(s.pitch+y*v,-.74,.97)
 }
 function camera(dt){
   const c=cos(s.yaw),sn=sin(s.yaw)
   const anchor=V(p.x,1.61-.44*s.crouch,p.z)
   const side=.56,back=3.08-1.56*s.zoom,angle=s.pitch
   const goal=anchor.clone().add(V(-sn*back+c*side,.32+back*sin(angle),c*back+sn*side))
   ray.set(anchor,goal.clone().sub(anchor).normalize())
   let length=anchor.distanceTo(goal)
   for(const box of blockers)if(ray.intersectBox(box,hit))length=Math.min(length,Math.max(.081,anchor.distanceTo(hit)-.046))
   s.boom=Math.min(length,s.boom+(length-s.boom)*(1-Math.exp(-9*dt)))
   cam.position.copy(anchor).addScaledVector(ray.direction,s.boom)
   player.root.visible=s.boom>.67
   cam.rotation.set(-angle-.067+.044*s.zoom+(s.held==='gun'?s.kick*.026:0),-s.yaw+s.dizzy*.052*cos(s.air*1.49),s.dizzy*.078*sin(2.23*s.air),'YXZ')
   cam.fov=(innerWidth<innerHeight?76:61)-18*s.zoom
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function move(x,z){
   if(plan.free(p.x+x,p.z))p.x+=x
   if(plan.free(p.x,p.z+z))p.z+=z
 }
 function frame(dt,elapsed=dt){
   s.air+=elapsed
   s.motion=(s.motion||0)+dt*(s.slow?.32:1)
   if(s.encore){duet.tick(s,dt);return}
   if(s.accident){accident.tick(s,dt);return}
   rounds.frame(s,dt)
   if(s.scene){s.subtitle=Math.max(0,s.subtitle-dt);programming(s,people,p);return}
   s.time+=dt
   for(const key of ['delay','hurt','foot','subtitle','toast','cooldown','lid','hit','cheer'])s[key]=Math.max(0,s[key]-dt)
   s.kick=Math.max(0,s.kick-dt*(s.held==='gun'?5:1.71))
   if(s.alarm>0){
     s.alarm=Math.max(0,s.alarm-elapsed)
     if(!s.alarm)sendOfficers()
   }
   if((s.beat-=dt)<=0){s.beat=.84;barBed(s.cheer,s.alarm!==null&&s.alarm<12)}
   if(s.alarm===null&&!s.concert&&!s.order&&!s.drunk&&!s.program?.ad&&!s.program?.match){
     if(s.chant&&s.time>=s.chant){s.chant=0;chant()}
     if((s.heckle-=dt)<=0&&s.tally<5&&!s.cheer&&!s.subtitle){
       const live=fans.filter(a=>!a.dead),speaker=live[s.line%live.length],idx=s.line++%lines.heckles.length
       say(speaker,'heckle'+idx,lines.heckles[idx])
       s.heckle=23;s.chant=s.time+s.subtitle+.28
     }
   }
   if(s.concert&&Math.hypot(...stick)>.16)concertView()
   const held=key=>Number(keys.has(key))
   s.yaw+=(held('ArrowRight')-held('ArrowLeft'))*dt*2.04
   s.pitch=clamp(s.pitch+(held('ArrowDown')-held('ArrowUp'))*dt*1.12,-.74,.97)
   s.zoom+=(Number(s.aiming)-s.zoom)*(1-Math.exp(-13*dt))
   const fwd=held('KeyW')-held('KeyS')-stick[1],lateral=held('KeyD')-held('KeyA')+stick[0]
   const sprint=!s.carrying&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))
   drive(s,p,dt,fwd*(1-.2*s.dizzy),lateral+(s.concert?0:s.dizzy)*(.22*sin(s.air*2.51)+.09*sin(s.air)),sprint,(x,z)=>move(x*(s.carrying?.74:1),z*(s.carrying?.74:1)))
   accident.approach(s,sprint||matchMedia('(pointer:coarse)').matches&&Math.hypot(...stick)>.94)
   if(s.accident)return
   if(s.strideSpeed>.28&&!s.foot){sfx('foot');s.foot=sprint?.27:.39}
   for(const a of people){
     if(!a.active||a.dead)continue
     a.speaking=a===s.speaker&&s.subtitle>0
     a.call=a.staff&&s.alarm>55
     if(a.cop)pursuit(a,dt*(s.slow?.32:1))
     else if(a.staff&&s.order)rounds.serving(s,dt)
     else if(!a.inviting)plan.patrol(a,dt*(s.slow?.32:1),s.cheer,s.alarm!==null)
   }
   programming(s,people,p)
   for(const a of people)if(!a.dead&&a.active)a.yaw+=turn(a.yaw,a.angle)*(1-Math.exp(-dt*(s.slow?2:6.1)))
   watch(dt*(s.slow?.32:1))
   if(s.health<=0)finish(false)
 }
 const steam=Array.from({length:17},()=>halo(scene,11.8,1.3,-7,0xffd08e,.71,.17))
 function draw(dt){
   camera(dt)
   const equip=s.held==='gun'?0:s.held==='bag'||s.carrying?3:1
   player.root.rotation.y=-s.yaw
   player.pose({dt,time:s.time,kick:s.kick,equip,aim:s.aiming,pitch:s.pitch,phase:s.phase,speed:s.strideSpeed,duck:s.crouch,lean:s.lean,bank:s.bank,flinch:s.hurt,strafe:s.lateral,back:s.forward,tool:stock[s.held]})
   hold(s)
   player.grip.visible=!s.carrying
   for(const id in hand){
     hand[id].visible=s.held===id
     if(hand[id].visible)player.guns[1].visible=false
   }
   if(s.scene)rounds.cinematic(s,dt)
   s.track=band(s.air,dt,s.concert?cam:null,s.encore)
   if(s.concert)player.root.visible=false
   for(const a of people){
     if(s.accident&&(a.i===8||a.i===9))continue
     a.pose(s.motion||0,dt,s.cheer,p,s.yaw)
     if((s.concert||s.encore)&&a.pos.z<7.5&&a.pos.x< -6.4)a.root.visible=a.shadow.visible=false
   }
   if(s.scene||s.concert||s.accident||s.encore)plastic.reset()
   else if(s.wrap&&s.time-s.wrap.deadAt<1.04){
     const elapsed=s.time-s.wrap.deadAt
     plastic.update({...s,bagging:{motion:elapsed,wrap:clamp(elapsed/.26,0,1)}},player,{head:s.wrap.root.getObjectByName('C0'+s.wrap.i+'_face')})
   }else plastic.update({...s,weapon:s.carrying?1:equip},player)
   for(const item of items)item.glow.visible=s.scan&&item.obj.visible
   if(s.steam>0)s.steam-=dt
   steam.forEach((ball,i)=>{
     ball.visible=s.steam>0
     if(!ball.visible)return
     const u=(i*.23+s.time*1.33)%1
     ball.position.set(11.58+.51*sin(i*13),1.31+u*1.94,-7.06+u*.44)
     ball.material.opacity=.21*(1-u)*s.steam
   })
   world.lid.rotation.z=-1.31*sin(PI*s.lid/1.36)
   world.update(s.air,dt,s.cheer,s.alarm!==null&&s.alarm<9,s.program)
   fire.intensity=s.held==='gun'&&s.kick>.76?12:0
   if(fire.intensity)player.grip.getWorldPosition(fire.position)
   s.action=action();s.focus=acquire(s.held==='gun')
   scan(s)
   display.update(s,p,cam,names[s.held])
   rounds.ui(s)
   flames(s.air,s.accident?Math.max(0,1-Math.abs(s.accident.t-1.67)*3):0,s.accident?.t>=1.94)
   if(s.accident)accident.pose(s,dt)
   if(s.encore)duet.pose(s,dt)
   $('encoreBand').hidden=!!s.cheered
   $('hud').classList.toggle('concert',!!s.concert)
   $('listenBand').hidden=!s.concert
   if(s.concert)$('listenBand').querySelector('small').textContent=s.track.active?'LIVE AT THE CORN PALACE    /    FEATURED SONG':'LIVE AT THE CORN PALACE    /    INSTRUMENTAL'
   if(preset===2)renderer.render(scene,cam)
   else render(scene,cam,s.time,s.zoom,false)
 }
 function step(dt,elapsed=dt){
   if(!s.running)return
   frame(dt,elapsed)
   if(!s.running)return
   draw(dt)
   if(!preset&&++frames>46){
     const next=clamp(budget+(total/46>.033?-.1:total/46<.02?.06:0),.63,1)
     if(next!==budget){budget=next;resize()}
     total=frames=0
   }
   total+=dt
 }
 return {reset,step,press,renderMode,clear,look,release:k=>keys.delete(k),stick:(x,y)=>stick=[x,y],
   pointer:(which,on)=>{if(which===0&&on)attack();if(which===2)s.aiming=on&&!s.carrying&&!s.scene&&!s.concert&&!s.accident&&!s.encore}}
}
