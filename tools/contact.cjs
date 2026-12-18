const assert=require('node:assert/strict')
module.exports=async function checkContact(page,snap){
 for(const [name,method] of [['fall',0],['scatter',2],['wrenchFall',1]]){
   await page.evaluate(id=>{
     init(9.61,id===1?-2.28:.16)
     // Aim and fire with the player in front of the bay.
     g.e.set(9.61,0,-3.87);g.s.patrol=3;g.s.wait=20
     g.s.loot=true;g.press('Digit'+(id+1));tick(6)
     g.pointer(2,true);tick(9)
     g.pointer(0,true);g.pointer(0,false)
     if(id===0){
       for(let i=0;i<2;i++){tick(6);g.pointer(0,true);g.pointer(0,false)}
     }
     for(let i=0;!g.s.fall&&i<36;i++)g.step(1/60)
     if(!g.s.fall)throw Error('No fall for method '+id)
     document.getElementById('hud').classList.add('clean')
   },method)
   let before=0
   for(const count of [22,46,170]){
     const measure=await page.evaluate(n=>{
       for(let i=0;i<n;i++)g.step(1/60)
       const {fall:f}=g.s
       const hip=g.p.clone().copy(f.sides[0].hip.pos).lerp(f.sides[1].hip.pos,.5)
       const spread=Math.max(...f.particles.map(p=>p.pos.distanceTo(hip)))
       const error=Math.max(...g.earl.limbs.flatMap((l,i)=>['foot','calf','hand','forearm'].map((joint,k)=>{
          const rendered=l[joint].getWorldPosition(g.p.clone())
          return rendered.distanceTo(f.sides[i][['ankle','knee','wrist','elbow'][k]].pos)
       })))
       const floor=Math.min(...f.particles.map(p=>p.pos.y-p.r))
       const floating=f.particles.filter(p=>p.touch).length
       const knee=f.sides[0].knee.pos.y
       const left=f.sides[0].ankle.pos.y,right=f.sides[1].ankle.pos.y
       const speed=Math.max(...f.particles.map(p=>p.pos.distanceTo(p.old)*120))
       g.cam.position.set(12.22,1.07,hip.z+.97)
       g.cam.lookAt(hip.x,Math.max(.68,hip.y),hip.z)
       g.cam.fov=42;g.cam.updateProjectionMatrix();g.cam.updateMatrixWorld()
       g.render()
       return {age:f.age,hip:hip.toArray(),head:f.face.pos.toArray(),landed:f.landed,spread,error,knee,floor,floating,left,right,speed,asleep:f.asleep}
     },count-before)
     before=count
     console.log(name,count,JSON.stringify(measure))
     await snap(name+count)
     assert(measure.floor>=.019&&measure.spread<1.3,'Ground or joint separation')
     assert(measure.error<.046,'Rendered joint drift')
     if(count>120)assert(measure.asleep&&measure.landed&&measure.hip[1]<.36&&measure.speed<.31,'Did not settle')
   }
 }
 const reset=await page.evaluate(()=>{
   init()
   return g.earl.limbs.every(({calf})=>Math.abs(calf.rotation.y)+Math.abs(calf.rotation.z)<1e-6)
 })
 assert(reset,'Lateral rotation from a fall survived reset')
 const consistency=await page.evaluate(()=>{
   function drop(hz,obstacle){
     init()
     g.e.set(9.62,0,-3.87)
     g.earl.root.rotation.y=Math.PI
     g.earl.pose({time:1,phase:1.8,speed:.37})
     const wall=g.world.obstacles[0].clone()
     wall.min.set(8,-.02,-4.65);wall.max.set(11,3,-4.3)
     const fall=g.collapse(g.earl,{obstacles:obstacle?[wall]:[]},{
       impulse:g.e.clone().set(-.13,0,-1),method:2,impact:{zone:'chest',side:1}
     })
     let penetration=-10
     for(let j=0;j<2*hz;j++){
       fall.solve(1/hz)
       for(const p of fall.particles)penetration=Math.max(penetration,wall.max.z-p.pos.z+p.r)
     }
     return {xyz:fall.particles.flatMap(p=>p.pos.toArray()),penetration}
   }
   const a=drop(30,true),b=drop(90,true),free=drop(60,false)
   init()
   return {gap:Math.max(...a.xyz.map((v,i)=>Math.abs(v-b.xyz[i]))),wall:a.penetration,free:free.penetration}
 })
 console.log('Obstacle and frame-rate checks',consistency)
 assert(consistency.gap<.001&&consistency.wall<.003&&consistency.free>.15,'Fall collision or timestep drift')
}
