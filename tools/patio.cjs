// Exercise the shipping shortcut, gesture unlock, voice cues and return to a fresh mission.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const source=process.argv[2]||pathToFileURL(path.resolve('Kickoff.html')).href
process.env.TEMP=process.env.TMP=path.resolve('temp')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
   const page=await browser.newPage({viewport:{width:800,height:450}}),errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))})
   await page.addInitScript(()=>{
     const frames=[],start=AudioBufferSourceNode.prototype.start
     window.lines=[];let time=0
     window.requestAnimationFrame=f=>frames.push(f)
     window.tick=n=>{while(n-->0){time=(time||performance.now())+90;frames.splice(0).forEach(f=>f(time))}}
     AudioBufferSourceNode.prototype.start=function(...args){
       if(this.buffer?.duration>1.9&&this.buffer.duration<2.97)lines.push(this.buffer.duration)
       return start.apply(this,args)
     }
     localStorage.setItem('cc-render','Performance')
   })
   await page.goto(source+'#patio',{timeout:90000})
   assert.match(await page.innerText('#primary .selected'),/smoke break/i)
   const tick=async n=>page.evaluate(n=>tick(n),n)
   const start=async()=>{
     await page.keyboard.press('Enter')
     await page.waitForFunction(()=>!document.querySelector('#hud').hidden,null,{polling:100,timeout:35000})
   }
   await start()
   await tick(32)
   assert.match(await page.innerText('#earlLine'),/sorry/i)
   await tick(37)
   assert.match(await page.innerText('#earlLine'),/flash/i)
   console.log('Played patio takes',await page.evaluate(()=>lines))
   assert.equal(await page.evaluate(()=>lines.length),2)
   await page.screenshot({path:'temp/patio-preview.jpg',type:'jpeg',quality:93})
   await tick(34)
   assert.match(await page.innerText('#sheet'),/crispy/i)
   await start();await tick(7)
   await page.keyboard.press('Space')
   assert.match(await page.innerText('#sheet'),/crispy/i)
   await page.keyboard.press('ArrowDown');await start();await tick(3)
   assert(await page.isHidden('#skipScene'))
   assert(await page.isVisible('#objective'))
   assert.deepEqual(errors,[])
   console.log('Patio preview, two voices, replay, skip and clean start passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,480));process.exitCode=1})
