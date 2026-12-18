const assert=require('node:assert/strict')
module.exports=async function handling(page,snap){
 const data=await page.evaluate(()=>{
   const step=n=>{while(n-->0)g.step(1/60)}
   const shot=()=>{g.pointer(0,true);g.pointer(0,false)}
   const gun=g.player.guns[0].userData
   const trigger=()=>g.player.limbs[1].fingers.tips[0].clone()
   init(-1.5,8,2.55,.021);g.pointer(2,true);step(22)
   const ready=trigger()
   g.s.ammo[0]=1;shot();step(3)
   const smoke=g.debrisFX.smoke.active
   const travel=ready.distanceTo(trigger())
   const endStop=gun.action.position.z
   step(13)
   const locked=gun.action.position.z
   g.press('KeyR');step(15)
   const drop=g.player.discarded.visible&&!gun.inserted.visible
   step(27)
   const insert=g.player.spare.visible
   step(29)
   const filled=g.s.ammo[0]===12&&gun.action.position.z===0&&gun.inserted.visible&&!g.player.spare.visible
   g.s.loot=true;g.press('Digit3');step(17)
   g.s.ammo[2]=1
   const support=()=>{
     const hand=g.player.limbs[0].hand
     const pt=g.player.grip.worldToLocal(hand.getWorldPosition(g.p.clone()))
     const goal=g.p.clone().set(-.014,.071,-.307+g.player.guns[2].userData.action.position.z)
     return pt.distanceTo(goal)
   }
   const restGap=support()
   const shells=g.debrisFX.shells.length
   shot();step(7)
   const delay=g.debrisFX.shells.length===shells
   g.press('KeyR');step(15)
   const pump=g.player.guns[2].userData.action.position.z
   const pumpGap=support()
   const ejected=g.debrisFX.shells.length===shells+1&&g.debrisFX.shells.at(-1).shotgun
   step(29)
   const shellGrip=g.player.hull.visible&&g.s.ammo[2]===0
   step(12)
   const loaded=g.s.ammo[2]===1&&g.s.reload>0
   shot();step(1)
   const interrupted=g.s.reload===0&&g.s.ammo[2]===0&&g.s.shot>.6
   step(44);g.press('KeyR');step(108)
   const full=g.s.ammo[2]===4&&g.s.reload===0
   init(9.61,.16)
   g.e.set(9.61,0,-3.87)
   g.s.alert=true;g.s.attack=3;g.s.enemyHP=1
   g.pointer(2,true);step(25)
   const armed=g.earl.guns[0].visible
   shot();step(2)
   const falling=g.debrisFX.sidearm.visible&&g.debrisFX.sidearm.position.y>.65&&!g.earl.guns[0].visible
   step(109)
   const grounded=g.debrisFX.sidearm.position.y<.065
   init()
   return {armed,falling,grounded,noSidearm:!g.debrisFX.sidearm.visible,restGap,pumpGap,smoke,cleared:!g.debrisFX.smoke.active,endStop,travel,locked,pump,drop,insert,filled,delay,ejected,shellGrip,loaded,interrupted,full}
 })
 console.log('Weapon motion',data)
 assert(data.restGap<.012&&data.pumpGap<.012,'Support hand lost contact with fore-end')
 assert(data.endStop>.03&&data.locked>.03&&data.pump>.08&&data.travel>.005,'Slide, trigger or pump did not move')
 for(const [name,value] of Object.entries(data))if(typeof value==='boolean')assert(value,name+' out of sequence')
}
