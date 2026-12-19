// Probe the exported seat rigs against the octagonal slab and leather lip.
// The local +Z axis points inward. Ignore everything completely under the slab.
const fs=require('fs'),path=require('path'),esbuild=require('esbuild')
const src=fs.readFileSync('src/shed.js','utf8')
const main=src+`
globalThis.ASSETS={seven:require('../tools/pack-mesh.cjs')(require('fs').readFileSync('assets/seven.glb'))}
;(async()=>{
 const tex={seven:await loadSeats(),table:new T.Texture(),sugarbear:new T.Texture(),pokerA:new T.Texture(),pokerB:new T.Texture()}
 let worst=0
 for(let i=0;i<7;i++){
   const chair=new T.Group()
   const animate=seatedGuest(chair,tex,i)
   const contact={}
   for(const cue of ['idle','siren','hair','poke','businessCard','fold'])for(let j=0;j<180;j++){
     const u=j/179
     animate(13*u,Math.max(0,Math.sin(PI*u*7)),true,{folded:cue==='fold'},{seat:i,cue,progress:u},1)
     chair.updateMatrixWorld(true)
     const pos=new T.Vector3()
     chair.traverse(o=>{
       if(!o.isMesh||!o.name)return
       const a=o.geometry.attributes.position
       for(let k=0;k<a.count;k++){
         pos.fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld)
         const d=Math.min(pos.y-.617,.86-pos.y,pos.z+1.852*Math.cos(PI/8)-2.03)
         if(d>0){
           contact[o.name]=Math.max(contact[o.name]||0,Math.ceil(d*1000))
           worst=Math.max(worst,d)
         }
       }
     })
   }
   console.log('Seat',i+1,'penetration (mm)',contact)
 }
 if(worst>.001)process.exitCode=1
})()`
const code=esbuild.buildSync({stdin:{contents:main,resolveDir:path.resolve('src')},bundle:true,platform:'node',write:false}).outputFiles[0].text
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
new Function('require','module',code)(require,{})
