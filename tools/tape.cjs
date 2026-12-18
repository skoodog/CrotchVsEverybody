const assert=require('node:assert/strict')
module.exports=async function testTape(page,snap){
 await page.evaluate(()=>{init(8.63,-.04,-.59,-.421);key('KeyH');tick(5)})
 await page.waitForFunction(()=>g.world.tv.video.readyState>=2&&g.world.tv.video.currentTime>.12,null,{timeout:10000})
 const frame=async(t,name)=>{
   await page.evaluate(t=>g.preview(.033,10,t,{sound:false}),t)
   await snap(name)
 }
 await page.evaluate(()=>{g.render()})
 await snap('tape-game')
 await frame(1.78,'vhs')
 await frame(3.153,'tracking')
 await frame(5.047,'snow')
 const spec=await page.evaluate(()=>{
   const v=g.world.tv.video
   const info={time:v.currentTime,w:v.videoWidth,h:v.videoHeight,d:v.duration,muted:v.muted,loop:v.loop,frames:v.getVideoPlaybackQuality().totalVideoFrames}
   v.currentTime=v.duration-.29
   return info
 })
 assert(spec.w===1280&&spec.h===720&&spec.d>49&&spec.d<50&&spec.muted&&spec.loop&&spec.frames>0,'Offline VHS playback')
 await page.waitForFunction(()=>g.world.tv.video.currentTime<2.5&&g.world.tv.video.readyState>=2,null,{timeout:8000})
 await frame(7.2,'vhs-loop')
 const paused=await page.evaluate(()=>{g.stopTape();return g.world.tv.video.paused})
 assert(paused)
 console.log('VHS loop verified',JSON.stringify(spec))
 await page.evaluate(()=>init())
}
