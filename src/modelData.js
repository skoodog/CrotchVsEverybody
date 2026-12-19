// Inverse of tools/pack-mesh.cjs. Keep this asynchronous so the main
// thread can decode the other assets while gzip is running.
export async function unpackMesh(encoded){
 const s=atob(encoded),data=new Uint8Array(s.length)
 for(let i=0;i<s.length;i++)data[i]=s.charCodeAt(i)
 const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
 const packed=new Uint8Array(await new Response(stream).arrayBuffer())
 const raw=new Uint8Array(packed.length)
 const header=new DataView(packed.buffer)
 function lanes(start,end,stride){
   let input=start
   for(let k=0;k<stride;k++){
     let last=0
     for(let i=start+k;i<end;i+=stride){
       last=(last+packed[input++])&255
       raw[i]=last
     }
   }
 }
 if(header.getUint32(0)===0x43434731){
   const triangles=16+16*header.getUint32(4,true)
   raw.set(packed.subarray(0,16))
   lanes(16,triangles,16)
   lanes(triangles,raw.length,4)
 }else{
   if(header.getUint32(0)!==0x676c5446||header.getUint32(8,true)!==raw.length)throw Error('Invalid GLB')
   raw.set(packed.subarray(0,12))
   lanes(12,raw.length,4)
 }
 return raw
}
