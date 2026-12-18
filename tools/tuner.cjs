const path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
module.exports=async function tuner(page,base,snap){
 const esbuild=require(path.resolve(base,'node_modules/esbuild'))
 const code=esbuild.buildSync({stdin:{contents:"import {speaker} from './tuner.js';window.speaker=speaker",resolveDir:path.resolve('src')},bundle:true,write:false}).outputFiles[0].text
 await page.addScriptTag({content:code})
 const report=await page.evaluate(async()=>{
   const rate=24000
   const ctx=new OfflineAudioContext(2,rate*56,rate)
   const song=await ctx.decodeAudioData(await(await fetch(ASSETS.radio)).arrayBuffer())
   const output=ctx.createGain();output.gain.value=.43;output.connect(ctx.destination)
   const r=speaker(ctx,song,output)
   const far=r.position(19,-1,false,false)
   const indoor=r.position(4,0,false,false)
   const behind=r.position(4,0,true,false)
   const duck=r.position(4,0,false,true)
   const near=r.position(1.25,0,false,false)
   const mix=await ctx.startRendering(),x=mix.getChannelData(0)
   const p=song.length
   const power=(at,n)=>Math.sqrt(x.subarray(at,at+n).reduce((v,k)=>v+k*k,0)/n)
   const after=power(p+15000,rate)
   const around=power(p-1440,4320)
   const sample=new Int16Array(rate*12)
   for(let j=0;j<sample.length;j++)sample[j]=Math.max(-32767,Math.min(32767,32767*x[(p-6*rate+j)]))
   let raw=''
   for(const v of new Uint8Array(sample.buffer))raw+=String.fromCharCode(v)
   return {sample:btoa(raw),before:far.started,started:near.started,near:near.volume,far:far.volume,
      outside:behind.volume,inside:indoor.volume,voice:duck.volume,loop:r.node.loop,after,around}
 })
 const {sample,...info}=report
 console.log('Radio mix',JSON.stringify(info))
 assert(!info.before&&info.loop&&info.started&&info.after>.009&&info.around>.005)
 assert(info.far===0&&info.near>info.inside&&info.inside>info.outside*3&&info.inside>info.voice*2)
 const pcm=Buffer.from(sample,'base64')
 const header=Buffer.from('524946460000000057415645666d74201000000001000100c05d000080bb0000020010006461746100000000','hex')
 header.writeUInt32LE(36+pcm.length,4);header.writeUInt32LE(pcm.length,40)
 fs.writeFileSync(path.join(base,'temp','radio-tuned.wav'),Buffer.concat([header,pcm]))
 await page.evaluate(()=>{
   init(8.41,-.41,-.75,.138)
   key('KeyH');g.pointer(2,true);tick(12)
   g.s.pitch=.152;g.s.yaw=-.761;tick(1)
   g.world.radio.update([217,164,202,144]);g.render()
 })
 await snap('bay-radio')
 await page.evaluate(()=>{
   const {cam}=g
   cam.position.set(8.09,1.59,-1.37);cam.lookAt(7.38,1.445,-2.1)
   cam.fov=43;cam.updateProjectionMatrix();cam.updateMatrixWorld()
   g.player.root.visible=false;g.render()
 })
 await snap('dial')
 await page.evaluate(()=>init())
}
