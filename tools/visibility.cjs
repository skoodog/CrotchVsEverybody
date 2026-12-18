const assert=require('node:assert/strict')
module.exports=async function visibility(page){
 const result=await page.evaluate(()=>{
   // The noise is heard outside the service office. Move inside the tax
   // office while out of sight, then let Earl search the wrong place.
   approach()
   const noise=g.s.memory.clone()
   g.p.set(-14,0,-10.4);tick(54)
   const hidden=g.s.lost>2&&g.s.health===100&&g.s.memory.distanceTo(noise)<.01
   tick(220)
   const calm=g.s.everAlert&&!g.s.alert&&g.s.health===100
   g.p.set(-4.63,0,-3.68);tick(2);use()
   const called=g.s.call==='phone'
   // Let AI join combat and then break sight behind a structural pier.
   init(9.61,-1.34)
   g.e.set(9.61,0,-3.51);g.s.patrol=3;g.s.wait=10
   g.press('Space');tick(1);g.release('Space')
   g.p.set(6.3,0,1.45);tick(4)
   const lost=g.s.lost>0
   g.p.set(9.5,0,-1.51);tick(2)
   const acquired=g.s.alert&&g.s.lost===0&&g.s.health===100
   init()
   return {hidden,calm,called,lost,acquired}
 })
 console.log('Awareness',result)
 assert(Object.values(result).every(Boolean),'Sight and search transitions failed')
 const panes=await page.evaluate(()=>{
   const success=[]
   for(let index=0;index<g.world.panes.length;index++){
     const pane=g.world.panes[index]
     const x=(pane.min.x+pane.max.x)*.5
     init(x,1.16,0,.04)
     g.pointer(0,true);g.pointer(0,false);tick(7)
     const glass=pane.broken
     tick();use();tick(21)
     const inside=g.p.z<-.95&&g.p.y===0
     g.s.yaw=Math.PI;tick(2);use();tick(21)
     success.push(glass&&inside&&g.p.z>.95&&g.p.y===0)
   }
   init()
   return success
 })
 console.log('Office windows',panes)
 assert(panes.length===8&&panes.every(Boolean),'A window was inaccessible')
}
