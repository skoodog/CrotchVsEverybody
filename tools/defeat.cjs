const assert=require('node:assert/strict')
module.exports=async function defeat(page,snap){
 const loss=await page.evaluate(()=>{
   init(9.64,-2.56)
   g.s.health=1;g.s.alert=true;g.s.attack=.01
   key('KeyT');tick(2)
   const d=g.s.defeat
   if(!d||d.preview)throw Error('No first-person shot after a lethal attack')
   const high=g.cam.position.y
   const shots=g.s.shots
   key('Digit4');key('KeyT');g.pointer(2,true)
   tick(52)
   const face=g.earl.head.getObjectByName('Face')
   const weight=k=>face.morphTargetInfluences[face.morphTargetDictionary[k]]
   if(weight('Infection')!==0||!(weight('Sneer')>.3)||!Number.isFinite(weight('Jaw')))throw Error('Missing living Earl expression')
   const eye=g.earl.head.localToWorld(g.p.clone().set(0,.112,-.107))
   const alignment=g.earl.head.getWorldDirection(g.p.clone()).dot(eye.clone().sub(g.cam.position).normalize())
   const projected=eye.project(g.cam)
   const captions=document.querySelector('#earlLine')
   g.render()
   return {high,low:g.cam.position.y,alignment,screen:projected.toArray(),
     controlled:g.s.weapon===0&&g.s.shots===shots&&!g.s.aiming&&!g.dialogue.line,
     visible:!g.player.root.visible&&!captions.hidden&&!!captions.querySelector('span').textContent,
     hud:getComputedStyle(document.getElementById('objective')).display,line:d.line}
 })
 console.log('Defeat camera',JSON.stringify(loss))
 assert(loss.high>1.1&&loss.low<.19&&loss.low>.08&&loss.alignment>.9)
 assert(loss.screen.slice(0,2).every(x=>Math.abs(x)<.48)&&loss.visible&&loss.controlled&&loss.hud==='none')
 await snap('last-laugh')
 const transitions=await page.evaluate(()=>{
   const {line,duration}=g.s.defeat
   g.clear();tick(4)
   const resumed=!document.getElementById('earlLine').hidden
   for(let i=0;i<150&&g.s.defeat.t<1.82+duration+.55;i++)tick()
   const black=+document.getElementById('blackout').style.opacity
   const held=!window.result
   tick(14)
   const failed=window.result?.win===false&&!window.result.preview
   const lines=[line]
   for(let i=0;i<9;i++){
     init()
     g.beginDefeat();tick(11)
     lines.push(g.s.defeat.line)
     key('Space')
     if(!window.result?.preview)throw Error('Skip failed')
   }
   init()
   const reset=!g.s.defeat&&g.player.root.visible&&g.s.health===100&&!document.getElementById('hud').classList.contains('lastLaugh')
   return {resumed,black,held,failed,reset,lines}
 })
 console.log('Defeat transitions',JSON.stringify(transitions))
 const {resumed,black,held,failed,reset,lines}=transitions
 assert(resumed&&black>.98&&held&&failed&&reset)
 assert(new Set(lines.slice(0,5)).size===5&&new Set(lines.slice(5)).size===5&&lines[4]!==lines[5])
}
