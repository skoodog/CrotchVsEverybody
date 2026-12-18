const path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
// From title to bus using only the keyboard and a stepped animation clock.
// Observe the actual browser sources to verify that every cue is connected.
module.exports=async function nightStory(page,snap,touch=false){
 await page.goto('about:blank')
 await page.setViewportSize({width:864,height:486})
 await page.addInitScript(()=>{
   if(!['#nightmare','#feeding'].includes(location.hash))return
   const frames=[],start=AudioBufferSourceNode.prototype.start
   window.heard=[]
   AudioBufferSourceNode.prototype.start=function(...args){
     if(this.buffer&&[3.48,3.08,1.32].some(x=>Math.abs(this.buffer.duration-x)<.06)){
       window.heard.push([+this.buffer.duration.toFixed(2),this.loop,+this.playbackRate.value.toFixed(2)])
     }
     return start.apply(this,args)
   }
   window.requestAnimationFrame=fn=>frames.push(fn)
   let time=0
   window.sim=n=>{while(n-->0){time=(time||performance.now())+60;frames.splice(0).forEach(f=>f(time))}}
 })
 const advance=n=>page.evaluate(n=>sim(n),n)
 const hold=async(k,n)=>{await page.keyboard.down(k);await advance(n);await page.keyboard.up(k)}
 const start=async()=>{
   await page.keyboard.press('Enter')
   await page.waitForFunction(()=>!document.getElementById('hud').hidden,null,{polling:100,timeout:20000})
 }
 await page.goto(pathToFileURL(path.resolve('Nightmare.html')).href)
 await page.waitForURL('**/Play.html#nightmare')
 assert.match(await page.locator('#primary .selected').innerText(),/nightmare/i)
 await start();await advance(42)
 await page.keyboard.down('Shift')
 for(const [k,n] of [['ArrowLeft',16],['w',62],['a',6],['w',8],['ArrowRight',13],['w',70]])await hold(k,n)
 await page.keyboard.up('Shift')
 await hold('ArrowRight',19)
 assert.match(await page.locator('#task').innerText(),/dodge/i)
 const stage=await page.evaluate(()=>{
   const label=document.querySelector('#nightStage')
   for(let i=0;i<125&&label.innerText!=='LOCKED ON';i++)sim(1)
   return label.innerText
 })
 assert.equal(stage,'LOCKED ON')
 await page.evaluate(()=>{for(let j=0;j<28&&document.getElementById('nightHint').dataset.phase==='wait';j++)sim(1)})
 assert.equal(await page.getAttribute('#nightHint','data-phase'),'now')
 if(touch){
   await snap('nm-dodge-touch')
   const rect=await page.locator('#dodgeKeys [data-key="KeyD"]').boundingBox()
   await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2)
 }else await page.keyboard.press('a')
 await advance(2)
 assert.equal(await page.getAttribute('#nightHint','data-phase'),'clear')
 await advance(43)
 await page.setViewportSize({width:1600,height:900})
 await page.waitForTimeout(370)
 assert.match(await page.locator('#sheet').innerText(),/last bus out/i)
 assert(await page.locator('#front.pickup').isVisible())
 if(touch){console.log('Tap D to dodge on the rooftop and reach the bus passed');return}
 await snap('nm-bus')
 const voices=await page.evaluate(()=>heard)
 console.log('Nightmare keyboard win / voices',JSON.stringify(voices))
 assert(voices.some(([d])=>d>3.4)&&voices.some(([d,loop])=>d>3&&loop))
 assert(voices.some(([d,,r])=>d<1.4&&r<.65)&&voices.some(([d,,r])=>d<1.4&&r>.85))
 await start();await advance(2)
 assert(await page.locator('#hud.turning').isVisible())
 await page.keyboard.press('p')
 await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter')
 assert.match(await page.locator('#sheet').innerText(),/west ramp/i)
 await page.goto('about:blank')
 await page.goto(pathToFileURL(path.resolve('Feeding.html')).href)
 await page.waitForURL('**/Play.html#feeding')
 await page.setViewportSize({width:960,height:540})
 await start();await advance(39)
 await page.keyboard.press('p');await start()
 await advance(2)
 assert(await page.locator('#hud.lastLaugh').isVisible())
 await snap('nm-feeding-preview')
 await advance(69)
 assert.match(await page.locator('#sheet').innerText(),/fresh meat/i)
 assert(await page.evaluate(()=>heard.some(([d,,r])=>d<1.4&&r<.6)))
 await page.keyboard.press('ArrowDown');await start()
 assert(await page.locator('#hud.turning').isVisible())
 await page.keyboard.press('p')
 await page.setViewportSize({width:1080,height:660})
}
