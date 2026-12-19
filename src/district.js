// At the plaza we face south. Turning left heads east (+X).
import {T,V,group,mat,lit,box,cyl,flat,halo,paint,batch,PI,shade,segment} from './graphics.js'
import {vehicle} from './vehicles.js'
export const routes={
  1:{name:'Music Pike',end:182,sign:'EAST   /   MUSIC PIKE',code:'41'},
 '-1':{name:'River Road',end:214,sign:'WEST   /   RIVER RD',code:'70'}
}
export function road(x){
 const m=Math.max(0,Math.abs(x)-34)
 return 32+(x>0?6*(1-Math.cos(m*.052)):-8*(1-Math.cos(m*.045)))
}
export const angle=x=>Math.atan((road(x+.1)-road(x-.1))*5)
export function district(scene,tex){
 const root=group(scene),sections=[]
 const gold=lit(0xc28438),white=lit(0xa4aaa1),stripe=lit(0xff722a)
 const metal=mat(0x4d5357,{map:tex.iron}),concrete=mat(0xa3a19b,{map:tex.stone})
 const brick=mat(0x796560,{map:tex.brick}),dark=mat(0x191d24)
 metal.tile=3;concrete.tile=3;brick.tile=3
 const facade={},bulbs=lit(0xffd384),whiteLamp=lit(0xbde9ff)
 bulbs.color.multiplyScalar(4);whiteLamp.color.multiplyScalar(3)
 for(const id of ['honky','loading','cinema','tower']){
   const m=facade[id]=lit(0xffffff,{map:tex[id]})
   m.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float k=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      outgoingLight*=.68+4.*smoothstep(.13,.84,k);
      #include <opaque_fragment>
     `)
   }
 }
 // Build signs in local space so both approaches stay legible in the chase camera.
 function sign(parent,x,y,z,w,h,rotation,lines,back='#094138'){
   const paper=paint(1024,320,(c,w,h)=>{
     c.fillStyle=back;c.fillRect(0,0,w,h)
     c.strokeStyle=c.fillStyle='#f6edcf';c.lineWidth=9;c.strokeRect(11,11,w-22,h-22)
     c.textAlign='center';c.font='66px Strong';c.fillText(lines[0],512,99,958)
     c.font='148px Display';c.fillText(lines[1],512,264,958)
   })
   const post=group(parent,x,y,z);post.rotation.y=rotation
   box(post,metal,0,0,0,w+.16,h+.12,.14)
   flat(post,lit(0xffffff,{map:paper}),0,0,.084,w,h)
   for(const side of [-1,1]){
     box(post,metal,w*.35*side,h*.53,.22,.085,.08,.56)
     box(post,bulbs,w*.35*side,h*.54,.48,.64,.094,.14)
   }
 }
 const fork=group(root)
 for(const s of [-1,1]){
   cyl(fork,metal,s*6,3.1,37.8,.106,6.2)
   sign(fork,s*3.06,5.11,37.63,5.85,1.84,PI,[s===1?'41    /    EAST':'70    /    WEST',s===1?'←  MUSIC PIKE':'RIVER RD  →'])
 }
 box(fork,metal,0,5,37.98,12,.32,.32)
 batch(fork)
 function block(parent,glows,x,side,id,index){
   const z=road(x),size=17.3,height=id==='tower'?16+index%4*3:10.72+index%3*.52
   const building=group(parent,x,0,z)
   building.rotation.y=-angle(x)
   const front=group(building,0,0,side*(11+index%3*.84))
   if(side>0)front.rotation.y=PI
   box(front,brick,0,height/2,-6.09,size,height,12)
   flat(front,facade[id],0,height/2,-.061,size,height)
   box(front,metal,0,height,-.03,size+.29,.31,.49)
   box(front,concrete,0,height+.66,-4,4.8,1.3,3.4)
   for(const s of [-1,1]){
     box(front,brick,s*8.41,height/2,.18,.52,height,.67)
     cyl(front,metal,s*7.98,height/2,.18,.099,height,.099,8)
     if(id!=='tower'){
       box(front,metal,s*6.3,4,.18,.6,.25,.43)
       box(front,bulbs,s*6.3,3.89,.25,.46,.06,.41)
     }
   }
   if(id==='honky'||id==='cinema'){
     const movie=id==='cinema'
     box(front,metal,0,3.6,.51,10.82,.26,1.19)
     box(front,movie?bulbs:stripe,0,3.68,1.11,10.6,.074,.06)
     for(let j=-4;j<=4;j++)box(front,bulbs,j*1.22,3.43,.91,.089,.094,.094)
     for(const dx of [-4,4]){
       const p=front.localToWorld(V(dx,3.7,1.26))
       halo(glows,...p.toArray(),movie?0xff963e:0xff2311,7,.32,3.4)
     }
   }
   if(id==='loading')for(let j=-2;j<=2;j++)cyl(front,stripe,j*1.77,.58,1,.098,1.16)
   if((id==='honky'&&x!==0)||(id==='cinema'&&x!==32)||id==='loading'&&index%3!==0){
     const titles=['JUST TIRES','VOLUNTEER','MOTEL 66','LOST CAUSE','LAST CHANCE','EASTSIDE','OLE SMOKEY','CASSETTE','AFTER HOURS','BELLE MEADE','DEAD END','THE PALMS','NIGHT OWL','BOOT HILL','DOLLY’S']
     const k=(index+(side>0?7:0)+(x>0?3:0))%titles.length
     const banner=paint(768,128,c=>{
       c.fillStyle=['#0c1f2b','#230b0a','#151525','#331605'][k%4];c.fillRect(0,0,768,128)
       c.shadowBlur=15;c.shadowColor=c.fillStyle=['#74d9ff','#ff6147','#ff9fd8','#ffd476'][k%4]
       c.fillRect(5,7,758,3);c.fillRect(5,118,758,3)
       c.textAlign='center';c.font='94px Strong';c.fillText(titles[k],384,97,721)
     })
     const m=lit(0xffffff,{map:banner});m.color.multiplyScalar(1.85)
     const y=id==='honky'?height*.39:id==='loading'?height*.44:height*.51
     box(front,metal,0,y,.09,14.33,2.44,.27)
     flat(front,m,0,y,.24,14.2,2.34)
   }
   if(index%3===1){
     for(let j=0;j<2;j++){
       box(front,metal,-3.02,6.65+j*2.65,.46,6.88,.19,1.3)
       box(front,dark,-3.02,7.68+j*2.65,1.09,6.88,.081,.11)
       for(let k=0;k<=20;k++)box(front,metal,.38-k*.34,7.16+j*2.65,1.09,.036,1.033,.036)
     }
     for(let k=0;k<11;k++)box(front,metal,-4.33+.35*k,6.87+k*.24,.52,.4,.086,.85)
   }
 }
 // Independent sectors limit draw calls and preserve the existing on-foot workload.
 for(let i=-6;i<=6;i++){
   const staticSet=group(root),lights=group(root),x0=i*48
   sections.push({x:x0,staticSet,lights})
   for(let j=-6;j<6;j++){
     const x=x0+j*4+2,z=road(x),slope=angle(x)
     const slab=group(staticSet,x,0,z);slab.rotation.y=-slope
     const width=4.04/Math.cos(slope)
     for(const s of [-1,1]){
       box(slab,gold,0,.018,s*.09,width,.011,.064)
       if(s<0&&Math.abs(x)<5)continue
       box(slab,white,0,.017,s*4.31,width,.012,.118)
       box(slab,concrete,0,.055,s*8.14,width+.26,.164,6.27)
       box(slab,concrete,0,.139,s*5.11,width+.22,.07,.255)
       if(j%2===0)box(slab,white,0,.185,s*5.11,.21,.024,.15)
     }
   }
   for(let j=-1;j<=1;j++){
     const x=x0+j*16,idx=Math.abs(3*i+j)
     for(let s of [-1,1]){
       if(s<0&&x>-42&&x<45)continue
       const types=x<0?['loading','tower','loading','honky','tower']:['tower','tower','cinema','loading','honky']
       block(staticSet,lights,x,s,x===0?'honky':types[(idx+(s<0?2:0))%types.length],idx)
     }
     const s=idx%2?1:-1
     if(!x)continue
     const pole=group(staticSet,x,0,road(x)+s*5.82)
     cyl(pole,metal,0,3.79,0,.102,7.63,.053,8)
     cyl(pole,concrete,0,.474,0,.226,.94,.186,8)
     segment(pole,metal,V(0,7.54,0),V(0,8.08,-s*2.26),.071)
     const warm=(idx%4)<2
     box(pole,metal,0,8.04,-s*2.46,.42,.16,.97)
     box(pole,warm?bulbs:whiteLamp,0,7.94,-s*2.46,.37,.049,.91)
     halo(lights,x,7.92,road(x)+s*3.36,warm?0xff9e4a:0x83ceff,6,.62)
     halo(lights,x,5.12,road(x)+s*3.36,warm?0xff8b45:0x91d9ff,5,.11,10)
     if(idx>2){
       for(const off of [-.31,.31]){
         for(let k=0;k<6;k++){
           const point=k=>V(x+k*32/6,7.4-1.38*Math.sin(k*PI/6),road(x+k*32/6)+s*5.82+off)
           segment(staticSet,dark,point(k),point(k+1),.023)
         }
       }
       box(pole,dark,1.01,.56,.81*s,.941,1.12,.75)
     }
   }
   batch(staticSet)
 }
 for(const dir of [-1,1]){
   const bridge=group(root)
   const route=routes[dir]
   for(const d of [dir===1?98:81,route.end]){
     const x=dir*d,finish=d===route.end
     const frame=group(bridge,x,0,road(x));frame.rotation.y= -dir*PI/2-angle(x)
     for(const s of [-1,1]){
       box(frame,concrete,s*6.82,3.1,0,1.3,6.2,5.56)
       box(frame,metal,s*6.08,1.19,0,.18,2.38,5.63)
       for(let j=0;j<7;j++)box(frame,stripe,s*6.48,j*.29+.18,2.82,.51,.11,.064).rotation.z=-s*.41
     }
     box(frame,concrete,0,6.5,0,36,1.48,7.35)
     for(let j=-2;j<=2;j++)box(frame,whiteLamp,j*2.15,5.71,1.76,1.34,.11,.24)
     sign(frame,0,6.21,3.83,8.24,2.49,0,[finish?route.sign:'DEADCREEK  /  TENNESSEE',finish?'↑  COUNTY LINE':'↑   '+(route.end-d)+' m'],finish?'#12523b':'#263746')
   }
   batch(bridge)
 }
 const cars=[]
 for(let j=0;j<4;j++){
   const truck=j%2===0
   const car=vehicle(root,tex,0,0,[0x819297,0xb69760,0x819597,0x315674][j],0,true,truck)
   const metalwork=group(car)
   for(const child of car.children.slice())if(child!==metalwork&&!child.isSprite)metalwork.add(child)
   batch(metalwork)
   shade(car,0,0,3.9,6.98,.95)
   cars.push(car)
 }
 function stream(x){
   for(const a of sections)a.staticSet.visible=a.lights.visible=Math.abs(a.x-x)<105
 }
 return {root,cars,stream}
}
