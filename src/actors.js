import {viralMotion} from './undead.js'
import {fittedHero} from './hero.js'
import {discharge} from './smoke.js'
import {T,V,group,mat,box,cyl,shade,halo,clamp,PI} from './graphics.js'

import {firearm,magazine} from './armory.js'
import {gazeSurface} from './gaze.js'
import {handRig} from './hands.js'
import {fitJacket} from './fabric.js'
import {pipeWrench} from './wrench.js'
import {stance,handleWeapon,vaultPose,bracePose,performanceHands,tauntHand} from './motion.js'
import {bindCloth,raincoat,eyelids} from './tailoring.js'
import {bindZones} from './impacts.js'

import {unpackMesh} from './modelData.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

export async function loadMechanic(){
 const data=await unpackMesh(ASSETS.mechanicRig)
 const file=await new GLTFLoader().parseAsync(data.buffer,'')
 return file.scene.getObjectByName('Body')
}
export function weapon(parent,id,wear){
 const g=group(parent)
 return id===1?pipeWrench(g,wear):firearm(g,id)
}
function fitMechanic(scene,body,upper,texture){
 const fabric=raincoat(texture,true)
 const headTex=new T.MeshPhongMaterial({color:0xfff5ec,map:texture,bumpMap:texture,bumpScale:.0016,specular:0x211e1c,shininess:28})
 headTex.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 nWorld=normalize(normal*mat3(viewMatrix));
      float graze=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);
      float wrap=max(0.,dot(nWorld,vec3(-.5,.41,-.69)));
      float skin=smoothstep(.07,.38,diffuseColor.r);
      outgoingLight+=diffuseColor.rgb*vec3(.145,.131,.13);
      outgoingLight+=skin*vec3(.029,.012,.006)*pow(max(0.,nWorld.y+.18),1.7);
      float sweat=pow(max(0.,dot(reflect(-normalize(vViewPosition*mat3(viewMatrix)),nWorld),normalize(vec3(-.48,.73,.37)))),33.);
      outgoingLight+=skin*sweat*vec3(.071,.065,.064);
      vec3 seed=fract(vec3(floor(vMapUv*4614.).xyx)*vec3(.1013,.1153,.0973));
      seed+=dot(seed,seed.yzx+33.33);
      float pores=fract((seed.x+seed.y)*seed.z);
      float closeUp=1.-smoothstep(1.8,4.6,length(vViewPosition));
      outgoingLight*=1.+.172*closeUp*skin*(pores-.45);
      outgoingLight+=smoothstep(.983,1.,pores)*skin*closeUp*(.073+sweat*.44+graze*.24);
      outgoingLight+=graze*(vec3(.09,.21,.25)*wrap+vec3(.52,.067,.017)*max(0.,nWorld.x));
      #include <opaque_fragment>
    `)
 }
 const part=name=>body.getObjectByName(name)
 const head=part('Head'),face=part('Face'),garment=part('Coat')
 const hide=new T.MeshPhongMaterial({map:texture,color:0xfff7ef,shininess:16,side:T.DoubleSide})
 const denim=new T.MeshPhongMaterial({map:texture,color:0xe3dcd1,shininess:10})
 const lapel=denim.clone();lapel.side=T.DoubleSide
 const leather=mat(0x42291e,{shininess:23}),sole=mat(0x171312)
 body.traverse(o=>{
   if(!o.isMesh)return
   const name=o.name
   // The game loads the original upright photographs for both phases.
   const uv=o.geometry.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i))
   o.material=o===face?headTex:/^Boot/.test(name)?leather:/^Sole/.test(name)?sole:
     /^(Hair|Ear|Neck)/.test(name)?hide:/^Lapel/.test(name)?lapel:/^(Coat|Sleeve)/.test(name)?fabric:denim
 })
 const shadow=shade(scene,0,0,1.58,1.1,.95,.049),settle=fitJacket(garment)
 const gaze=gazeSurface(headTex,true),lids=eyelids(head,face,hide.clone(),true)
 const targets=face.morphTargetInfluences,keys=face.morphTargetDictionary
 const blink=amount=>lids(amount*(1-targets[keys.Infection]))
 const emote=(squint,breath,flinch,grin)=>{
   const decay=targets[keys.Infection]
   targets[keys.Jaw]=clamp(breath*.152+.16*flinch+decay*(.15+breath*.065),0,1)
   targets[keys.Sneer]=clamp(.24*squint+grin*.82+.16*flinch+.2*decay,0,1)
 }
 const limbs=[],bend=[]
 for(const s of [-1,1]){
   const get=k=>part(k+(s<0?'L':'R'))
   const shoulder=get('Shoulder'),forearm=get('Forearm'),hand=get('Wrist')
   const thigh=get('Hip'),calf=get('Knee'),foot=get('Ankle')
   bend.push(bindCloth(get('Sleeve'),forearm,.12),bindCloth(get('Pants'),calf,.15))
   for(let i=0;i<5;i++)box(foot,0x957255,0,.077-i*.009,-.096-.012*i,.08,.006,.008).rotation.y=(i%2?.17:-.17)
   limbs.push({s,shoulder,forearm,hand,thigh,calf,foot,fingers:handRig(hand,texture,true,s)})
 }
 return {fabric,shadow,size:1.11,trunk:garment,garment,settle,head,blink,emote,gaze,limbs,bend}
}

export function actor(scene,texture,boss=false,wear=null,model=null){
 const root=group(scene),body=boss?model:group(root),upper=boss?body.getObjectByName('Spine'):group(body,0,.91,0)
 if(boss)root.add(body)
 const {fabric,shadow,size,trunk,garment,settle,head,blink,emote,gaze,limbs,bend}=
   boss?fitMechanic(scene,body,upper,texture):fittedHero(scene,root,body,upper,texture,model)
 let raise=0,turn=0,lastYaw=null
 const grip=group(limbs[1].hand)
 const guns=(boss?[0]:[0,1,2]).map(i=>weapon(grip,i,wear))
 const spare=magazine(limbs[0].hand)
 const hull=group(limbs[0].hand)
 cyl(hull,0xa32d19,0,0,0,.01,.052)
 cyl(hull,0xffbd4f,0,-.029,0,.011,.01)
 const discarded=magazine(scene)
 const ejectV=V()
 let previousReload=0,magAge=0
 discarded.visible=false
 const flash=halo(grip,0,.11,-.24,0xff9d42,.61,.43),jet=discharge(grip)
 function pose({dt=0,enter=null,service=0,guard=0,tool=null,viral=null,grab=null,speech=null,gloat=null,cower=0,cover=null,brace=0,drawn=false,fall=null,empty=false,pump=0,rest=0,vault=null,scanning=0,lean=0,bank=0,load=0,flinch=0,portrait=0,strikePoint=null,phase=0,speed=0,time=0,duck=false,aim=false,pitch=0,kick=0,equip=0,dead=0,method=0,back=1,strafe=0,reload=0,impact=null,limp=0,badArm=0,strike=''}){
   fabric.userData.clock.value=time
   fabric.userData.wetness.value=boss?.15:clamp(.64+root.position.z*.17,.31,1)
   const lowLook=reload?Math.sin(PI*reload/(equip===2?1.77:1.12)):0
   const walk=clamp(speed*1.52,0,1)
   const struck=flinch?Math.sin(PI*clamp(1-flinch/.54,0,1))*flinch*2.3:0
   const step=-Math.cos(phase+.16)*walk*back
   const swing=equip===1?Math.sin(kick*PI):0
   const yaw=root.rotation.y
   const swivel=lastYaw===null?0:Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw))
   lastYaw=yaw
   turn=dt?turn+(clamp(swivel/Math.max(.01,dt),-4,4)-turn)*(1-Math.exp(-dt*9)):0
   raise=dt?raise+((aim&&equip!==1&&equip!==3?1:0)-raise)*(1-Math.exp(-dt*(aim?17:8))):0
   if(kick>.7&&equip!==1)raise=1
   const zone=impact?.zone,side=impact?.side||1,age=impact?.age||0
   const fade=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
   const react=impact?fade(age/.11)*fade((impact.duration-age)/.32)*(1-fade(dead/.75)):0
   const snap=react*(.5+.5*Math.cos(Math.min(PI,Math.max(0,age-.12)*7.6)))
   const chest=zone==='chest'&&!dead&&!fall
   const force=chest?(impact.weapon===0?.61:1):0
   const catchStep=chest?force*fade((age-.044)/.16)*fade((impact.duration-age)/.225):0
   const jolt=force*snap
   const recoil=force*react*fade((age-.06)/.1)
   // Keep hands on the active weapon and on level geometry when needed.
   const gesture=speech?.gesture
   const canGesture=gesture&&!cover&&!vault&&!grab&&!reload&&!aim&&!kick&&!dead&&equip!==2
   const talk=canGesture?gesture.weight*(1-raise)*(1-fade((speed-.49)/.49))*(1-brace):0
   const accent=talk*(gesture?.beat||0)
   if(cower&&impact)cower*=fade(age/.3)
   const loom=gloat?.lean||0
   blink(gaze.update(dt,time,Math.max(raise,loom),lowLook+.18*loom,scanning,turn,portrait,Math.max(struck,snap,.36*kick),dead))
   const voice=speech?.mouth||0,sob=speech?.cry||0
   if(boss)gaze.lips.set(voice,loom)
   const shout=speech?.hero?voice:0
   emote(clamp(.27+raise*.66+kick*.67+snap+.54*sob+.56*shout,0,1),(.53+.47*Math.sin(time*3.2))*(.24+walk*.75)+2.84*voice,react,loom)
   const fold=(zone==='groin'?1:zone==='gut'?.58:0)*react
   const stumble=zone==='leg'?react:0
   const hitch=limp&&!dead?Math.max(0,limp*Math.cos(phase-.39))*clamp(speed*3,0,1):0
   const dip=equip===1?swing*(strike==='leg'?1:strike==='groin'?.66:strike==='gut'?.36:0):0
   const crouch=duck*.24+fold*.183+stumble*.155+hitch*.092+dip*.145
   shadow.position.x=root.position.x;shadow.position.z=root.position.z
   shadow.position.y=root.position.y+.044
   shadow.visible=!(viral&&['pounce','drop'].includes(viral.stage))
   const gait=walk,run=clamp((speed-.7)/.52,0,1)
   const sway=Math.sin(phase+.12)
   body.position.y=.004-gait*(.052+.049*Math.cos(phase)**2)+.004*Math.sin(time*2.9)-crouch-run*.023-.058*load-.083*struck
   const strikeAim=equip===1&&strikePoint&&kick>0?strikePoint.clone():null
   const advance=strikeAim?clamp(strikeAim.distanceTo(root.position.clone().setY(strikeAim.y))-1.16,0,.91)*Math.sin(PI*clamp((1-kick)/.89,0,1))**2:0
   body.position.z=-advance
   body.position.x=-sway*gait*.027+.034*bank
   body.position.z+=.111*catchStep
   body.position.x+=.048*side*catchStep
   body.position.y-=.066*catchStep
   body.position.x-=limp*(hitch*.066+stumble*.078)
   const outside=cover?.edge||1
   const leanOut=cover?.edge?cover.peek*outside:0
   body.position.x+=.048*leanOut
   body.position.z+=.066*brace
   body.rotation.y=-.365*brace-strafe*gait*.77-step*.119+turn*.052
   body.rotation.order='YXZ'
   body.rotation.x=dead*1.518
   body.rotation.z=dead*(method===1?1.02:method===2?-.47:method===4?.63:.13)
   if(dead)body.position.y=dead*.143+Math.sin(dead*PI)*(method===4?.72:method===2?.36:.035)
   upper.rotation.x=-.073-speed*.135-crouch*.72-pitch*.21*raise+.009*Math.sin(3.1*time)+(equip!==1?.078*kick*kick:0)
   upper.rotation.y=step*.144+swing*.62-(equip===1?kick*.48+.155:0)-body.rotation.y+raise*.19+.024*turn
   upper.rotation.z=.048*sway*gait-.017+.007*Math.sin(time*2.3)+turn*.026*gait
   upper.rotation.x+=-.181*lean+.134*struck-.041*rest
   upper.rotation.z+=.04*rest
   upper.rotation.z+=-.153*bank+.148*struck
   upper.rotation.y+=.196*struck-.46*brace
   upper.rotation.z+=.108*brace-.133*leanOut
   upper.rotation.x-=Math.min(.34,duck*.15)*brace
   upper.rotation.x-=fold*(.44+.038*Math.sin(age*10))+stumble*.25+hitch*.19+dip*.49
   upper.rotation.z+=limp*(.1*stumble+.115*hitch)+fold*.046*Math.sin(5*age)
   if(zone==='head')upper.rotation.x+=snap*.36
   if(zone==='chest'){
     upper.rotation.x+=.42*jolt-.14*recoil
     upper.rotation.y-=side*(.37*jolt+.084*recoil)
     upper.rotation.z-=side*.146*catchStep
   }
   upper.rotation.y-=.106*talk+.071*accent
   upper.rotation.x-=.078*accent
   if(zone==='arm'){
     upper.rotation.z+=.26*side*react
     upper.rotation.y-=.65*side*react
   }
   if(service){
     upper.rotation.x+=service*(.09+.045*Math.cos(time*5))
     upper.rotation.y+=service*.076*Math.sin(time*5)
   }
   if(grab){
     upper.rotation.x+=boss?.21*grab.hold+.07*grab.tremor:-.19*grab.reach
     upper.rotation.z+=.115*grab.tremor*(boss?1:-.31)
     upper.rotation.y+=.082*grab.tremor
   }
   upper.rotation.x-=shout*.052*(1-raise)+sob*(.058+.033*Math.sin(16*time))+cower*.133
   if(gloat){
     upper.rotation.x-=loom*(.611+gloat.nod)
     upper.rotation.z+=loom*.71*gloat.glance
     upper.rotation.y-=loom*.032*gloat.angle
   }
   if(trunk)trunk.scale.z=1+.013*Math.cos(time*2.65)
   settle(dt,-upper.rotation.y-.042*turn+.12*gait*sway,crouch*3.09+.2*run+.065*gait*(1+Math.sin(phase*2)))
   head.rotation.y=(scanning?.31*Math.cos(scanning*2.33):0)-(upper.rotation.y+body.rotation.y)*.82+(aim?-.072:.088*Math.sin(time*1.26)+.046*Math.sin(time*2.38))-turn*.053+portrait
   head.rotation.x=-pitch*.55-upper.rotation.x*.65-fold*.89-stumble*.41-.093*rest-.238*lowLook
   head.rotation.x+=voice*.057-sob*(.11+.051*Math.sin(time*13))+(boss&&grab ? grab.hold*.092 : 0)
   head.rotation.y+=sob*.093*Math.sin(6*time)+shout*.083*Math.sin(5*time)*(1-raise)
   head.rotation.z=.054*shout*(1-raise)-.083*brace+.069*leanOut+(zone==='head'?snap*.51:zone==='arm'?-.18*side*react:0)+.084*bank-.069*struck
   if(zone==='head'){head.rotation.x+=.88*snap;head.rotation.y+=.57*snap}
   if(chest){
     head.rotation.x+=.42*recoil-.19*jolt-.395*catchStep*fade((age-.2)/.15)
     head.rotation.z+=side*.19*recoil
   }
   head.rotation.x+=.085*talk-.146*accent+.39*service
   if(gloat){
     head.rotation.x+=(-.176-.64*gloat.nod-head.rotation.x)*loom
     head.rotation.y+=(-.63*gloat.glance-head.rotation.y)*loom
     head.rotation.z-=loom*gloat.glance
     if(gloat.feedingNow){
       head.rotation.y-=.62*gloat.inspect
       head.rotation.x-=.16*Math.abs(gloat.inspect)-.44*gloat.bite
       head.rotation.x+=.08*loom+.029*Math.sin(time*14)
       head.rotation.z+=.13*loom*Math.sin(time*3.24)+.19*gloat.bite*gloat.angle
     }
   }
   for(const limb of limbs){
     const {s,shoulder,forearm,hand,thigh,calf,foot}=limb
     stance(limb,phase,gait,run,duck,speed,back,strafe,body,limp,stumble,hitch,fold,!boss&&dt>0&&!strikeAim,brace,side*catchStep)
     shoulder.position.x=s*(.21-.035*raise)*size
     shoulder.position.z=-.005-.04*raise
     shoulder.rotation.order='YXZ'
     shoulder.rotation.z=s*(.153+.075*walk)+.013*Math.sin(time*2.1)
     const looseArm=s<0||boss
     const pump=(looseArm?.51:.34)+.21*run
     shoulder.rotation.x=-.184-step*s*pump+.027*Math.sin(time*2.81)-.13*run
     shoulder.rotation.y=s*.03
     shoulder.rotation.z+=s*(.19*load+.21*struck)
     shoulder.rotation.x-=.21*lean+.17*struck
     forearm.rotation.set(.41+(.46+.33*run)*walk+step*s*.145,0,-s*(.144+.076*run))
     hand.rotation.set(-.13-.12*walk,s*.072,.08*s)
     if(service){
       const pull=s>0?.17*Math.sin(time*5):.027*Math.sin(time*2)
       shoulder.rotation.x+=(1.54+pull-shoulder.rotation.x)*service
       shoulder.rotation.z-=s*.075*service
       forearm.rotation.x+=(1.13-pull*2-forearm.rotation.x)*service
       forearm.rotation.z-=s*.28*service
       hand.rotation.y+=service*(s*.3+pull*2)
     }
     if(loom){
       const rest=s===gloat.angle
       shoulder.rotation.x+=((rest?-.71:-1.08)-shoulder.rotation.x)*loom
       shoulder.rotation.z+=s*loom*(rest?.25:.061)
       forearm.rotation.x+=((rest?.95:.36)-forearm.rotation.x)*loom
       forearm.rotation.z-=s*loom*(rest?.51:.12)
       hand.rotation.x+=loom*(rest?-.36:.082)
       if(gloat.feedingNow){
         const reach=loom*(Math.max(0,gloat.inspect*s*1.95)+.97*gloat.bite)
         shoulder.rotation.x+=.77*reach
         shoulder.rotation.z+=s*.27*reach
         forearm.rotation.x-=.27*reach
         hand.rotation.z-=s*reach*.58
       }
     }
     if(dead){
       foot.rotation.x=0
       const flop=Math.sin(dead*PI)
       shoulder.rotation.z=s*(.42+(s===1?.52:.12)+flop*.82)
       shoulder.rotation.x=.08+flop*.63;forearm.rotation.x=.19
       thigh.rotation.z=s*(.11+flop*.15);calf.rotation.x=-.09-flop*.35;thigh.rotation.x=.03+flop*.41
     }
     // Both hands meet below the belt. Keep the elbows out during the tuck.
     // Blend back to the patrol, aiming or falling pose as the weight decays.
     if(react>0&&!fall){
       const blend=(obj,x,y,z,w=react)=>{
         const r=obj.rotation
         r.x+=(x-r.x)*w;r.y+=(y-r.y)*w;r.z+=(z-r.z)*w
       }
       if(zone==='groin'||zone==='gut'){
         const low=zone==='groin'
         blend(shoulder,low?.35:.14,0,s*(low?.18:.14))
         blend(forearm,low?.27:1.48,0,s*(low?-.975:-.88))
         blend(hand,-.27,s*.23,s*.35)
       }else if(zone==='arm'){
         blend(shoulder,s===side?-.35:.82,s===side?0:s*.37,s===side?s*(.39+snap*.89):-s*.37)
         blend(forearm,s===side?.29:1.53,0,s===side?0:-s*.68)
       }else if(zone==='leg'){
         blend(shoulder,s===side?.12:.67,0,s*(s===side?.08:1.27))
         blend(forearm,s===side?.31:.73,0,-s*.32)
       }else if(chest){
         // One arm recoils toward his ribs, the other reaches for balance.
         // Let the elbows and hands follow the initial shoulder motion.
         const guard=s===side
         blend(shoulder,guard?.34-.21*jolt:.23-.63*jolt,guard?s*.21:-s*.12,s*(guard?.16+.16*jolt:.42+.57*jolt))
         blend(forearm,guard?1.64+.24*recoil:.65+.36*recoil,0,-s*(guard?.86:.32))
         blend(hand,guard?-.19:.12,s*.16,-s*.21)
       }else{
         blend(shoulder,-.22+.5*snap,0,s*(.65+.7*snap))
         blend(forearm,.21+.44*snap,0,-s*.11)
       }
     }
   }
   const strikeLocal=strikeAim?upper.worldToLocal(strikeAim):null
   handleWeapon(limbs,grip,body,upper,{guard,tool,pump,strikeLocal,rest,aimWeight:raise,pitch,equip,kick,swing,dip,reload,run,phase,time,badArm,dead,react})
   bracePose(root,upper,limbs,grip,cover,brace,equip,reload,pump)
   if(talk>0)tauntHand(limbs[0],gesture.pose,gesture.beat,talk)
   performanceHands(upper,limbs,head,boss,grab,cower,react,time)
   if(enter){
     upper.rotation.x-=enter.reach*.31
     upper.rotation.y+=enter.reach*.23
     for(const {s,shoulder,forearm,thigh,calf} of limbs){
       const reach=s<0?enter.reach:enter.seat
       shoulder.rotation.x+=(1.14-shoulder.rotation.x)*reach
       shoulder.rotation.z+=(.18*s-shoulder.rotation.z)*reach
       forearm.rotation.x+=(.34-forearm.rotation.x)*reach
       const knee=s>0?enter.seat:enter.tuck
       thigh.rotation.x+=(1.37-thigh.rotation.x)*knee
       calf.rotation.x+=(-1.29-calf.rotation.x)*knee
     }
   }
   if(viral)viralMotion(viral,body,upper,head,limbs,time)
   if(fall)fall.solve(dt)
   if(vault)vaultPose(vault,root,body,upper,limbs)
   for(const limb of limbs){
     const right=limb.s>0
     let curl=right&&(!boss||aim||drawn)?.978:clamp(.21+run*.46+walk*.125+.052*Math.sin(2.6*time+limb.s),.1,.82)
     let spread=0,index=0
     if(!right&&equip!==1){
       curl+=(.87-curl)*raise
       if(reload)curl=.72+.17*Math.cos(reload*15)
     }
     if(right&&equip!==1&&(!boss||aim||drawn))index=reload?.93:aim?.77-.31*kick:.97
     if(react&&!(drawn&&right)){curl+=(.14-curl)*react;spread=.54*react}
     if(vault){
       const support=fade(vault.t/.31)*fade((.87-vault.t)/.34)
       spread=right?.49*support:support
       curl*=1-spread
       index=0
     }
     if(brace&&!right&&!reload){
       curl+=((equip===2?.89:.1)-curl)*brace
       spread=equip===2?0:brace*.71
     }
     if(grab){curl=boss?.32:.71;index=0;spread=.42}
     else if(cower){curl+=(.12-curl)*cower*(1-react);spread=cower*(1-react)}
     if(dead){curl=.29;index=0;spread=.25}
     if(tool?.long&&!right){curl=.81;index=.62}
     if(viral){curl=.42+.097*Math.sin(time*12+limb.s);spread=.95}
     let pointing=0
     if(!right&&talk>0){
       const open=gesture.pose==='palm'
       curl+=((open?.086:.93)-curl)*talk
       spread=open?.81*talk:0
       if(gesture.pose==='point')pointing=talk
     }
     limb.fingers.pose(dt,curl,index,spread,pointing)
   }
   for(const flex of bend)flex()
   guns.forEach((g,i)=>g.visible=!enter&&i===equip&&!vault&&!dead&&(aim||drawn||!boss))
   if(dead)grip.rotation.set(-1.62,0,0)
   const cycle=1-reload/1.12
   if(equip!==1&&equip!==3)guns[equip].userData.animate(kick,reload,empty,pump)
   if(!dt){previousReload=0;discarded.visible=false}
   const inserting=reload>0&&equip===0&&!boss
   const release=inserting&&cycle>=.15&&previousReload<.15
   previousReload=inserting?cycle:0
   if(release){
     const mag=guns[0].userData.inserted
     mag.getWorldPosition(discarded.position)
     mag.getWorldQuaternion(discarded.quaternion)
     ejectV.set(.36,-.49,.28).applyQuaternion(root.quaternion)
     discarded.visible=true;magAge=0
   }
   if(discarded.visible){
     magAge+=dt
     if(discarded.position.y>.042){
       ejectV.y-=9.81*dt
       discarded.position.addScaledVector(ejectV,dt)
       discarded.rotateZ(2.33*dt);discarded.rotateX(3.2*dt)
     }
     if(discarded.position.y<=.042){
       discarded.position.y=.041;discarded.rotation.set(PI/2,.0,.55)
     }
     if(magAge>7)discarded.visible=false
   }
   const seat=fade((cycle-.52)/.19)
   spare.visible=inserting&&cycle>.295&&cycle<.732
   const shell=(1-reload/1.77)*4%1
   hull.visible=!boss&&equip===2&&reload>0&&shell>.23&&shell<.76
   if(hull.visible){
     const free=limbs[0].hand
     hull.quaternion.copy(free.getWorldQuaternion(new T.Quaternion())).invert()
       .multiply(grip.getWorldQuaternion(new T.Quaternion()))
     hull.rotateX(-PI/2)
     // Keep the shell inside the hand until the thumb nudges it home.
     const feed=fade((shell-.53)/.22)
     const gate=free.worldToLocal(grip.localToWorld(V(0,.044,-.103-.051*feed)))
     hull.position.set(.015,-.006,-.028).lerp(gate,feed)
   }
   if(spare.visible){
     spare.quaternion.copy(limbs[0].hand.getWorldQuaternion(new T.Quaternion())).invert()
       .multiply(grip.getWorldQuaternion(new T.Quaternion()))
     spare.position.set(.017,0,0)
     const last=fade((cycle-.595)/.135)
     const slot=limbs[0].hand.worldToLocal(grip.localToWorld(V(0,-.007-.059*(1-last),.016)))
     spare.position.lerp(slot,seat)
     spare.rotateX(-.174*seat)
   }
   flash.position.z=equip===2?-.74:-.24;flash.visible=!tool?.gun&&aim&&kick>.72&&equip!==1&&!dead
   flash.scale.setScalar((equip===2?1.01:.61)*kick)
   jet(equip,time,kick,flash.visible)
 }
 return {root,body,upper,gaze,pose,head,limbs,grip,garment,guns,spare,hull,discarded,trace:boss?bindZones(body,upper,head,limbs):null}
}
