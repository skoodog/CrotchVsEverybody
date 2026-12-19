import {T,V,box,group,cyl,mat,lit,flat,oval,segment,paint,shade,halo,lamp,batch,PI} from './graphics.js'

export const zone=p=>p.x< -14?'Women’s room':p.x>=7?p.z<0?'Kitchen':'Smoking patio':p.x< -8&&p.z<0?'Restroom':p.z>7?'Front door':'The Corn Palace'
import {highlights} from './broadcast.js'
function broadcast(tex){
 const programs=highlights(tex)
 const screen=paint(896,504,()=>{}),ctx=screen.image.getContext('2d')
 let previous=-1
 function update(time,cheer,program){
   const t=Math.floor(time*24)
   if(t===previous)return
   previous=t
   const c=ctx,run=(t%288)/288
   if(programs.paint(c,program)){screen.needsUpdate=true;return}
   c.fillStyle='#385c3c';c.fillRect(0,0,896,504)
   for(let i=-2;i<11;i++){
     const x=i*125-run*207
     c.fillStyle=i%2?'#466e45':'#507d4e';c.fillRect(x,0,125,504)
     c.fillStyle='#c4cfb2';c.fillRect(x,0,3,504)
     for(let j=0;j<8;j++)for(const y of [165,324])c.fillRect(x+15*j,y,3,17)
     c.font='bold 44px serif';c.fillText(10*(i>4?9-i:i+1),x-19,114)
   }
   for(let team=0;team<2;team++)for(let i=0;i<11;i++){
     const x=413+(team?1:-1)*(54+i%3*49)+Math.sin(4*run+i)*183*run+(i===2?run*402:0)
     const y=58+(i*33)%350+Math.cos(i*4+t/6)*12
     c.fillStyle='#19202185';c.fillRect(x+9,y+18,28,10)
     c.fillStyle=team?'#17171c':'white'
     for(const s of [-1,1])c.fillRect(x+s*8,y+10,7,10+s*Math.sin(t*.88+i)*8)
     c.fillStyle=team?'#ffae12':'#fa6517';c.fillRect(x-12,y-13,26,29)
     c.fillStyle=team?'#16151b':'#fff';c.beginPath();c.arc(x+3,y-12,10,0,PI*2);c.fill()
   }
   c.fillStyle='#14151e';c.fillRect(0,424,896,80)
   c.font='46px Strong';c.fillStyle='#ffe29d';c.fillText('IOWA   17',36,478)
   c.fillStyle='#fa5e0e';c.fillRect(238,426,340,78)
   c.fillStyle='#fff';c.fillText('TENNESSEE   21',260,478)
   c.font='33px Strong';c.fillText('4TH    0:'+String(59-Math.floor(time)%60).padStart(2,'0')+'    •    3 & 8',608,475)
   if(cheer){c.fillStyle='#11212ae8';c.fillRect(0,163,896,125);c.fillStyle='#ffe9b9';c.font='86px Display';c.fillText('TOUCHDOWN!',235,263)}
   screen.needsUpdate=true
 }
 update(0,false);return {screen,update,stop:programs.stop}
}
export function taproom(scene,tex){
 scene.background=new T.Color(0x112327);scene.fog=new T.FogExp2(0x282121,.021)
 scene.add(new T.HemisphereLight(0xffe2c2,0xb4a899,.92))
 const key=new T.DirectionalLight(0xffcf98,.77);key.position.set(-5,8,4);scene.add(key)
 key.castShadow=true;key.shadow.mapSize.set(1536,1536)
 Object.assign(key.shadow.camera,{left:-19,right:19,top:18,bottom:-18,near:.01,far:37})
 key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.0003;key.shadow.normalBias=.035
 const env=group(scene),boxes=[],show=broadcast(tex)
 const wallM=mat(0x8b5740,{map:tex.brick}),wood=mat(0x713d27,{map:tex.stone,shininess:39}),iron=mat(0x605e53,{map:tex.iron}),dark=mat(0x151717)
 const steel=mat(0xaca9a1,{map:tex.iron,shininess:94}),leather=mat(0x792821),brass=mat(0xb28441,{shininess:66}),cream=mat(0xdedac2),neon=lit(0xffb347)
 wallM.tile=3.7;wood.tile=2.1;steel.tile=1.84;iron.tile=2.1;neon.color.multiplyScalar(3.8)
 function solid(x,z,w,d,h=4.55,m=wallM,y=0){
   const obj=box(env,m,x,y+h/2,z,w,h,d)
   boxes.push({x,z,w,d,y,h:h+y});return obj
 }
 function art(name,x,y,z,w,h,rot=0,boost=1){
   const m=lit(0xffffff,{map:tex[name]});m.color.multiplyScalar(boost)
   return flat(env,m,x,y,z,w,h,rot)
 }
 function sign(text,x,y,z,w,h,rot=0,col='#ffdba4',bg='#21150f',power=1){
   const map=paint(768,160,(c,w,h)=>{
     c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=c.strokeStyle=col
     c.lineWidth=5;c.strokeRect(8,8,w-16,h-16)
     c.font='107px Strong';c.textAlign='center';c.fillText(text,w/2,119,718)
   })
   const m=lit(0xffffff,{map});m.color.multiplyScalar(power);flat(env,m,x,y,z,w,h,rot)
 }
 const planks=paint(1024,1024,c=>{
   let seed=2014
   const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
   c.fillStyle='#1f150e';c.fillRect(0,0,1024,1024)
   for(let i=0;i<20;i++){
     for(let j=-1;j<=2;j++){
       const x=j*512+i%3*160,y=i*51.2
       c.fillStyle='hsl(23,32%,'+(22+random()*14)+'%)';c.fillRect(x,y,509,49)
       for(let k=0;k<820;k++){
         c.fillStyle=random()<.6?'#1b0d081f':'#e9bb8024'
         c.fillRect(x+random()*450,y+random()*48,random()*64,.4+random()*1.4)
       }
     }
   }
 })
 planks.wrapS=planks.wrapT=T.RepeatWrapping
 const timber=mat(0xd2b08a,{map:planks,bumpMap:planks,bumpScale:.028,specular:0x685246,shininess:33})
 timber.tile=4.56
 box(env,timber,-3.45,-.096,1,21.1,.19,18)
 box(env,steel,10.5,-.096,-4,7,.19,8)
 const wet=mat(0x999999,{map:tex.road,shininess:51,specular:0x6d7076});wet.tile=2.77
 box(env,wet,10.5,-.092,5,7,.184,10)
 box(env,iron,-3.5,4.6,1,21,.14,18);box(env,iron,10.5,4.6,-4,7,.14,8)
 for(let z=-7.4;z<10;z+=2.1){
   box(env,wood,-3.5,4.24,z,21,.46,.25)
   for(let k=0;k<11;k++)cyl(env,neon,k*1.9-13.1,4,z,.042,.099,.04,6)
 }
 solid(0,-8,28,.24);solid(0,10,28,.25);solid(-14,-7.27,.28,1.46);solid(-14,2.7,.28,14.6);solid(14,1,.25,18)
 // Four openings connect the room to the toilets, kitchen and patio.
 solid(-8,-4,.21,8);solid(-12.34,0,3.33,.2);solid(-8.35,0,.88,.2)
 solid(7,-5.71,.18,4.6);solid(7,.94,.18,5.12);solid(7,7.93,.18,4.22)
 solid(7.59,0,1.2,.21);solid(12.14,0,3.74,.21)
 for(const [x,z,w,rot,txt] of [[-9.75,0,1.92,0,'RESTROOMS'],[7,-2.51,1.8,-PI/2,'KITCHEN'],[7,4.65,2.33,-PI/2,'PATIO'],[9.24,0,2.13,0,'STAFF ONLY']]){
   const d=group(env,x,0,z);d.rotation.y=rot
   for(const s of [-1,1])box(d,wood,s*w/2,1.43,0,.095,2.87,.32)
   box(d,wood,0,3.63,0,w,1.89,.22)
   sign(txt,x+Math.sin(rot)*.18,2.99,z+Math.cos(rot)*.18,w*.98,.43,rot,'#ffd092','#471c11',1.8)
 }
 for(const x of [-.79,.79])box(env,wood,x,1.45,9.83,1.53,2.9,.17)
 sign('EXIT',0,3.18,9.7,1.35,.5,PI,'#fff5ce','#9d1808',2)
 for(let x of [-.15,.15])box(env,brass,x,1.32,9.68,.039,.51,.17)
 for(const x of [-11.7,-6.91,4.47])art('history',x,2.24,9.857,4.65,3.66,PI,.79)
 for(const z of [2.68,7.5])art('history',-13.834,2.05,z,4.84,3.31,PI/2,.91)
 for(const x of [-5.53,-.59,4.34])art('bottles',x,2.01,-7.855,4.9,3.82,0,1.34)
 for(const x of [-7.82,-3.09,1.88,6.83])box(env,wood,x,2,-7.79,.17,4,.25)
 for(const y of [.43,1.29,2.04,2.74])box(env,wood,-.5,y,-7.66,14.56,.075,.41)
 sign('THE  CORN  PALACE',-.3,4.031,-6.49,5.72,.54,0,'#ffc977','#4d1d13',1.5)
 const tv=lit(0xffffff,{map:show.screen});tv.color.multiplyScalar(1.31)
 for(const [x,z,r,w] of [[-.24,-6.74,0,3.12],[-5.4,-6.91,0,2.96],[4.7,-6.92,0,2.99],[-13.55,3.23,PI/2,3.21],[6.75,1.68,-PI/2,2.69]]){
   const mount=group(env,x,2.785,z);mount.rotation.y=r
   box(mount,dark,0,0,0,w+.16,w*.5625+.19,.16)
   flat(mount,tv,0,0,.087,w,w*.5625)
   halo(scene,x+.15*Math.sin(r),2.56,z+.15*Math.cos(r),0x69fecc,w*1.49,.12,2)
 }
 solid(-.67,-4.35,10.7,1.03,1.08,wood)
 box(env,timber,-.67,1.112,-4.35,10.94,.101,1.28)
 box(env,brass,-.67,.867,-3.795,10.82,.085,.1)
 box(env,neon,-.67,1.011,-3.8,10.66,.026,.056)
 for(let i=0;i<15;i++)box(env,iron,-5.79+.73*i,.489,-3.813,.054,.96,.066)
 segment(env,brass,V(-5.84,.164,-3.55),V(4.55,.164,-3.55),.032)
 function beer(x,y,z){
   cyl(env,brass,x,y+.102,z,.05,.204,.075,12)
   cyl(env,cream,x,y+.209,z,.076,.022,.074,12)
 }
 for(const x of [-5.08,-3.8,-2.28,.74,1.64,3.17,4.32]){
   beer(x,1.17,-4.12)
   cyl(env,brass,x,.411,-3.03,.041,.766)
   cyl(env,dark,x,.063,-3.03,.22,.11)
   cyl(env,leather,x,.78,-3.03,.244,.124)
   boxes.push({x,z:-3.03,w:.38,d:.38,y:0,h:.842})
 }
 for(const x of [-3.11,2.3]){
   cyl(env,brass,x,1.39,-4.6,.086,.49)
   for(let j=-1;j<=1;j++)cyl(env,iron,x+j*.118,1.68,-4.6,.027,.21)
 }
 for(const [x,z] of [[-5,.35],[3.13,1.08],[-1.35,5.47],[-9.96,5.5]]){
   cyl(env,timber,x,.96,z,1.13,.126,1.13,36)
   cyl(env,iron,x,.48,z,.122,.96)
   cyl(env,dark,x,.04,z,.52,.081)
   boxes.push({x,z,w:1.89,d:1.89,y:0,h:1.03})
   for(let j=0;j<3;j++)beer(x+.58*Math.cos(2.1*j),1.028,z+.58*Math.sin(2.1*j))
   cyl(env,cream,x,1.066,z,.263,.046,.29)
   for(const side of [-1,1]){
     const seat=x+side*1.66
     boxes.push({x:seat,z,w:.54,d:.63,y:0,h:.58})
     box(env,leather,seat,.57,z,.58,.124,.62)
     box(env,wood,seat,.473,z,.55,.071,.59)
     for(const j of [-1,1]){
       for(const k of [-1,1])box(env,wood,seat+.213*j,.23,z+.246*k,.063,.46,.062)
       box(env,wood,seat+.24*side,.823,z+.246*j,.052,.62,.061)
     }
     box(env,leather,seat+.244*side,.99,z,.085,.254,.58)
     box(env,brass,seat+.244*side,1.133,z,.096,.037,.59)
     box(env,wood,seat,.22,z,.046,.047,.492)
   }
   shade(scene,x,z,4.1,3.6,.89)
   cyl(env,iron,x,3.93,z,.019,1.04)
   cyl(env,mat(0x214033),x,3.33,z,.49,.359,.18,28)
   cyl(env,neon,x,3.149,z,.444,.025)
   halo(scene,x,3.072,z,0xffae5b,3.47,.42,1.46)
   lamp(scene,x,3.01,z,0xffa55a,11.5,6.1)
 }
 for(let i=-13;i<7;i+=.49){
   const g=group(env,i,3.53,5.06);g.rotation.z=Math.sin(i)*.085
   const flag=Math.floor(i*2)%2?mat(0xe5751b):mat(0xd5a016)
   box(g,flag,0,.46+.24*Math.cos(i*.35),0,.43,.54,.04)
   box(g,cream,0,.28+.24*Math.cos(i*.35),0,.43,.043,.049)
 }
 for(const x of [-5,0,4])lamp(scene,x,2.13,-5.13,0xffad60,12.5,6.6)
 lamp(scene,1,3.34,-1.91,0xc4ecff,10,8)
 // Kitchen appliances and the hinged chest freezer.
 art('range',10.52,2.17,-7.85,6.83,4.26,0,1.06)
 solid(10.49,-7.26,6.76,.92,1.02,steel)
 for(let i=0;i<6;i++){
   const x=7.89+i*1.04
   box(env,iron,x,.67,-6.79,.89,.52,.043)
   cyl(env,brass,x,.92,-6.754,.051,.06).rotation.x=PI/2
   if(i<3)cyl(env,dark,x,1.05,-7.22,.314,.07)
   else{
     box(env,steel,x,1.14,-7.22,.91,.26,.78)
     box(env,brass,x,1.275,-7.22,.74,.016,.68)
     box(env,dark,x,1.329,-6.8,.065,.064,.49)
   }
 }
 solid(13.19,-2.28,1.11,3.21,1,cream)
 const lid=group(scene,13.74,1,-2.28)
 box(lid,steel,-.551,.045,0,1.17,.12,3.25)
 box(lid,dark,-1.138,.05,0,.061,.075,.43)
 sign('DEEP FREEZE',12.611,.66,-2.23,1.98,.38,-PI/2,'#f1f4ce','#134354')
 lamp(scene,10.91,3.7,-4.41,0xcdefff,25,8)
 // Restroom
 for(let i=0;i<17;i++){
   box(env,steel,-11,i*.151+.082,-7.854,5.76,.145,.057)
   box(env,steel,-13.84,i*.151+.082,-2.28,.055,.145,4.54)
 }
 box(env,iron,-11.24,.006,-4.04,5.35,.018,7.77)
 for(let x of [-12.87,-11.3,-9.7]){
   box(env,cream,x,.84,-7.62,.64,1.12,.27)
   oval(env,cream,x,.56,-7.42,.37,.324,.386)
   oval(env,mat(0x465c61),x,.732,-7.32,.268,.121,.26)
   cyl(env,steel,x,1.61,-7.63,.056,.46)
   boxes.push({x,z:-7.47,w:.7,d:.69,h:1.42,y:0})
 }
 for(const x of [-12.12,-10.52])solid(x,-7.25,.084,1.31,1.97,iron,.33)
 solid(-13.44,-2.47,.81,3.61,.86,steel)
 sign('WASH YOUR HANDS',-13.76,2.54,-2.5,2.14,.39,PI/2,'#daf5e5','#15382f')
 sign('EMPLOYEES MUST CRY BEFORE RETURNING TO WORK',-8.128,1.79,-4.26,3.6,.54,-PI/2,'#c8dacc','#20252a')
 for(const z of [-3.42,-1.48]){
   cyl(env,steel,-13.66,1.1,z,.026,.35)
   box(env,steel,-13.55,1.24,z,.26,.045,.043)
 }
 for(let z of [-3.42,-1.48])oval(env,cream,-13.38,.95,z,.391,.121,.474)
 box(env,mat(0x61747b),-13.81,1.78,-2.47,.066,1.29,3.52)
 lamp(scene,-11.18,3.03,-4.47,0xc6ffdc,19,7)
 // The second washroom connects through a dogleg by the sinks.
 box(env,steel,-17.06,-.099,-4,6.13,.19,8)
 box(env,iron,-17.06,4.6,-4,6.13,.14,8)
 solid(-20,-4,.24,8);solid(-17,-8,6,.24);solid(-17,0,6,.22)
 sign('WOMEN',-13.82,2.63,-5.55,1.84,.42,PI/2,'#ffccdf','#680c34',1.85)
 sign('RESTROOMS',-14.17,2.55,-5.52,1.74,.4,-PI/2)
 for(const x of [-17.07,-19.04]){
   for(let i=0;i<13;i++)box(env,mat(i===8?0x2e756a:0xc2a89e),x,i*.202+.11,-7.85,1.95,.197,.062)
   solid(x,-7.25,.72,1.03,.52,cream)
   oval(env,cream,x,.51,-6.89,.37,.098,.51)
   oval(env,dark,x,.58,-6.82,.265,.041,.33)
   box(env,cream,x,.889,-7.502,.731,.713,.359)
   box(env,cream,x,1.25,-7.502,.806,.05,.395)
   box(env,brass,x-.235,1.108,-7.301,.111,.049,.038)
   cyl(env,cream,x+.66,.77,-7.25,.1,.144).rotation.z=PI/2
 }
 solid(-18.05,-6.36,.076,2.93,2.15,mat(0x28554e),.23)
 solid(-17,-.5,5.71,.89,.96,steel)
 for(const x of [-19,-17,-15]){
   oval(env,cream,x,.99,-.56,.49,.15,.33)
   box(env,mat(0x637778),x,1.97,-.15,1.41,1.65,.099)
   box(env,neon,x,2.82,-.31,1.43,.069,.09)
 }
 lamp(scene,-17.37,3.5,-5.01,0xffe3cb,24,7)
 lamp(scene,-18.08,2.75,-1.28,0xff567e,16,5)
 sign('THE  PALACE  PLAYERS',-10.78,3.16,9.57,5.84,.68,PI,'#ffe5a0','#731430',2.45)
 solid(-10.81,8.72,5.88,2.32,.26,wood)
 for(const x of [-13.38,-8.24]){
   solid(x,8.79,.62,.86,1.84,dark)
   for(const y of [.71,1.34])cyl(env,iron,x,y,8.34,.235,.096).rotation.x=PI/2
 }
 lamp(scene,-11.02,3.37,7.61,0xed4f78,21,6)
 // Rain in the courtyard, visible through both doorways.
 for(const z of [2.53,7.42])art('brickyard',13.845,2.22,z,4.97,4.46,-PI/2,1.09)
 art('brickyard',10.51,2.21,9.856,6.77,4.47,PI,1.25)
 sign('SMOKE  BREAK',12.14,2.28,.127,2.64,.46,0,'#ffaf6b','#301915',1.42)
 for(let x of [9.23,12.27]){
   solid(x,8.09,1.92,.56,.61,wood)
   box(env,wood,x,.84,8.36,1.9,.58,.124)
   cyl(env,iron,x,.81,8.09,.171,.23)
 }
 for(const z of [1.3,4.4,7.57]){
   box(env,iron,13.68,2.85,z,.211,.081,.33)
   cyl(env,neon,13.6,2.67,z,.095,.26)
   halo(scene,13.51,2.64,z,0xffb155,1.62,.52)
 }
 for(let i=0;i<13;i++){
   const y=3.7-.62*Math.sin(PI*i/12)
   segment(env,dark,V(7+i*.52,y,6.45),V(7+(i+1)*.52,3.7-.62*Math.sin(PI*(i+1)/12),6.45),.014)
   oval(env,neon,7+i*.52,y-.067,6.45,.048,.081,.048)
 }
 const rain=new Float32Array(990*6)
 for(let i=0;i<rain.length;i+=6){
   rain[i]=7.13+Math.random()*6.68;rain[i+1]=Math.random()*6;rain[i+2]=.16+Math.random()*9.64
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(rain,3))
 const rainLines=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0x89bace,transparent:true,opacity:.22,depthWrite:false}));rainLines.frustumCulled=false;scene.add(rainLines)
 const moon=lamp(scene,10.09,3.66,5.37,0x83ceff,26,8.6)
 lamp(scene,12.96,2.79,1.96,0xff7430,13,6)
 const warning=lamp(scene,0,2.2,8.9,0xff1000,0,10)
 batch(env);env.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
 function update(t,dt,cheer,alarm,program){
   show.update(t,cheer,program)
   for(let i=0;i<rain.length;i+=6){
     rain[i+1]=(rain[i+1]+6-11*dt)%6
     rain[i+3]=rain[i]+.034;rain[i+4]=rain[i+1]+.22;rain[i+5]=rain[i+2]
   }
   geometry.attributes.position.needsUpdate=true
   warning.intensity=alarm?39*Math.max(0,Math.sin(t*14)):0
   warning.color.set(Math.sin(t*7)>0?0xff2010:0x284dff)
   moon.intensity=26+1.6*Math.sin(t*2)
 }
 return {boxes,lid,update,stop:show.stop}
}
