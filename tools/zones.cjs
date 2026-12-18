const assert=require('node:assert/strict')
module.exports=async function testZones(page,snap){
 const checks=await page.evaluate(()=>{
   const heights={leg:.43,groin:.86,gut:1.076,chest:1.31,arm:1.26,head:1.677}
   window.strikeTest=(zone,id,sign=1)=>{
     const d=id===1?1.81:3.85
     init(9.62,-3.87+d)
     g.e.set(9.62,0,-3.87)
     g.earl.root.rotation.y=g.s.direction=Math.PI
     g.s.enemyPhase=0
     g.s.patrol=3
     g.s.wait=40
     if(id===2)g.s.loot=true
     if(id===4)g.s.pack.add('quiet')
     g.press('Digit'+(id+1));tick(5)
     g.pointer(2,true);tick(9)
     g.look(1,0)
     const dx=(zone==='arm'?.284:zone==='leg'?.099:0)*sign
     const zoom=id===1?.67:1,offset=.59-.18*zoom
     g.s.yaw=Math.atan2(dx,d)-Math.asin(offset/Math.hypot(dx,d))
     g.s.pitch=Math.atan2(1.66+.055*zoom-heights[zone],Math.sqrt(d*d+dx*dx-offset*offset))
     tick()
     const shown=document.getElementById('cross').dataset.zone
     g.pointer(0,true);g.pointer(0,false)
     if(id===1){
       tick(3)
       if(g.s.impact)throw Error('Impact happened before the wrench reached its target')
       tick()
     }
     const got=g.s.impact?.zone,hitSide=g.s.impact?.side
     tick(5)
     return {zone,id,sign,shown,got,hitSide,dead:!!g.s.dead,hp:g.s.enemyHP}
   }
   const checks=[]
   for(const i of [0,1,2,4])for(const key in heights){
     checks.push(strikeTest(key,i))
     if(['arm','leg'].includes(key))checks.push(strikeTest(key,i,-1))
   }
   return checks
 })
 console.log('Zone tests',checks.length,'mismatches',checks.filter(t=>t.got!==t.zone||t.shown!==t.zone||(['arm','leg'].includes(t.zone)&&t.hitSide!==-t.sign)))
 for(const [key,weapon,after,name] of [['groin',1,6,'groin'],['groin',0,5,'low'],['arm',0,1,'arm'],['leg',0,1,'stumble'],['leg',0,18,'limp']]){
   const state=await page.evaluate(([key,weapon,after])=>{
     strikeTest(key,weapon);tick(after)
     const {limp,stun,badArm,enemyPhase,health,impact}=g.s
     g.render()
     return {limp,stun,badArm,enemyPhase,health,impact}
   },[key,weapon,after])
   console.log(name,state)
   if(snap){
     await snap(name)
     if(['low','stumble'].includes(name)){
       await page.locator('#hud').evaluate(hud=>hud.classList.add('clean'))
       await snap(name+'-photo')
       await page.locator('#hud').evaluate(hud=>hud.classList.remove('clean'))
     }
   }
 }
 const effects=await page.evaluate(()=>{
   strikeTest('groin',0);tick(38)
   const stunned=g.s.stun>0&&g.s.health===100&&g.s.enemyPhase===0
   tick(55)
   const recovered=g.s.stun===0&&g.s.health<100
   strikeTest('arm',1);tick(9)
   const disabled=g.s.badArm!==0&&g.s.stun>0&&g.s.health===100
   strikeTest('leg',0);tick(21)
   const hobbles=g.s.limp!==0&&g.s.enemyPhase>0&&g.s.health===100
   init()
   return {stunned,recovered,disabled,hobbles,reset:!g.s.stun&&!g.s.limp&&!g.s.impact&&!g.s.badArm}
 })
 console.log('Injury tests',effects)
 assert(checks.every(c=>c.shown===c.zone&&c.got===c.zone),'Hit zones or reticle did not match')
 assert(checks.every(c=>!['arm','leg'].includes(c.zone)||c.hitSide===-c.sign),'Wrong side hit')
 assert(checks.every(c=>c.dead===(c.zone==='head'||(c.zone==='chest'&&(c.id===1||c.id===2)))),'Unexpected damage')
 assert(Object.values(effects).every(Boolean),'Zone consequences failed')
}
