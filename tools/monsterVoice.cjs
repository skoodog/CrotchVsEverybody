// Render a dry stereo audition through the same mixer as the chase.
// Run after the HTML build. This keeps the voice easy to check without
// weather, scoring, incidental sound effects or a live microphone.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const esbuild=require('esbuild')
const {pathToFileURL}=require('node:url')
async function main(){
 const rate=24000
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--disable-sync']})
 try{
   const page=await browser.newPage()
   await page.context().setOffline(true)
   await page.goto(pathToFileURL(path.resolve('Play.html')).href)
   const js=esbuild.buildSync({entryPoints:['src/growl.js'],format:'iife',globalName:'undeadMix',bundle:true,write:false}).outputFiles[0].text
   await page.addScriptTag({content:js})
   const {raw,meters}=await page.evaluate(async rate=>{
     const ctx=new OfflineAudioContext(2,rate*15,rate),takes={}
     for(const id of ['moan','pant','shriek'])takes[id]=await ctx.decodeAudioData(await(await fetch(ASSETS[id])).arrayBuffer())
     const bus=ctx.createGain()
     bus.gain.value=.43
     bus.connect(ctx.destination)
     const throat=undeadMix.infectedVoice(ctx,bus,takes)
     const n={airTime:.65,launched:true}
     const points=[]
     for(let i=0;i<299;i++){
       const t=.04+i*.05
       points.push([t,ctx.suspend(t)])
     }
     const done=ctx.startRendering()
     for(const [t,when] of points){
       await when
       if(t<8){
         const [stage,start]=t<2.54?['rise',.04]:t<5.94?['hunt',2.54]:t<6.76?['windup',5.94]:t<7.41?['pounce',6.76]:['land',7.41]
         n.age=t-start;n.stage=stage
         const voice=undeadMix.calls(n,stage==='hunt'?1:0,.05)
         throat.mix(voice,stage==='hunt'?(5.94-t)*2.25:0,stage==='hunt'?-.44+.14*n.age:0)
       }else if(t<8.55+undeadMix.snapTime)throat.mix(undeadMix.feeding(t-8.55))
       else throat.stop()
       await ctx.resume()
     }
     const result=await done,channels=[result.getChannelData(0),result.getChannelData(1)]
     const pcm=new Int16Array(result.length*2),meters=new Array(15).fill(0)
     for(let j=0;j<result.length;j++)for(let ch=0;ch<2;ch++){
       const v=channels[ch][j]
       pcm[j*2+ch]=Math.round(Math.min(1,Math.max(-1,v))*32767)
       meters[Math.floor(j/rate)]+=v*v/(2*rate)
     }
     let raw=''
     const bytes=new Uint8Array(pcm.buffer)
     for(let j=0;j<bytes.length;j+=8192)raw+=String.fromCharCode(...bytes.subarray(j,j+8192))
     return {raw:btoa(raw),meters:meters.map(x=>+Math.sqrt(x).toFixed(4))}
   },rate)
   console.log('Nightmare voice RMS per second',meters)
   assert(meters[0]>.005&&meters[3]>.005&&meters[6]>.005&&meters[10]>.005&&meters[13]>.005&&meters[14]===0)
   const pcm=Buffer.from(raw,'base64'),header=Buffer.from('524946460000000057415645666d74201000000001000200c05d000000770100040010006461746100000000','hex')
   header.writeUInt32LE(pcm.length+36,4);header.writeUInt32LE(pcm.length,40)
   fs.writeFileSync('Nightmare-voices.wav',Buffer.concat([header,pcm]))
 }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
