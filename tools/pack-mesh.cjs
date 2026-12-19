const {gzipSync}=require('node:zlib')

// Keep related coordinate bytes next to each other so gzip can find the
// repeating values. Each lane stores differences modulo 256, with no rounding.
module.exports=function packMesh(raw){
 const packed=Buffer.from(raw)
 function lanes(start,end,stride){
   let out=start
   for(let k=0;k<stride;k++){
     let last=0
     for(let i=start+k;i<end;i+=stride){
       packed[out++]=raw[i]-last
       last=raw[i]
     }
   }
 }
 if(raw.toString('ascii',0,4)==='CCG1'){
   const triangles=16+16*raw.readUInt32LE(4)
   lanes(16,triangles,16)
   lanes(triangles,raw.length,4)
 }else{
   if(raw.toString('ascii',0,4)!=='glTF')throw Error('Unsupported model')
   lanes(12,raw.length,4)
 }
 return gzipSync(packed,{level:9}).toString('base64')
}
