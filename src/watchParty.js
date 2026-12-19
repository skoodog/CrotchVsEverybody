import {PI,V,clamp,distance} from './graphics.js'
// Each stop specifies position, time spent there, facing and a Savvy Mode hint.
// NPCs and officers share a visibility graph around the actual collision shapes.
export const routes=[
 [[-6.33,2.19,12,2.86,'West table'],[-11.3,-6.35,24,PI,'Restroom'],[-8.3,2.42,8,-1.39,'Side TV']],
 [[4.67,3.07,6,2.91,'East table'],[11.54,-6.1,23,PI,'Fryer'],[5.35,-1.35,9,-2.85,'Bar']],
 [[-2.47,3.51,17,2.84,'Center aisle'],[12.82,6.37,22,1.44,'Smoke break'],[8.66,3.02,6,2.69,'Patio']],
 [[1.61,-1.43,9,-.2,'Bar'],[-12.83,3.68,18,-PI/2,'Side TV'],[-6.93,8.76,18,0,'Trophy wall']],
 [[5.73,-2.5,15,1.5,'Kitchen door'],[8.33,-5.44,18,3,'Kitchen'],[11.98,1.08,9,2.7,'Back step'],[4.53,6.37,12,2.93,'High tops']],
 [[-4,1.83,15,2.93],[-4.5,-2.05,12,3.14]],
 [[2.9,2.65,17,-3.1],[3.93,-1.61,16,3.12]],
 [[-7.6,5.36,18,-1.65],[-7.27,1.74,8,2.94]],
 [[-1.43,-2.31,21,2.81],[-1.61,1.48,12,2.93]],
 [[1.19,4.14,12,-2.83],[5.47,4.22,17,3.05]],
 [[-.55,-5.69,6,.28],[3.8,-5.62,5,-.53],[-5.43,-5.71,7,.25]]
]
export const at=([x,z])=>V(x,0,z)
export const forward=(a,p)=>((p.x-a.pos.x)*Math.sin(a.yaw)+(p.z-a.pos.z)*Math.cos(a.yaw))/Math.max(.01,distance(a.pos,p))
export function floorPlan(boxes){
 const solid=boxes.filter(b=>b.y<1.8)
 function clear(a,b,r=0,y=1.35,endY=y){
   const dx=b.x-a.x,dz=b.z-a.z
   for(const o of solid){
     if(o.h<Math.min(y,endY))continue
     const x=o.x-a.x,z=o.z-a.z,w=.5*o.w+r,d=.5*o.d+r
     if(Math.abs(dx)<.00001&&Math.abs(x)>w||Math.abs(dz)<.00001&&Math.abs(z)>d)continue
     const x1=dx?(x-w)/dx:-1,x2=dx?(x+w)/dx:2,z1=dz?(z-d)/dz:-1,z2=dz?(z+d)/dz:2
     const l=Math.max(.0001,Math.min(x1,x2),Math.min(z1,z2)),h=Math.min(.9999,Math.max(x1,x2),Math.max(z1,z2))
     if(l<=h&&o.h>=y+(endY-y)*(y>endY?h:l))return false
   }
   return true
 }
 const free=(x,z,r=.31)=>x>=(z<0?-19.5:-13.5)&&x<=13.5&&z>=-7.5&&z<=9.5&&!solid.some(o=>Math.abs(o.x-x)<o.w/2+r&&Math.abs(o.z-z)<o.d/2+r)
 const walk=(a,b)=>clear(a,b,.296,.24)
 const nodes=[]
 for(const b of solid)for(const i of [-1,1])for(const j of [-1,1]){
   const x=b.x+i*(b.w/2+.362),z=b.z+j*(b.d/2+.362)
   if(free(x,z))nodes.push(V(x,0,z))
 }
 const edges=nodes.map(n=>nodes.flatMap((m,i)=>n!==m&&walk(n,m)?[[i,distance(n,m)]]:[]))
 function route(start,end){
   if(walk(start,end))return [end.clone()]
   const costs=nodes.map(n=>walk(start,n)?distance(start,n):Infinity)
   const queue=new Set(nodes.keys()),prev=nodes.map(()=>-1)
   let best=Infinity,last=-1
   while(queue.size){
     let min=best,k=-1
     for(const i of queue)if(costs[i]<min){min=costs[i];k=i}
     if(k===-1)break
     queue.delete(k)
     if(min+distance(nodes[k],end)<best&&walk(nodes[k],end)){
       last=k;best=min+distance(nodes[k],end)
     }
     for(const [i,d] of edges[k])if(min+d<costs[i]){costs[i]=min+d;prev[i]=k}
   }
   if(last<0)return []
   const path=[end.clone()]
   for(let i=last;i!==-1;i=prev[i])path.unshift(nodes[i])
   return path
 }
 function follow(a,speed,dt){
   a.moving=false
   if(!a.path.length)return false
   const to=a.path[0],gap=distance(a.pos,to),step=Math.min(speed*dt,gap)
   if(gap>.002){
     a.angle=Math.atan2(to.x-a.pos.x,to.z-a.pos.z)
     a.pos.lerp(to,step/gap)
     a.step+=step*4.62;a.moving=true
   }
   if(gap<=step+.0001)a.path.shift()
   return a.moving
 }
 function patrol(a,dt,cheer,heat){
   const stops=routes[a.i]
   a.moving=false
   if(heat&&!a.target){
     a.fear=!a.call
     return
   }
   if(cheer&&!a.target&&!a.staff){
     a.angle=Math.atan2(-a.pos.x,-6.74-a.pos.z)
     return
   }
   if(!a.path.length&&a.wait<=0){
     a.stop=(a.stop+1)%stops.length
     a.path=route(a.pos,at(stops[a.stop]))
     a.wait=stops[a.stop][2]
   }
   if(!follow(a,heat?2.19:a.staff?1.19:1.04+.07*(a.i%4),dt)){
     a.wait-=dt;a.angle=stops[a.stop][3]
   }
 }
 return {clear,free,route,follow,patrol}
}
