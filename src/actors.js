import {viralMotion} from './undead.js'
import {fittedHero} from './hero.js'
import {discharge} from './smoke.js'
import {T,V,mesh,group,mat,batch,lit,box,cyl,oval,shade,halo,clamp,PI} from './graphics.js'

import {firearm,magazine} from './armory.js'
import {gazeSurface} from './gaze.js'
import {handRig} from './hands.js'
import {expression,croppedHair,pinnae} from './performance.js'
import {drape,fitJacket,resample} from './fabric.js'
import {pipeWrench} from './wrench.js'
import {stance,handleWeapon,vaultPose,bracePose,performanceHands,tauntHand} from './motion.js'
import {bindCloth,raincoat,eyelids} from './tailoring.js'
import {bindZones} from './impacts.js'

// Cross-sections sweep around the vertical axis. Each half samples its own
// orthographic photograph so the front and the back meet at the side seams.
function form(parent,surface,rings,front=935,back=310,detail=16){
 const pts=[],uv=[],ids=[]
 const sleeve=detail===22&&surface.userData.wetness
 const coat=detail===30&&surface.userData.wetness
 const skull=detail===32
 if(skull){
   rings=resample(rings.map(([y,w,d,t,r,z=0,x=0,front=t])=>[y,w,d,t,r,z,x,front]),230)
   detail=56
 }
 if(coat||sleeve){rings=resample(rings,112);detail=coat?54:34}
 for(let side of [1,-1]){
  const start=pts.length/3
  for(let j=0;j<rings.length;j++){
   const [y,w,d,ty,span,shift=0,offset=0,variant=ty]=rings[j]
   for(let i=0;i<=detail;i++){
    const a=PI*(i/detail-.5),u=Math.sin(a)
    const wave=Math.sin(7*a+j*3)*Math.sin(5*a+j)
    const fold=sleeve||coat?(sleeve?.59:.4)*drape(y,u*side,Math.cos(a)*side,sleeve):0
    const wrinkle=1+fold+Math.cos(a)*((skull||sleeve||coat?.002:.014)*wave)
    let z=shift+side*d*Math.cos(a)*wrinkle
    if(skull&&side===-1){
      const bell=(cx,cy,wx,wy)=>Math.min(1,(1-Math.abs(u))*6)*Math.exp(-(((u-cx)/wx)**2+((y-cy)/wy)**2))
      z-=.022*bell(0,.095,.162,.020)+.012*bell(0,.13,.11,.047)
      z-=.006*bell(.5,.097,.26,.021)+.006*bell(-.5,.097,.26,.021)
      z-=.007*bell(0,.031,.39,.029)
      z+=.009*bell(.389,.136,.281,.017)+.009*bell(-.389,.136,.281,.017)
      z+=.004*bell(0,.08,.214,.007)+.0028*bell(0,.046,.3,.005)
      z-=.003*bell(0,.051,.25,.004)+.003*bell(0,.041,.22,.005)
      z-=.002*bell(.36,.154,.3,.008)+.002*bell(-.36,.154,.3,.008)
      z-=.006*bell(.16,.087,.085,.008)+.006*bell(-.16,.087,.085,.008)
      z-=.005*bell(0,.061,.38,.014)+.003*bell(0,.164,.7,.018)
    }
    pts.push(w*u*side*wrinkle,y,z)
    uv.push(((side>0?back:front)+offset+span*(sleeve?.25*u+1.5*a/PI:coat?.68*u+.64*a/PI:u)*(front===back?side:1))/1254,1-(side>0?ty:variant)/1254)
    if(i<detail&&j<rings.length-1){
     let p=start+j*(detail+1)+i,q=p+detail+1
     ids.push(p,p+1,q,q,p+1,q+1)
    }
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ids);geo.computeVertexNormals()
 // Average normals along the atlas seam.
 const normals=geo.attributes.normal,N=rings.length*(detail+1)
 for(let j=0;j<rings.length;j++)for(let edge of [0,detail]){
   const a=j*(detail+1)+edge,b=N+j*(detail+1)+detail-edge
   const v=V().fromBufferAttribute(normals,a).add(V().fromBufferAttribute(normals,b)).normalize()
   for(let k of [a,b])normals.setXYZ(k,...v.toArray())
 }
 const ob=mesh(geo,surface);parent.add(ob);return ob
}
const dark=mat(0x1b1b20)
export function weapon(parent,id,wear){
 const g=group(parent)
 return id===1?pipeWrench(g,wear):firearm(g,id)
}
function handmade(scene,body,upper,texture,boss){
 const fabric=raincoat(texture,boss)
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
 const denim=new T.MeshPhongMaterial({color:0xb4b8be,map:texture,shininess:9,specular:0x12161c})


 const shadow=shade(scene,0,0,1.58,1.1,.95,.049)
 const size=boss?1.11:1.094
 const trunk=group(upper)
 trunk.scale.x=size
 const atlasY=y=>boss?Math.round(y*.88+13):y
 const garment=form(trunk,fabric,[
   [-.003,.123,.082,1057,152],[.002,.184,.129,1053,172],[.052,.185,.132,1014,171],[.068,.199,.145,1000,170],
   [.096,.206,.151,955,169],[.123,.202,.149,933,163],[.177,.198,.153,870,161],
   [.221,.203,.152,822,161],[.26,.206,.157,779,159],[.312,.208,.16,714,154],
   [.363,.218,.16,667,161],[.402,.228,.164,606,175],[.447,.242,.162,548,182],[.486,.25,.153,498,193],
   [.515,.26,.139,460,205],[.553,.239,.121,413,190],[.574,.208,.103,386,155],
   [.61,.144,.086,352,105],[.63,.087,.079,322,72],[.632,0,0,322,1]
 ].map(r=>[...r.slice(0,3),atlasY(r[3]),r[4]*(boss?1:.92)]),935,310,30)
 const settle=fitJacket(garment)
 form(upper,headTex,[[.56,.073,.056,248,52,-.015,0,boss?228:351],[.595,.078,.074,243,57,-.023,0,boss?231:348],[.665,.077,.071,237,64,-.022,0,boss?230:318],[.734,.072,.069,217,61,-.014,0,boss?214:286]],boss?948:934,boss?322:309,22)
 // The collar stands up at the nape and folds open over the front zipper.
 const lined=fabric.clone()
 lined.side=T.DoubleSide;lined.onBeforeCompile=fabric.onBeforeCompile
 const collar=form(upper,lined,[[.547,.127,.121,381,86],[.603,.123,.119,337,89],[.653,.12,.108,320,88],[.69,.12,.108,277,86],[.696,.104,.089,276,79],[.67,.073,.068,306,64]].map(r=>[...r.slice(0,3),atlasY(r[3]),r[4]]),310,310,24)
 const cp=collar.geometry.attributes.position
 for(let i=0;i<cp.count;i++){
   const front=Math.max(0,-cp.getZ(i)*9)
   const y=cp.getY(i),a=Math.atan2(cp.getX(i),cp.getZ(i))
   cp.setY(i,y-Math.pow(front,2)*.113+clamp((y-.6)*10,0,1)*(.005*Math.sin(a*3)+.003*Math.cos(a*6)+.006*Math.cos(a)))
   cp.setX(i,cp.getX(i)*(1+.029*Math.cos(5*a+y*21)))
   cp.setZ(i,cp.getZ(i)*(1+.039*Math.cos(5*a+y*27))-front*.021)
 }
 const index=collar.geometry.index.array,kept=[]
 for(let i=0;i<index.length;i+=3){
  const j=index[i],angle=j%25
  if(j<150||angle<6||angle>=18)kept.push(j,index[i+1],index[i+2])
 }
 collar.geometry.setIndex(kept)
 collar.geometry.computeVertexNormals()
 const head=group(upper,0,.624,-.042)
 const face=boss?947:934
 const skull=form(head,headTex,[
  [-.007,.012,.028,244,34,-.057,0,303],[.003,.036,.05,243,45,-.046,0,294],[.018,.061,.074,232,55,-.033,0,279],
  [.033,.077,.081,223,65,-.024,0,261],[.053,.081,.091,218,68,-.014,0,241],
  [.066,.083,.096,208,73,-.009,0,224],[.08,.085,.101,199,75,-.005,0,207],[.096,.089,.106,190,79,-.003,0,192],
  [.113,.091,.107,177,84,-.002,0,178],[.129,.093,.108,159,87,0,0,159],[.136,.093,.108,151,88,0,0,151],[.143,.094,.109,142,88,0,0,142],[.154,.094,.11,131,88,0,0,131],[.178,.094,.109,108,87,0,0,107],
  [.21,.091,.102,76,84,.004],[.237,.078,.09,47,72,.008],[.256,.06,.065,26,55,.01],
  [.268,.032,.038,16,29,.009],[.272,.001,.001,13,0,.01]
 ].map(r=>boss?[...r.slice(0,7),Math.round((r[7]||r[3])*.78)]:r),face,boss?321:309,32)
 pinnae(head,boss)
 if(boss){
   // The mechanic's cap reuses the embroidered shop patch on his jacket.
   const cap=group(head,0,.011,.005)
   cap.rotation.x=.041
   form(cap,fabric,[
     [.166,.094,.112,608,137,0,0,519],[.172,.102,.126,602,140,0,0,513],
     [.194,.104,.128,636,142,0,0,476],[.223,.104,.12,665,142,0,0,425],
     [.251,.098,.11,686,135,.002,0,375],[.265,.082,.09,703,115,.004,0,351],
     [.28,.05,.055,727,75,.004,0,333],[.286,.001,.001,742,1,.004,0,321]
   ],322,319,24)
   const thread=mat(0x664234,{shininess:9}),bill=mat(0x602621,{shininess:15})
   oval(cap,bill,0,.286,.005,.012,.006,.012)
   oval(cap,thread,0,.163,-.132,.106,.006,.093).rotation.x=-.102
   oval(cap,bill,0,.166,-.133,.107,.006,.093).rotation.x=-.102
 }
 const blink=eyelids(head,skull,headTex.clone(),boss)
 const emote=expression(skull)
 const gaze=gazeSurface(headTex,boss)
 if(!boss)croppedHair(head,skull)
 head.scale.set(1.035,.962,1.028)
 form(body,denim,[[.787,.041,.068,1223,39],[.836,.164,.091,1166,148],[.89,.186,.122,1086,159],[.948,.168,.101,1073,155]])
 const limbs=[],bend=[]
 for(let s of [-1,1]){
   const shoulder=group(upper,s*.206*size,.499,-.002)
   const forearm=group(shoulder,0,-.299,0)
   const sleeve=form(shoulder,fabric,[
     [-.603,.045,1052,558,30],[-.569,.051,1019,557,32],[-.563,.054,1009,557,32],
     [-.553,.073,998,557,42],[-.541,.076,976,557,45],[-.524,.078,961,560,42],
     [-.493,.081,939,561,46],[-.468,.084,914,561,45],[-.412,.084,832,557,49],
     [-.38,.087,793,553,46],[-.349,.091,764,553,49],[-.321,.086,744,553,48],
     [-.295,.087,706,552,48],[-.27,.09,672,550,44],[-.246,.091,640,551,43],
     [-.218,.094,621,550,42],[-.194,.096,590,549,42],[-.151,.098,555,546,38],
     [-.11,.099,513,536,32],[-.074,.102,488,528,28],[-.041,.102,465,516,31],
     [.008,.099,437,502,34],[.046,.083,414,480,32],[.067,.063,393,463,29],
     [.084,.035,377,441,24],[.09,.001,372,438,0]
    ].map(([y,w,t,mid,r])=>[y,w,w*1.035,atlasY(t),r*(t>810?.8:.88),0,mid-556]),556,556,22)
   bend.push(bindCloth(sleeve,forearm,.125))
   const hand=group(forearm,0,-.33,0)
   const fingers=handRig(hand,texture,boss,s)
   const thigh=group(body,s*.098,.902,0),calf=group(thigh,0,-.435,0)
   const pants=form(thigh,denim,[
     [-.393,.074,1231],[-.38,.079,1239],[-.371,.082,1221],[-.349,.079,1213],
     [-.33,.084,1202],[-.314,.075,1210],[-.271,.076,1232],[-.212,.077,1231],
     [-.167,.081,1204],[-.105,.082,1189],[-.074,.079,1209],[-.042,.082,1221],
     [-.017,.083,1231],[.012,.086,1234],[.04,.085,1222],[.076,.089,1214],
     [.108,.093,1210],[.145,.093,1213],[.235,.105,1199],[.324,.108,1163],
     [.375,.108,1115],[.44,.113,1081],[.491,.087,1072]
   ].map(([y,w,ty])=>[y-.435,w,w*1.14,boss?ty-82:ty,64]),boss?1023:1035,401,18)
   bend.push(bindCloth(pants,calf,.15))
   const foot=group(calf,0,-.384,0)
   const leather=mat(0x3e291d,{shininess:28,specular:0x34312a})
   const welt=mat(0x72482f)
   form(foot,leather,[
     [-.047,.078,.154,1,1,-.05],[-.012,.079,.154,1,1,-.051],[.014,.074,.145,1,1,-.049],
     [.034,.071,.121,1,1,-.031],[.058,.066,.094,1,1,-.01],[.082,.057,.066,1,1,-.008],[.101,.05,.057,1,1,-.014],[.112,0,0,1,1,-.014]
   ],1,1,22)
   form(foot,dark,[[-.088,0,0,1,1,-.054],[-.081,.073,.146,1,1,-.054],
     [-.071,.081,.157,1,1,-.053],[-.046,.082,.16,1,1,-.052],[-.04,.076,.153,1,1,-.051]],1,1,22)
   form(foot,welt,[[-.042,.08,.158,1,1,-.052],[-.036,.081,.155,1,1,-.051]],1,1,22)
   for(let i=0;i<5;i++)box(foot,0x957255,0,.083-i*.009,-.087-.012*i,.08,.006,.008).rotation.y=(i%2?.17:-.17)
   for(let i=0;i<8;i++)box(foot,0x1e1712,0,-.085,.064-.032*i,.102,.01,.017).rotation.y=(i%2?.11:-.11)
   batch(foot)
   limbs.push({s,shoulder,forearm,hand,thigh,calf,foot,fingers})
 }
 return {fabric,shadow,size,trunk,garment,settle,head,blink,emote,gaze,limbs,bend}
}
export function actor(scene,texture,boss=false,wear=null,model=null){
 const root=group(scene),body=group(root),upper=group(body,0,.91,0)
 const {fabric,shadow,size,trunk,garment,settle,head,blink,emote,gaze,limbs,bend}=
   model?fittedHero(scene,root,body,upper,texture,model):handmade(scene,body,upper,texture,boss)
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
       head.rotation.x-=.37*Math.abs(gloat.inspect)-.56*gloat.bite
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
