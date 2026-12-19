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
   const names=['hawkeyes','heartbreak']
   const lengths=Object.fromEntries(names.map(name=>[require('fs').statSync('assets/bar/'+name+'.mp3').size,name]))
   await page.addInitScript(lengths=>{
     const frames=[],start=AudioBufferSourceNode.prototype.start
     const decode=BaseAudioContext.prototype.decodeAudioData,whosTalking=new WeakMap()
     BaseAudioContext.prototype.decodeAudioData=async function(bytes,...args){
       const name=lengths[bytes.byteLength],clip=await decode.call(this,bytes,...args)
       if(name)whosTalking.set(clip,name)
       return clip
     }
     window.lines=[];let time=0
     window.requestAnimationFrame=f=>frames.push(f)
     window.tick=n=>{while(n-->0){time=(time||performance.now())+90;frames.splice(0).forEach(f=>f(time))}}
     AudioBufferSourceNode.prototype.start=function(...args){
       if(whosTalking.has(this.buffer))lines.push(whosTalking.get(this.buffer))
       return start.apply(this,args)
     }
     localStorage.setItem('cc-render','Performance')
   },lengths)
   await page.goto(source+'#banjo',{timeout:90000})
   assert.match(await page.innerText('#primary .selected'),/catch her eye/i)
   const tick=async n=>page.evaluate(n=>tick(n),n)
   const start=async()=>{
     await page.keyboard.press('Enter')
     await page.waitForFunction(()=>!document.querySelector('#hud').hidden,null,{polling:100,timeout:35000})
   }
   await start()
   await tick(87)
   assert.match(await page.innerText('#earlLine'),/Go Hawkeyes!/)
   await tick(38)
   assert.match(await page.innerText('#earlLine'),/I really liked this one/)
   await tick(53)
   assert(await page.isHidden('#skipScene'))
   assert(await page.isVisible('#objective'))
   await page.keyboard.press('e')
   await tick(3)
   assert(await page.isVisible('#listenBand'))
   assert(await page.isHidden('#encoreBand'))
   await page.keyboard.press('q')
   await tick(96)
   assert(await page.isVisible('#listenBand'))
   assert.deepEqual(await page.evaluate(()=>lines),names)
   assert.deepEqual(errors,[])
   console.log('Banjo preview, exactly one cheer and one reply, return and concert replay guard passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,620));process.exitCode=1})
