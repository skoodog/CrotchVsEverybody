import {T,group,box,lit,cyl,halo,lamp,clamp,PI,mat} from './graphics.js'
import {quietParty,sfx} from './audio.js'
const {cos,sin}=Math
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)}
const $=id=>document.getElementById(id)
const x=11.97,z=4.69
export function firePit(scene,boxes){
 const base=group(scene,x,0,z),iron=mat(0x2b201b,{shininess:46})
 boxes.push({x,z,w:1.18,d:1.18,h:.51,y:0})
 cyl(base,iron,0,.15,0,.37,.3,.25,32)
 cyl(base,iron,0,.32,0,.35,.29,.67,36)
 cyl(base,0x431707,0,.47,0,.64,.018,.64,36)
 const rim=new T.Mesh(new T.TorusGeometry(.645,.036,8,40),iron)
 rim.rotation.x=PI/2;rim.position.y=.48;base.add(rim)
 for(let i=0;i<12;i++){
   const a=i*PI/6
   box(base,0x1a1511,.3*cos(a),.505,.3*sin(a),.16,.073,.6).rotation.set(.15*sin(a),-a,.14)
 }
 const coals=lit(0xff4910);coals.color.multiplyScalar(2)
 const embers=Array.from({length:30},(_,i)=>{
   const a=i*2.4,r=.56*Math.sqrt(i/30)
   const cx=r*cos(a),cz=r*sin(a)
   box(base,coals,cx,.535,cz,.041,.021,.066)
   return halo(base,cx,.57,cz,i%3?0xff5008:0xffac31,.33,.81,.68)
 })
 const light=lamp(scene,x,.94,z,0xff6926,3.7,4.2)
 return (t,bump,firstPerson=false)=>{
   light.intensity=4.22+.54*sin(16*t)+.38*sin(25*t)+bump*9
   embers.forEach((flame,i)=>{
     const v=(t*(1.34+.33*sin(i))+i*.27)%1
     flame.position.y=.55+v*(.4+.21*sin(i*7)+.48*bump)
     flame.scale.x=.22+.16*(1-v)
     flame.scale.y=.49+.24*sin(i+11*t)+.28*bump
     flame.material.rotation=.2*sin(i+8*t)
     flame.material.opacity=(1-v)*(firstPerson?.39:1.37)
   })
 }
}

// Two variations on a patio collision. Roll once on entry, never once per frame.
export function patioAccident(scene,player,people,cam,say,finish){
 const girls=people.slice(8,10),p=player.root.position
 const phone=group(scene),bulb=lamp(phone,0,.051,.038,0xe6f7ff,0,3)
 box(phone,0x1d181a,0,0,0,.082,.161,.015)
 box(phone,0xc8ae77,0,.047,.011,.053,.045,.006)
 cyl(phone,0x13101a,-.011,.051,.015,.011,.008).rotation.x=PI/2
 phone.visible=false
 let previous=-1
 function begin(s,preview=false){
   const variant=previous<0?Math.floor(Math.random()*2):1-previous
   previous=variant
   s.accident={t:0,variant,preview}
   s.aiming=s.scan=s.slow=false;s.velocity.set(0,0,0)
   s.subtitle=s.toast=s.driftX=s.driftY=s.zoom=0
   quietParty()
 }
 function approach(s,sprint){
   const d=Math.hypot(p.x-x,p.z-z)
   if(d>2.65)s.riskChecked=false
   if(d>1.63||s.riskChecked||p.x>x-.81||Math.abs(p.z-z)>.87)return
   if(s.alarm!==null||s.carrying||s.concert||s.scene||s.order||s.aiming||s.invited||s.tally===5)return
   if(!sprint||s.duck||s.strideSpeed<.67)return
   s.riskChecked=true
   if(Math.random()<.25)begin(s)
 }
 function tick(s,dt){
   const b=s.accident,old=b.t,t=b.t+=dt
   s.subtitle=Math.max(0,s.subtitle-dt)
   const hit=n=>old<n&&t>=n
   if(hit(.86))sfx('deadHit')
   if(hit(1.55))sfx('embers')
   if(hit(2.17))say(girls[0],'patio0',"Oh my God! I’m so sorry!")
   if(hit(5.27))sfx('shutter')
   if(hit(5.59))say(girls[1],'patio'+(1+b.variant),b.variant?'Wait, was that the flashlight?':'I panicked! The flash was on!')
   if(t>8.95)finish(false)
 }
 function pose(s,dt){
   const {t,variant}=s.accident,side=variant?-1:1
   const collide=smooth((t-.76)/.24),fall=smooth((t-.93)/.77),step=smooth((t-1.84)/1.31)
   const lean=smooth((t-2.38)/1.22),photo=smooth((t-4.25)/.91)*(1-smooth((t-5.67)/.52))
   const flash=Math.exp(-Math.max(0,t-5.27)*7.5)*Number(t>=5.27)
   player.root.visible=t<1.94
   player.root.rotation.set(0,variant?PI/2:-PI/2,0)
   p.set(x-1.64+.38*collide+.14*fall,.025+.18*fall+.11*sin(PI*fall),z)
   player.pose({dt,time:s.air,phase:t*9,speed:.34*(1-collide),equip:3,flinch:.46*sin(PI*collide),bank:.41*side*collide})
   player.grip.visible=false
   player.body.rotation.x-=side*fall*1.175
   player.upper.rotation.x+=side*.18*fall
   for(const l of player.limbs){
     l.shoulder.rotation.x+=collide*(1.8+.45*l.s*sin(t*12))
     l.shoulder.rotation.z+=l.s*collide*.86
     l.thigh.rotation.x+=.51*fall*l.s
   }
   for(const [i,a] of girls.entries()){
     const run=smooth((t-i*.13)/1.01)
     const rush=smooth((t-.53)/.24)*(1-smooth((t-.85)/.36))
     a.pos.set(x-3.57+run*(1.61-i*.54)+step*(.87+i*.56)+rush*(i?.12:.25),0,
       z+side*((i?.83:-.56)+(i?-.38:.31)*run+(i?.05:-.27)*step))
     a.yaw=Math.atan2(x-a.pos.x,z-a.pos.z)
     a.inviting=true;a.moving=t<1||t>1.84&&t<3.1;a.step=t*10
     a.speaking=s.speaker===a&&!!s.subtitle
     a.pose(s.air,dt,0,p,0)
     a.body.rotation.x+=lean*(.38+.045*sin(t*5+i))+.16*rush-.2*sin(PI*collide)
     a.face.rotation.x=.15+.23*lean+(a.speaking?.061*sin(t*19):0)
     a.face.rotation.y=(i?-side:side)*.38*(smooth((t-5.5)/.36)-smooth((t-6.82)/.4))
     for(const [j,l] of a.arms.entries()){
       const raise=i&&j?photo:0
       if(!a.moving){
         const panic=sin(PI*smooth((t-.87)/1.03))
         const gesture=.29*sin(t*3.2+j)*Number(a.speaking)
         l.arm.rotation.set(-.56-1.11*raise-gesture-panic*.77-.18*j,0,(j?1:-1)*(-1.04-.36*raise+.44*panic),'XZY')
         l.fore.rotation.y=(j?-1:1)*(.87-.44*raise+.3*panic+.15*j)
       }else if(!i){
         l.arm.rotation.x-=rush*1.06
       }
     }
   }
   phone.visible=t>4.23&&t<6.21
   if(phone.visible){
     const june=girls[1]
     june.arms[1].fore.localToWorld(phone.position.set(.285,.036,0))
     phone.lookAt(x,1,z);bulb.intensity=flash*12
   }
   for(const a of people)if(!girls.includes(a)&&a.pos.x>7&&a.pos.z>0)a.root.visible=a.shadow.visible=false
   const portrait=cam.aspect<1
   if(t<1.94){
     cam.position.set(x-1.3+.7*t,1.71+.13*t,z+side*(portrait?3.99:3.28))
     cam.lookAt(x-1.58+.75*fall,1.12-.35*fall,z)
     cam.rotateZ(-side*.14*fall)
     cam.fov=portrait?77:54
   }else{
     cam.position.set(x+.28,.84+.065*sin(t*2),z)
     cam.lookAt(x-1.08,1.52,z)
     cam.rotateZ(.12*side+.028*sin(t*3))
     cam.fov=(portrait?94:62)-smooth((t-3)/2)*5
   }
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   $('hud').classList.add('interlude')
   $('cutTitle').hidden=$('skipScene').hidden=false
   $('cutTitle').textContent=t<1.94?'SMOKE BREAK   /   THE PATIO':'INSTANT REPLAY   /   UNNECESSARY ROUGHNESS'
   $('feedback').style.background=flash>.025?'rgba(240,249,255,'+flash+')':'rgba(0,0,0,'+Math.max(smooth((t-8.36)/.57),1-clamp(Math.abs(t-1.94)/.19,0,1))+')'
 }
 return {begin,approach,tick,pose,reset(){phone.visible=false;bulb.intensity=0;player.root.position.y=0}}
}
