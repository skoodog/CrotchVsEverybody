import {V,clamp} from './graphics.js'

// Each solid has four local frames. Normal points back at the player,
// tangent is the direction of screen right while facing the surface.
const normals=[V(0,0,1),V(1,0,0),V(0,0,-1),V(-1,0,0)]
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
const ease=x=>x*x*(3-2*x)
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
function faces(obstacles){
 const list=[]
 for(const box of obstacles){
   if(!['wall','vehicle','toolbox','bin'].includes(box.kind)||box.max.y<.93||box.min.y>.1)continue
   const low=box.max.y<1.4
   const mid=box.getCenter(V()),size=box.getSize(V())
   for(const n of normals){
     const t=V(n.z,0,-n.x),u=mid.dot(t),half=Math.abs(size.dot(t))*.5
     if(half<.37)continue
     const plane=mid.dot(n)+Math.abs(size.dot(n))*.5
     const gap=box.kind==='vehicle'?.665:low?.615:.555
     list.push({box,n,t,lo:u-half,hi:u+half,plane,gap,low,angle:Math.atan2(-n.x,n.z),
       depth:low?clamp(2.06+(1.224-box.max.y)*1.65,1.94,2.29):.39})
   }
 }
 return list
}
function point(c,u,gap=c.gap){return c.t.clone().multiplyScalar(u).addScaledVector(c.n,c.plane+gap)}
// Check the whole move, including the diagonal into a corner, so a narrow
// partition or a second parked car can't be crossed by snapping into cover.
function free(a,b,canGo){
 const n=Math.max(1,Math.ceil(a.distanceTo(b)/.114))
 for(let i=1;i<=n;i++)if(!canGo(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false
 return true
}
export function findCover(world,p,yaw,canGo){
 world.coverFaces??=faces(world.obstacles)
 let best=Infinity,choice=null
 for(const c of world.coverFaces){
   const away=p.dot(c.n)-c.plane,u=p.dot(c.t)
   if(away<.29||away>1.34||u<c.lo-.18||u>c.hi+.18)continue
   const facing=Math.cos(yaw-c.angle)
   if(facing<.34)continue
   const center=clamp(u,c.lo+.215,c.hi-.215)
   const rank=away+.45*(1-facing)+Math.abs(u-center)
   if(rank>=best||!free(p,point(c,center),canGo))continue
   best=rank;choice={...c,u:center}
 }
 return choice
}
export function takeCover(s,c){
 s.cover={...c,amount:0,peek:0,edge:0,ready:false,expose:false,pending:false,pop:0,shoulder:s.shoulderTarget,duck:s.duck}
 s.velocity.set(0,0,0);s.aim=s.rush=0;s.duck=true
}
export function leaveCover(s){
 if(!s.cover)return
 s.shoulderTarget=s.cover.shoulder;s.duck=s.cover.duck;s.cover=null
}
// Test the shoulder-height firing lane. A truck cab, toolbox, or another
// wall behind this face can make the apparent opening unusable.
function lane(c,u,ray){
 const start=point(c,u).setY(1.426)
 return !ray(start,c.n.clone().negate(),c.low?2.96:1.25,.055).block
}
export function driveCover(s,p,dt,sx,fire,canGo,ray){
 const c=s.cover,old=p.clone()
 c.amount=Math.min(1,c.amount+dt*4.1)
 const next=clamp(c.u+clamp(sx,-1,1)*dt*(s.aiming?1.28:1.95),c.lo+.215,c.hi-.215)
 if(free(point(c,c.u),point(c,next),canGo))c.u=next
 c.edge=0
 let exit=c.u
 c.expose=c.low&&lane(c,c.u,ray)
 if(!c.expose){
   const side=c.u<(c.lo+c.hi)*.5?-1:1
   const end=side<0?c.lo:c.hi,out=end+side*.48
   if(Math.abs(end-c.u)<.73&&free(point(c,c.u),point(c,out),canGo)&&lane(c,out,ray)){
     c.edge=side;exit=out;c.expose=true
   }
 }
 if(!c.expose||s.reload){c.pending=false;c.pop=0}
 const raise=c.expose&&!s.reload&&(s.aiming||fire||c.pending||c.pop>0)
 c.pop=Math.max(0,c.pop-dt)
 c.peek=clamp(c.peek+dt*(raise?4.18:-5.7),0,1)
 const reveal=ease(c.peek),u=c.u+(exit-c.u)*reveal
 const dest=point(c,u,c.gap+(1-reveal)*.035)
 const diff=dest.clone().sub(p)
 const len=diff.length()
 if(len>.00001){
   const to=p.clone().addScaledVector(diff,Math.min(1,(Math.abs(sx)>.01?24:17)*dt,4.9*dt/len))
   if(free(p,to,canGo))p.copy(to)
 }
 c.ready=!!(raise&&c.peek>=.95&&len<.165&&lane(c,p.dot(c.t),ray))
 s.duck=reveal<.66
 s.shoulderTarget=c.edge||c.shoulder
 const limit=1.28
 s.yaw=c.angle+clamp(delta(s.yaw-c.angle),-limit,limit)
 s.crouch=damp(s.crouch,c.depth*(1-reveal),raise?38:24,dt)
 s.brace=ease(c.amount)*(1-reveal)
 const dx=p.x-old.x,dz=p.z-old.z,walk=Math.hypot(dx,dz)
 if(walk>.0001){
   s.phase+=walk*5.34
   s.lateral=damp(s.lateral,(dx*Math.cos(s.yaw)+dz*Math.sin(s.yaw))/walk,20,dt)
   s.forward=damp(s.forward,(dx*Math.sin(s.yaw)-dz*Math.cos(s.yaw))/walk,20,dt)
 }
 s.strideSpeed=damp(s.strideSpeed,Math.min(.68,walk/Math.max(.001,dt*4.7)),22,dt)
 s.bank=damp(s.bank,c.edge*Math.sin(c.peek*Math.PI)*.63,22,dt)
 s.lean=damp(s.lean,0,14,dt);s.load=damp(s.load,0,16,dt)
}
