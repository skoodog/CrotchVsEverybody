import {unpackMesh} from './modelData.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {T,PI,V,mat,group,box,cyl,shade,clamp,halo} from './graphics.js'
import {firearm} from './armory.js'

const {sin,cos}=Math
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const labels=['Red','Bo','Chip','Trey','Dutch','Duke','Junior','Wade','Kat','June','Maggie','West','Reed','Pike','Lake','Marsh','Upright','Sound','Vocals','Banjo']
export async function party(scene,tex){
 const data=await unpackMesh(ASSETS.party)
 const file=await new GLTFLoader().parseAsync(data.buffer,'')
 const people=[]
 for(let i=0;i<labels.length;i++){
   const name='C'+String(i).padStart(2,'0')+'_'
   const root=file.scene.getObjectByName(name+'base'),part=id=>root.getObjectByName(name+id)
   const material=mat(0xffffff,{map:tex[['iowa','rivals','hosts','patrol','band'][i>>2]],side:T.DoubleSide,shininess:11,specular:0x12100e})
   root.traverse(o=>{if(o.isMesh){o.material=material;o.castShadow=o.receiveShadow=true}})
   scene.add(root)
   const body=part('body'),face=part('face'),shadow=shade(scene,0,0,1.73,1.1,.92,.035)
   const arms=['L','R'].map(id=>({arm:part('arm'+id),fore:part('fore'+id),leg:part('thigh'+id),shin:part('shin'+id)}))
   const musician=i>=16,cop=i>10&&!musician,staff=i===10,target=i<5
   const prop=group(root)
   let flash
   if(cop){
     const gun=group(prop);firearm(gun,0);gun.rotation.y=PI
     flash=halo(prop,0,.1,.23,0xffbd64,.54,.98)
   }else if(staff){
     box(prop,0x101116,0,0,0,.081,.157,.017);box(prop,0x517379,0,0,.01,.072,.132,.003)
   }else{
     cyl(prop,i%2?0x932219:0xcea04d,0,0,0,.048,.165,.061)
     cyl(prop,0xffecd3,0,.088,0,.061,.013)
   }
   const guest={root,shadow,i,target,cop,staff,label:labels[i],pos:V(),pose,arms,body,face}
   people.push(guest)
   // The pivots are the T-pose shoulder, elbow, hip and knee joints authored in Blender.
   function pose(time,dt,cheer,player,yaw){
     const a=guest
     root.visible=a.active&&!a.stored
     shadow.visible=root.visible&&!a.carried
     if(!root.visible)return
     const t=time*(.94+.011*i)+i*2.27,walk=a.moving?1:0,step=sin(a.step)
     const fall=a.dead?smooth((time-a.fallAt-.21)/.68):0
     const fear=a.fear&&!a.dead?1:0
     const call=staff&&a.call
     const shout=!a.dead&&!walk&&!cop&&!staff&&!fear&&!musician&&(a.reaction>0||!a.reaction&&cheer&&i>=5||a.speaking||a.inviting)
     const sway=sin(1.3*t)*.046,breath=sin(t*2.58)
     const sip=!walk&&!shout&&!a.dead&&!fear&&!cop&&!staff?Math.max(0,cos(t*.74))**23:0
     const lurch=a.dead?sin(PI*clamp((time-a.fallAt)/.61,0,1)):0
     root.position.copy(a.pos)
     shadow.position.x=a.pos.x;shadow.position.z=a.pos.z
     shadow.scale.x=1.73+fall*.9
     root.rotation.set(-fall*1.54,a.yaw,fall*.21,'YXZ')
     root.position.y=(musician?.265:.008)-.065*fear+.026*walk*Math.abs(step)+fall*(target?.257:.196)
     if(a.carried){
       root.rotation.set(0,-yaw,PI*.52,'YXZ')
       root.position.copy(player).add(V(.878*cos(yaw)-.11*sin(yaw),1.482,.878*sin(yaw)+.11*cos(yaw)))
     }
     const bend=(a.method==='Fryer'?.99:.31)*lurch
     body.rotation.set(.055+.02*breath+walk*.05+.36*fear+bend+fall*.13,sway-.08*step*walk,.018*breath+walk*.046*step+fall*.19)
     face.rotation.set(.06*breath-(shout?.23:0)+.27*fear+.3*fall,(cop?0:.21*sin(.86*t)+.1*sin(t*1.84))*(1-fall),.05*cos(t))
     for(const [j,{arm,fore,leg,shin}] of arms.entries()){
       const side=j?1:-1,swing=step*side*walk
       let lift=.08+.045*sin(2*t+j)-swing*.52,elbow=.19,open=target?.32:.18
       if(j===1&&!walk&&!a.dead){
         lift=.34+sip*.86;elbow=1.1+sip*.75
       }
       if(staff){lift=.42+sin(1.8*t+j)*.24;elbow=.69}
       if(shout){lift=2.16+.36*sin(t*6.8+j);open=.63;elbow=.44}
       if(a.reaction<0&&!walk&&!fear){lift=1.23;elbow=1.62;open=.3}
       if(a.inviting){lift=1.3+.44*sin(t*4);open=.43;elbow=1.2}
       if(a.serving&&j){lift=1.33;elbow=.38;open=.1}
       if(fear){lift=1.37;elbow=1.27;open=.51}
       if(call&&j){lift=1.38;elbow=1.81;open=.44}
       if(cop){lift=a.aim?1.31+a.flash*.13:.52;elbow=a.aim?.31:.62;open=-.22}
       if(a.dead){lift=.28+fall*.1+lurch*.9;elbow=.28+fall*.27;open=.34+fall*.31}
       if(a.carried){lift=.1;open=-.3*side;elbow=1.15}
       arm.rotation.set(-lift,0,side*(open-PI/2),'XZY')
       fore.rotation.set(0,-side*elbow,0)
       leg.rotation.set(-swing*.47-.1*walk-.41*fear-.16*fall*(1+side),0,side*(.034+fall*.14))
       shin.rotation.x=Math.max(0,sin(a.step-1.1)*-side)*.68*walk+.78*fear+.32*fall*(1+side)
     }
     prop.visible=!a.dead&&!musician&&!a.inviting&&(cop||staff?cop||call:!fear)
     if(prop.visible){
       const hand=arms[1].fore
       prop.position.set(i<5?.286:.262,0,0)
       root.worldToLocal(hand.localToWorld(prop.position))
       prop.rotation.set(-sip*.86,0,0)
       if(call){prop.position.copy(face.position).add(body.position).add(V(.105,.091,.01));prop.rotation.y=1.37}
       if(cop){prop.rotation.x=a.aim?0:.84;flash.visible=a.flash>.47}
     }
   }
 }
 return people
}
