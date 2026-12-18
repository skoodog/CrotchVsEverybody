import {T,V,clamp} from './graphics.js'

// Damage is ordered by pistol, wrench, close shotgun, distant shotgun.
// A first low hit should leave time to read the reaction.
export const responses={
 head: {damage:[105,110,150,105],stun:.46,message:'Head shot'},
 chest:{damage:[38,57,124,58],stun:.24,message:'Chest  /  Knocked back'},
 gut:  {damage:[33,52,96,51],stun:.84,message:'Stomach  /  Winded'},
 arm:  {damage:[22,37,67,32],stun:1.06,message:'Arm  /  Aim broken'},
 groin:{damage:[45,67,92,48],stun:2.68,message:'LOW BLOW   /   “My family jewels!”'},
 leg:  {damage:[26,41,72,35],stun:.56,message:'Leg  /  Limping'}
}

export function bindZones(body,upper,head,limbs){
 const targets=[],ray=new T.Ray(),a=V(),b=V(),near=V(),axis=V()
 function add(zone,joint,y0,y1,radius,side=0){
   targets.push({zone,joint,y0,y1,radius,side})
 }
 add('head',head,.067,.18,.111)
 add('chest',upper,.315,.465,.19)
 add('gut',upper,.115,.225,.15)
 add('groin',body,.819,.93,.112)
 for(const {s,thigh,calf,shoulder,forearm} of limbs){
   add('arm',shoulder,-.01,-.296,.094,s)
   add('arm',forearm,-.018,-.351,.078,s)
   add('leg',thigh,-.115,-.424,.101,s)
   add('leg',calf,-.013,-.404,.087,s)
 }
 // Use the same query for the reticle and the actual strike. Each capsule
 // moves with its own joint, including during a stagger and recovery.
 return function trace(origin,direction,wall,range,weapon){
   ray.set(origin,direction)
   let best=Infinity,result=null
   const slack=weapon===1?.069:weapon===2?.085+Math.min(.17,range*.011):.024+Math.min(.095,range*.003)
   for(const t of targets){
     t.joint.updateWorldMatrix(true,false)
     a.set(0,t.y0,0).applyMatrix4(t.joint.matrixWorld)
     b.set(0,t.y1,0).applyMatrix4(t.joint.matrixWorld)
     const gap=Math.sqrt(Math.max(0,ray.distanceSqToSegment(a,b,near,axis)))
     const along=near.distanceTo(origin)
     if(gap>t.radius+slack||along<.05||along-t.radius>wall)continue
     // Prefer center mass over an outstretched hand in the sights.
     const score=gap/t.radius+(t.zone==='arm'?.14:0)
     if(score>=best)continue
     best=score
     const point=near.clone().lerp(axis,clamp(1-t.radius/Math.max(gap,.0001),0,1))
     // Project the ray's offset onto the target's own shoulder axis.
     const m=t.joint.matrixWorld.elements
     const lateral=(near.x-axis.x)*m[0]+(near.y-axis.y)*m[1]+(near.z-axis.z)*m[2]
     result={zone:t.zone,side:t.side||(t.zone==='chest'&&lateral<-.008?-1:1),point}
   }
   return result
 }
}

// For an unzoomed swing, the over-the-shoulder camera can put the crosshair
// beside someone at arm's length. Use strike height inside the forward arc.
export function swingAssist(origin,dir,e){
 const t=((e.x-origin.x)*dir.x+(e.z-origin.z)*dir.z)/Math.max(.001,dir.x**2+dir.z**2)
 const h=clamp(origin.y+t*dir.y,.12,1.77)
 const zone=h<.755?'leg':h<.98?'groin':h<1.17?'gut':h<1.55?'chest':'head'
 return {zone,side:origin.x+dir.x*t>e.x?-1:1,point:e.clone().setY(h)}
}
export function takeHit(s,contact,weapon,range,force=1,pawn=false){
 const {zone,side}=contact,rule=responses[zone]
 const surprise=weapon===1&&!pawn&&!s.alert&&zone==='chest'
 s.enemyHP-=surprise?115:Math.round(force*rule.damage[weapon===2&&range>=9?3:weapon])
 s.impact={zone,side,weapon,age:0,duration:rule.stun+.26}
 s.stun=rule.stun;s.enemyKick=0
 if(zone==='leg'){s.limp=side;s.retreat=1.65}
 if(zone==='arm'){s.badArm=side;s.attack=Math.max(.98,s.attack)}
 return rule.message
}
