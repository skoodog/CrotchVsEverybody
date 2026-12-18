import {T,V,PI,paint,clamp,mesh,group} from './graphics.js'
import {crinkle,sfx} from './audio.js'
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export function groceryBag(scene){
 const bag=group(scene)
 const print=paint(1024,512,(c,w,h)=>{
   c.fillStyle='#e9e4cf';c.fillRect(0,0,w,h)
   for(const x of [0,256,512,768,1024]){
     c.save();c.translate(x,260);c.scale(-1,1)
     c.textAlign='center';c.fillStyle=c.strokeStyle='#ac271c';c.lineWidth=2.4
     c.font='70px Display'
     c.strokeText('THANK YOU',0,-63,211);c.fillText('THANK YOU',0,7,211);c.strokeText('THANK YOU',0,77,211)
     c.font='26px Strong';c.fillText('HAVE A NICE DAY',0,111)
     c.restore()
   }
   for(let i=0;i<200;i++){
     const xx=Math.random()*w
     c.fillStyle=i%3?'#110f0e10':'#ffffff42'
     c.beginPath();c.moveTo(xx,0);c.lineTo(xx+5,0);c.lineTo(xx+Math.random()*60-30,h);c.fill()
   }
 })
 const plastic=new T.MeshPhongMaterial({map:print,color:0xb9c1bd,transparent:true,opacity:.88,side:T.DoubleSide,shininess:40,specular:0x76726b})
 const geo=new T.PlaneGeometry(1,1,72,33)
 const skin=mesh(geo,plastic),pos=geo.attributes.position
 const edge=new T.MeshPhongMaterial({color:0xf0edd9,transparent:true,opacity:.71,side:T.DoubleSide})
 skin.renderOrder=5;skin.castShadow=true;skin.frustumCulled=false;bag.add(skin)
 // Relief folds, welded top and broad die-cut handles. The same mesh
 // changes from a collapsed carry shape to a full silhouette in motion.
 for(const sign of [-1,1]){
   const strap=new T.PlaneGeometry(1,1,5,22),a=strap.attributes.position
   for(let j=0;j<=22;j++)for(let i=0;i<=5;i++){
     const k=j/22*PI,r=.086+i*.005
     a.setXYZ(j*6+i,sign*(.082+.013*Math.sin(4*k)+.01*i/5),-.16-r*Math.sin(k),r*Math.cos(k))
   }
   strap.computeVertexNormals()
   bag.add(mesh(strap,edge))
 }
 const seam=mesh(new T.BoxGeometry(.287,.008,.013),edge)
 seam.position.y=.198;bag.add(seam)
 const aim=new T.Quaternion()
 function reset(){bag.visible=false}
 function update(s,player,earl){
   const b=s.bagging,used=s.method===5
   bag.visible=!!b||used||s.weapon===3&&!s.vault
   if(!bag.visible)return
   const t=b?.motion??s.time,k=used?1:b?b.wrap:0
   const wrinkle=used?.3:b?1.55:.82
   const y0=used?-.155:-.178
   for(let j=0;j<=33;j++)for(let i=0;i<=72;i++){
     const v=j/33,a=i/72*2*PI
     const noise=.05*Math.sin(a*19+v*3)+.041*Math.sin(13*a-v*9)+.029*Math.cos(31*a+v*12)+.035*Math.cos(a*5+v*15+t*6)*wrinkle
     const r=(1+noise)*(1-.18*ease((v-.77)/.23))*(.9+.1*Math.sin(v*PI))
     const z=.174*r*Math.sin(a)*(1-ease((.22-v)/.22))
     const x=.161*r*Math.cos(a)
     pos.setXYZ(j*73+i,x,.196+(y0-.196)*v+.009*Math.sin(a*6+v*16),z)
   }
   pos.needsUpdate=true;geo.computeVertexNormals()
   const hand=player.limbs[1].hand
   hand.localToWorld(bag.position.set(0,-.041,0))
   bag.position.y-=.19;bag.position.x+=.058*Math.cos(s.yaw);bag.position.z+=.058*Math.sin(s.yaw)
   bag.rotation.set(Math.PI+.09*Math.sin(7*t)+.29*s.strideSpeed*Math.sin(s.phase),-s.yaw,.16,'YXZ')
   bag.scale.set(.49+.51*k,.92+.08*k,.285+.715*k)
   if(k>0){
     const center=earl.head.localToWorld(V(0,.111,-.016))
     bag.position.lerp(center,k);bag.position.y+=.505*Math.sin(Math.PI*k)
     earl.head.getWorldQuaternion(aim);bag.quaternion.slerp(aim,k)
   }
 }
 reset()
 return {bag,update,reset}
}

// Advance the action on a different clock during the opening. The beat
// display and the accepted key use the same simulation instant, even on pause.
const cues=['KeyA','KeyD','Space','KeyD','KeyA','Space','KeyA','KeyD','KeyA','Space']
const centers=[.62,.68,.57,.71,.62,.56,.73,.63,.59,.69]
export function beatInfo(b){
 const i=Math.min(b.count,9),radius=.225-.011*i
 const low=centers[i]-radius,high=centers[i]+radius
 const cursor=(b.t-b.startBeat)/(1.96-.097*i)
 return {key:cues[i],low,high,cursor,live:cursor>=low&&cursor<=high}
}
export function answer(s,code){
 const b=s.bagging
 if(!cues.includes(code)||b.t<b.startBeat||b.failed||b.finish)return
 const {key,live}=beatInfo(b)
 if(code!==key||!live){b.failed=b.t;crinkle();return}
 b.count++;b.hit=b.t;b.startBeat=b.t+.24
 s.shake=.043;s.pressure=Math.max(s.pressure,6+9*b.count)
 crinkle();sfx('click')
 if(b.count===10)b.finish=b.t
}
export function canGrab(s,p,e,earl){
 if(!s.bag||s.night||s.dead||s.alert||!s.working||s.service<.6||s.call||s.lift)return false
 const n=e.clone().sub(p).setY(0),range=n.length()
 if(range>1.77||range<.46)return false
 const yaw=Math.atan2(n.x,-n.z)
 return Math.cos(yaw+earl.root.rotation.y)>.68&&Math.cos(s.yaw-yaw)>.56
}
export function grab(s,p,e,earl,canGo){
 if(!canGrab(s,p,e,earl))return null
 const n=e.clone().sub(p).setY(0).normalize()
 const yaw=Math.atan2(n.x,-n.z),dest=e.clone().addScaledVector(n,-.55)
 for(let i=1;i<=8;i++){
   const a=p.clone().lerp(dest,i/8)
   if(!canGo(a.x,a.z))return null
 }
 crinkle()
 return {t:0,motion:0,drop:0,reach:0,tremor:0,hold:0,wrap:0,n,yaw,from:p.clone(),dest,start:s.yaw,turn:earl.root.rotation.y,pitch:s.pitch,count:0,hit:-1,first:2.12,startBeat:2.12}
}
export function struggle(s,p,earl,dt){
 const b=s.bagging,t=b.t+=dt
 if(!b.failed&&!b.finish){
   const timing=beatInfo(b)
   if(timing.cursor>timing.high){b.failed=t;crinkle()}
 }
 const push=ease(t/.69),slow=Math.min(t,.54)+clamp(t-.54,0,1.46)*.31+Math.max(0,t-2)
 const pull=b.failed?ease((t-b.failed)/.48):0
 const hold=ease((slow-.82)/.18)*(1-pull),drop=b.finish?ease((t-b.finish)/1.14):0
 s.yaw=b.start+turn(b.start,b.yaw)*push
 s.pitch=b.pitch+(.065-b.pitch)*push
 p.copy(b.from).lerp(b.dest,push*(1-.92*pull))
 // Both characters face the car. Earl spins back toward the player on escape.
 earl.root.rotation.y=b.turn+turn(b.turn,-b.yaw)*push+PI*pull
 s.crouch=.16*hold+1.1*drop
 s.strideSpeed=Math.sin(push*PI)*.47;s.lateral=0;s.forward=1
 s.phase+=s.strideSpeed*dt*20
 if(t>=1.91&&!b.rustled){b.rustled=true;crinkle();s.pressure=Math.max(s.pressure,6)}
 b.motion=slow;b.wrap=ease((slow-.23)/.78)*(1-pull)
 b.hold=hold;b.drop=drop;b.reach=ease((slow-.11)/.57)*(1-pull)
 const jerk=Math.max(0,1-(t-b.hit)*3.4)
 b.tremor=hold*(1-drop)*(.46*Math.sin(slow*14)+.31*Math.cos(slow*8)+jerk*(b.count%2?1:-1))
 return pull===1?'escape':drop===1?'done':null
}
