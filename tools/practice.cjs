const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('url')
// Unmodified standalone game. Step the display clock and use browser touch
// events, including simultaneous gas and steering on the small viewport.
module.exports=async function practice(host,url=pathToFileURL(path.resolve('Play.html')).href){
 const page=await host.context().browser().newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 if(url.startsWith('file:'))await page.context().setOffline(true)
 const snap=name=>page.screenshot({type:'jpeg',quality:93,path:path.resolve('temp',name+'.jpg')})
 const tap=async sel=>{
   const {x,y,width,height}=await page.locator(sel).boundingBox({timeout:3000})
   await page.touchscreen.tap(x+width/2,y+height/2)
 }
 const tick=n=>page.evaluate(n=>sim(n),n)
 const phase=async name=>assert.equal(await page.getAttribute('#nightHint','data-phase'),name)
 const ready=()=>page.waitForFunction(()=>!document.getElementById('hud').hidden,null,{polling:100,timeout:20000})
 try{
   await page.addInitScript(()=>{
     if(!['#getaway','#dodge','#pawn'].includes(location.hash)&&!location.pathname.endsWith('Kickoff.html'))return
     localStorage.setItem('cc-render','Performance')
     const frames=[]
     window.requestAnimationFrame=fn=>frames.push(fn)
     let time=0
     window.sim=n=>{while(n-->0){time=(time||performance.now())+60;frames.splice(0).forEach(f=>f(time))}}
   })
   await page.goto(url+'#pawn',{timeout:90000})
   await tap('#primary .selected');await ready();await tick(3)
   const walk=async(k,n)=>{await page.keyboard.down(k);await tick(n);await page.keyboard.up(k);await tick(3)}
   for(const [key,n] of [['a',14],['w',44],['a',17],['w',27],['ArrowRight',12],['w',9]])await walk(key,n)
   assert.match(await page.locator('#interact').innerText(),/knock/i)
   await tap('#action');await tick(15)
   assert(await page.locator('#world.atTable').isVisible())
   assert.equal(await page.getAttribute('#felt','data-shot'),'open')
   await tap('#skipShed');await tick(4)
   await tap('#tableDeal');await tick(4)
   assert.equal(await page.locator('#pocket .playingCard').count(),2)
   // The deal's CSS fade uses the real browser clock.
   await page.locator('#felt').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
   await snap('touch-poker')
   const sharp=require('sharp')
   const seats=async()=>sharp(await page.screenshot()).removeAlpha().raw().toBuffer()
   const start=await seats()
   await tick(25)
   const later=await seats()
   for(const [x,y,w,h] of [[166,239,50,44],[72,140,49,47],[166,40,50,46],[397,3,50,47],[628,40,50,46],[745,140,49,47],[629,239,50,44],[370,273,104,40]]){
     let changed=0
     for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
       const index=3*(844*j+i)
       if(Math.abs(start[index]-later[index])>6)changed++
     }
     assert(changed>28,'Seat at '+x+' did not move')
   }
   await tap('#callBet');await tick(13)
   await page.keyboard.press('x');await tick(3)
   assert.equal(await page.locator('#world.atTable').count(),0)
   console.log('Pawn to hidden table, touch deal, call and exit passed')
   await page.goto('about:blank')
   await page.goto(new URL('Kickoff.html',url).href,{timeout:90000})
   await snap('touch-chapter')
   await tap('#primary .selected');await ready();await tick(4)
   await tap('#sm');await tick(2)
   assert(await page.locator('#hud.savvy').isVisible())
   await tap('#taunt');await tick(3)
   assert.match(await page.innerText('#extra'),/cheering/i)
   await tap('#swap');await tap('#fire');await tick(3)
   assert.match(await page.innerText('#dispatch'),/01:00/)
   await tap('#pause');await tick(25)
   assert.match(await page.innerText('#dispatch'),/01:00/)
   await tap('#sheet .selected');await ready();await tick(19)
   assert.match(await page.innerText('#dispatch'),/00:59/)
   await snap('touch-kickoff')
   console.log('Kickoff mobile, scan, chant, gun, dispatch clock and pause passed')
   await page.goto('about:blank')
   await page.goto(url+'#dodge',{timeout:90000})
   await tap('#primary .selected')
   await ready();await tick(24);await phase('wait')
   await tap('#dodgeKeys [data-key=KeyA]');await tick(1);await phase('early')
   await tick(46)
   assert.match(await page.locator('#state').innerText(),/TRY 2/i)
   await tick(33);await phase('now')
   const size=()=>page.getAttribute('#dodgeCursor','r')
   const radius=await size()
   await tap('#pause');await tick(12)
   assert.equal(await size(),radius)
   await page.keyboard.press('Enter');await ready()
   await tick(1);await phase('now')
   await snap('touch-training')
   await tap('#dodgeKeys [data-key=KeyD]');await tick(1);await phase('clear')
   await tick(49)
   assert.match(await page.locator('#sheet').innerText(),/clean dodge[\s\S]*try 2/i)
   assert(!await page.locator('#front.pickup').isVisible())
   console.log('Sidestep practice, early miss, retry, pause, touch D and result passed')
   await page.goto('about:blank')
   await page.goto(url+'#getaway',{timeout:90000})
   await tap('#primary .selected');await ready()
   await tick(36);await snap('touch-fork')
   await tap('#driveFork [data-drive=KeyD]');await tick(40)
   assert.match(await page.locator('#driveRoad').innerText(),/river road/i)
   const cdp=await page.context().newCDPSession(page)
   const point=async(key,id)=>{
     const {x,y,width,height}=await page.locator('#driveControls [data-drive='+key+']').boundingBox()
     return {id,x:x+width/2,y:y+height/2}
   }
   const event=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
   const brake=await point('KeyS',1),gas=await point('KeyW',1),left=await point('KeyA',2)
   await event('touchStart',brake);await tick(14);await event('touchEnd')
   assert.equal(await page.locator('#driveSpeed').innerText(),'00')
   await event('touchStart',gas);await tick(24)
   await event('touchStart',gas,left);await tick(9)
   await event('touchEnd')
   assert(Number(await page.locator('#driveSpeed').innerText())>16)
   await snap('touch-drive')
   await event('touchStart',gas);await tick(240);await event('touchEnd')
   assert.match(await page.locator('#sheet').innerText(),/county line[\s\S]*river road/i)
   await page.keyboard.press('Enter');await ready();await tick(4)
   assert(await page.locator('#driveFork').isVisible())
   assert.deepEqual(errors,[])
   console.log('Touch River Road, brake, gas and steering, time trial, replay passed')
 }catch(e){
   await snap('practice-error')
   console.log('Practice state',errors,(await page.locator('body').innerText()).slice(0,500))
   throw e
 }finally{await page.close()}
}
