const assert=require('node:assert/strict')
module.exports=async function checkCover(page,snap){
 const state=async(fn,name)=>{
   await page.evaluate(fn)
   const r=await page.evaluate(()=>{
     const {p,s,player}=g,c=s.cover
     const joint=o=>o.getWorldPosition(p.clone()).toArray().map(k=>+k.toFixed(3))
     const data={pos:joint(player.root),head:joint(player.head),hand:joint(player.limbs[0].hand),
       kind:c?.box.kind,edge:c?.edge,peek:c?.peek,expose:c?.expose,ready:c?.ready,health:s.health,
       ammo:s.ammo[0],hp:s.enemyHP,lost:s.lost,attack:s.attack,alert:s.alert}
     g.render()
     return data
   })
   console.log('Cover '+name,JSON.stringify(r))
   if(name)await snap(name)
   return r
 }
 await state(()=>{
   window.key=k=>{g.press(k);g.release(k)}
   init(9.14,10.64,.41,.082)
   key('KeyH');tick(7)
 },'service')
 const low=await state(()=>{
   init(10.23,8.17,0,.092)
   key('KeyF');tick(11)
   if(g.s.cover?.box!==g.world.recovery.chassis)throw Error('Cannot attach to pickup')
 },'brace-hud')
 assert(low.expose&&!low.ready)
 const fit=await page.evaluate(()=>{
   const {garment,root,limbs}=g.player
   const {position}=garment.geometry.attributes
   const pos=g.p.clone()
   root.updateMatrixWorld(true)
   const feet=[1,1]
   for(let i=0;i<position.count;i++){
     if(position.getY(i)>.136)continue
     const leg=position.getX(i)<0?0:1
     feet[leg]=Math.min(feet[leg],garment.getVertexPosition(i,pos).y)
   }
   const knee=limbs[0].calf.getWorldPosition(pos).y
   const gap=limbs[0].hand.getWorldPosition(pos).z-g.world.recovery.chassis.max.z
   return {feet,knee,gap}
 })
 console.log('Under cover',fit)
 assert(fit.feet.every(y=>y>-.014&&y<.059)&&fit.knee>.057&&fit.knee<.157&&fit.gap>0&&fit.gap<.09,'Braced pose clearance')
 await state(()=>{key('KeyH')},'brace')
 const peek=await state(()=>{g.pointer(2,true);tick(10)},'lean')
 assert(peek.ready)
 const hit=await state(()=>{g.pointer(0,true);g.pointer(0,false);g.pointer(2,false);tick(16)})
 assert(hit.hp<100&&hit.ammo===11&&hit.peek===0)
 const hidden=await state(()=>{key('KeyR');tick(26)})
 assert(hidden.ammo===12&&hidden.health===100)
 const side=await state(()=>{
   init(7.707,.852,.19,.123)
   key('KeyF');key('KeyH');tick(12)
 },'pier')
 assert(side.kind==='wall'&&side.edge===1&&!side.ready)
 const out=await state(()=>{g.pointer(2,true);tick(11)},'corner')
 assert(out.ready&&out.pos[0]>8.35)
 const tucked=await state(()=>{g.pointer(2,false);tick(10)})
 assert(Math.abs(tucked.pos[0]-side.pos[0])<.04)
 const cab=await state(()=>{
   init(12.12,8.21)
   key('KeyF');tick(10);key('Space');tick(7)
 },'cab')
 assert(!cab.expose&&cab.ammo===12)
 const slide=await state(()=>{
   g.press('KeyA');tick(18);g.release('KeyA');tick(5)
   key('Space');tick(9)
 })
 assert(slide.pos[0]<10.65&&slide.ammo===11)
 await page.evaluate(()=>{
   g.press('KeyS');tick(3);g.release('KeyS')
   if(g.s.cover)throw Error('Retreat still attached')
   init();key('KeyF')
   if(g.s.cover)throw Error('Cover in open lot')
 })
 const deflect=await page.evaluate(()=>{
   init(10.23,8.17)
   key('KeyF');tick(9);g.pointer(2,true);tick(11)
   g.s.alert=true;g.s.attack=.39;tick(3)
   g.pointer(2,false);tick(9)
   return {hp:g.s.health,hidden:g.s.lost,marks:g.marks.count,kick:g.s.attack}
 })
 console.log('Blocked return shot',deflect)
 assert(deflect.hp===100&&deflect.hidden>0&&deflect.kick>1&&deflect.marks===1)
 const holes=await page.evaluate(()=>{
   init(11.62,10.31,0,.233)
   if(g.marks.count)throw Error('Impact marks survived mission reset')
   key('KeyH')
   g.pointer(2,true);tick(11)
   for(let i=0;i<3;i++){
     key('Space');tick(6);g.look(i===0?43:-71,19);tick(1)
   }
   g.render()
   return g.marks.count
 })
 await snap('scars')
 assert.equal(holes,3)
 const equipment=await page.evaluate(()=>{
   init(7.6,-.972,0,.11);key('KeyF');tick(8)
   const box=g.s.cover?.box.kind
   g.s.loot=true;key('Digit3');tick(8)
   const shoulder=g.player.limbs[0].hand.getWorldPosition(g.p.clone())
   const barrel=g.player.grip.localToWorld(g.p.clone().set(-.036,.047,-.324))
   const grip=barrel.distanceTo(shoulder)
   key('Digit2');tick(7);key('Space')
   const clear=!g.s.cover
   init()
   return {box,grip,clear}
 })
 console.log('Chest, shotgun grip, release',equipment)
 assert(equipment.box==='toolbox'&&equipment.grip<.105&&equipment.clear)
}
