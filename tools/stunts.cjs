const assert=require('node:assert/strict')
module.exports=async function stunts(page,snap){
 const run=await page.evaluate(()=>{
   const approach=window.approach=()=>{
     init(-7.832,3.15,0,.029)
     g.pointer(0,true);g.pointer(0,false);tick(2)
   }
   approach()
   const broken=g.world.panes.filter(p=>p.broken)
   const stats={broken:broken.length,shards:g.debrisFX.shards.length,casings:g.debrisFX.shells.length}
   const hud=document.querySelector('#hud')
   hud.classList.add('clean');g.render()
   return stats
 })
 console.log('Window hit',run)
 await snap('shatter')
 assert(run.broken===1&&run.shards===180&&run.casings===1,'Storefront hit failed')
 const vault=await page.evaluate(()=>{
   walk(-7.73,1.06)
   g.s.yaw=0;tick(3)
   const before=g.s.active
   use()
   let gap=9,head=0
   for(let i=0;i<23;i++){
     g.step(1/60)
     for(const leg of g.player.limbs){
       const p=leg.foot.getWorldPosition(g.p.clone())
       if(Math.abs(p.z)<.28)gap=Math.min(gap,p.y-.09-.7)
     }
     const top=g.player.head.getWorldPosition(g.p.clone())
     if(Math.abs(top.z)<.18)head=Math.max(head,top.y+.27)
   }
   const occupied=!!g.s.vault
   g.render()
   return {gap,head,before,occupied,at:g.p.toArray()}
 })
 await snap('vault')
 console.log('Vault movement',vault)
 const landing=await page.evaluate(()=>{
   tick(13)
   const inside=g.p.z<-.85&&g.p.y===0&&!g.s.vault
   g.s.yaw=Math.PI;tick(4);use();tick(21)
   const outside=g.p.z>.85&&g.p.y===0&&!g.s.vault
   init(-7.832,1.35,0,.04)
   const clean=!g.world.panes.some(p=>p.broken||!p.panel.visible)&&!g.debrisFX.shards.length&&!g.debrisFX.shells.length
   g.press('Digit2');tick(6);g.pointer(0,true);g.pointer(0,false);tick(3)
   const delayed=!g.world.panes.some(p=>p.broken)
   tick(2)
   const wrench=g.world.panes.some(p=>p.broken)&&g.dialogue.line!=='savvy'
   init(-4,13);g.press('KeyW');g.press('ShiftLeft');tick(8)
   const spray=g.debrisFX.drops.length
   const sprint=g.s.rush,pace=g.s.velocity.length(),morph=g.player.garment.morphTargetInfluences.slice()
   g.release('KeyW');tick(6)
   const stopped=g.s.velocity.length()
   init(9.62,.5)
   g.pointer(2,true);tick(10)
   g.press('KeyX');tick(10)
   const tracked=document.querySelector('#cross').dataset.zone
   const swapped=g.s.shoulder<-.98
   init(7.22,.92,Math.PI);tick(4)
   const tight=g.s.boom
   g.s.yaw=0;g.step(1/60)
   const first=g.s.boom;tick(15)
   const open=g.s.boom
   init()
   return {inside,outside,clean,delayed,wrench,spray,sprint,pace,morph,stopped,swapped,tracked,tight,first,open}
 })
 console.log('Traversal',landing)
 assert(vault.before==='vault'&&vault.occupied&&landing.inside&&landing.outside,'Window traversal failed')
 assert(vault.gap>-.04&&vault.head<2.32,'Frame contact')
 assert(landing.clean&&landing.delayed&&landing.wrench,'Window reset or swing failed')
 assert(landing.sprint>.68&&landing.pace>6&&landing.stopped<.05&&landing.morph.some(v=>Math.abs(v)>.05),'Acceleration, braking or coat failed')
 assert(landing.spray>0&&landing.swapped&&landing.tracked==='chest','Weather or shoulder switch failed')
 assert(landing.tight<2&&landing.first>landing.tight&&landing.open>3.4&&landing.first<landing.open-.1,'Boom return failed')
}
