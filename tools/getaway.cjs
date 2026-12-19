const assert=require('node:assert/strict')
module.exports=async function driveRoutes(page,snap){
 await page.evaluate(()=>{
   g.reset(false,false,true)
   tick(21);g.render()
   if(g.world.rig.door.rotation.y>-.91||!g.player.root.visible)throw Error('Door failed to open')
 })
 await snap('boarding')
 const results=await page.evaluate(()=>{
   const key=k=>{g.press(k);g.release(k)}
   return [1,-1].map(dir=>{
     g.reset(false,false,true);window.result=null;tick(46)
     key(dir===1?'KeyA':'KeyD');g.press('KeyW')
     const r=g.s.ride
     let passes=0
     for(let i=0;i<400&&g.s.running;i++){
       const marker=document.getElementById('driveCue')
       if(!marker.hidden&&marker.textContent.includes('Pass left'))g.press('KeyA')
       if(r.lane< -1)g.release('KeyA')
       if(!marker.hidden&&marker.textContent.includes('Keep right'))g.press('KeyD')
       if(r.lane>1)g.release('KeyD')
       tick()
       if(Math.abs(r.lane)>3.83||!Number.isFinite(r.speed))throw Error('Out of bounds')
       passes=Math.max(passes,(r.traffic||[]).filter(c=>c.speed>0&&c.x<r.progress).length)
     }
     return {...result.trip,passes}
   })
 })
 assert.deepEqual(results.map(r=>[r.road,r.contacts,r.passes]),[['Music Pike',0,2],['River Road',0,2]])
 assert(results.every(r=>r.practice&&!r.skip&&r.time>8))
 const ready=await page.evaluate(()=>{
   init()
   const {rig,edges,gate}=g.world
   return !rig.active&&edges.visible&&gate.position.y===0&&rig.chassis.position.x===.67&&rig.door.rotation.y===0&&g.player.root.visible&&g.player.grip.visible
 })
 assert(ready)
 console.log('Two clean drives and reset',JSON.stringify(results))
}
