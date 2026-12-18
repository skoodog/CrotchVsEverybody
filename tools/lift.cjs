const assert=require('node:assert/strict')
module.exports=async page=>{
 const result=await page.evaluate(async()=>{
   const drop=()=>{
     init();walk(2.84,1.8);walk(1.81,-2.7);use();use()
     if(g.s.lift||g.s.found)throw Error('Dropped before arrival')
     tick(80);if(!g.s.found)throw Error('Never reached work area')
     use()
   }
   drop();g.e.set(6,0,-6);tick(7)
   const clear=g.s.checkedLift&&g.s.alert&&!g.s.dead
   await readySounds()
   const start=AudioBufferSourceNode.prototype.start
   let wet=0
   AudioBufferSourceNode.prototype.start=function(...args){
     if(args[1]===2.06&&Math.abs(args[2]-1.87)<.005)wet++
     return start.apply(this,args)
   }
   try{
     drop();tick(22)
     return {clear,wet,method:g.s.method,pressure:g.s.pressure}
   }finally{AudioBufferSourceNode.prototype.start=start}
 })
 console.log('Lift interlock and gurgle',result)
 assert.deepEqual(result,{clear:true,wet:1,method:3,pressure:100})
}
