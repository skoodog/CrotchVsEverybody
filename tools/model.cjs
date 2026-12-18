const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
const sharp=require(path.resolve(process.env.GAME_TOOLS||root,'node_modules','sharp'))
const model=path.join(root,'src','T_Pose.glb')
const file=fs.existsSync(model)?fs.readFileSync(model):require('node:zlib').gunzipSync(
 Buffer.concat(['.gz.001','.gz.002'].map(part=>fs.readFileSync(model+part))))
if(require.main===module&&process.argv[2]==='--extract'){
 if(!fs.existsSync(model))fs.writeFileSync(model,file,{flag:'wx'})
 console.log('Blender source available at',model)
 process.exit(0)
}
if(file.readUInt32LE(0)!==0x46546c67||file.readUInt32LE(4)!==2)throw Error('Expected binary glTF 2')
const size=file.readUInt32LE(12),meta=JSON.parse(file.toString('utf8',20,20+size))
function read(view){
 const {byteOffset=0,byteLength}=meta.bufferViews[view]
 const start=28+size+byteOffset
 return file.subarray(start,start+byteLength)
}
const p=meta.meshes[0].primitives[0]
function array(key,Type){
 const a=meta.accessors[key],data=read(a.bufferView)
 return new Type(data.buffer,data.byteOffset+(a.byteOffset||0),data.length/Type.BYTES_PER_ELEMENT)
}
const pos=array(p.attributes.POSITION,Float32Array),normal=array(p.attributes.NORMAL,Float32Array)
const uv=array(p.attributes.TEXCOORD_0,Float32Array),index=array(p.indices,Uint32Array)
const [color,material]=meta.images.map(image=>read(image.bufferView))
module.exports={pos,normal,uv,index,color,material,sharp,root}
if(require.main===module){
 // Orthographic inspection from each side for fitting the bind pose.
 const scale=+process.argv[2]||450
 const w=2*scale,h=Math.ceil(scale*1.9)
 const W=w*2+Math.round(scale*.62)
 const pixels=Buffer.alloc(W*h*3,64),depth=new Float32Array(W*h).fill(-10)
 sharp(color).removeAlpha().raw().toBuffer().then(tex=>{
 for(let side=0;side<3;side++){
   const P=new Float32Array(pos.length)
   for(let i=0;i<P.length;i+=3){
     const x=pos[i],y=pos[i+1],z=pos[i+2]
     P[i]=scale*(side===0?1+x:side===1?3-x:4.31-z)
     P[i+1]=scale*(1.86-y)
     P[i+2]=side===0?z:side===1?-z:x
   }
   for(let t=0;t<index.length;t+=3){
     let a=index[t]*3,b=index[t+1]*3,c=index[t+2]*3
     const x=P[a],y=P[a+1],u=P[b]-x,v=P[b+1]-y,r=P[c]-x,s=P[c+1]-y
     const det=u*s-v*r
     if(det>=0)continue
     for(let j=Math.ceil(y+Math.min(0,v,s));j<=y+Math.max(0,v,s);j++){
       for(let i=Math.ceil(x+Math.min(0,u,r));i<=x+Math.max(0,u,r);i++){
         const B=((i-x)*s-(j-y)*r)/det,C=((j-y)*u-(i-x)*v)/det,A=1-B-C
         if(Math.min(A,B,C)<0)continue
         const at=j*W+i,z=P[a+2]*A+P[b+2]*B+P[c+2]*C
         if(z<=depth[at])continue
         depth[at]=z
         const m=uv[a/3*2]*A+uv[b/3*2]*B+uv[c/3*2]*C
         const n=uv[a/3*2+1]*A+uv[b/3*2+1]*B+uv[c/3*2+1]*C
         const base=3*((Math.floor(m*4096)&4095)+4096*(Math.floor(n*4096)&4095))
         for(let k=0;k<3;k++)pixels[3*at+k]=tex[base+k]
       }
     }
   }
 }
 return sharp(pixels,{raw:{width:W,height:h,channels:3}}).jpeg({quality:94}).toFile(path.join(root,'model-view.jpg'))
 }).catch(e=>{console.error(e);process.exitCode=1})
}
