import {T,box,group,cyl,flat,mat,paint,lit,PI,halo,mesh,batch,clamp} from './graphics.js'
import {unpackMesh} from './modelData.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {actor} from './actors.js'
import {hero} from './holdem.mjs'

const smooth=T.MathUtils.smoothstep
const {sin,cos}=Math
// The eighth chair is on the south rail. Clockwise order matches the pan.
export const positions=Array.from({length:8},(_,i)=>{
 const a=(i-3)*PI/4
 return {x:sin(a),z:-cos(a),a}
})
function baize(){
 return paint(1024,1024,c=>{
   const grad=c.createRadialGradient(512,512,0,512,512,500)
   grad.addColorStop(0,'#1f7153');grad.addColorStop(.82,'#0d4636');grad.addColorStop(1,'#021812')
   c.fillStyle=grad;c.fillRect(0,0,1024,1024)
   const grain=c.getImageData(0,0,1024,1024)
   for(let i=0;i<grain.data.length;i+=4){
     const light=(Math.random()-.5)*18
     for(let j=0;j<3;j++)grain.data[i+j]+=light
   }
   c.putImageData(grain,0,0)
   c.translate(512,512)
   for(const radius of [397,403,489]){
     c.beginPath()
     for(let i=0;i<=8;i++)c.lineTo(radius*sin((i+.5)*PI/4),radius*cos((i+.5)*PI/4))
     c.strokeStyle='#deb96d9e';c.lineWidth=radius===397?3:1.7;c.stroke()
   }
   c.textAlign='center';c.fillStyle='#d1c99066';c.font='36px Georgia'
   for(let i=0;i<8;i++){
     c.fillText('♠',0,-395);c.rotate(PI/4)
   }
   c.rotate(-3*PI/8)
   c.font='30px Strong';c.fillStyle='#d1c99047';c.fillText('T E X A S    G O L D E N',0,6)
 })
}

// A gold-edged law office card, distinct from the red backs of the deck.
function referral(scene){
 const map=paint(512,276,c=>{
   c.fillStyle='#fce7b0';c.fillRect(0,0,512,276)
   c.fillStyle='#122338';c.fillRect(9,9,494,258)
   c.textAlign='center';c.fillStyle='#e6b963';c.font='34px Georgia'
   c.fillText('—   ⚖   —',256,62)
   c.fillStyle='#fff1c9';c.font='95px Display'
   c.fillText('SUGARBEAR',256,162,460)
   c.fillStyle='#e6b963';c.font='48px Strong'
   c.fillText('I N J U R Y   L A W',256,229)
 })
 const card=flat(scene,lit(0xffffff,{map,transparent:true,depthWrite:false}),0,0,0,.336,.181)
 return beat=>{
   card.visible=beat?.cue==='businessCard'
   if(!card.visible)return
   const u=beat.progress
   // Flick it from seat seven into the open felt between the pot and the right rail.
   const slide=1-(1-smooth(u,.38,.60))**2
   card.position.set(1.09-.47*slide,.862+.14*sin(PI*slide),1.07-1.8*slide)
   card.rotation.set(-PI/2+.22*sin(PI*slide),0,.95-1.08*slide)
   card.material.opacity=smooth(u,.35,.39)*(1-smooth(u,.91,.99))
 }
}

export function shedScene(renderer,tex,screen,people){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.032,49)
 const timber=mat(0x754631,{map:tex.stone}),oak=mat(0x51301e,{map:tex.stone})
 const padded=mat(0x321b14,{map:tex.iron,shininess:55}),gold=mat(0xc08d47,{shininess:80}),black=mat(0x141519)
 const shell=group(scene),furniture=group(scene),door=group(scene,.724,0,3.41)
 scene.background=new T.Color(0x061521)
 scene.add(new T.HemisphereLight(0xcfe3ff,0x5d3925,1.01))
 const lamp=new T.PointLight(0xffc782,17,8)
 lamp.position.set(0,3.35,.69);scene.add(lamp)
 const rim=new T.PointLight(0x86dfff,21,6)
 rim.position.set(.76,2.5,5.12);scene.add(rim)
 const key=new T.DirectionalLight(0xffe3c2,1.2)
 key.position.set(-2,4,-2);scene.add(key)
 for(let i=-16;i<=16;i++){
   box(shell,i%3?oak:timber,.29*i,-.044,0,.285,.085,9)
   if(Math.abs(i)>=3)box(shell,i%2?oak:timber,.29*i,1.81,3.48,.287,3.65,.15)
 }
 for(const s of [-1,1]){
   box(shell,oak,s*4.22,1.65,0,.2,3.5,8)
   box(shell,black,s*.76,1.25,3.34,.13,2.57,.24)
   box(shell,gold,s*.76,1.25,3.21,.015,2.57,.013)
   for(const y of [.15,1.07,2.49])box(shell,oak,s*2.52,y,3.34,3.41,.12,.12)
   box(shell,black,s*1.57,2.17,3.15,.23,.45,.23)
   box(shell,lit(0xffbc65),s*1.57,2.14,3.02,.17,.29,.04)
   halo(scene,s*1.57,2.15,2.96,0xff7934,1.15,.39)
 }
 box(shell,oak,0,3.2,3.47,1.5,1.47,.15)
 flat(shell,lit(0x809bb3,{map:tex.sky}),0,2.46,8,16,7,PI)
 box(shell,black,0,-.05,6,10,.09,6)
 for(let i=-5;i<=5;i++){
   box(shell,mat(0x20262d),i*1.2,1,7.74,1.19,2,.2)
   box(shell,lit(i%2?0x845749:0xff8646),i*1.2,1.64,7.62,.63,.091,.06)
 }
 box(door,black,-.71,1.23,0,1.42,2.46,.091)
 for(let i=0;i<7;i++)box(door,i%2?oak:timber,-.112-i*.2,1.23,-.052,.192,2.4,.056)
 for(const y of [.23,1.2,2.23])box(door,black,-.71,y,-.093,1.4,.102,.051)
 for(const s of [-1,1]){
   box(door,gold,-1.26,1.067,s*.1,.094,.25,.06)
   box(door,gold,-1.16,1.09,s*.148,.25,.039,.053)
 }
 const plaque=paint(144,206,c=>{
   c.fillStyle='#ead3a4';c.fillRect(0,0,144,206)
   c.fillStyle='#1b1410';c.font='50px Strong';c.fillText('7',10,48);c.font='112px Georgia';c.fillText('♠',30,138)
 })
 flat(door,lit(0xd8b471,{map:plaque}),-.71,1.68,-.09,.17,.245,PI)
 const oct=(m,y,r,h)=>{cyl(furniture,m,0,y,0,r,h,r,8).rotation.y=PI/8}
 oct(black,.38,.72,.73);oct(oak,.698,1.84,.16);oct(gold,.774,1.851,.025)
 oct(padded,.814,1.84,.068);oct(gold,.844,1.684,.012);oct(lit(0xffffff,{map:baize()}),.852,1.666,.012)
 const ink=lit(0x8e2020),cream=mat(0xffedc5)
 const chipColors=[mat(0xaa2d1c),mat(0x152531),mat(0x207860)]
 const chips=[],backs=[],portraits=[],chairs=[],arms=[]
 const faceMaterial=lit(0xffffff,{map:screen})
 const pitch=referral(scene)

 for(const [i,{x,z,a}] of positions.entries()){
   const chair=group(scene,x*2.03,0,z*2.03)
   chair.rotation.y=-a;chairs.push(chair)
   box(chair,padded,0,.46,0,.62,.15,.58);box(chair,padded,0,.79,-.29,.64,.8,.095)
   for(const s of [-1,1])for(const k of [-1,1])cyl(chair,black,s*.23,.208,k*.221,.03,.42)
   batch(chair)
   const stack=group(scene,x*1.38,.86,z*1.38);stack.rotation.y=-a;chips.push(stack)
   for(let j=0;j<3;j++){
     for(let k=0;k<5+j*2;k++){
       cyl(stack,chipColors[j],-.13-j*.092,k*.011,0,.041,.009)
       cyl(stack,cream,-.13-j*.092,k*.011+.005,0,.041,.002)
     }
     cyl(stack,chipColors[j],-.13-j*.092,(5+j*2)*.011,0,.033,.009)
     cyl(stack,cream,-.13-j*.092,(5+j*2)*.011+.006,0,.015,.004)
   }
   batch(stack)
   if(i===hero)break
   const pair=group(scene,x*1.31,.86,z*1.31);pair.rotation.y=-a;backs.push(pair)
   for(const s of [-1,1]){
     const card=group(pair,.15+s*.043,.005+s*.003,0);card.rotation.y=s*.21
     box(card,cream,0,0,0,.115,.003,.176);box(card,ink,0,.002,0,.101,.002,.163)
     box(card,cream,0,.004,0,.018,.002,.018).rotation.y=PI/4
   }
   batch(pair)
   arms.push(seatedGuest(chair,tex,i))
   // Each portrait samples the live animated cast, including hands and smoke.
   const portrait=group(scene,x*2.01,1.56,z*2.01)
   const circle=new T.CircleGeometry(.32,56),uv=circle.attributes.uv
   const [,,cx,cy]=people[i]
   for(let k=0;k<uv.count;k++)uv.setXY(k,(cx+(uv.getX(k)-.5)*196)/1672,1-(cy+10+(.5-uv.getY(k))*196)/941)
   const image=mesh(circle,faceMaterial);image.rotation.x=-PI/2;portrait.add(image)
   cyl(portrait,gold,0,-.021,0,.331,.02,.331,56);cyl(portrait,black,0,-.048,0,.358,.034,.358,56)
   portraits.push(portrait)
 }
 batch(shell);batch(furniture);batch(door)
 const player=actor(scene,tex.jacket,false,tex.iron,tex)
 player.grip.visible=false
 function render(dt,t,h,pulse,mode,time,beat){
   const aspect=innerWidth/innerHeight
   pitch(beat)
   const opening=mode==='open',exit=mode==='exit',seating=mode==='sit'
   const rise=exit?smooth(time,.61,1.65):0
   const sit=opening?0:exit?1-rise:seating?smooth(time,.73,1.82):1
   const crane=seating?smooth(time,1.9,3.84):opening||exit?0:1
   const walk=opening?smooth(time,.52,2.21):seating?smooth(time,0,.98):exit?smooth(time,1.65,3.52):1
   const reach=opening?1-smooth(time,.99,1.75):sit
   door.rotation.y=1.59*(opening?smooth(time,.35,1.51):exit?smooth(time,1.97,2.84):1-smooth(time,.12,.95))
   player.root.position.set(opening?.13-.14*walk:exit?-.69*sin(walk*PI):seating?.61*(1-walk):0,-sit*.433,opening?3.93-1.18*walk:exit?2.035+2.03*walk:2.035+.759*(1-walk))
   player.root.rotation.y=exit?PI*smooth(time,1.22,2.41):opening?-.31*(1-walk):seating?.38*(1-walk):0
   player.pose({dt,time:t,equip:3,phase:time*8,speed:sin(walk*PI)*.66,enter:{reach,seat:sit,tuck:sit}})
   player.upper.rotation.x-=exit?.36*(1-rise):.052*pulse(hero)
   player.head.rotation.y+=.14*sin(t*1.66)
   chairs[hero].position.z=2.03+(1-sit)*.51
   chairs[hero].position.x=exit?.65*rise:seating||opening?-.65*(1-sit):0
   for(let i=0;i<=hero;i++){
     const p=h?.players[i],lost=p?.out||h?.done&&!p?.stack&&i!==hero&&mode!=='reveal'
     chips[i].visible=!lost&&(!p||!!p.stack)
     chips[i].scale.y=clamp((p?.stack??10000)/10000,.18,2)
     if(i===hero)break
     arms[i](t,pulse(i),!lost,h?.players[i],beat,crane)
     portraits[i].visible=!lost&&crane>.62
     const size=smooth(crane,.62,.99)*(1+.041*sin(t*2.46+i)+.154*pulse(i)+(h?.turn===i?.13:0))
     portraits[i].scale.set(size/Math.max(1,aspect*1.075),size,size*Math.min(1,aspect*1.075))
     backs[i].visible=!!p&&!p.folded&&!h.done
     chairs[i].position.x=positions[i].x*(lost?2.44:2.03)
     chairs[i].position.z=positions[i].z*(lost?2.44:2.03)
   }
   const lift=crane*16,eye=opening?1.36:exit?1.18:1.07
   cam.position.set(opening?.39-.44*walk:exit?-.43:1.21*(1-crane)*(1-smooth(time,0,1.99)),eye+lift,opening?1.31:exit?-.06:.012+.46*crane)
   const aimZ=opening?3.6:exit?2.17+walk:2.07*(1-crane)+.37*crane
   if(crane>0){
     const angle=PI*smooth(crane,.02,.92),orbit=2.06*(1-crane)
     cam.position.x=sin(angle)*orbit
     cam.position.z=aimZ-cos(angle)*orbit+.001*crane
   }
   cam.lookAt(0,opening?1.4:exit?1.19:1.27-.39*crane,aimZ)
   cam.aspect=aspect
   const fov=(aspect<1?66:opening?46:43)
   cam.fov=fov*(1-crane)+crane*2*Math.atan(2.925/(eye+16-.86))*180/PI
   cam.updateProjectionMatrix()
   cam.projectionMatrix.elements[0]*=1+(1.075*aspect-1)*crane
   renderer.setRenderTarget(null);renderer.render(scene,cam)
 }
 return render
}


export async function loadSeats(){
 const bytes=await unpackMesh(ASSETS.seven)
 return (await new GLTFLoader().parseAsync(bytes.buffer,'')).scene
}
function seatedGuest(chair,tex,i){
 const id='C0'+i+'_',root=tex.seven.getObjectByName(id+'base')
 const part=k=>root.getObjectByName(id+k),body=part('body'),head=part('face')
 const shirt=mat(0xf7eadb,{map:i<4?tex.pokerA:tex.pokerB,side:T.DoubleSide,shininess:9})
 const faces=tex.seatFaces??=tex.table.clone()
 if(faces.flipY){faces.flipY=false;faces.needsUpdate=true}
 const skin=mat(0xfff3e8,{map:i===6?tex.sugarbear:faces,side:T.DoubleSide,shininess:8})
 root.traverse(o=>{if(o.isMesh)o.material=o===head?skin:shirt})
 chair.add(root)
 root.position.set(0,.516-part('thighL').position.y,-.059)
 const arms=['L','R'].map((k,j)=>{
   part('thigh'+k).rotation.x=-1.42;part('shin'+k).rotation.x=1.39
   const arm=part('arm'+k),fore=part('fore'+k),sign=j?1:-1
   if((i===1||i===6)&&j){
     const watch=group(fore,.229,0,0)
     cyl(watch,0x5c3d25,0,0,0,.042,.031).rotation.z=PI/2
     cyl(watch,0xd5a258,0,.041,0,.026,.01)
     cyl(watch,0x111111,0,.048,0,.02,.006)
   }
   return {arm,fore,sign}
 })
 if(i===6){
   const cigar=cyl(head,0x54240f,-.051,.052,.146,.009,.145)
   cigar.rotation.set(1.36,.43,.25)
   cyl(cigar,lit(0xff7130),0,.073,0,.008,.005)
 }
 return (time,pulse,show,p,beat,crane)=>{
   root.visible=show
   if(!show)return
   const t=i*2.41+time,chat=beat?.seat===i
   const slump=p?.folded?.085:0,check=i===1?Math.max(0,sin(t*1.47))**6:0
   body.rotation.set(.052+.024*sin(t*2)+pulse*.085+slump,.095*cos(t*.9),.04*sin(t))
   let focus=.18*sin(t*1.2)
   if(i===0)focus+=.64*Math.max(0,cos(t*1.53))
   if(chat&&beat.cue==='pivot')focus+=.47*sin(2*PI*beat.progress)
   if(i===6&&['siren','alert'].includes(beat?.cue))focus=sin(8*t)*1.26
   head.rotation.set(.14+.13*sin(t*1.6)+.45*check-(chat?.15:0)-.33*(1-crane),focus,.09*cos(t*1.6))
   for(const {arm,fore,sign} of arms){
     const tuck=chat&&beat.cue==='hair'&&sign>0?sin(beat.progress*PI):0
     const poke=chat&&beat.cue==='poke'&&sign>0?sin(beat.progress*PI):0
     const flick=chat&&beat.cue==='businessCard'&&sign>0?
       smooth(beat.progress,.31,.38)*(1-smooth(beat.progress,.39,.53)):0
     arm.rotation.set(-body.rotation.x-(i===3?1.43:1.315)-.081*pulse-.31*tuck-.038*cos(t*2+sign),0,sign*(.23-PI/2+.94*poke+.25*flick),'XZY')
     fore.rotation.set(0,-sign*(.59+.09*pulse+.37*check+1.02*tuck-.21*flick),sign*(-.78-.14*pulse+.07*sin(3*t)))
   }
 }
}
