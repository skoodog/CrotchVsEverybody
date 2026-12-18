const assert=require('node:assert/strict')
module.exports=async(page,snap)=>{
 await page.evaluate(()=>{window.key=k=>{g.press(k);g.release(k)}})
 await page.evaluate(()=>{window.rack=()=>{
 init(23.93,2.5);walk(23.93,-3.2);walk(23.93,-7.26);key("Tab");tick(2)
 const collect=(name,yaw)=>{g.s.yaw=yaw;tick(3);if(g.s.active!=='collect:'+name)throw Error(name+' at '+g.p.toArray()+' '+g.s.active);use();tick(6);if(g.s.held!==name)throw Error('no '+name)}
 for(const [i,id] of ['bat','hockey','baton','oar','crowbar','shovel'].entries()){walk(22.03+1.316*i,-9.25);collect(id,0)}
 for(const [i,id] of ['saw','katana','cleaver'].entries()){walk(28.21,-9.17+1.87*i);collect(id,Math.PI/2)}
 walk(27.66,-6.72);walk(19.29,-6.72);walk(19.29,-4.07);collect('quiet',1.53)
 walk(19.19,-6.71);walk(20.12,-9.27);walk(20.15,-12.88);walk(18.56,-13.33);walk(18.57,-15.54);walk(13.02,-15.66);walk(13,-13.2)
 return [g.s.time,g.s.pack.size,g.p.toArray(),g.s.held,g.s.alert]}
})

 const trip=await page.evaluate(()=>rack())
 console.log('Lucky 7 all gear and rear entrance',trip)
 assert(trip[1]===10&&trip[3]==='quiet'&&!trip[4]&&trip[2][2]<-13)
 const render=async(name,fn)=>{await page.evaluate(fn);await page.evaluate(()=>g.render());await snap(name)}
 await render('pawn-door',()=>{init(21.61,8.6,.18,.024);tick(3)})
 await render('pawn-scan',()=>{init(24.34,-6.88,0,.054);key('Tab');tick(3)})
 await render('pawn-hidden',()=>{
   init(19.22,-4.95,2.52,.396);tick(2)
   if(g.s.active==='collect:quiet')throw Error('Pistol not hidden')
   key('Tab');tick(3)
 })
 const quiet=await page.evaluate(()=>{
   use();tick(6)
   if(g.s.held!=='quiet')throw Error('Hidden pistol uncollectible')
   key('Digit1');key('Digit5');tick(6)
   if(g.s.held!=='quiet')throw Error('Selection failed')
   g.s.yaw=0;tick();key('Space');tick()
   const silent=!g.s.alert
   init(9.62,.6,0,.15);g.s.pack.add('quiet');key('Digit5')
   g.s.patrol=3;g.s.wait=20;g.pointer(2,true);tick(9);const zone=document.querySelector('#cross').dataset.zone
   key('Space');tick(2)
   return [silent,zone,g.s.method,g.s.stealth,g.s.ammo[0]]
 })
 assert.deepEqual(quiet,[true,'head',0,true,11])
 await render('pawn-predict',()=>{init(9.64,.6,0,.15);key('Tab');tick(7)})
 assert.equal(await page.locator('#readout').innerText(),'PREDICTED PATH')
 await page.evaluate(()=>{
 window.amb=(id='')=>{
  init(9.62,-5.38,Math.PI,.066)
  g.s.patrol=3;g.s.wait=50;g.e.set(9.62,0,-3.87);g.s.direction=g.earl.root.rotation.y=Math.PI
  key('Digit2');tick(4);if(id){g.s.held=id;g.s.pack.add(id)}
  tick(3)
 }
 window.ap=()=>[g.s.held,g.s.night?.stage,g.s.health,g.s.enemyHP,!!g.s.dead,g.s.ambush?.count,g.s.verdict?.name,g.s.pressure,document.querySelector('#choice').hidden,document.querySelector('#timing').hidden]
})

 await render('sneak-rear',()=>amb())
 assert(!await page.locator('#choice').isHidden())
 const quick=await page.evaluate(()=>{key('KeyE');tick(13);return ap()})
 await render('sneak-beating',()=>{amb();key('KeyG');tick(17)})
 assert(await page.locator('#earlLine').evaluate(n=>n.offsetHeight<innerHeight*.22))
 const over=await page.evaluate(()=>{g.press('KeyG');tick(44);g.release('KeyG');return ap()})
 await render('sneak-cue',()=>{amb('cleaver');key('KeyE');tick(14)})
 const end=await page.evaluate(()=>{key('KeyA');tick(18);key('KeyD');tick(16);key('Space');tick(14);return ap()})
 console.log('Ambush results',quiet,quick[6],over[6],end[6])
 assert.deepEqual([quick[6],over[6],end[6]],['After hours','Overtime','Cut to the chase'])
 assert(await page.locator('#earlLine').evaluate(n=>n.offsetHeight<innerHeight*.22))
 const rest=await page.evaluate(()=>{
   amb('cleaver');key('KeyE');tick(58)
   const missed=!g.s.ambush&&g.s.alert&&!g.s.dead
   amb('cleaver');key('KeyE');tick(12);key('KeyD');tick()
   const wrong=!g.s.ambush&&g.s.alert&&!g.s.dead
   amb();key('KeyG');tick(16);key('KeyS');tick()
   const release=!g.s.ambush&&g.s.alert&&!g.s.dead
   const tools=[]
   for(const id of ['katana','saw','bat','cleaver','hockey','baton','oar','shovel','crowbar']){
     init(9.62,-2.54);g.s.patrol=3;g.s.wait=10;g.s.pack.add(id);key('Digit6');tick(6)
     g.pointer(2,true);tick(9);key('Space');tick(15)
     if(g.s.enemyHP===100)throw Error('No contact for '+id)
     g.pointer(2,false)
     g.reset(true);tick(51);g.p.set(0,0,10);g.e.set(0,0,5)
     g.s.yaw=0;g.s.held=id;g.s.weapon=1;g.s.path=[];g.pointer(2,true);tick(2)
     const first=g.s.night.stage;tick(48);const last=g.s.night.stage;g.pointer(2,false)
     tools.push([id,first,last])
   }
   init()
   return {missed,wrong,release,tools}
 })
 console.log('Ambush exits and Viral behavior',rest)
 assert(rest.missed&&rest.wrong&&rest.release)
 for(const [id,first,last] of rest.tools){
   assert.equal(first==='circle',['saw','cleaver','katana'].includes(id))
   assert.notEqual(last,'circle')
 }
}
