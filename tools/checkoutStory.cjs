const {pathToFileURL}=require('url'),path=require('path'),assert=require('node:assert/strict')
// Mobile layout, browser touch events and keyboard input against the actual
// standalone game. Only the frame clock is stepped for precise input.
module.exports=async function checkoutStory(host){
 const page=await host.context().browser().newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await page.context().setOffline(true)
 const snap=name=>page.screenshot({type:'jpeg',quality:92,path:path.resolve('temp',name+'.jpg')})
 try{
   await page.addInitScript(()=>{
     if(location.hash!=='#pawn')return
     localStorage.setItem('cc-render','Performance')
     const frames=[]
     window.requestAnimationFrame=fn=>frames.push(fn)
     let time=0
     window.stepClock=n=>{while(n-->0){time=(time||performance.now())+60;frames.splice(0).forEach(f=>f(time))}}
   })
   await page.goto(pathToFileURL(path.resolve('Pawn.html')).href)
   await page.waitForURL('**/Play.html#pawn')
   await page.keyboard.press('Enter')
   await page.waitForFunction(()=>!document.getElementById('hud').hidden,null,{polling:100})
   const tick=n=>page.evaluate(n=>stepClock(n),n)
   const hold=async(k,n)=>{await page.keyboard.down(k);await tick(n);await page.keyboard.up(k);await tick(3)}
   const tap=async sel=>{
     const rect=await page.locator(sel).boundingBox({timeout:2000})
     assert(rect,sel+' hidden')
     await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2)
   }
   const check=async text=>{
     const msg=await page.locator('#interact').innerText()
     console.log('Touch',msg)
     assert(msg.toLowerCase().includes(text))
   }
   await tick(3);await tap('#sm');await tick(2)
   assert.equal(await page.getAttribute('#sm','aria-pressed'),'true')
   await hold('w',6);await check('claim');await snap('touch-claim')
   await tap('#action');await tick(2)
   await hold('a',14);await hold('w',14);await hold('d',10)
   await check('tag');await tap('#action');await tick(2)
   await hold('a',19);await hold('w',15)
   await check('bag');await tap('#action');await tick(6)
   await page.keyboard.press('Tab');await tick(2)
   assert.equal(await page.getAttribute('#sm','aria-pressed'),'false')
   await hold('d',9);await hold('s',34)
   await page.keyboard.down('Shift');await hold('a',54);await page.keyboard.up('Shift')
   await hold('w',20);await tick(8);await check('plastic')
   await tap('#fire');await tick(14);await snap('touch-slow')
   for(let i=0;i<10;i++){
     const target=await page.evaluate(()=>{
       const board=document.getElementById('rhythm')
       for(let j=0;j<85;j++){
         if(board.hidden)throw Error('Lost the sequence')
         if(board.dataset.phase==='go')return board.querySelector('.required').dataset.code
         stepClock(1)
       }
       throw Error('Cue never ready')
     })
     if(i===4){
       await snap('touch-timing')
       const before=await page.locator('#beatNeedle').getAttribute('style')
       await page.keyboard.press('p');await tick(10)
       assert.equal(await page.locator('#beatNeedle').getAttribute('style'),before)
       await page.keyboard.press('Enter')
       await page.waitForFunction(()=>!document.getElementById('hud').hidden,null,{polling:100})
     }
     if(i%2)await page.keyboard.press(target)
     else await tap('#rhythm button.required')
     await tick(1)
     assert.equal(await page.locator('#stamps .paid').count(),i+1)
   }
   await tick(31)
   assert.equal(await page.getAttribute('#revenge','aria-valuenow'),'100')
   assert.match(await page.locator('#task').innerText(),/get back/i)
   console.log('Standalone ticket 07, SM, Tab, 10 cues and pause passed')
   assert.deepEqual(errors,[])
 }catch(e){
   await snap('touch-error')
   console.error((await page.locator('#hud').innerText()).slice(0,550),errors)
   throw e
 }finally{await page.close()}
}
