const assert=require('node:assert/strict')
module.exports=async function testMovement(page){
 const results=await page.evaluate(()=>{
   const height=limb=>limb.foot.getWorldPosition(g.p.clone()).y
   const point=node=>node.getWorldPosition(g.p.clone())
   const results={}
   for(const mode of ['walk','run','strafe','crouch']){
     init(-5,14)
     if(mode==='run')g.press('ShiftLeft')
     if(mode==='crouch')g.press('KeyC')
     g.press(mode==='strafe'?'KeyD':'KeyW')
     const {limbs}=g.player
     let min=Infinity,max=0,contacts=0,drift=0,steps=0
     const prev=[null,null],peak=[0,0]
     for(let i=0;i<84;i++){
        g.step(1/60)
        for(const [j,limb] of limbs.entries()){
          const h=height(limb),p=point(limb.foot)
          min=Math.min(min,h);max=Math.max(max,h);peak[j]=Math.max(peak[j],h)
          if(h<.135){
            if(i>20&&prev[j]){
              drift+=prev[j].distanceTo(p)
              steps++
            }
            if(!prev[j])contacts++
            prev[j]=p
          }else prev[j]=null
        }
     }
     results[mode]={min,max,contacts,peak,slip:drift/Math.max(steps,1)}
   }
   for(const id of [0,2]){
     init(2,12);g.s.loot=true;g.press('Digit'+(id+1));g.pointer(2,true);tick(10)
     const [left,right]=g.player.limbs
     results['hands'+id]=point(left.hand).distanceTo(point(right.hand))
   }
   init(2,12);g.press('Digit2');tick(9)
   const h=g.player.grip
   const jaw=h.localToWorld(g.p.clone().set(0,.56,0))
   results.carry={grip:point(h).y,jaw:jaw.y}
   init()
   return results
 })
 console.log('Motion:',JSON.stringify(results))
 for(const name of ['walk','run','strafe','crouch']){
   const r=results[name]
   assert(r.slip<.0075,name+' planted-boot drift above 7.5 mm per frame at 60 Hz')
   assert(r.min>.065&&r.min<.13&&r.max<.7&&r.peak.every(x=>x>.155)&&r.contacts>=3,name+' step out of range')
 }
 assert(results.hands0<.12&&results.hands2<.32,'Support hand missed the gun')
 assert(results.carry.jaw>1.52&&results.carry.grip>1.09,'Wrench carry')
}
