// Compare the actual browser decoder against every source mesh, byte for byte.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
process.env.TEMP=process.env.TMP=path.resolve('temp')
const digest=buf=>require('node:crypto').createHash('sha256').update(buf).digest('hex')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']})
 try{
   const page=await browser.newPage()
   await page.context().setOffline(true)
   const decoder=require('esbuild').buildSync({entryPoints:['src/modelData.js'],bundle:true,format:'iife',globalName:'codec',write:false})
   await page.addScriptTag({content:decoder.outputFiles[0].text})
   for(const chapter of ['Play','Kickoff']){
     const html=fs.readFileSync(chapter+'.html','utf8')
     const assets=JSON.parse(html.split('const ASSETS=')[1].split(';</script>')[0])
     const expected={model:'src/hero.bin',lightModel:'src/hero-light.bin',...(chapter==='Play'?{mechanicRig:'assets/earl.glb',seven:'assets/seven.glb'}:{party:'assets/party.glb'})}
     for(const [key,file] of Object.entries(expected)){
       const raw=fs.readFileSync(file)
       const data=await page.evaluate(async encoded=>{
         const bytes=await codec.unpackMesh(encoded)
         let out=''
         for(let i=0;i<bytes.length;i+=16384)out+=String.fromCharCode(...bytes.subarray(i,i+16384))
         return btoa(out)
       },assets[key])
       assert.equal(digest(Buffer.from(data,'base64')),digest(raw))
       console.log(chapter,file,raw.length,'bytes match')
     }
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,420));process.exitCode=1})
