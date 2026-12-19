import {T,V,group,box,cyl,oval,mat,segment,batch,PI,lit,clamp} from './graphics.js'
import {bandClock} from './audio.js'

const {sin,cos}=Math
// Reach a point on the instrument from the Blender shoulder. Each forearm's
// long axis is the T-pose X axis. Solve the triangle in the musician's frame.
function play(a,index,goal){
 const sign=index?1:-1,{arm,fore}=a.arms[index],axis=V(sign,0,0)
 const wrist=a.hands[index]
 wrist.position.copy(goal)
 wrist.rotation.z=sign*.183+Math.sin(a.step+index)*.12
 a.body.worldToLocal(a.root.localToWorld(goal))
 const dir=goal.sub(arm.position),u=fore.position.length(),v=.308
 const reach=clamp(dir.length(),Math.abs(u-v)+.02,u+v-.002)
 dir.normalize()
 const alpha=(reach*reach+u*u-v*v)/(2*reach)
 const pole=V(sign*.51,-1,-.31)
 pole.addScaledVector(dir,-dir.dot(pole)).normalize()
 const joint=dir.clone().multiplyScalar(alpha).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-alpha*alpha)))
 arm.quaternion.setFromUnitVectors(fore.position.clone().normalize(),joint.clone().normalize())
 fore.quaternion.setFromUnitVectors(axis,dir.multiplyScalar(reach).sub(joint).normalize().applyQuaternion(arm.quaternion.clone().invert()))
}

export function stage(scene,members){
 const [bass,mixer,singer,picker]=members
 const brass=mat(0xe4ac52,{shininess:83}),metal=mat(0xbdbdba,{shininess:97}),black=mat(0x141315),wood=mat(0x9d4120),ivory=mat(0xeae0bd)
 const deck=group(scene)
 for(const [i,a] of members.entries()){
   const [x,z,angle]=[[-12.39,8.38,2.86],[-8.826,9.21,-2.79],[-10.92,8.075,PI],[-9.613,8.157,-2.99]][i]
   a.pos.set(x,0,z);Object.assign(a,{active:true,yaw:angle,step:0})
   const skin=mat([0x924d37,0xbe7958,0xc08869,0xd29476][i],{shininess:13})
   a.hands=[-1,1].map(sign=>{
     const palm=group(a.root)
     oval(palm,skin,0,0,0,.047,.055,.033)
     for(let j=0;j<4;j++){
       const y=.03-j*.018,digit=group(palm,-sign*.027,y,.011)
       digit.rotation.y=sign*.35
       oval(digit,skin,-sign*.027,0,.004,.043-j*.003,.011,.012)
       oval(digit,skin,-sign*.059,0,-.006,.014,.011,.022)
     }
     oval(palm,skin,sign*.018,.04,-.003,.027,.022,.014)
     batch(palm);return palm
   })
 }
 const upright=group(bass.root,-.271,0,.299)
 cyl(upright,metal,0,.112,0,.011,.224)
 // Arched spruce top, two bouts, waist, bridge, fingerboard, tailpiece and scroll.
 for(const [y,xr,yr] of [[.515,.316,.339],[.792,.21,.226],[.979,.267,.226]]){
   oval(upright,mat(0x311411),0,y,0,xr+.009,yr+.009,.151)
   oval(upright,wood,0,y,.014,xr,yr,.152)
 }
 box(upright,black,0,1.39,.139,.081,1.022,.041)
 box(upright,wood,0,1.497,.096,.064,.774,.072)
 oval(upright,wood,0,1.94,.115,.064,.106,.041)
 oval(upright,black,0,.425,.17,.061,.196,.025)
 box(upright,ivory,0,.688,.183,.154,.059,.034)
 for(let i=0;i<4;i++){
   const x=(i-1.5)*.018
   segment(upright,metal,V(x,.411,.199),V(x,1.98,.168),.0021)
   oval(upright,brass,(i%2?1:-1)*.069,1.844+i*.038,.11,.026,.018,.016)
 }
 for(const s of [-1,1]){
   segment(upright,black,V(s*.106,.638,.16),V(s*.136,.807,.136),.012)
   for(const j of [-1,1])oval(upright,black,s*(.121+.015*j),.721+.084*j,.148-j*.012,.026,.033,.013)
 }
 batch(upright)
 const banjo=group(picker.root,.134,1.057,.256)
 for(const [m,r,z,len] of [[brass,.212,0,.103],[black,.196,.052,.008],[ivory,.184,.061,.008]]){
   cyl(banjo,m,0,0,z,r,len,r,44).rotation.x=PI/2
 }
 for(let j=0;j<18;j++)oval(banjo,metal,.199*cos(j*PI/9),.199*sin(j*PI/9),.063,.012,.012,.011)
 box(banjo,wood,-.451,0,.034,.58,.076,.051)
 box(banjo,black,-.45,0,.065,.562,.065,.018)
 for(let i=0;i<14;i++)box(banjo,metal,-.222-i*.036,0,.076,.004,.067,.004)
 for(let i=-2;i<=2;i++)box(banjo,metal,-.31,i*.011,.079,.894,.002,.002)
 box(banjo,wood,-.766,0,.04,.135,.096,.059)
 box(banjo,wood,.068,0,.069,.019,.09,.018)
 for(let i=0;i<4;i++)cyl(banjo,ivory,-.8+.026*i,i%2?.056:-.056,.038,.011,.039)
 batch(banjo)
 const stand=group(singer.root,0,0,.277)
 cyl(stand,black,0,.026,0,.177,.043)
 cyl(stand,metal,0,.863,0,.011,1.697)
 cyl(stand,black,0,1.694,0,.025,.18).rotation.x=PI/2
 oval(stand,metal,0,1.696,-.104,.04,.043,.046)
 batch(stand)
 const desk=group(mixer.root,0,.969,.348)
 box(desk,black,0,0,0,.93,.193,.389)
 for(let x of [-.38,.38])box(desk,metal,x,-.513,0,.048,.979,.048)
 const green=lit(0x75ffd7),amber=lit(0xff7731)
 for(let i=0;i<11;i++){
   const x=i*.073-.363
   box(desk,metal,x,.102,.023,.006,.009,.213)
   box(desk,ivory,x,.119,.069*sin(i*3.34),.042,.027,.029)
   box(desk,i%3?green:amber,x,.107,-.124,.023,.017,.026)
   box(desk,i%2?green:amber,x,0,.2,.025,.015,.009)
 }
 batch(desk)
 const phones=group(mixer.face)
 for(const x of [-.103,.103])oval(phones,black,x,.074,.017,.047,.067,.055)
 box(phones,black,0,.198,0,.21,.012,.031)
 for(let i=0;i<2;i++)box(phones,black,i?.103:-.103,.145,0,.012,.114,.039)
 batch(phones)
 for(const x of [-12.34,-9.28]){
   box(deck,black,x,.409,7.655,.607,.293,.345).rotation.x=.24
   cyl(deck,metal,x,.447,7.484,.092,.029).rotation.x=PI/2
 }
 batch(deck)
 const mouth=singer.face.geometry.attributes.position,neutral=mouth.array.slice()
 mouth.setUsage(T.DynamicDrawUsage)
 let voice=0
 return (time,dt,cam,encore)=>{
   const track=bandClock(time),beat=track.beat*2*PI,pulse=sin(beat)
   voice+=(track.voice-voice)*(1-Math.exp(-31*dt))
   for(const [j,a] of members.entries()){
     a.step=beat;a.pose(time,dt,0)
     a.body.rotation.z+=.041*sin(beat*.5+j)
     a.face.rotation.x+=.058*cos(beat+j)
   }
   upright.rotation.z=.027*sin(.5*beat)
   play(bass,0,V(-.272,1.425+.11*sin(.37*beat),.494))
   play(bass,1,V(-.132+.05*pulse,1.122-.047*cos(beat),.499))
   mixer.face.rotation.x=.34+.04*pulse
   play(mixer,0,V(-.169+.075*sin(time*.81),1.098,.387))
   play(mixer,1,V(.164,1.102,.332+.072*cos(beat*.23)))
   singer.face.rotation.x=.025+.064*sin(beat*.5)-voice*.093
   singer.face.rotation.y=.104*sin(time*1.7)
   singer.body.rotation.z*=.51
   play(singer,1,V(.044,1.535+.05*pulse,.271))
   play(singer,0,V(-.319-.117*pulse,1.063+voice*.29+.136*sin(.5*beat),.313))
   for(let i=0;i<mouth.count;i++){
     const x=neutral[i*3],y=neutral[i*3+1],z=neutral[i*3+2]
     if(z>.032&&y<.079)mouth.setY(i,y-.022*voice*Math.exp(-((x/.055)**2)-(((y-.037)/.033)**2)))
   }
   mouth.needsUpdate=true
   banjo.rotation.z=-.313+.047*cos(beat*.5)
   play(picker,0,V(-.316-.067*sin(beat*.45),1.204,.365))
   const right=V(.143+.021*pulse,1.052+.069*sin(beat*2),.381)
   if(encore){
     const ease=(a,b)=>T.MathUtils.smoothstep(encore.t,a,b)
     const wave=ease(.48,.88)-ease(1.52,1.86),offer=ease(2.58,3.3)-ease(3.55,4.26)
     const salute=ease(6.98,7.38)-ease(8.73,9.39)
     right.lerp(V(.27+.069*sin(11*encore.t),1.52,.303),wave)
     right.lerp(V(.213,1.33,.558),offer)
     right.lerp(V(.382,1.952,.21),salute)
   }
   play(picker,1,right)
   if(cam){
     cam.fov=cam.aspect<1?70:48
     const distance=clamp(5.76/cam.aspect,3.69,7.88)
     cam.position.set(-10.64+sin(.28*time)*.44,1.94+.083*sin(.41*time),7.98-distance)
     cam.lookAt(-10.76,1.65,8.38)
     cam.updateProjectionMatrix();cam.updateMatrixWorld()
   }
   return track
 }
}
