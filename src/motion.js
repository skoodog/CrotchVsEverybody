import {T,V,clamp,PI} from './graphics.js'

const down=V(0,-1,0),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1)
const v=V(),joint=V(),goal=V(),pole=V(),rot=new T.Quaternion(),carry=new T.Quaternion()
const handRot=new T.Quaternion(),invTorso=new T.Quaternion()
const ease=x=>x*x*(3-2*x)
export function stance(leg,phase,gait,run,crouch,speed,forward,lateral,body,injury,stumble,hitch,fold,pin,brace=0,stagger=0){
 const {s,thigh,calf,foot}=leg
 const cycle=((phase/(2*PI)+(s<0?.5:0))%1+1)%1
 const plant=.49-.2*run
 const inAir=cycle>=plant
 const travel=inAir?(cycle-plant)/(1-plant):cycle/plant
 const rise=(inAir?Math.sin(PI*travel):0)*gait
 const stride=(.365+.035*run-.088*crouch)*Math.min(1,gait*(1.16+.69*crouch))
 const reach=(inAir?2*ease(travel)-1:1-2*travel)*stride
 let toe=(inAir?-.62*Math.sin(travel*PI*1.35)*(1+.56*run):.155*Math.cos(PI*travel))*gait
 const hurt=injury===s?.112*stumble+.06*hitch:0
 // During contact move the foot back at the speed of the pelvis. During
 // recovery the heel leads, the knee bends and the toes clear the surface.
 const backward=rise*run*Math.max(0,.68-travel)*.36
 const fwd=forward*reach-backward
 const side=lateral*reach
 const yaw=body.rotation.y,c=Math.cos(yaw),sn=Math.sin(yaw)
 let z=c*fwd-sn*side+s*.067*(1-gait)+body.position.z*(s>0?.33:-.29)
 let x=clamp(c*side+sn*fwd,-.265,.265)+s*(.028+.081*fold+.038*crouch)
 // Preserve the planted shoe as the pelvis shifts. The opposite foot
 // lifts for the catch and again as he steps back into his stance.
 const catchStep=stagger*s>0?Math.abs(stagger):0
 if(stagger){
   z+=body.position.z*(s>0?.67:1.29)-.222*catchStep
   x+=s*.062*catchStep-body.position.x
 }
 // Store the contact point in world space. Cancel pelvis displacement
 // until toe-off, and release early if a sharp pivot pulls the foot away.
 const root=body.parent,turn=root.rotation.y+yaw
 const C=Math.cos(turn),S=Math.sin(turn)
 const hipX=body.position.x*Math.cos(root.rotation.y)+body.position.z*Math.sin(root.rotation.y)+root.position.x
 const hipZ=-body.position.x*Math.sin(root.rotation.y)+body.position.z*Math.cos(root.rotation.y)+root.position.z
 const toeX=hipX+C*(thigh.position.x+x)-S*z
 const toeZ=hipZ-S*(thigh.position.x+x)-C*z
 if(!pin||inAir||gait<.36||injury)leg.planted=false
 else{
   if(!leg.planted){
     leg.planted=true;leg.px=toeX;leg.pz=toeZ
   }
   const dx=leg.px-toeX,dz=leg.pz-toeZ
   const strength=(1-ease(clamp((travel-.76)/.24,0,1)))*(1-ease(clamp((Math.hypot(dx,dz)-.075)/.143,0,1)))
   x+=strength*(dx*C-dz*S)
   z-=strength*(dx*S+dz*C)
 }
 const lift=rise*(.124+.185*run+.036*crouch)+hurt+.055*Math.sin(PI*catchStep)
 const hip=.902+body.position.y
 let height=hip-.105-lift-.043*Math.abs(toe)
 // Settle onto the back knee with a planted toe, then roll the heel
 // down before pushing up. All heights are measured from the shoe mesh.
 const kneel=ease(clamp((crouch-1.06)*1.25,0,1))*brace*(1-ease(clamp(gait*1.94,0,1)))
 if(kneel>0){
   if(s===-1){
     const bent=Math.sqrt(Math.max(.026,.435**2-(hip-.091)**2))
     z+=(bent-.362-z)*kneel
     x+=(-.04-x)*kneel
     toe+=(-.875-toe)*kneel
     height-=(.123+.012*(1-kneel))*kneel
   }else{
     z+=(.295-z)*kneel
     x+=(.137-x)*kneel
   }
 }
 const d=clamp(Math.hypot(height,z,x),.22,.8189)
 const knee=Math.acos(clamp((d*d-.435*.435-.384*.384)/(2*.435*.384),-1,1))
 const pitch=Math.atan2(z,Math.hypot(height,x))+Math.atan2(.384*Math.sin(knee),.435+.384*Math.cos(knee))
 thigh.rotation.set(pitch,0,Math.atan2(x,height),'ZXY')
 calf.rotation.set(-knee,0,0)
 foot.quaternion.copy(thigh.quaternion).multiply(calf.quaternion).invert()
   .multiply(rot.setFromAxisAngle(X,toe)).multiply(rot.setFromAxisAngle(Y,-s*.076-lateral*.25))
}

// Solve a wrist target in chest space using an elbow pole on the outside.
// This keeps both wrists on the same weapon through kick and pitch changes.
export function reachHand(limb,target,weight){
 const {shoulder,forearm,hand,s}=limb
 v.copy(target).sub(shoulder.position)
 const d=clamp(v.length(),.069,.6275)
 v.normalize()
 const along=(.299*.299-.33*.33+d*d)/(2*d)
 pole.set(s*.68,-1,.44)
 pole.addScaledVector(v,-pole.dot(v)).normalize()
 joint.copy(v).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,.299*.299-along*along)))
 rot.setFromUnitVectors(down,joint.clone().normalize())
 shoulder.quaternion.slerp(rot,weight)
 v.multiplyScalar(d).sub(joint).applyQuaternion(rot.invert()).normalize()
 forearm.quaternion.slerp(rot.setFromUnitVectors(down,v),weight)
 handRot.copy(shoulder.quaternion).multiply(forearm.quaternion).invert()
 hand.quaternion.slerp(handRot.multiply(rot.setFromAxisAngle(X,1.35)),weight)
}
// The off hand accents the line. Work in torso space so the wrist and
// elbow follow the stride even when the speaker is turning.
export function tauntHand(left,pose,beat,weight){
 if(pose==='point'){
   goal.set(-.235+.076*beat,.579+.067*beat,-.435-.148*beat)
   carry.setFromAxisAngle(X,1.91-.075*beat).multiply(rot.setFromAxisAngle(Y,-.22))
 }else if(pose==='fist'){
   goal.set(-.303,.48+.176*beat,-.325-.033*beat)
   carry.setFromAxisAngle(X,2.42+.14*beat).multiply(rot.setFromAxisAngle(Y,.27))
 }else{
   goal.set(-.325-.114*beat,.336+.09*beat,-.349-.043*beat)
   carry.setFromAxisAngle(X,1.78+.15*beat).multiply(rot.setFromAxisAngle(Y,1.34))
 }
 reachHand(left,goal,weight)
 handRot.copy(left.shoulder.quaternion).multiply(left.forearm.quaternion).invert().multiply(carry)
 left.hand.quaternion.slerp(handRot,weight)
}
export function handleWeapon(limbs,grip,body,upper,{guard=0,tool,pump,strikeLocal,aimWeight,pitch,equip,kick,swing,dip,reload,run,phase,time,badArm,dead,react,rest}){
 if(dead)return
 const right=limbs[1],left=limbs[0]
 const recoil=kick*kick*(equip===2?1.55:1)
 invTorso.copy(body.quaternion).multiply(upper.quaternion).invert()
 let weight=aimWeight
 if(equip===1){
   // Shoulder carry, overhead wind-up, diagonal swing, then recovery.
   const wind=Math.max(0,(kick-.66)/.34)
   const chop=Math.sin(PI*clamp((1-kick)/.89,0,1))
   weight=1
   const drift=.008*Math.sin(time*2.67)+.024*run*Math.cos(phase)
   goal.set(.18+.076*wind-.20*chop,.401+drift+.123*wind+.11*chop-.37*dip,-.403+.14*wind-.21*chop)
   carry.setFromAxisAngle(Y,.14+.53*chop)
    .multiply(rot.setFromAxisAngle(X,.945+.35*wind-2.37*chop-.49*dip))
    .multiply(rot.setFromAxisAngle(Z,.007-.11*chop)).multiply(rot.setFromAxisAngle(Y,.27-.47*chop))
   if(rest>0){
     const hold=rest*(1-ease(clamp(chop/.33,0,1)))*(1-wind)
     goal.lerp(v.set(.194+.008*Math.cos(time*1.46),.466+.39*drift,-.324),hold)
     rot.setFromAxisAngle(X,1.138+.013*Math.cos(time*2.23))
     carry.slerp(rot,hold)
   }
   if(tool&&guard>.001){
     goal.lerp(v.set(.091,.332,-.46),guard)
     rot.setFromAxisAngle(X,-1.19).multiply(new T.Quaternion().setFromAxisAngle(Z,.19))
     carry.slerp(rot,guard)
   }
   if(strikeLocal&&chop>.12){
     // Align the jaw to the actual contact, including lateral or low targets.
     const blend=ease(clamp((chop-.12)/.88,0,1))
     const dir=strikeLocal.clone().sub(right.shoulder.position)
     const distance=dir.length()
     const wrist=right.shoulder.position.clone().addScaledVector(dir.normalize(),clamp(distance-(tool?tool.reach-1.44:.6),.13,.614))
     const shaft=strikeLocal.clone().sub(wrist).normalize()
     const align=new T.Quaternion().setFromUnitVectors(Y.clone().applyQuaternion(carry),shaft)
     goal.lerp(wrist,blend)
     carry.slerp(align.multiply(carry),blend)
   }
   reachHand(right,goal,weight)
   right.hand.quaternion.copy(right.shoulder.quaternion).multiply(right.forearm.quaternion).invert()
     .multiply(carry).multiply(rot.setFromAxisAngle(X,1.52))
   carry.multiply(rot.setFromAxisAngle(Y,-1.57+chop*.46))
   if(tool?.long){
     const socket=v.set(0,-.115,0).applyQuaternion(carry).add(goal)
     reachHand(left,socket,.91)
     left.hand.quaternion.copy(left.shoulder.quaternion).multiply(left.forearm.quaternion).invert()
       .multiply(carry).multiply(rot.setFromAxisAngle(X,1.41))
   }
 }else{
   const cycle=1-reload/(equip===2?1.77:1.12)
   const loading=reload?Math.sin(cycle*PI):0
   weight=clamp(Math.max(weight,loading*1.6),0,1)*(1-react)
   if(!weight){grip.rotation.set(-1.62,0,0);return}
   const shake=badArm?.026*Math.sin(11*time):0
   const q=equip===2?.332:.59
   const elevation=-pitch+.176*recoil+shake+.3*loading
   carry.copy(invTorso).multiply(rot.setFromAxisAngle(X,elevation))
    .multiply(rot.setFromAxisAngle(Z,.48*loading))
   goal.set(.139+(equip===2?-.111:.028)*loading,.487+shake+.037*recoil-.19*loading,0).applyQuaternion(invTorso)
   goal.add(v.set(0,0,-q+.09*recoil+(equip===2?-.016:.19)*loading).applyQuaternion(carry))
   reachHand(right,goal,weight)
   const support=equip===2?1-ease(clamp(loading*3.1,0,1)):0
   v.set(-.061,equip===2?.039:-.008,equip===2?-.249+pump*.087:-.02)
   if(support){
     // Bring the near shoulder under the stock. Align the heel of the
     // palm to the moving checkering with the fingers across the wood.
     left.shoulder.position.z-=.067*support*weight
     left.shoulder.position.x+=.026*support*weight
     v.lerp(joint.set(-.014,.071,-.307+pump*.087),support)
   }
   goal.add(v.applyQuaternion(carry))
   if(reload&&equip===0){
     // Free hand drops to the belt, lifts the spare, then moves back to grip.
     const fetch=ease(clamp((cycle-.035)/.3,0,1))*(1-ease(clamp((cycle-.37)/.31,0,1)))
     const seat=ease(clamp((cycle-.37)/.225,0,1))*(1-ease(clamp((cycle-.735)/.16,0,1)))
     goal.add(v.set(.061,-.098,.037).applyQuaternion(carry).multiplyScalar(seat))
     goal.lerp(v.set(-.227,-.035,-.161),fetch)
   }else if(reload){
     const shell=cycle*4%1
     const hold=ease(clamp(shell/.33,0,1))*(1-ease(clamp((shell-.76)/.24,0,1)))
     const take=ease(clamp((shell-.02)/.24,0,1))*(1-ease(clamp((shell-.32)/.31,0,1)))
     goal.add(v.set(.039,-.019,.158).applyQuaternion(carry).multiplyScalar(hold))
     goal.lerp(v.set(-.202,.043,-.18),take)
   }
   reachHand(left,goal,weight)
   if(support){
     handRot.copy(left.shoulder.quaternion).multiply(left.forearm.quaternion).invert()
     handRot.multiply(carry).multiply(rot.setFromAxisAngle(Z,PI/2-.13))
     left.hand.quaternion.slerp(handRot,support*weight)
   }
 }
 handRot.copy(right.shoulder.quaternion).multiply(right.forearm.quaternion).multiply(right.hand.quaternion).invert()
 grip.quaternion.setFromAxisAngle(X,-1.62).slerp(handRot.multiply(carry),weight)
}

// Track the edge of the sill in world space through the flight. Raise the
// lead boot first, hold the trailing heel up, then absorb the landing.
export function vaultPose(vault,root,body,upper,limbs){
 const {t,x,exit}=vault
 const weight=(a,b)=>ease(clamp((t-a)/(b-a),0,1))
 const flight=weight(.04,.35)*(1-weight(.69,.97))
 const plant=weight(.045,.304)*(1-weight(.518,.741))
 const land=Math.sin(PI*clamp((t-.71)/.29,0,1))
 body.position.y-=.166*flight+.142*land
 body.rotation.y+=.395*flight
 upper.rotation.y-=.34*flight
 upper.rotation.x-=.7*flight+.34*land
 upper.rotation.z+=.32*flight
 for(const limb of limbs){
   const {s,thigh,calf,foot,shoulder,forearm}=limb
   const lead=s===1
   const arc=lead?weight(.025,.34)*(1-weight(.54,.89)):weight(.13,.456)*(1-weight(.696,.99))
   const reach=lead?.29*arc-.148*land:-.28*arc+.109*land
   const h=clamp(.902+root.position.y+body.position.y-(.11+.813*arc),.18,.809)
   const d=clamp(Math.hypot(h,reach),.18,.818)
   const knee=Math.acos(clamp((d*d-.435*.435-.384*.384)/(2*.435*.384),-1,1))
   const angle=Math.atan2(reach,h)+Math.atan2(.384*Math.sin(knee),.435+.384*Math.cos(knee))
   const mix=weight(0,.11)*(1-weight(.924,1))
   thigh.rotation.x+=(angle-thigh.rotation.x)*mix
   thigh.rotation.z+=s*.25*arc
   calf.rotation.x+=(-knee-calf.rotation.x)*mix
   foot.rotation.x=-thigh.rotation.x-calf.rotation.x-.08*arc
   if(s===-1){
     goal.set(x-.31*Math.sign(-exit),.772,.012)
     upper.worldToLocal(goal)
     reachHand(limb,goal,plant)
   }else{
     shoulder.rotation.x+=.96*flight
     shoulder.rotation.z+=.74*flight
     forearm.rotation.x+=.37*flight
   }
 }
}

// Keep the gun close to the chest while sliding. The supporting hand
// follows the outside face in world space, independent of camera yaw.
export function bracePose(root,upper,limbs,grip,cover,weight,equip,reload,pump){
 if(weight<=0||reload||!cover)return
 const [left,right]=limbs
 const long=equip===2
 if(equip!==1){
   goal.set(long?.205:.253,long?.186:.32,long?-.32:-.233)
   carry.setFromAxisAngle(Y,long?.96:-.16)
    .multiply(rot.setFromAxisAngle(X,long?.49:1.19))
    .multiply(rot.setFromAxisAngle(Z,long?.08:-.21))
   reachHand(right,goal,weight)
   handRot.copy(right.shoulder.quaternion).multiply(right.forearm.quaternion).multiply(right.hand.quaternion).invert()
   grip.quaternion.slerp(handRot.multiply(carry),weight)
 }
 if(long){
   goal.add(v.set(-.036,.047,-.324+.083*pump).applyQuaternion(carry))
 }else{
   const gap=root.position.dot(cover.n)-cover.plane
   const stop=cover.box.kind==='vehicle'?.014:.058
   goal.copy(root.position).addScaledVector(cover.n,stop-gap).addScaledVector(cover.t,-.159)
   goal.setY(cover.low?cover.box.max.y-.19:1.266)
   upper.worldToLocal(goal)
 }
 reachHand(left,goal,weight)
 handRot.copy(left.shoulder.quaternion).multiply(left.forearm.quaternion).invert()
 if(long)handRot.multiply(carry).multiply(rot.setFromAxisAngle(Z,1.46))
 else{
   const normal=cover.n.clone().negate(),width=cover.t.clone().negate()
   const surface=new T.Matrix4().makeBasis(normal,down,width)
   handRot.multiply(upper.getWorldQuaternion(rot).invert()).multiply(rot.setFromRotationMatrix(surface))
   handRot.multiply(rot.setFromAxisAngle(Z,-.13))
 }
 left.hand.quaternion.slerp(handRot,weight)
}

// Both performers share the same head-space contact positions. Hands
// approach in separate arcs and follow the falling shoulders.
export function performanceHands(upper,limbs,head,boss,grab,cower,react,time){
 if(grab){
   const lift=Math.sin(PI*grab.wrap)
   for(const limb of limbs){
     const s=limb.s
     const q=(boss?grab.hold:grab.reach)
     const target=grab.head.localToWorld(V(s*(boss?.157:.139),boss?.143+.043*Math.sin(15*grab.motion+s):.049+.292*lift,boss?-.08:-.054))
     upper.worldToLocal(target)
     reachHand(limb,target,q)
     handRot.copy(limb.shoulder.quaternion).multiply(limb.forearm.quaternion).invert()
     handRot.multiply(rot.setFromAxisAngle(X,boss?2.59:1.75)).multiply(rot.setFromAxisAngle(Y,-s*.45))
     limb.hand.quaternion.slerp(handRot,q)
   }
 }else if(boss&&cower){
   const q=cower*(1-react)
   for(const limb of limbs){
     const s=limb.s
     goal.set(s*(.216+.026*Math.cos(6*time)),.51+.044*Math.sin(15*time+s),-.337+.047*Math.sin(11*time))
     reachHand(limb,goal,q)
     handRot.copy(limb.shoulder.quaternion).multiply(limb.forearm.quaternion).invert()
     handRot.multiply(rot.setFromAxisAngle(X,2.86)).multiply(rot.setFromAxisAngle(Y,s*1.38))
     limb.hand.quaternion.slerp(handRot,q)
   }
 }
}
