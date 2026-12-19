const assert=require('node:assert/strict')
module.exports=async function verifyRevenge(page,snap){
 const shot=async name=>{
   const state=await page.evaluate(()=>{
     const {s,plastic,dialogue}=g
     g.render()
     return [s.pressure,s.method,s.verdict?.rating,s.cower,dialogue.line,plastic.bag.visible,s.enemyHP]
   })
   console.log('Revenge',name,state)
   await snap(name)
   return state
 }
await page.evaluate(()=>{
 window.chk=()=>[g.s.errand,g.s.bag,g.s.active,g.s.working,g.s.alert,g.s.weapon,g.e.toArray(),g.p.toArray(),g.s.bagging?.count,g.s.method,document.getElementById('rhythm').dataset.phase]
 window.claimStart=()=>{
   init();key('Digit4')
   walk(5.12,11.12);walk(26.95,11.12);walk(27.28,1.36)
   key('Tab');tick(2)
 }
 window.findBag=()=>{
   claimStart();use()
   walk(23.9,1.25);walk(23.9,-1.35);walk(26.12,-1.96);use()
   walk(23.9,-1.39);walk(22.08,-4.96);use();tick(5)
 }
 window.toBay=()=>{
   findBag();key('Tab');walk(23.8,-1.27);walk(23.93,2.45);walk(3.64,2.43);walk(3.64,-1.82);g.s.yaw=0;tick(5)
 }
 window.matchBeat=()=>{
   const b=g.s.bagging;if(!b)throw Error('no bag')
   let i=0
   while(document.getElementById('rhythm').dataset.phase!=='go'&&i++<90)tick()
   const el=document.querySelector('#rhythm .required')
   if(!el||i>=90)throw Error('no prompt '+JSON.stringify(chk()))
   key(el.dataset.code);tick()
   return el.dataset.code
 }
})
 await page.evaluate(()=>{claimStart();g.render()})
 await snap('claim-ticket')
 await page.evaluate(()=>{
   if(g.s.active!=='claim')throw Error('Gold ticket missing')
   use();if(g.s.errand!==1)throw Error('Ticket failed')
   g.p.set(22,0,-5);tick();use()
   if(g.s.bag||g.s.errand!==1)throw Error('Bypassed matching tag')
   g.p.set(9.62,0,-2.62);g.e.set(9.62,0,-3.87);g.s.patrol=3;g.s.wait=10;tick(39)
   if(!g.s.alert||g.s.errand!==0)throw Error('Claim did not reset on detection')
   toBay()
   if(!g.s.bag||!g.s.working||g.s.everAlert)throw Error('Missed work cycle')
 })
 await shot('carry')
 await page.evaluate(()=>{key('Space');tick(25)})
 const mid=await shot('bag-slow')
 assert(mid[4]==='panic'&&mid[5])
 await page.evaluate(()=>{tick(38)})
 await shot('bag')
 const beats=await page.evaluate(()=>{
   const beats=[],span=[]
   for(let i=0;i<10;i++){
     span.push(parseFloat(document.getElementById('gold').style.width))
     beats.push(matchBeat())
     if(g.s.bagging?.count!==i+1||g.s.dead)throw Error('Failed beat '+i)
   }
   tick(6)
   return {span,beats}
 })
 console.log('Checkout cues',beats)
 assert(beats.span.every((w,i)=>i===0||w<beats.span[i-1]))
 assert.deepEqual(beats.beats,['KeyA','KeyD','Space','KeyD','KeyA','Space','KeyA','KeyD','KeyA','Space'])
 await shot('bag-low')
 await page.evaluate(()=>tick(47))
 const final=await shot('bag-finish')
 assert(final[0]===100&&final[1]===5&&final[2]===5&&final[4]===''&&final[5])
 const receipt=await page.evaluate(()=>{
   if(!g.s.fall||!Number.isFinite(g.s.fall.face.pos.y))throw Error('Invalid fall')
   walk(3.66,2.04);walk(4.66,10);walk(2.6,17.91);use()
   if(!g.s.ride)throw Error('Missing chapter getaway')
   g.press('Enter');g.release('Enter')
   if(!result.trip.skip||result.bonus!==0)throw Error('Skip changed the score')
   return result?.fin.name
 })
 assert.equal(receipt,'Paper or plastic?')
 const broken=await page.evaluate(()=>{
   const fail=()=>{
     if(g.s.dead||!g.s.alert||g.s.bagging||g.s.bag||g.s.errand||g.s.weapon!==1||g.s.enemyHP!==100)throw Error('No escape '+JSON.stringify(chk()))
     key('Digit1');tick(8)
     return g.s.weapon===0&&g.s.health>0
   }
   const pose=()=>{
     init(3.67,-1.91);g.e.set(3.67,0,-3.28)
     g.s.direction=g.earl.root.rotation.y=0;g.s.bag=true;g.s.errand=3;key('Digit4');tick(6)
   }
   const begin=()=>{pose();key('Space');tick(48)}
   pose();g.p.x=2.35;g.p.z=-3.25;g.s.yaw=1.57;key('Space');tick()
   if(g.s.bagging)throw Error('Side approach worked')
   begin();key('KeyA');tick(12);const early=fail()
   begin();tick(60);const late=fail()
   begin();for(let i=0;i<9;i++)matchBeat()
   while(document.getElementById('rhythm').dataset.phase!=='go'&&g.s.bagging)tick()
   key('KeyD');tick(12);const wrong=fail()
   tick(39)
   const retaliates=g.s.health<100
   init()
   return {early,late,wrong,retaliates}
 })
 console.log('Checkout misses',broken)
 assert(Object.values(broken).every(Boolean))
 await page.evaluate(()=>{
   init(9.64,-2.47);g.s.patrol=3;g.s.wait=10
   if(g.s.pressure||g.plastic.bag.visible||g.s.verdict)throw Error('State leaked')
   key('Digit2');tick(6)
   g.s.alert=true;g.s.attack=10
   g.pointer(2,true);tick(8)
   key('Space');tick(8)
   g.pointer(2,false)
 })
 const quip=await shot('savvy')
 assert.equal(quip[4],'savvy')
 await page.evaluate(()=>tick(44))
 const hit=await shot('plead')
 const labels=await page.evaluate(()=>Array.from(document.querySelectorAll('#points .interest:not([hidden])')).map(node=>{
   const box=node.getBoundingClientRect()
   return [box.left,box.top,node.textContent]
 }))
 assert(labels.every(([x,y])=>x>0&&y>0),'Item labels cropped at screen origin')
 assert(hit[0]>=21&&hit[3]>0&&['refund','mercy'].includes(hit[4]))
 await page.evaluate(()=>tick(56))
 const cry=await shot('tears')
 assert.equal(cry[4],'gurgle')
 await page.evaluate(()=>{
   g.pointer(2,true);tick(6);key('Space');tick(13)
 })
 const blows=await shot('wrench-bill')
 assert(blows[1]===1&&blows[2]===5&&blows[4]==='savvy')
 await page.evaluate(()=>{
   init(6.25,10.7,.58,.14)
   g.press('KeyV');key('KeyT');tick(11)
 })
 await shot('taunt')
 const banter=await page.evaluate(()=>{
   init()
   key('KeyT');tick(3)
   const first=g.dialogue.line
   key('KeyT');tick(4)
   const same=g.dialogue.line
   tick(85);key('KeyT');tick(3)
   const second=g.dialogue.line
   init();key('Digit2');tick(6);key('Space');tick(16)
   const missed=g.dialogue.line
   init(9.64,-2.56);key('Digit2');tick(6);key('Space');tick(14)
   const fatal=g.s.method===1&&g.dialogue.line==='savvy'
   tick(46);key('KeyT');tick(2)
   const closing=g.dialogue.line
   init()
   return {first,same,second,missed,fatal,closing}
 })
 console.log('Crotch lines',JSON.stringify(banter))
 assert.deepEqual(banter,{first:'cuts',same:'cuts',second:'clock',missed:'',fatal:true,closing:'receipt'})
 const checks=await page.evaluate(()=>{
   init(9.6,6)
   key('Digit4');tick(6);key('Space');tick(12)
   const long=!g.s.bagging&&!g.s.dead&&g.s.pressure===0
   init(7.62,.76)
   g.e.set(7.62,0,-.78)
   key('Digit4');tick(5);key('Space');tick(3)
   const blocked=!g.s.bagging
   init();key('KeyQ');key('KeyQ')
   const locked=g.s.weapon===0
   g.s.bag=true;key('KeyQ');key('KeyQ')
   const cycle=g.s.weapon===3
   key('KeyQ')
   const back=g.s.weapon===0
   init()
   return {long,blocked,locked,cycle,back}
 })
 console.log('Bag limits',checks)
 assert(Object.values(checks).every(Boolean))
}
