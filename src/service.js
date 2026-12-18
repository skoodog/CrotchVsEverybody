import {T,V,group,box,cyl,flat,segment,halo,shade,paint,lit,mat,mesh,PI,lamp} from './graphics.js'
import {vehicle} from './vehicles.js'

// Separate the bodywork from the upper cab. The doors protect at head
// height. The hood, trunk and bed rails allow a higher line of sight.
export function parked(block,x,z,angle,pickup=false,service=false){
 const cross=Math.abs(Math.sin(angle))>.7
 const sign=(cross?Math.sin(angle):Math.cos(angle))<0?-1:1
 const length=pickup?4.79:4.59,height=service?1.279:pickup?1.224:.944
 const body=block(x,z,cross?length:2,cross?2:length,height,0,'vehicle')
 const center=(pickup?.338:-.23)*sign
 const extent=pickup?1.22:2.31
 const cab=block(x+(cross?center:0),z+(cross?0:center),cross?extent:1.73,cross?1.73:extent,pickup?1.735:1.434,height,'cab')
 body.cab=cab;body.cross=cross;body.service=service
 return body
}

export function serviceTruck(scene,decor,tex,block){
 const x=11.79,z=6.34,angle=PI/2
 const truck=vehicle(decor,tex,x,z,0xe99f31,angle,false,true)
 const chassis=parked(block,x,z,angle,true,true)
 block(x-.479,z,.43,1.84,1.49,1.279,'cab')
 shade(decor,x,z,6.93,3.67,.94);shade(decor,x,z,5.81,2.92,.89)
 const steel=mat(0x373c3e,{map:tex.iron,shininess:63}),black=mat(0x181b1d)
 const bright=mat(0xbebcaa,{shininess:88}),oxide=mat(0x98441f)
 const faded=paint(768,360,(c,w,h)=>{
   c.fillStyle='#231d12';c.fillRect(0,0,w,h)
   c.fillStyle='#e9be61';c.fillRect(8,8,w-16,h-16)
   c.fillStyle='#2d231c';c.fillRect(17,18,w-34,h-36)
   c.fillStyle='#fee8b5';c.font='italic 176px Display';c.textAlign='center'
   c.fillText("EARL’S",w/2,196,612)
   c.fillStyle='#f1a93c';c.font='80px Strong';c.fillText('24 HR   •   ROAD SERVICE',w/2,307,687)
   let seed=37
   const rnd=()=>{seed=seed*48271%2147483647;return seed/2147483647}
   for(let i=0;i<6000;i++){
     c.fillStyle=i%3?'#241b1190':'#f4e7c855'
     c.fillRect(w*rnd(),h*rnd(),1+5*rnd(),1+11*rnd()**3)
   }
 })
 const logo=mat(0xffffff,{map:faded,shininess:41})
 const tape=paint(512,96,(c,w,h)=>{
   c.fillStyle='#f89b24';c.fillRect(0,0,w,h)
   c.fillStyle='#271d18'
   for(let j=-2;j<10;j++){
     c.beginPath();c.moveTo(64*j,0);c.lineTo(64*j+32,0);c.lineTo(64*j+92,h);c.lineTo(64*j+60,h);c.fill()
   }
 })
 const hazard=mat(0xffdeac,{map:tape})
 // Textured tonneau with rubber edging, drain channels and tie-down eyes.
 const vinyl=mat(0x2c3337,{map:tex.iron,shininess:46,specular:0x56616b})
 box(truck,vinyl,0,1.255,-1.479,1.779,.034,1.53)
 for(let i=-10;i<=10;i++)box(truck,black,i*.08,1.275,-1.475,.016,.012,1.51)
 for(let side of [-1,1]){
   box(truck,black,.909*side,1.253,-1.48,.055,.057,1.58)
   for(let j=0;j<7;j++)cyl(truck,bright,side*.907,1.285,-.781-j*.236,.014,.013,.014,8)
   for(let x of [-.964,-2.06]){
     box(truck,steel,side*.91,1.29,x,.069,.016,.16)
     segment(truck,bright,V(side*.907,1.324,x-.042),V(side*.907,1.324,x+.042),.01)
     for(let q of [-1,1])box(truck,bright,side*.907,1.307,x+q*.042,.019,.043,.019)
   }
   const glow=lit(0xff3208);glow.color.multiplyScalar(2.4)
   box(truck,black,side*.798,.91,-2.392,.194,.32,.052)
   box(truck,glow,side*.798,.937,-2.423,.154,.213,.024)
   for(let j=0;j<5;j++)box(truck,oxide,side*.798,.858+j*.04,-2.44,.16,.009,.007)
   const red=halo(scene,x-2.49,.93,z+side*.798,0xff2b09,1.04,.52,.8)
   red.material.depthTest=true
 }
 box(truck,bright,0,1.252,-2.264,1.84,.046,.042)
 // Bed-mounted toolbox with a rolled lip, hinges, hasps and side steps.
 box(truck,steel,0,1.34,-.479,1.824,.231,.416)
 box(truck,steel,0,1.472,-.479,1.855,.034,.437)
 for(let j=-4;j<=4;j++)box(truck,bright,0,1.489,-.479+j*.041,1.74,.003,.004)
 for(let s of [-1,1])box(truck,black,s*.913,1.355,-.479,.017,.173,.388)
 for(const s of [-1,1]){
   box(truck,black,s*.558,1.384,-.695,.133,.105,.033)
   box(truck,bright,s*.558,1.384,-.716,.08,.034,.026)
   flat(truck,logo,s*1.005,.938,.319,.819,.384,s*PI/2)
   flat(truck,hazard,s*.999,.848,-1.447,1.326,.114,s*PI/2)
   box(truck,black,s*.996,.481,.134,.169,.057,1.474)
   for(let i=0;i<12;i++)box(truck,steel,s*1.013,.517,-.48+i*.11,.129,.013,.024)
   segment(truck,bright,V(.852*s,1.235,-.88),V(.852*s,1.938,-.232),.024)
   segment(truck,black,V(.852*s,1.31,-.245),V(.852*s,1.944,-.245),.038)
   box(truck,bright,s*.538,1.764,.123,.141,.141,.183)
 }
 for(let h of [1.509,1.625,1.737,1.885])box(truck,black,0,h,-.244,1.77,.027,.037)
 for(let i=-9;i<=9;i++)box(truck,steel,i*.084,1.702,-.235,.017,.42,.039)
 // Coiled tow line on the rear rack.
 for(let i=0;i<5;i++){
   const loop=mesh(new T.TorusGeometry(.17-.014*i,.011,6,26),i%2?oxide:black)
   loop.position.set(.555,1.68,-.278-.007*i);loop.scale.y=1.114;truck.add(loop)
 }
 box(truck,black,0,1.852,.066,1.739,.089,.298)
 box(truck,bright,0,1.91,.066,1.657,.032,.251)
 const beacon=group(scene,x,1.975,z);beacon.rotation.y=angle
 const flashes=[]
 for(const side of [-1,1]){
   const lens=lit(0xff8215),lens2=lit(0xffdb6a)
   for(let j=0;j<8;j++){
     const u=side*(.172+j*.083)
     box(truck,black,u,1.979,.066,.082,.105,.213)
     box(truck,lens,u,1.981,.066,.073,.093,.228)
     box(truck,lens2,u,1.991,.066,.056,.027,.236)
   }
   const a=halo(beacon,.519*side,.007,0,0xff7c12,2.59,.38,1.33)
   const b=halo(beacon,.519*side,.02,0,0xffb642,2.77,.54,.132)
   const c=halo(beacon,.519*side,.021,.113,0xffa02a,.72,.73,.45)
   const d=halo(beacon,.519*side,.021,-.113,0xffa02a,.72,.73,.45)
   flashes.push({a,b,c,d,lens,lens2,side})
 }
 box(truck,black,0,2.045,.066,1.687,.031,.263)
 const wash=lamp(scene,x,2.22,z+.23,0xff7b19,3.8,6.7)
 // The bar, the spill on the actor and the wet road reflection are driven
 // by the same clock. A motorized reflector sweeps past each lens.
 function update(t){
    const a=t*3.63
    for(const {a:wide,b,c,d,lens,lens2,side} of flashes){
      const l=.13+.87*Math.max(0,Math.cos(a*2+side*.96))**4
      lens.color.set(0xff7408).multiplyScalar(.31+4.9*l)
      lens2.color.set(0xffcb58).multiplyScalar(.45+6*l)
      wide.material.opacity=.52*l;b.material.opacity=.65*l
      c.material.opacity=d.material.opacity=.84*l
    }
    wash.position.x=x+Math.sin(a)*1.28
    wash.position.z=z+Math.cos(a)*1.22
    wash.intensity=2.6+7.3*Math.cos(a)**6
 }
 return {chassis,update}
}
