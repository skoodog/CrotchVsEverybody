const assert=require('node:assert/strict')
module.exports=async function audio(page){
 const song=await page.evaluate(async()=>{
   const ctx=new OfflineAudioContext(1,24000,24000)
   const b=await ctx.decodeAudioData(await (await fetch(ASSETS.radio)).arrayBuffer())
   const x=b.getChannelData(0),energy=[]
   let total=0
   for(let j=0;j<x.length;j+=2400){
     let q=0
     for(let k=j;k<j+2400&&k<x.length;k++)q+=x[k]**2
     total+=q;energy.push(+Math.sqrt(q/2400).toFixed(3))
   }
   const sample=new Int16Array(24000*12)
   for(let j=0;j<sample.length;j++)sample[j]=Math.max(-32767,Math.min(32767,32767*x[(x.length-6*24000+j)%x.length]))
   let raw=''
   for(const v of new Uint8Array(sample.buffer))raw+=String.fromCharCode(v)
   return {length:b.duration,begin:energy.slice(0,16),end:energy.slice(-16),rms:Math.sqrt(total/x.length),sample:btoa(raw)}
 })
 const {sample,...details}=song
 console.log('Bay radio',JSON.stringify(details))
 assert(song.length>48&&song.length<50&&song.rms>.01)
 const fs=require('fs'),path=require('path')
 const pcm=Buffer.from(sample,'base64')
 const header=Buffer.from('524946460000000057415645666d74201000000001000100c05d000080bb0000020010006461746100000000','hex')
 header.writeUInt32LE(36+pcm.length,4);header.writeUInt32LE(pcm.length,40)
 fs.writeFileSync(path.join(process.env.GAME_TOOLS||process.cwd(),'temp','radio-loop.wav'),Buffer.concat([header,pcm]))
 const report=await page.evaluate(async()=>{
   const ctx=new OfflineAudioContext(1,44100,44100)
   const out={}
   for(const name of ['crotch','earl','smash','gloat','sob','moan','pant','shriek']){
     const url=ASSETS[name]
     if(!url)continue
     const buffer=await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer())
     const pcm=buffer.getChannelData(0),step=441,n=pcm.length
     let start=0,last=-1,highest=0,across=[],chunks=[],peaks=[]
     for(let i=0;i<n;i+=step){
       let p=0
       for(let j=i;j<i+step&&j<n;j++)p+=pcm[j]*pcm[j]
       const rms=Math.sqrt(p/step),t=Math.round(i/441)/100
       if(rms>(name==='earl'?.014:.011)){
         if(last<0||t-last>(name==='earl'?.225:.115)){
           if(last>=0)chunks.push([start,last,highest.toFixed(2)])
           start=t;highest=0
         }
         highest=Math.max(highest,rms);last=t
       }
       if(rms>.12&&(peaks.length===0||t-peaks.at(-1)>.29))peaks.push(t)
     }
     chunks.push([start,last,highest.toFixed(2)])
     out[name]={seconds:buffer.duration,chunks,peaks:name==='smash'?peaks:[]}
   }
   return out
 })
 console.log('Sound sources',JSON.stringify(report))
 assert(report.earl.seconds>32&&report.crotch.seconds>22)
 assert(report.moan.seconds>3.3&&report.pant.seconds>3&&report.shriek.seconds>1.25)
 for(const key of ['moan','pant','shriek'])assert(report[key].chunks.some(c=>c[2]>.035))
 assert(report.gloat.seconds>=23.4&&report.sob.seconds>=3.95)
}
