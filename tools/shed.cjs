const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url')
process.env.TEMP=process.env.TMP=path.resolve('temp')
const sweep=!!process.env.SWEEP
const url=process.argv[2]||pathToFileURL(path.resolve('Play.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
   const page=await browser.newPage({viewport:{width:1152,height:648}})
   const errors=[]
   page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,500))})
   page.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,300))})
   await page.addInitScript(()=>{
     const frames=[];let time=0
     localStorage.setItem('cc-render','Performance')
     window.requestAnimationFrame=f=>frames.push(f)
     window.tick=n=>{while(n-->0){time=(time||performance.now())+90;frames.splice(0).forEach(f=>f(time))}}
   })
   const tick=n=>page.evaluate(n=>tick(n),n)
   const key=k=>page.keyboard.press(k)
   const shot=async id=>{
     const state=await page.evaluate(()=>[document.querySelector('#felt').dataset.shot,document.querySelector('#shotName').innerText,document.querySelector('#betMessage').innerText])
     console.log(id,...state)
     await page.screenshot({path:'temp/shed-'+(sweep?'sweep-':'')+id+'.jpg',type:'jpeg',quality:94})
   }
   await page.goto(url+'#shed',{timeout:90000})
   const box=await page.locator('#primary .selected').boundingBox({timeout:9000})
   await page.mouse.click(box.x+15,box.y+14)
   await page.waitForSelector('#hud:not([hidden])',{timeout:28000})
   await tick(4);await shot('street')
   assert.match(await page.innerText('#interact'),/knock/i)
   await key('e');await tick(17)
   await page.locator('#felt').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
   await shot('open')
   if(!process.env.QUICK){
     await tick(19);await shot('wide')
     for(let i=0;i<7;i++){
       await tick(i===0?20:38)
       await shot('seat'+i)
       assert((await page.innerText('#shotLabel')).includes('0'+(i+1)))
     }
     await tick(25);await shot('chair');await tick(10);await shot('sat')
     await tick(14);await shot('crane');await tick(17)
   }else{await key('e');await tick(3)}
   await shot('deal')
   assert(await page.isVisible('#tableDeal'))
   await page.evaluate(seed=>{window.oldRandom=Math.random;let r=seed;Math.random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296)},sweep?7:27)
   await key('e');await tick(5);await shot('play')
   assert.match(await page.innerText('#callBet'),/\$20/)
   await key('2')
   assert.match(await page.innerText('#raiseBet'),/\$70/)
   await tick(34);await shot('prank');await tick(22);await shot('siren');await tick(24);await shot('alert')
   await page.setViewportSize({width:390,height:844});await page.waitForTimeout(240);await tick(4);await shot('portrait')
   await page.setViewportSize({width:1152,height:648});await page.waitForTimeout(240);await tick(4)
   await key('a')
   // Force all opponents to call this one all-in, using the normal input and the real deck.
   await page.evaluate(()=>{Math.random=()=>.014})
   await key('e');await tick(9);await page.evaluate(()=>{Math.random=oldRandom})
   await page.waitForTimeout(720)
   await shot('showdown')
   assert.equal(await page.getAttribute('#felt','data-shot'),'reveal')
   assert.equal(await page.locator('#boardCards .playingCard').count(),5)
   assert.equal(await page.locator('#players .playingCard').count(),14)
   await tick(33)
   for(let i=0;i<7&&await page.getAttribute('#felt','data-shot')==='out';i++){
     await tick(9);await shot('loss'+i);await key('e');await tick(1)
   }
   if(!sweep){
     assert.equal(await page.getAttribute('#felt','data-shot'),'exit')
     await tick(14);await shot('exit');await tick(33);await shot('outside')
     assert(await page.isHidden('#felt'))
     await page.keyboard.down('ArrowRight');await tick(17);await page.keyboard.up('ArrowRight')
     await shot('vanished')
     assert(await page.isHidden('#interact')||!/knock/i.test(await page.innerText('#interact')))
   }else{
     await shot('champion')
     assert.match(await page.innerText('#yourChips'),/80,000/)
     assert.match(await page.innerText('#tableDeal'),/cash out/i)
     await key('e');await tick(4)
     assert(await page.isHidden('#felt'))
   }
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
