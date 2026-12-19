const assert=require('node:assert/strict')
module.exports=async function nightmare(page,snap){
 const shot=async name=>{await page.evaluate(()=>g.render());await snap('nm-'+name)}
 const opening=await page.evaluate(()=>{
   window.goNight=()=>{g.reset(true);window.result=null}
   window.tapNight=code=>{g.press(code);g.release(code)}
   window.aimNight=()=>{g.pointer(2,true);tick(8)}
   window.awaitStage=(name,cap=300)=>{
     while(g.s.night.stage!==name&&cap-->0)tick()
     if(cap<0)throw Error('Expected '+name+' found '+g.s.night.stage+' at '+g.e.toArray())
   }
   goNight()
   const face=g.earl.head.getObjectByName('Face')
   const infection=()=>face.morphTargetInfluences[face.morphTargetDictionary.Infection]
   if(infection()!==0)throw Error('Earl must start uninfected')
   tick(25)
   if(Math.abs(infection()-.5)>.05)throw Error('Missing halfway facial transformation')
   tick(20)
   return g.s.night.opening&&infection()>.95
 })
 assert(opening)
 await shot('face')
 const combat=await page.evaluate(()=>{
   tick(4)
   const active=g.s.night.opening
   tick()
   const risen=!g.s.night.opening&&g.s.night.stage==='hunt'&&g.s.enemyHP===100
   tick(30);aimNight();g.look(0,39);tick()
   tapNight('Space');tick()
   const body=[g.s.strike,g.s.night.downed,g.s.enemyHP]
   goNight();tick(72);aimNight()
   tapNight('Space')
   const hit=[g.s.night.downed,g.s.night.remaining]
   tick(249)
   const prone=g.s.night.stage
   tick(1)
   const rise=g.s.night.stage
   tick(49)
   const almost=g.s.night.stage
   tick()
   const back=[g.s.night.stage,g.s.enemyHP]
   goNight();tick(51);tapNight('Digit4')
   const locked=g.s.weapon===0
   awaitStage('windup')
   g.s.yaw=0;tick(19);tapNight('KeyA')
   awaitStage('land',50)
   return {active,risen,body,hit,prone,rise,almost,back,locked,miss:g.s.night.misses,hp:g.s.health,survives:!window.result}
 })
 console.log('Nightmare combat',JSON.stringify(combat))
 assert(combat.active&&combat.risen&&combat.locked&&combat.survives&&combat.hp===100&&combat.miss===1)
 assert.deepEqual(combat.body,['gut',0,100])
 assert.deepEqual(combat.hit,[1,15])
 assert.deepEqual([combat.prone,combat.rise,combat.almost],['down','rise','rise'])
 assert.deepEqual(combat.back,['hunt',100])
 const route=await page.evaluate(()=>{
   window.toRoof=()=>{
     goNight();tick(51);g.press('ShiftLeft')
     for(const [x,z] of [[-1.9,13.5],[-18.15,14.3],[-19.35,15.73],[-21.19,15.54],[-21.17,-10.7]])walk(x,z)
     g.release('ShiftLeft');g.s.yaw=Math.PI;tick(4)
   }
   goNight();tick(51)
   g.press('ShiftLeft');walk(2.7,16.4);g.release('ShiftLeft')
   const start=g.e.clone(),sniff=g.s.night.stage==='sniff'
   tick(15)
   const stationary=g.e.distanceTo(start)<.001
   awaitStage('hunt',65)
   toRoof()
   awaitStage('windup')
   const onRoof=g.p.y===4.56&&g.e.y===g.p.y
   const lock=g.s.night.lock.clone()
   tick(19);tapNight('KeyA')
   awaitStage('pounce',20);tick(6)
   return {sniff,stationary,onRoof,committed:lock.equals(g.s.night.lock),leap:g.e.y>5.1}
 })
 assert(Object.values(route).every(Boolean),JSON.stringify(route))
 await shot('jump')
 await page.evaluate(()=>{awaitStage('drop',20);tick(8)})
 await shot('over')
 const win=await page.evaluate(()=>{tick(26);return window.result})
 assert(win?.win&&win.night&&win.damage===0)
 const fall=await page.evaluate(()=>{
   toRoof()
   let i=460
   while(!g.s.defeat&&i-->0)tick()
   if(!g.s.defeat?.infected)throw Error('Missed undead death')
   tick(47)
   const face=g.earl.head.getObjectByName('Face')
   if(face.morphTargetInfluences[face.morphTargetDictionary.Infection]!==1)throw Error('Wrong close-up rig')
   return {y:g.cam.position.y,cap:document.querySelector('#earlLine').hidden,hidden:!g.player.root.visible}
 })
 assert(fall.y>4.6&&fall.y<4.77&&fall.cap&&fall.hidden)
 await shot('choose')
 await page.evaluate(()=>tick(24))
 await shot('sniff')
 await page.evaluate(()=>tick(33))
 await shot('rush')
 await page.evaluate(()=>tick(2))
 await shot('bite')
 assert(await page.evaluate(()=>{
   const face=g.earl.head.getObjectByName('Face')
   return face.morphTargetInfluences[face.morphTargetDictionary.Jaw]>.6
 }),'Bite did not open the jaw')
 const ending=await page.evaluate(()=>{
   const opacity=()=>+document.querySelector('#blackout').style.opacity
   const pre=opacity();tick()
   const cut=opacity(),held=!window.result
   tick(17)
   const lost=window.result?.night&&!window.result.win
   init()
   const clean=!g.s.night&&!g.s.defeat&&g.player.root.visible&&g.s.health===100&&!document.querySelector('#hud').classList.contains('night')
   return {pre,cut,held,lost,clean}
 })
 console.log('Nightmare rooftop / ending',JSON.stringify({route,win,fall,ending}))
 assert(ending.pre<.5&&ending.cut===1&&ending.held&&ending.lost&&ending.clean)
}
