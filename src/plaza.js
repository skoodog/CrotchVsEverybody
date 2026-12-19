import {annex} from './backroom.js'
import {pawnShop} from './pawn.js'
import {television} from './television.js'
import {workRadio} from './radio.js'
import {serviceTruck,parked} from './service.js'
import {storefront} from './storefront.js'
import {vehicle} from './vehicles.js'
import {T,V,mesh,group,mat,lit,box,cyl,oval,segment,flat,shade,halo,lamp,paint,PI,batch,environment} from './graphics.js'
import {weapon} from './actors.js'
const rubber=mat(0x13141a),trim=mat(0x28282a),chrome=mat(0xb3b6ae,{shininess:83}),red=mat(0x99231b),yellow=mat(0xe29719),white=lit(0xffebbc),taillight=lit(0xff3215)
function tire(p,x,y,z,tread,r=.34){
 const g=group(p,x,y,z)
 const outer=cyl(g,tread,0,0,0,r,.214,r,28)
 outer.rotation.z=PI/2
 const uv=outer.geometry.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i)*7)
 for(let s of [-1,1]){
   let hoop=mesh(new T.TorusGeometry(r*.79,r*.205,10,30),rubber);hoop.rotation.y=PI/2;hoop.position.x=.065*s;g.add(hoop)
   cyl(g,chrome,s*.105,0,0,r*.59,.02,r*.59,24).rotation.z=PI/2
   cyl(g,trim,s*.118,0,0,r*.485,.012,r*.485,24).rotation.z=PI/2
   for(let i=0;i<4;i++)box(g,chrome,s*.128,0,0,.021,r*.92,.055).rotation.x=i*.7854
 }
 return g
}
export function plaza(scene,tex){
 const car=(parent,x,z,color,angle=0,on=false)=>vehicle(parent,tex,x,z,color,angle,on,x===17.37||x===-12.61||x===21)
 const weather=environment(scene,tex)
 const dirt=(map,c=0xffffff)=>new T.MeshPhongMaterial({map,color:c,bumpMap:map,bumpScale:.016,shininess:26,specular:0x383735})
 const yellow=dirt(tex.ochre),blue=dirt(tex.blue),tread=dirt(tex.tread,0x89868a)
 const switchface=dirt(tex.switchplate),drum=dirt(tex.drum)
 drum.emissiveMap=tex.drum;drum.emissive.setScalar(.35)
 switchface.emissiveMap=tex.switchplate;switchface.emissive.setScalar(.38)
 const tiles=(name,col,scale)=>{const m=mat(col,{map:tex[name]});m.tile=scale;return m}
 const brick=tiles('brick',0xc2a797,2.6),concrete=tiles('stone',0xbdbcbc,3.6),plaster=tiles('stone',0xe0dcc6,3.8),metal=tiles('iron',0x989199,3.4)
 const floor=tiles('stained',0x999a9a,5.38),surface=tiles('road',0x68636c,2.2)
 white.color.multiplyScalar(2.86)
 floor.bumpMap=tex.stained;floor.bumpScale=.019;floor.shininess=32
 brick.bumpMap=tex.brick;brick.bumpScale=.026;concrete.bumpMap=tex.stone;concrete.bumpScale=.032
 const mall=group(scene),decor=group(scene),glass=storefront(tex)
 const obstacles=[],walls=[],panes=[]
 function block(x,z,w,d,h,lo=0,kind='prop'){
   const item=new T.Box3(V(x-w/2,lo,z-d/2),V(x+w/2,h,z+d/2))
   item.kind=kind;obstacles.push(item)
   if(kind==='wall')walls.push({x,z,w,d});return item
 }
 function solid(m,x,z,w,d,h,lo=0,kind='prop'){
  block(x,z,w,d,h,lo,kind)
  return box(mall,m,x,(h+lo)/2,z,w,h-lo,d)
 }
 const wall=(x,z,w,d,m=brick,h=4.45)=>solid(m,x,z,w,d,h,0,'wall')
 function sign(x,y,z,w,h,txt,col,bg,rot=0,font='Display',neon=false){
   const t=paint(1024,Math.min(512,Math.round(1024*h/w)),(c,a,b)=>{
     if(bg){c.fillStyle=bg;c.fillRect(0,0,a,b)}
     c.textAlign='center';c.textBaseline='middle';c.font=(neon?'italic ':'')+b*(neon?.75:.72)+'px '+font+',Arial'
     if(neon){
      c.strokeStyle='#ff2009';c.lineWidth=4.5
      c.shadowColor='#ef0a02';c.shadowBlur=15
      for(let i=0;i<3;i++)c.strokeText(txt,a/2,b*.55,a*.927)
      c.shadowBlur=1;c.strokeStyle='#ffa67b';c.lineWidth=1.4;c.strokeText(txt,a/2,b*.55,a*.927)
     }else{
       c.fillStyle=col;c.fillText(txt,a/2,b*.534,a*.938)
       if(bg){
         const patina=c.createLinearGradient(0,0,0,b)
         for(const [h,k] of [[0,.7],[.075,.29],[.44,.07],[.91,.19],[1,.73]])patina.addColorStop(h,'rgba(22,18,16,'+k+')')
         c.fillStyle=patina;c.fillRect(0,0,a,b)
         let seed=3
         const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647}
         for(let i=0;i<a*b*.051;i++){
           c.fillStyle='rgba(30,16,12,'+rnd()*.42+')'
           c.fillRect(rnd()*a,rnd()*b,rnd()*3,1+5*rnd()**4)
         }
         for(let j=0;j<36;j++){
           c.fillStyle='rgba(64,36,16,'+rnd()*.14+')';c.fillRect(rnd()*a,0,1+rnd()*3,b*rnd())
         }
         for(let dx of [.035,.965])for(let dy of [.1,.9]){
           c.fillStyle='#583d28';c.beginPath();c.arc(a*dx,b*dy,b*.018,0,7);c.fill()
         }
       }
     }
   })
   const material=lit(0xffffff,{map:t,transparent:!bg,depthWrite:!!bg})
   material.color.multiplyScalar(neon?2.2:bg?(y>2.7?.44:.76):1)
   return flat(mall,material,x,y,z,w,h,rot)
 }
 // Structure and three connected units
 box(mall,floor,0,.003,-7,36,.024,14)
 box(mall,concrete,-9,.002,1,18.3,.024,2)
 box(mall,surface,-9,.017,-7,17.7,.004,13.7)
 box(mall,concrete,0,4.41,-7,36.5,.23,14.5)
 block(0,-7,36.5,14.5,4.55,4.29)
 wall(18,-7,.32,14);wall(-18,-7,.32,14)
 wall(-3,-14,30,.31);wall(16,-14,4,.31)
 solid(metal,13,-14,2,.31,4.45,2.6)
 for(let x of [-9,0]){
  wall(x,-4.65,.24,9.3,plaster);wall(x,-12.8,.24,2.4,plaster)
  solid(plaster,x,-10.45,.24,2.3,4.41,2.57)
  for(let z of [-9.32,-11.58])box(mall,trim,x,1.35,z,.31,2.7,.08)
 }
 const notice=paint(768,464,(c,w,h)=>{
   c.fillStyle='#674b38';c.fillRect(0,0,w,h)
   for(let i=0;i<39000;i++){
     c.fillStyle=i%2?'#fff3':'#0f010433';c.fillRect(Math.random()*w,Math.random()*h,1.5,1.5)
   }
   for(let i=0;i<9;i++){
    c.save();c.translate(25+(i%5)*145,21+Math.floor(i/5)*213)
    c.rotate(i%2?.048:-.07)
    c.fillStyle='#2d160a99';c.fillRect(5,4,127,188)
    c.fillStyle=['#eee6d2','#d1b063','#bbd2d7','#ede4d8'][i%4];c.fillRect(0,0,127,188)
    c.fillStyle='#352521';c.font='18px Strong';c.fillText(['NOTICE','PAST DUE','HIRING','WANTED'][i%4],9,27)
    for(let j=0;j<13;j++)c.fillRect(10,41+9*j,66+36*Math.random(),3)
    c.fillStyle='#9f3325';c.fillRect(58,4,8,7);c.restore()
   }
 })
 const screen=paint(512,256,(c,w,h)=>{
    c.fillStyle='#263944';c.fillRect(0,0,w,h);c.fillStyle='#bfc9bc';c.fillRect(6,6,500,244)
    c.fillStyle='#293b4d';c.fillRect(8,8,496,50);c.fillStyle='#fff';c.font='25px Mono';c.fillText('SERVICE BILLING',20,42)
    c.fillStyle='#35251d';c.font='21px Mono'
    for(let [i,t] of ['WORK ORDER     #0922','WIPER BLADE        $8.99','LABOR          $9,991.01','TOTAL         $10,000.00'].entries())c.fillText(t,19,94+42*i)
    c.fillStyle='#b83d29';c.fillRect(17,195,396,4)
 })
 for(let x of [-13.5,-4.5]){
  box(mall,0x5c422b,x-2.94,1.98,-7.875,2.29,1.47,.087)
  flat(mall,mat(0xffffff,{map:notice}),x-2.94,1.98,-7.82,2.19,1.37)
  box(mall,0x5c422b,x-4.302,1.93,-3.96,.087,1.47,2.29)
  flat(mall,mat(0xffffff,{map:notice}),x-4.245,1.93,-3.96,2.19,1.37,PI/2)
  sign(x+2.89,3.147,-7.852,2.25,.62,x< -9?'TAX SEASON':'NO CASH REFUNDS','#dcc9a8','#482a22')
  for(let j=0;j<3;j++){
    box(mall,trim,x+4.32,1.14+j*.581,-3.06,.34,.066,2.3)
    for(let i=0;i<12;i++){
      const b=x+4.35,h=.345+.12*Math.cos(i+j)
      box(mall,[0x334849,0x724737,0x2f3338,0x857662][(i+j)%4],b,1.19+j*.581+h/2,-4.08+i*.182,.31,h,.169)
      box(mall,0xddd9c4,b-.161,1.26+j*.581+h/2,-4.08+i*.182,.014,.147,.121)
    }
  }
  box(mall,trim,x-4.29,.09,-4,.13,.18,7.72)
  box(mall,trim,x+4.29,.09,-4,.13,.18,7.72)
  shade(mall,x-4,-3.43,1.54,9,.76)
  shade(mall,x+4,-3.43,1.54,9,.76)
  wall(x-4.31,0,.4,.4);wall(x+4.31,0,.4,.4)
  solid(brick,x,0,8.5,.36,4.4,2.8)
  box(mall,trim,x,3.6,.2,8.67,1.16,.22)
  sign(x,3.58,.33,8.36,.98,x< -9?'VOLUNTEER   TAX   &   TITLE':"EARL’S   •   SERVICE OFFICE",x< -9?'#c9ffff':'#272016',x< -9?'#105260':'#ffb444')
  for(let s of [-1,1]){
    let b=x+s*2.537
    solid(brick,b,0,3.15,.3,.7)
    for(const dx of [-.795,.795]){
      const pane=block(b+dx,0,1.516,.064,2.306,.728,'glass')
      pane.panel=box(scene,glass,b+dx,1.517,0,1.516,1.578,.055)
      panes.push(pane)
    }
    solid(trim,b,0,3.16,.14,2.38,2.29)
    box(mall,glass,b,2.56,0,3.16,.42,.07)
    for(let offset of [-1.59,0,1.59])solid(trim,b+offset,0,.075,.16,2.87,.67)
    for(let y of [.7,2.32,2.79])box(mall,chrome,b,y,0,3.22,.057,.14)
    for(let j=0;j<8;j++)box(mall,0x8c8575,b,2.64-j*.074,-.12,3.08,.043,.087).rotation.x=.57
  }
  sign(x+2.51,1.65,.106,1.44,.54,'OPEN','#ff7452',null,0,'Body',true)
  // corridor, private rooms
  wall(x-2.85,-8,3.3,.17,plaster);wall(x+2.85,-8,3.3,.17,plaster)
  solid(plaster,x,-8,2.44,.17,4.45,2.6)
  box(mall,0x573f31,x+1.07,1.29,-9,.077,2.55,1.99)
  block(x+1.07,-9,.1,2,2.55)
  sign(x,2.96,-7.899,2.1,.44,x< -9?'RECORDS':'STAFF ONLY','#e6decb','#292729')
  for(let i=0;i<4;i++){
    let xx=x-3.65+i*1.02
    solid(i===1?0x4d5856:0x707571,xx,-13.25,.94,1.08,1.89)
    const front=flat(mall,mat(0xe4e4db,{map:tex.cabinets}),xx,.95,-12.694,.931,1.87)
    const uvs=front.geometry.attributes.uv
    for(let j=0;j<4;j++)uvs.setX(j,uvs.getX(j)*.5+(i%2)*.5)
    for(let y of [.194,.552,.926,1.29,1.68])box(mall,chrome,xx,y,-12.65,.286,.026,.048)
  }
  for(let z of [-3,-10.8]){
   box(mall,trim,x,3.61,z,2.68,.14,.62);box(mall,lit(0xe1fbff),x,3.524,z,2.57,.052,.56)
   for(let dx of [-1,1])cyl(mall,trim,x+dx,3.98,z,.024,.72)
   halo(scene,x,3.4,z,0xafebff,3,.28,1.2)
  }
  lamp(scene,x,3.27,-4.25,x< -9?0xbeebff:0xffdfb8,18,10)
  for(let s of [-1,1]){
   let xx=x+s*2.35,z=s>0?-6.25:-3.7
   solid(mat(0x78503b,{map:tex.stone}),xx,z,2.82,1.22,.824,0,'desk')
   box(mall,0x977350,xx,.836,z,2.92,.078,1.28)
   flat(mall,mat(0xffffff,{map:tex.desk}),xx,.878,z,2.91,1.277).rotation.x=-PI/2
   for(let i=0;i<3;i++)box(mall,0xebe6d8,xx+.51+i*.052,.89+i*.006,z+.18,.3,.012,.39).rotation.y=i*.23
   box(mall,trim,xx-.48,1.27,z-.24,.86,.49,.095)
   flat(mall,lit(0xffffff,{map:screen}),xx-.48,1.27,z-.183,.803,.437)
   for(let k=0;k<3;k++){
    box(mall,0x523623,xx-.91,.16+k*.23,z+.62,.83,.201,.06)
    box(mall,chrome,xx-.91,.16+k*.23,z+.66,.173,.032,.043)
   }
   for(let k=0;k<7;k++)box(mall,k%2?0xd1cbb4:0x887960,xx+1.07,.896+k*.02,z-.288,.454,.024,.331).rotation.y=k*.018
   box(mall,trim,xx-.48,.986,z-.24,.074,.21,.061);box(mall,trim,xx-.48,.904,z+.2,.55,.029,.168)
   cyl(mall,0xb8b29c,xx-.95,.98,z+.27,.06,.204,.087)
   let cx=xx+s*.51
   cyl(mall,trim,cx,.289,z+1.04,.038,.52)
   box(mall,0x25343a,cx,.55,z+1.04,.57,.14,.55)
   box(mall,0x25343a,cx,.89,z+1.3,.57,.66,.125).rotation.x=.11
   shade(mall,xx,z,4.5,3,.8)
  }
 }
 // Project the rust streaks and electrical details onto the individual piers.
 const baySurface=new T.MeshPhongMaterial({map:tex.bay,bumpMap:tex.bay,bumpScale:.036,color:0xece4d2,shininess:16})
 function facade(a,b,y0,y1,u0,u1,v0,v1){
  const g=flat(mall,baySurface,(a+b)/2,(y0+y1)/2,.224,b-a,y1-y0)
  const uv=g.geometry.attributes.uv
  for(let i=0;i<4;i++)uv.setXY(i,(uv.getX(i)?u1:u0)/1536,1-(uv.getY(i)?v0:v1)/1024)
 }
 for(let [a,b,left,right] of [[0,7.23,.85,6.46],[7.23,14.22,8,13.8],[14.22,18,14.59,17.59]]){
   facade(a,left,0,4.5,2,215,0,1024);facade(right,b,0,4.5,1337,1535,0,1024)
   facade(left,right,3.29,4.5,215,1337,1,264)
   for(let x of [left,right])box(mall,0x4a2b1f,x,1.68,.239,.046,3.34,.084)
 }
 for(let x of [.24,7.58,14.32]){
   cyl(mall,0x706458,x,2.76,.282,.029,3.32)
   for(let y of [1.77,3.07,4.19])cyl(mall,0x362d27,x,y,.282,.038,.111)
 }
 box(mall,trim,9,4.57,.24,18.4,.087,.22)
 // Bay doors, signage, steel roof trusses
 for(let [x,w] of [[.42,.84],[7.22,1.55],[14.22,.83],[17.81,.42]])wall(x,0,w,.42,concrete)
 solid(concrete,9,0,18.1,.4,4.53,3.57)
 solid(metal,16.135,0,3.1,.28,3.6)
 for(let [i,x] of [3.625,10.88,16.1].entries()){
  let w=i===2?3:5.78
  box(mall,metal,x,3.49,0,w,.3,.3)
  box(mall,trim,x,3.32,0,w,.08,.39)
  box(mall,trim,x,3.98,.27,1.27,.47,.092)
  sign(x,3.98,.32,1.23,.42,'BAY  0'+(i+1),'#241f18','#dfb271')
  for(let s of [-1,1])box(mall,trim,x+s*w*.493,1.68,.055,.094,3.4,.255)
  for(let z of [-2.13,-7.45,-11.92]){
   box(mall,trim,x,3.85,z,2.79,.14,.33)
   box(mall,white,x,3.77,z,2.71,.085,.28)
   for(let dx of [-1,1])cyl(mall,trim,x+dx,4.12,z,.021,.53)
   halo(scene,x,3.67,z,0xffcc86,3.83,.44,1.22)
  }
 }
 for(let z=-1;z>-14;z-=3.5){
   box(mall,trim,9,4.14,z,17.99,.26,.135);box(mall,red,8.98,4.1,z-.61,17.95,.082,.081)
 }
 for(let x of [.4,7.2,14.25,17.68]){
   cyl(mall,yellow,x,.531,.72,.096,1.09)
   cyl(mall,trim,x,.89,.72,.099,.168)
   box(mall,rubber,x,3.63,.36,.47,.12,.46);box(mall,white,x,3.558,.36,.42,.062,.38)
   halo(scene,x,3.48,.52,0xff9b4b,1.47,.42)
   halo(scene,x,3.527,.62,0xffcd91,2.25,.24,.105)
 }
 for(let x of [3.94,6.5,9.1,11.72,14.28]){
   box(mall,trim,x,5.46,-.14,.056,1.99,.061)
   segment(mall,rubber,V(x,6.25,-.15),V(x,4.58,-1.7),.028)
   for(let y of [5.18,5.84])cyl(mall,trim,x,y,-.024,.021,.3).rotation.x=PI/2
 }
 for(let y of [4.93,6.24])box(mall,trim,9.11,y,-.15,10.66,.059,.065)
 const neonSign=sign(9.12,5.58,.11,10.9,1.77,'AUTO REPAIR','#fc4d13',null,0,'Arial',true)
 for(let x of [5.9,9.1,12.21])halo(scene,x,5.52,.35,0xff1806,5,.105,2.75)
 const neonSpill=lamp(scene,8.7,5.12,1.1,0xff2408,28,10)
 lamp(scene,3.2,3.42,-2.72,0xffa759,27,11)
 lamp(scene,10.56,3.32,-3.28,0xffb563,29,12)
 // Warm lights in the bays cast shadows onto the floor and vehicles.
 for(const [x,z,power] of [[10.91,-2.18,27],[3.62,-7.38,19]]){
   const light=new T.SpotLight(0xffca8c,power,9,1.031,.56,1.62)
   light.position.set(x,3.635,z)
   light.target.position.set(x-.33,0,z+(z< -4?1.55:-1.5))
   light.castShadow=true;light.shadow.mapSize.set(768,768)
   light.shadow.camera.near=.17;light.shadow.focus=1;light.shadow.normalBias=.016;light.shadow.bias=-.00031
   scene.add(light,light.target)
 }
 lamp(scene,10.1,3.52,-10.47,0x9bd5ff,14,11)
 lamp(scene,-8.9,3.3,-10.45,0xade8ff,16,10)
 for(let x of [2.4,10,14.3]){
   const cable=new T.CatmullRomCurve3([V(x,4.31,.18),V(x+.23,3.855,.265),V(x+.91,3.73,.246),V(x+1.47,4.02,.259),V(x+1.58,4.41,.257)])
   mall.add(mesh(new T.TubeGeometry(cable,20,.013,6,false),rubber))
 }
 for(let x of [1.18,6.21,8.43,13.42]){
  const length=1.67+Math.sin(x*421)*.39
  for(let j=0;j<26;j++){
    const link=mesh(new T.TorusGeometry(.027,.006,4,8),trim)
    link.position.set(x,3.66-length*j/32,-.69)
    link.scale.y=1.46;link.rotation.y=j%2?PI/2:.15
    mall.add(link)
  }
 }
 box(mall,red,6,1.47,-13.79,12,.09,.083)
 box(mall,red,17.79,1.47,-7,.07,.09,13.92)
 sign(5.7,3.696,-13.75,5.75,.73,'EARL’S   MOTOR   CO.','#fbdfa8','#972413')
 sign(17.79,2.33,-5,2.52,1.11,'NO REFUNDS','#23201a','#dfb449',-PI/2)
 // Tools, storage and the elevated car
 for(let x of [2.16,5.21]){
   solid(blue,x,-5.9,.38,.48,3.38)
   box(mall,trim,x,3.394,-5.9,.467,.079,.557)
   for(let s of [-1,1]){
     cyl(mall,trim,x+.124*s,.146,-5.57,.043,.081,.043,6)
     cyl(mall,chrome,x+.146*s,1.72,-5.64,.017,3.27)
   }
   for(let i=0;i<9;i++)box(mall,0x453932,x+.091,.73+i*.236,-5.601,.056,.017,.038)
   box(mall,chrome,x,1.53,-5.613,.21,3.04,.041)
   box(mall,yellow,x,.051,-5.9,.71,.106,.91)
   box(mall,yellow,x,1.25,-5.62,.071,.61,.053)
 }
 const panel=V(1.56,1.25,-3.67)
 solid(yellow,1.45,-3.88,.28,.28,1.3)
 box(mall,trim,1.45,1.27,-3.824,.49,.38,.374)
 flat(mall,switchface,1.45,1.27,-3.617,.449,.373)
 cyl(mall,taillight,1.45,1.27,-3.596,.067,.048,.063,28).rotation.x=PI/2
 halo(scene,1.45,1.27,-3.54,0xff3113,.52,.44)
 sign(1.45,1.64,-3.843,1.2,.32,'LIFT  •  01','#211e1a','#ffbe50')
 const lift=group(scene,3.67,1.76,-5.9)
 car(lift,0,0,0xffdfa3)
 for(let s of [-1,1]){
   box(lift,yellow,0,.148,s*1.13,2.32,.12,.192)
   box(lift,trim,s*1.09,.15,0,.12,.2,2.54)
 }
 batch(lift)
 const liftBox=block(3.67,-5.9,2.19,4.54,3.26,1.76,'lift')
 shade(mall,3.67,-5.9,4.6,7.5)
 const barrel=group(scene,12.73,0,-6.68)
 drum.map.repeat.x=3
 const tank=cyl(barrel,drum,0,.553,0,.402,1.102,.402,48)
 tank.rotation.y=PI
 for(let y of [.023,.142,.96,1.084])cyl(barrel,0x844033,0,y,0,.408,.018,.408,48)
 cyl(barrel,0x661b0d,0,1.113,0,.393,.018,.393,48)
 cyl(barrel,chrome,.218,1.14,.073,.059,.05,.059,8)
 const tankBox=block(12.73,-6.68,.854,.854,1.12,0,'tank')
 for(let [x,z] of [[6.5,-12.96],[3.4,-12.96],[15.63,-2.3],[16,-11.56],[7.38,-2.1]]){
  solid(red,x,z,1.52,.76,1.064,0,'toolbox')
  box(mall,trim,x,1.11,z,1.61,.114,.86)
  flat(mall,mat(0xdddddd,{map:tex.drawers}),x,.569,z+.396,1.483,.985)
  box(mall,rubber,x,.08,z,1.37,.15,.721)
  if(x!==7.38)for(let j=0;j<5;j++)cyl(mall,[chrome,red,trim][j%3],x-.47+j*.17,1.26,z-.18,.061,.21)
  shade(mall,x,z,2.82,1.98)
 }
 for(let [x,z,n] of [[17,-3.82,5],[16.2,-4.74,3],[16.7,-9.25,6],[10.94,-13,4],[10,-13,3],[15.58,1.02,5],[16.37,1.23,3],[.65,-7.44,4]]){
   for(let i=0;i<n;i++)tire(mall,x,.132+i*.25,z,tread).rotation.z=PI/2
   block(x,z,.73,.73,n*.25)
 }
 for(let x of [1.18]){
   for(let y of [.22,1.06,1.97,2.81]){
    box(mall,trim,x,y,-13.48,1.87,.051,.69)
    for(let i=0;i<3;i++)box(mall,i===2?0x504231:0x8c7357,x-.613+i*.59,y+.289,-13.49,.527,.507,.51)
   }
   for(let dx of [-.89,.89])box(mall,trim,x+dx,1.6,-13.23,.056,3.18,.056)
   block(x,-13.46,1.84,.73,3.31)
 }
 const loot=group(scene,-11.8,.925,-6.09)
 weapon(loot,2).rotation.set(0,PI/2,PI/2)
 halo(loot,0,.05,0,0xffc056,1,.3)
 const receipt=group(scene,-15.39,.912,-3.48)
 box(receipt,white,0,0,0,.29,.019,.383);halo(receipt,0,.1,0,0xffd452,.72,.44)
 box(mall,0x171d23,-6.33,.927,-3.54,.37,.109,.22)
 box(mall,taillight,-6.33,1,-3.611,.342,.061,.08)
 for(let i=0;i<6;i++)for(let j=0;j<2;j++)box(mall,0xd4cabb,-6.445+i*.046,.99,-3.483-.044*j,.032,.012,.033)
 for(let i=0;i<3;i++){
   const x=-17.25+i*.62
   box(mall,0x8c7250,x,.286,-7.47,.584,.541,.571);box(mall,0xc4b099,x,.559,-7.47,.091,.014,.569)
   block(x,-7.47,.584,.571,.54)
 }
 const kit=group(scene,-2.18,.99,-5.95)
 box(kit,0xeeeeea,0,0,0,.39,.23,.24)
 for(let i of [0,1])box(kit,red,0,0,.128,.06,.18,.011).rotation.z=i*PI/2

 // The back wall contains cabinets and a repair bench behind the lift.
 const inset=(name,x,y,z,w,h,rot=0)=>flat(mall,new T.MeshPhongMaterial({map:tex[name],emissiveMap:tex[name],emissive:0xffffff,emissiveIntensity:name==='bench'?.49:.23}),x,y,z,w,h,rot)
 for(let z of [-4.94,-8.05]){
   inset(z< -6?'shelf':'bench',.139,1.94,z,3.04,2.06,PI/2)
   shade(mall,.22,z,1.24,4.22,.96)
 }
 inset('poster',.14,1.83,-1.54,1.83,1.27,PI/2)
 inset('bench',4.67,2.15,-13.684,3.72,2.22)
 inset('shelf',9.5,1.74,-12.98,4.66,3.39)
 inset('shelf',15.83,1.83,-13.12,3.72,3.58)
 inset('poster',17.802,2.37,-8.73,2.26,1.55,-PI/2)
 inset('bulletin',-2.12,1.664,-7.887,2.32,1.83)
 inset('bulletin',-15.71,1.95,-13.069,2.38,2.32)
 inset('bulletin',-7.31,1.797,-8.14,2.3,2.22,PI)
 inset('bulletin',-10.83,1.775,-7.885,2.34,1.77)
 inset('poster',-4.89,1.85,-13.82,2.07,1.39)
 inset('poster',16.1,1.97,-.167,2.21,1.56,PI)
 for(let x of [1.54,5.88,8.43,13.34]){
   box(mall,0xba912f,x,.022,-5.37,.087,.012,9.33)
   for(let z of [-1.22,-8.93])box(mall,0xc8a14c,x+.23,.023,z,.54,.014,.08)
 }
 for(let x of [0,7,14]){
   shade(mall,x+.31,.16,2.75,1.8,.83)
   shade(mall,x+.34,-1.04,1.77,3.28,.76)
   
 }
 for(let [x,z,w,h] of [[9,-13.38,32,3.72],[17.31,-7,3.71,25],[.36,-5,2.75,15],[-9,-8,25,1.91],[7.12,-3.21,1.3,2.82],[12.71,-6.76,1.68,1.44],[12.72,-6.61,1.93,2.18],[17,-5.11,3,4.58],[7.21,-4.49,4.32,2.46],[3.92,-4.78,3.98,5.65]])shade(mall,x,z,w,h,.89,.034)
 for(let [x,z] of [[1.5,-12],[16.3,-6.3],[9.3,-10.7],[15.22,-9.33]]){
   cyl(mall,blue,x,.51,z,.368,1.01,.368,30)
   for(let y of [.038,.42,.68,.98])cyl(mall,rubber,x,y,z,.375,.027,.375,30)
   block(x,z,.71,.71,1)
   shade(mall,x,z,1.96,1.97,.87)
 }
 // Parking lot, side yards and road
 const lines=mat(0xbeb29a,{map:tex.stone});lines.tile=4
 for(let x=-21;x<=21;x+=3.35){
   for(let z of [6,18.53])box(decor,lines,x,.012,z,.077,.019,5.59)
   box(decor,concrete,x+1.65,.101,3.18,1.88,.2,.26)
 }
 const rig={active:false},gate=group(scene),edges=group(scene)
 const sedan=vehicle(scene,tex,.67,18.29,0xea2313,0,true,false,rig)
 parked(block,.67,18.29,0)
 shade(sedan,0,0,4.4,7.18,1)
 shade(sedan,0,0,3.33,5.46,.83)
 for(let [x,z,c,a,on] of [[-12.61,6.16,0x314648,.065,false],[-9.3,6.31,0xa6b2c6,3.1,false],[17.37,6.37,0x363736,.04,false],[-16.05,17.57,0x66352b,3.21,false],[14.1,18.9,0x797e78,3.22,false],[-22,-6,0x222832,.14,false],[21,-17.11,0x8c795b,PI,false]]){
  car(decor,x,z,c,a,on)
  parked(block,x,z,a,x===17.37||x===-12.61||x===21)
  shade(decor,x,z,4.4,7.18,1)
  shade(decor,x,z,3.33,5.46,.83)
 }
 const recovery=serviceTruck(scene,decor,tex,block)
 const radio=workRadio(mall,scene,tex),tv=television(scene,mall,tex)
 block(7.62,-2.23,1.28,.9,3.23,2.01,'television')
 for(let [x,z] of [[-18,11.8],[9.36,16.67],[30.89,2.9],[-18.85,-17.93]]){
   cyl(decor,concrete,x,.427,z,.277,.853)
   cyl(decor,trim,x,3.85,z,.083,6.77,.057)
   segment(decor,trim,V(x,7.15,z),V(x-1.29,7.15,z),.065)
   box(decor,trim,x-1.37,7.13,z,.84,.206,.46)
   box(decor,white,x-1.37,7.02,z,.75,.061,.42)
   halo(scene,x-1.37,6.94,z,0xffbf77,4.35,.47)
   halo(scene,x-1.37,6.32,z,0xff8345,2.7,.091,3.7)
   halo(scene,x-1.37,3.8,z,0xfa7331,4.3,.051,7.9)
   block(x,z,.49,.49,7)
   if(z>6)lamp(scene,x-1.37,6.55,z,0xffb375,43,18)
 }
 for(let x of [-24.92,33.64]){
   solid(concrete,x,1,.23,44,1.18,0,'wall')
   for(let i=-20;i<=23;i+=3)box(decor,trim,x,1.25,i,.084,2.51,.082)
   for(let y of [1.2,2.45])box(decor,trim,x,y,1,.08,.06,44)
   for(let i=-20;i<22;i+=.36)for(let s of [-1,1])segment(decor,trim,V(x,1.2,i),V(x,2.45,i+1.25*s),.009)
 }
 const door=annex(scene,mall,tex,{wall,solid,brick,metal,concrete})
 const pawn=pawnShop(scene,mall,tex,{solid,wall,block,sign,floor,brick,metal,concrete})
 wall(4.4,-20.59,58.8,.24,concrete,2.2)
 wall(29.29,23,8.6,.315,concrete,.83)
 for(let x of [-15,15])wall(x,23,20,.315,concrete,.83)
 for(let h of [.36,.72])for(let x=-5;x<=5;x+=2)box(gate,trim,x,h,23,2,.098,.18)
 for(let x=-5;x<=5;x+=2)cyl(gate,yellow,x,.45,23,.09,.96)
 for(let [x,z] of [[-15,-17],[3,-17.3],[31.65,-6.8]]){
   solid(0x365047,x,z,2.82,1.41,1.6,0,'bin')
   box(decor,rubber,x,1.64,z,2.94,.17,1.51)
   box(decor,yellow,x,1.1,z+.715,.51,.34,.021)
 }
 for(let x=-42;x<=43;x+=16){
   cyl(decor,0x483a32,x,5,26,.16,10.1,.11)
   box(decor,trim,x,9.06,26,.155,.12,2.7)
   for(let dz of [-1,0,1])for(let j=0;j<9;j++){
    const point=k=>V(x+k*16/9,9.2-.83*Math.sin(k*PI/9),26+dz)
    segment(decor,rubber,point(j),point(j+1),.018)
   }
 }
 // Distant storefronts run around the non-playable perimeter. Near poles,
 // conductors, parked cars and passing traffic supply multiple layers of motion.
 const far=new T.MeshBasicMaterial({color:0xb0c1cc,map:tex.roadside,transparent:true,fog:true,depthWrite:false,side:T.DoubleSide})
 far.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     diffuseColor.a*=1.-smoothstep(.72,.992,vMapUv.y);
     outgoingLight*=1.+max(outgoingLight.r,outgoingLight.g)*2.5;
     #include <opaque_fragment>
   `)
 }
 for(let i=0;i<4;i++){
   const horizon=group(edges);horizon.rotation.y=i*PI/2
   const face=flat(horizon,far,0,6.65,39,78,14.65,PI)
   const uv=face.geometry.attributes.uv
   for(let j=0;j<4;j++)uv.setX(j,uv.getX(j)*1.57+(i*.33))
   face.renderOrder=-6
 }
 // Roadside fittings, stray paper and lamp cones.
 const moving=[]
 for(let i=0;i<2;i++){
   const carRoot=car(scene,0,i?30.6:33.92,i?0x96a7b3:0x506364,i?PI/2:-PI/2,true)
   const metalwork=group(carRoot)
   for(let child of carRoot.children.slice())if(child!==metalwork&&!child.isSprite)metalwork.add(child)
   batch(metalwork)
   moving.push(carRoot)
 }
 for(let i=0;i<22;i++){
   const x=Math.sin(i*123.78)*23,z=2.5+19*Math.abs(Math.cos(i*11.802))
   const paper=box(decor,i%2?0x75766c:0xaaa398,x,.024,z,.14,.006,.21)
   paper.rotation.y=i*23.68
 }
 for(let x of [-17.3,-6.44,1.18,11.12,20.53]){
   cyl(decor,0x6d5244,x,4.56,-16.7,.122,9.17,.08)
   box(decor,0x6f5341,x,8.26,-16.7,.11,.138,2.8)
   for(let j of [-1,0,1])cyl(decor,rubber,x,8.5,-16.7+j,.069,.42)
 }
 for(let j of [-1,0,1])for(let i=0;i<46;i++){
   const a=i=>V(i-23,8.61-.363*Math.cos(i*.672)+.22*j,-16.71+j)
   segment(decor,trim,a(i),a(i+1),.015)
 }
 for(let x of [-17,-6,12]){
   box(mall,metal,x,5.12,-6.6,2.6,1.24,2.5)
   box(mall,trim,x,5.73,-6.6,2.7,.119,2.61)
   cyl(mall,trim,x+.54,5.23,-3,.165,1.36)
   cyl(mall,chrome,x+.54,5.96,-3,.241,.118)
 }
 for(let z of [29,35])box(edges,lines,0,.012,z,88,.022,.15)
 for(let i=-6;i<7;i++)box(edges,yellow,i*7,.01,32,3.45,.02,.13)
 for(let x of [-17.7,13.7]){
   box(decor,trim,x,3.04,22.15,.39,6.08,.42)
   block(x,22.15,.54,.51,7.7)
   box(decor,trim,x,6.9,22.15,6.61,3.29,.43)
   for(let s of [-1,1]){
     sign(x,7.37,22.15+s*.224,6.33,1.53,'DEADCREEK','#fff1bf','#9d321e',s===1?0:PI)
     sign(x,6.02,22.15+s*.224,6.33,.943,'P  L  A  Z  A','#30241b','#fed598',s===1?0:PI)
   }
 }
 batch(mall);batch(decor);batch(barrel)
 // Add unbatched glow after the drum is combined.
 halo(barrel,0,.58,.43,0xff5920,1.1,.45)
 let trafficClock=0
 const animate=(dt,cam)=>{
    trafficClock+=dt;recovery.update(trafficClock);glass.uniforms.clock.value=trafficClock
    const phase=trafficClock%17.963,dim=phase>9.64&&phase<9.803?.42:1
    neonSpill.intensity=11*dim
    neonSign.material.color.setScalar(2.15*dim)
    moving[0].position.x=54-((trafficClock*11.2+22)%116)
    moving[1].position.x=-61+((trafficClock*8.9+46)%121)
    weather(dt,cam,rig)
 }
 return {rig,gate,edges,moving,pawn,door,surfaces:[mall,decor],radio,tv,recovery,panes,step:weather.step,weather:animate,obstacles,walls,lift,liftBox,barrel,tankBox,panel,loot,receipt,kit}
}
