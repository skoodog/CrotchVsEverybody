// Drive the real entry by keyboard. Check that the song samples are in the
// Web Audio source, then wait for the browser clock to enter the vocal section.
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
module.exports=async function concert(host,url=pathToFileURL(path.resolve('Kickoff.html')).href){
 const page=await host.context().browser().newPage({viewport:{width:1280,height:720}})
 if(url.startsWith('file:'))await page.context().setOffline(true)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,134))})
 try{
   await page.addInitScript(()=>{
     window.sets=[]
     const start=AudioBufferSourceNode.prototype.start
     AudioBufferSourceNode.prototype.start=function(...args){
       if(this.loop&&this.buffer?.duration>50){
         const b=this.buffer,ctx=this.context
         window.sets.push({duration:b.duration,offset:args[1],volume:Math.max(...b.getChannelData(0).slice(ctx.sampleRate*7,ctx.sampleRate*8)),source:this})
       }
       return start.apply(this,args)
     }
   })
   await page.goto(url+'#band',{timeout:90000})
   const label=page.locator('#listenBand small')
   assert.match(await page.locator('#primary .selected').innerText(),/watch the band/i)
   await page.keyboard.press('Enter')
   await page.waitForSelector('#listenBand:not([hidden])',{timeout:30000})
   await page.waitForFunction(()=>window.sets.length&&document.querySelector('#listenBand small').textContent.includes('FEATURED SONG'),null,{timeout:23000})
   const data=await page.evaluate(()=>sets.map(({duration,offset,volume})=>[duration,offset,volume]))
   assert(data[0][0]>59&&data[0][0]<59.3&&data[0][2]>.09,JSON.stringify(data))
   await page.screenshot({type:'jpeg',path:path.resolve('temp','stage-live.jpg'),quality:96})
   await page.keyboard.press('p')
   await page.waitForSelector('#sheet:not([hidden])')
   await page.keyboard.press('Enter')
   await page.waitForFunction(()=>sets.length===2)
   const next=await page.evaluate(()=>sets[1].offset)
   assert(next>4&&next<50,'feature resumed at '+next)
   await page.keyboard.press('e')
   await page.waitForSelector('#listenBand[hidden]',{state:'attached'})
   assert.deepEqual(errors,[])
   console.log('Band verified. Loop seconds, start, feature peak, resume',data[0],next)
 }catch(err){console.log('Band test errors',errors);throw err}
 finally{await page.close()}
}
if(require.main===module){
 process.env.TEMP=process.env.TMP=path.resolve('temp')
 require('playwright').chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}).then(async b=>{
   try{await module.exports(await b.newPage())}finally{await b.close()}
 }).catch(e=>{console.error(e);process.exitCode=1})
}
