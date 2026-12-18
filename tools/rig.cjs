const assert=require('node:assert/strict')
module.exports=async function rig(page){
 const checks=await page.evaluate(()=>{
   init(5.2,12.25)
   const {root,garment,limbs}=g.player
   const geo=garment.geometry
   const {position:p,skinWeight:w,skinIndex:ids}=geo.attributes
   const shoes=[[],[]],cuffs=[[],[]]
   let worst=0
   for(let i=0;i<p.count;i++){
     const s=p.getX(i)>0?1:0
     if(p.getY(i)<.04)shoes[s].push(i)
     if(Math.abs(p.getX(i))>.811)cuffs[s].push(i)
     const total=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)
     worst=Math.max(worst,Math.abs(1-total))
   }
   const v=root.position.clone()
   let gap=0,floor=2,highest=[0,0]
   function measure(){
     root.updateMatrixWorld(true)
     for(let k=0;k<2;k++){
       let low=10
       for(let j=0;j<shoes[k].length;j+=9){
         garment.getVertexPosition(shoes[k][j],v)
         low=Math.min(low,v.y)
       }
       floor=Math.min(floor,low)
       highest[k]=Math.max(highest[k],low)
       const center=v.clone().set(0,0,0)
       for(const i of cuffs[k])center.add(garment.getVertexPosition(i,v))
       center.divideScalar(cuffs[k].length)
       const palm=root.worldToLocal(limbs[k].hand.getWorldPosition(v))
       gap=Math.max(gap,palm.distanceTo(center))
     }
   }
   measure()
   g.press('KeyW');g.press('ShiftLeft')
   for(let i=0;i<52;i++){g.step(1/60);measure()}
   g.release('KeyW');g.release('ShiftLeft');g.pointer(2,true)
   g.s.loot=true
   for(let i=1;i<=3;i++){g.press('Digit'+i);tick(12);measure()}
   init()
   // Switch via the game's graphics selector and keep the same skeleton.
   const original=garment.skeleton
   g.renderMode(true)
   const lean=garment.geometry.index.count/3
   g.step(1/60)
   const sameRig=garment.skeleton===original
   g.renderMode(true);g.renderMode(true)
   const restored=garment.geometry===geo
   init()
   return {lean,sameRig,restored,model:geo.userData.source,skin:garment.isSkinnedMesh,bones:garment.skeleton.bones.length,triangles:geo.index.count/3,
       count:p.count,strands:g.player.head.getObjectByName('Hairline').geometry.attributes.position.count/3,
       maps:garment.material.map.image.width,weightError:worst,cuffs:cuffs.map(a=>a.length),gap,floor,highest}
 })
 console.log('Blender rig',JSON.stringify(checks))
 assert(checks.skin&&checks.model==='T_Pose.glb'&&checks.bones===13&&checks.maps===4096,'Missing supplied hero')
 assert(checks.triangles>60000&&checks.triangles<330000&&checks.strands>500&&checks.weightError<.00001,'Mesh detail or binding')
 assert(checks.cuffs.every(x=>x>8)&&checks.gap<.044,'Detached cuffs')
 assert(checks.lean<110000&&checks.lean>58000&&checks.sameRig&&checks.restored,'Light mesh swap')
 assert(checks.floor>-.005&&checks.floor<.065&&checks.highest.every(y=>y>.16),'Shoe clearance')
}
