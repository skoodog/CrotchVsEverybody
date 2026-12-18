import {T,V,PI,lit,group,box,flat,halo,lamp,shade,cyl,mat,paint} from './graphics.js'
import {stockModel} from './stock.js'

export const entrance=V(23.9,0,1.1)
export const inShop=p=>p.x>18&&p.x<29.8&&p.z<.18&&p.z> -10.75&&p.y<2
export function pawnShop(scene,mall,tex,{solid,wall,block,sign,floor,brick,metal,concrete}){
 const iron=mat(0x282625),chrome=mat(0xa2957e,{shininess:55}),brass=mat(0xb08b49),wood=mat(0x6e4229)
 const light=lit(0xffe8b8),cyan=lit(0x5bead8)
 light.color.multiplyScalar(3.8);cyan.color.multiplyScalar(2)
 const art=(key,k=.87)=>{const m=lit(0xffffff,{map:tex[key]});m.color.multiplyScalar(k);return m}
 const guitars=art('guitars'),audio=art('stereo',.72),casework=art('jewels',.9),peg=art('peg',.42)
 const plan=group(scene),loot=[]
 box(mall,floor,24,.004,-5.35,11.86,.025,10.7)
 box(mall,concrete,24,.003,.95,11.94,.021,1.9)
 solid(metal,24,-5.26,11.9,11.18,5.05,4.27,'wall')
 wall(29.8,-5.36,.3,10.8)
 wall(18.65,-10.65,1.35,.28)
 wall(25.47,-10.65,8.79,.28)
 solid(brick,20.19,-10.65,1.82,.29,4.4,2.61,'wall')
 sign(20.19,2.93,-10.47,1.59,.42,'EXIT','#f7f3df','#16784a')
 for(const x of [19.32,21.06])box(mall,iron,x,1.32,-10.65,.09,2.64,.36)
 for(const x of [18.39,22.53,25.29,29.46])wall(x,0,.64,.39,brick)
 solid(brick,23.9,0,11.72,.4,4.32,2.69,'wall')
 const glass=new T.MeshPhongMaterial({color:0x517e86,transparent:true,opacity:.23,shininess:84,depthWrite:false})
 for(const x of [20.46,27.37]){
   solid(brick,x,0,3.64,.31,.57,0,'wall')
   solid(glass,x,0,3.64,.074,2.74,.57,'glass')
   for(let i=-7;i<=7;i++)box(mall,iron,x+i*.238,1.63,.041,.029,2.2,.025)
   for(const y of [.57,1.03,2.37,2.68])box(mall,chrome,x,y,.046,3.6,.058,.081)
 }
 box(mall,iron,23.93,3.98,.196,11.85,1.87,.29)
 sign(23.93,4.03,.36,11.51,1.58,'LUCKY  7    •    PAWN','#ffdc73','#8e2214',0,'Display')
 for(let y of [3.18,4.87])box(mall,cyan,23.95,y,.38,11.65,.031,.06)
 for(let x=18.52;x<29.65;x+=.375)box(mall,light,x,3.066,.29,.054,.061,.061)
 sign(20.47,1.67,.139,2.28,.87,'CASH',null,null,0,'Strong',true)
 sign(27.41,1.67,.139,2.28,.87,'GOLD',null,null,0,'Strong',true)
 for(const x of [20.47,27.41])halo(scene,x,1.68,.24,0xff3114,3.74,.22,1.7)
 lamp(scene,23.94,3.45,1.09,0x42d3cf,14,8.8)
 for(const x of [20.33,23.95,27.57]){
   for(const z of [-2.58,-7.53]){
     box(mall,iron,x,3.99,z,2.52,.16,.43)
     for(const s of [-1,1])box(mall,light,x,3.891,z+.117*s,2.31,.034,.064)
     halo(scene,x,3.79,z,0xffcb6e,3.68,.147,.77)
   }
 }
 for(const z of [-.84,-3.89,-7.17,-9.82])box(mall,iron,24,4.14,z,11.73,.23,.149)
 lamp(scene,22.62,3.58,-4.4,0xffc785,34,9.8)
 lamp(scene,27.07,3.36,-8.91,0xffc08a,29,9)
 const panel=(x,z,width,m,angle=0)=>{
   const r=group(mall,x,0,z);r.rotation.y=angle
   box(r,iron,0,1.634,-.026,width+.07,2.76,.048)
   flat(r,m,0,1.636,.008,width,2.67)
   for(const y of [.274,3.01])box(r,wood,0,y,.031,width+.056,.063,.076)
 }
 panel(18.29,-2.39,4.16,audio,PI/2);panel(18.29,-6.66,4.2,guitars,PI/2)
 panel(29.53,-2.34,4.02,audio,-PI/2)
 panel(29.53,-7.41,5.78,peg,-PI/2)
 for(const x of [23.33,27.42])panel(x,-10.47,3.99,peg)
 sign(25.3,3.4,-10.414,6.12,.61,'SPORTING GOODS','#301c14','#d8a748')
 sign(29.42,3.4,-7.41,4.88,.61,'CUTLERY','#301c14','#d8a748',-PI/2)
 sign(18.43,3.4,-4.74,6.4,.61,'MUSIC  &  HI-FI','#301c14','#d8a748',PI/2)
 // Lit showcases conceal a second compartment at the clerk's end.
 for(const [x,z,angle] of [[20.39,-3.78,-PI/2],[27.04,-3.22,0]]){
   const c=group(mall,x,0,z);c.rotation.y=angle
   box(c,wood,0,.51,0,3.67,1.02,.877)
   for(const s of [-1,1]){
     const face=group(c,0,0,s*.446);face.rotation.y=s===1?0:PI
     for(const dx of [-.907,.907])flat(face,casework,dx,.568,.004,1.78,.817)
     box(c,brass,s*1.79,.576,0,.068,.92,.923)
     box(c,light,0,.968,s*.455,3.55,.023,.025)
   }
   box(c,chrome,0,1.022,0,3.65,.043,.922)
   box(c,glass,0,1.053,0,3.56,.03,.839)
   shade(mall,x,z,angle?1.86:4.91,angle?4.87:1.86,.86)
   block(x,z,angle?.96:3.67,angle?3.67:.96,1.06,0,'desk')
 }
 for(const x of [19.4,28.33]){
   box(mall,wood,x,.4,-1.33,1.67,.8,.47)
   block(x,-1.33,1.67,.47,.8)
   box(mall,iron,x,1.22,-1.33,1.22,.83,.52)
   flat(mall,art('stereo',.6),x,1.22,-1.06,1.17,.76)
 }
 function supply(id,x,y,z,angle=0){
   const root=group(plan,x,y,z);root.rotation.y=angle
   const model=stockModel(id,root)
   loot.push({id,pos:V(x,y+.35,z),root,model})
   return model
 }
 const tags=paint(160,96,(c,w,h)=>{
   c.fillStyle='#ffca66';c.fillRect(0,0,w,h)
   c.font='51px Strong';c.fillStyle='#300f0a';c.fillText('AS IS',21,57)
   for(let i=9;i<152;i+=5)c.fillRect(i,67,1+(i%3),17)
 })
 const tag=lit(0xc8a466,{map:tags})
 for(const [i,id] of ['bat','hockey','baton','oar','crowbar','shovel'].entries()){
   const x=22.03+1.316*i
   supply(id,x,1.03,-10.314).rotation.z=i%2?.1:-.1
   for(const y of [.91,1.42])box(mall,chrome,x,y,-10.359,.17,.022,.15)
   flat(mall,tag,x,.562,-10.372,.245,.143)
 }
 for(const [i,id] of ['cleaver','katana','saw'].entries()){
   const z=-5.43-i*1.87
   supply(id,29.23,1.05,z,-PI/2)
   for(const y of [.945,1.33])box(mall,chrome,29.364,y,z,.33,.044,.226)
   flat(mall,tag,29.42,.562,z,.245,.143,-PI/2)
 }
 // The pistol is hidden in a black felt tray below a register.
 box(mall,iron,20.34,1.16,-3.94,.632,.239,.74)
 box(mall,metal,20.43,1.339,-3.94,.35,.135,.72)
 box(mall,iron,19.936,1.068,-3.94,.43,.064,.61)
 box(mall,iron,19.76,1.146,-3.94,.059,.131,.61)
 box(mall,chrome,19.712,1.147,-3.94,.048,.021,.22)
 const quiet=supply('quiet',19.936,1.124,-3.853)
 quiet.rotation.z=PI/2
 loot.at(-1).pos.y=1.184
 return {loot}
}
