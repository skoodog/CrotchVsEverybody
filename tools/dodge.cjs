const assert=require('node:assert/strict')
module.exports=async function verifyDodge(page,snap){
 const checks=await page.evaluate(()=>{
   window.setDodge=(yaw=0)=>{
     goNight();tick(51)
     g.s.yaw=yaw;g.e.set(1,0,5.4);g.p.set(1,0,10)
     g.s.night.cooldown=0
     awaitStage('windup',16)
   }
   window.phaseDodge=()=>document.getElementById('nightHint').dataset.phase
   const tests=[]
   for(const [at,key,yaw] of [[8,'KeyD',0],[16,'KeyA',0],[19,'KeyD',0],[23,'KeyA',Math.PI],[22,'KeyD',Math.PI/2],[26,'KeyA',0],[20,'',0]]){
     setDodge(yaw)
     const from=g.p.clone()
     tick(at);const phase=phaseDodge()
     if(key)tapNight(key)
     tick()
     const state=phaseDodge()
     if(at===8){tick(10);tapNight('KeyA')}
     awaitStage('land',55)
     tests.push({at,phase,state,hp:g.s.health,x:g.p.x-from.x,miss:g.s.night.misses})
   }
   return tests
 })
 console.log('Dodge timing',JSON.stringify(checks))
 assert.deepEqual(checks.map(x=>x.hp),[66,100,100,100,100,66,66])
 assert.deepEqual(checks.map(x=>x.state),['early','clear','clear','clear','clear','late','now'])
 assert(checks[1].x<-1.45&&checks[2].x>1.45&&checks[3].x>1.45)
 await page.evaluate(()=>{toRoof();awaitStage('windup');tick(5);g.render()})
 await snap('nm-ring')
 await page.evaluate(()=>{tick(14);g.render()})
 await snap('nm-now')
 const success=await page.evaluate(()=>{
   const before=phaseDodge()
   tapNight('KeyD');tick(8)
   const after=phaseDodge()
   awaitStage('drop',42);tick(36)
   const won=result?.win
   init()
   return [before,after,won,document.getElementById('nightHint').hidden]
 })
 assert.deepEqual(success,['now','clear',true,true])
}
