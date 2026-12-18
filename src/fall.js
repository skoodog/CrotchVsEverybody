import {T,V,clamp} from './graphics.js'
import {sfx} from './audio.js'

// Constrained particles seeded from the animated skeleton. Distances and
// rotation frames come from this pose, including a half step or a flinch.
const STEP=1/120
const down=V(0,-1,0),toe=V(0,0,-1),qy=new T.Quaternion()
const d=V(),axis=V(),x=V(),y=V(),z=V(),q=new T.Quaternion()
const basis=new T.Matrix4()
function rotateJoint(parent,joint,to,local=down){
 parent.getWorldQuaternion(q).invert()
 joint.getWorldPosition(d)
 d.subVectors(to,d).normalize().applyQuaternion(q)
 joint.quaternion.setFromUnitVectors(local,d)
}
function frame(out,right,left,up){
 x.subVectors(right,left).normalize()
 z.crossVectors(x,up).normalize()
 y.crossVectors(z,x).normalize()
 return out.setFromRotationMatrix(basis.makeBasis(x,y,z))
}
export function collapse(actor,world,state){
 const {root,body,upper,head,limbs}=actor
 root.updateMatrixWorld(true)
 const particles=[],constraints=[],pairs=[]
 const walls=world.obstacles.filter(b=>!b.broken&&b.min.y<2.95&&b.distanceToPoint(root.position)<7.2&&(b!==world.tankBox||state.tank))
 const {method,impact,impulse}=state
 const zone=impact?.zone||'chest',side=impact?.side||1
 const forward=V(0,0,-1).applyQuaternion(root.quaternion)
 const direction=impulse.clone().normalize()
 const across=V(-direction.z,0,direction.x)
 const weight=[1,1.23,1.86,.2,2.37,.47][method]
 const low=zone==='groin'||zone==='leg'||zone==='gut'
 function point(node,radius,mass,local=V()){
   const pos=node.localToWorld(local)
   const item={pos,old:pos.clone(),delta:V(),r:radius,inv:1/mass,touch:false}
   particles.push(item)
   return item
 }
 function link(a,b,stiff=1,min=a.pos.distanceTo(b.pos),max=min){
   constraints.push({a,b,min,max,stiff})
 }
 function push(p,horizontal,vertical,swing){
   const v=direction.clone().multiplyScalar(horizontal).addScaledVector(across,swing)
   v.y=vertical
   p.old.addScaledVector(v,-STEP*weight)
 }
 const face=point(head,.137,5,V(0,.141,-.006))
 const middle=point(upper,.166,12,V(0,.253,0))
 const chest=point(upper,.171,10,V(0,.448,0))
 const sides=limbs.map(({thigh,calf,foot,shoulder,forearm,hand,s})=>{
   const hip=point(thigh,.137,8),knee=point(calf,.103,4.4),ankle=point(foot,.093,2)
   const boot=point(foot,.074,1,V(0,-.02,-.138))
   const arm=point(shoulder,.104,5),elbow=point(forearm,.086,2.3),wrist=point(hand,.065,1.2)
   link(arm,elbow);link(elbow,wrist);link(arm,wrist,.87,.218,.627)
   link(hip,knee);link(knee,ankle);link(ankle,boot)
   link(knee,boot,.58,.32,.479);link(hip,ankle,.89,.462,.818)
   link(hip,arm,.97);link(hip,middle);link(arm,middle);link(arm,chest)
   link(arm,face,.53);link(hip,chest,.81)
   link(arm,knee,.62,.373,.974)
   const affected=side===s
   const sweep=method===1?.85*side:.14
   push(hip,low?.89:.54,low?-1.13:.04,sweep*.52+s*.047)
   push(arm,(low?.17:1.71)+(zone==='arm'&&affected?1.61:0),.12+s*.31,sweep+s*.31)
   push(elbow,(affected?.67:-.24)+.39,.12+s*.41,s*.97+sweep)
   push(wrist,-.51*s,.48+s*.44,s*1.51+sweep)
   push(knee,zone==='leg'&&affected?1.94:-.31,-.37,s*.4)
   knee.old.addScaledVector(forward,-STEP*(.53+s*.18))
   push(ankle,-.4+.11*s,.031,s*.1)
   push(boot,-.39,.012,s*.13)
   return {hip,knee,ankle,boot,arm,elbow,wrist,shoulderPos:shoulder.position.clone()}
 })
 const [a,b]=sides
 link(a.hip,b.hip);link(a.arm,b.arm)
 link(a.hip,b.arm,.77);link(b.hip,a.arm,.77)
 link(chest,middle);link(chest,face,.97);link(middle,face,.52)
 link(a.knee,b.knee,.38,.196,.592);link(a.ankle,b.ankle,.23,.176,.931)
 // The head and wrists must not pass through the torso or through each other.
 for(const part of sides){
   for(const anchor of [middle,chest,face,a.hip,b.hip]){
     for(const p of [part.wrist,part.elbow]){
       if(anchor===chest&&p===part.elbow)continue
       pairs.push([anchor,p,(anchor.r+p.r)*.92])
     }
   }
 }
 pairs.push([a.elbow,b.elbow,.16],[a.wrist,b.wrist,.12])
 push(face,zone==='head'?3.15:low?-.54:1.23,.28,(method===1?1.35:.24)*side)
 push(chest,low?.19:1.94,.32,(method===1?.94:.38)*side)
 push(middle,low?.53:1.36,.01,.29*side)
 let total=0,clock=0,quiet=0,landed=false,asleep=false
 function correct(a,b,min,max,k){
   d.subVectors(b.pos,a.pos)
   const len=d.length()
   if(len<1e-7||len>=min&&len<=max)return
   const error=(len-(len<min?min:max))*k/(len*(a.inv+b.inv))
   a.pos.addScaledVector(d,error*a.inv);b.pos.addScaledVector(d,-error*b.inv)
 }
 // A knee folds in front of the leg. Measure flexion in the plane
 // perpendicular to the hip-to-ankle axis. Let the leg turn out at
 // the hip, without permitting the shins to fold through one another.
 const rightHip=V(),front=V(),pole=V(),line=V(),kneeBend=V()
 function knees(){
   rightHip.subVectors(b.hip.pos,a.hip.pos).normalize()
   d.copy(a.hip.pos).lerp(b.hip.pos,.5)
   axis.subVectors(chest.pos,d)
   front.crossVectors(axis,rightHip).normalize()
   for(let i=0;i<2;i++){
     const {hip,knee,ankle,boot}=sides[i]
     line.subVectors(ankle.pos,hip.pos).normalize()
     pole.copy(front).addScaledVector(rightHip,i?.24:-.26)
     pole.addScaledVector(line,-pole.dot(line))
     if(pole.lengthSq()<.03)continue
     pole.normalize()
     kneeBend.subVectors(knee.pos,hip.pos)
     kneeBend.addScaledVector(line,-kneeBend.dot(line))
     const shear=kneeBend.length()*.61-kneeBend.dot(pole)
     const relax=landed?clamp((1.28-total)*2.3,0,1):1
     if(shear>0){
       const fix=Math.min(.009,shear*.19)*relax
       knee.pos.addScaledVector(pole,fix)
       hip.pos.addScaledVector(pole,-.23*fix)
       ankle.pos.addScaledVector(pole,-1.28*fix)
     }
     d.subVectors(boot.pos,ankle.pos)
     const flex=d.dot(pole)
     if(flex<.037){
       const fix=Math.min(.004,(.037-flex)*.07)*relax
       boot.pos.addScaledVector(pole,fix)
       ankle.pos.addScaledVector(pole,-fix*.49)
     }
     // Let the legs extend again as the pelvis meets the floor.
     if(total>.23){
       const limit=.462+(i?.215:.299)*clamp((total-.23)*1.55,0,1)
       correct(hip,ankle,limit,1,.073*relax)
     }
   }
 }
 function integrate(){
   total+=STEP
   for(const p of particles){
     const friction=landed?clamp((total-.85)*1.45,0,1):0
     p.delta.subVectors(p.pos,p.old).multiplyScalar(p.touch?.839-.53*friction:.9973-.28*friction)
     p.delta.y-=9.81*STEP*STEP
     p.old.copy(p.pos);p.pos.add(p.delta);p.touch=false
   }
   for(let pass=0;pass<9;pass++){
     if(pass<7)knees()
     for(const {a,b,min,max,stiff} of constraints)correct(a,b,min,max,stiff)
     for(const [a,b,min] of pairs)correct(a,b,min,99,.88)
     for(const p of particles){
       const {pos,r}=p
       for(const box of walls){
         const {min,max}=box
         if(pos.x<min.x-r||pos.x>max.x+r||pos.z<min.z-r||pos.z>max.z+r||pos.y>max.y+r||pos.y<min.y-r)continue
         box.clampPoint(pos,d)
         d.subVectors(pos,d)
         const l=d.length()
         if(l>=r||l<.000001)continue
         pos.addScaledVector(d,r/l-1)
         p.touch=true
       }
       if(pos.y<r+.021){pos.y=r+.021;p.touch=true}
     }
   }
   if(!landed&&(chest.touch||middle.touch||a.hip.touch||b.hip.touch)){
     landed=true
     sfx('land')
   }
   // Apply resting friction to the solver's displacement as well as
   // velocity. A planted elbow must not push a prone body across the bay.
   if(landed&&total>1.14&&particles.filter(p=>p.touch).length>=6){
     const drag=.86*clamp((total-1.14)*1.85,0,1)
     for(const p of particles)if(p.pos.distanceToSquared(p.old)<.00004)p.pos.lerp(p.old,drag)
   }
   // Require repeated small movements while supported, so a momentary
   // turning point in the air cannot freeze the pose.
   if(landed&&total>1.08&&particles.some(p=>p.touch)&&particles.every(p=>p.old.distanceToSquared(p.pos)<.0000014))quiet++
   else quiet=0
   if(quiet>=14){
     asleep=true
     for(const p of particles)p.old.copy(p.pos)
   }
 }
 const center=V(),shoulders=V(),spine=V(),rotBody=new T.Quaternion(),rotChest=new T.Quaternion()
 const facing=root.quaternion.clone().invert()
 const headTurn=head.rotation.y
 function solve(dt){
   clock+=dt
   while(clock+1e-8>=STEP&&!asleep){clock-=STEP;integrate()}
   center.copy(a.hip.pos).lerp(b.hip.pos,.5)
   shoulders.copy(a.arm.pos).lerp(b.arm.pos,.5)
   spine.subVectors(shoulders,center).normalize()
   root.position.set(center.x,0,center.z)
   frame(rotBody,b.hip.pos,a.hip.pos,spine)
   frame(rotChest,b.arm.pos,a.arm.pos,spine)
   body.quaternion.copy(facing).multiply(rotBody)
   body.position.set(0,-.902,0).applyQuaternion(body.quaternion)
   body.position.y+=center.y
   upper.quaternion.copy(rotBody).invert().multiply(rotChest)
   for(let i=0;i<2;i++){
     const {thigh,calf,foot,shoulder,forearm,hand}=limbs[i],link=sides[i]
     shoulder.position.copy(link.shoulderPos)
     rotateJoint(body,thigh,link.knee.pos)
     rotateJoint(thigh,calf,link.ankle.pos)
     rotateJoint(calf,foot,link.boot.pos,toe)
     rotateJoint(upper,shoulder,link.elbow.pos)
     rotateJoint(shoulder,forearm,link.wrist.pos)
     hand.rotation.set(.03,.17*limbs[i].s,.16*limbs[i].s)
   }
   head.getWorldPosition(axis)
   axis.subVectors(face.pos,axis).normalize().applyQuaternion(qy.copy(rotChest).invert())
   const h=clamp(total*4,0,1)
   head.rotation.set(clamp(Math.atan2(axis.z,axis.y),-.58,.67),
      headTurn*(1-h)+side*.32*h,clamp(-Math.asin(clamp(axis.x,-1,1)),-.51,.51),'ZXY')
 }
 return {solve,particles,sides,face,chest,middle,get landed(){return landed},get age(){return total},get asleep(){return asleep}}
}
