// Offline preparation for the single textured, unrigged Blender export.
// Collapse vertices on a spatial grid, keeping the face and shoes denser.
// UV charts receive separate vertices at the same welded position.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {pos,normal,uv,index,color,material,sharp,root}=require('./model.cjs')
const write=(name,bytes)=>fs.writeFileSync(path.join(root,'src',name),bytes)
function pack(lean,rgb){
const groups=new Map(),verts=[],remap=new Int32Array(pos.length/3).fill(-1)
for(let j=0;j<remap.length;j++){
  const x=-pos[3*j],y=pos[3*j+1],z=-pos[3*j+2],a=Math.abs(x)
  // The game already supplies animatable hands. End the sleeve inside
  // the ribbed wristband, before the rigid fingers of the T-pose begin.
  if(a>.769)continue
  const detail=y>1.548&&z<.069?0:y>1.52||y<.143?1:y>1.306&&a>.2?2:3
  const step=(lean?[.0052,.0088,.0119,.0136]:[.00265,.00485,.0063,.00755])[detail]
  const key=((detail*2048+Math.round(y/step))*2048+Math.round(x/step))*2048+Math.round(z/step)
  let cell=groups.get(key)
  if(!cell){cell={x:0,y:0,z:0,nx:0,ny:0,nz:0,n:0,seam:[]};groups.set(key,cell)}
  cell.x+=x;cell.y+=y;cell.z+=z;cell.n++
  cell.nx-=normal[j*3];cell.ny+=normal[j*3+1];cell.nz-=normal[j*3+2]
  const u=uv[2*j],v=uv[2*j+1]
  let chart=cell.seam.find(c=>Math.abs(c.u/c.n-u)<.008&&Math.abs(c.v/c.n-v)<.008)
  if(!chart){chart={u:0,v:0,n:0,cell,id:verts.length};cell.seam.push(chart);verts.push(chart)}
  chart.u+=u;chart.v+=v;chart.n++
  remap[j]=chart.id
}
const tris=[],seen=new Set()
for(let i=0;i<index.length;i+=3){
 const a=remap[index[i]],b=remap[index[i+1]],c=remap[index[i+2]]
 if(a<0||b<0||c<0||a===b||b===c||a===c||verts[a].cell===verts[b].cell||verts[b].cell===verts[c].cell||verts[c].cell===verts[a].cell)continue
 const min=Math.min(a,b,c),max=Math.max(a,b,c),mid=a+b+c-min-max
 const key=(min*verts.length+mid)*verts.length+max
 if(seen.has(key))continue
 seen.add(key);tris.push(a,b,c)
}
const n=verts.length,out=Buffer.alloc(16+n*16+tris.length*4)
out.write('CCG1');out.writeUInt32LE(n,4);out.writeUInt32LE(tris.length,8)
out.writeUInt32LE(index.length,12)
for(const v of verts){
 const p=16+v.id*16,g=v.cell
 const f=127/(Math.hypot(g.nx,g.ny,g.nz)||1)
 for(const [k,axis] of ['x','y','z'].entries()){
    out.writeInt16LE(Math.round(g[axis]/g.n*16000),p+2*k)
    out.writeInt8(Math.round(g['n'+axis]*f),p+6+k)
 }
 out.writeUInt16LE(Math.round(v.u/v.n*65535),p+10)
 out.writeUInt16LE(Math.round(v.v/v.n*65535),p+12)
}
new Uint32Array(out.buffer,out.byteOffset+16+n*16,tris.length).set(tris)
console.log('GLB',index.length/3,'triangles. Runtime',n,'vertices',tris.length/3,'triangles',out.length,'bytes')
 // Sample diffuse value from the Blender atlas to locate the original
 // hairline without assuming a particular layout of UV islands.
 for(const v of verts){
   const x=Math.min(4095,Math.floor(v.u/v.n*4096)),y=Math.min(4095,Math.floor(v.v/v.n*4096))
   const at=(4096*y+x)*3
   out[16+v.id*16+9]=Math.round((2*rgb[at]+3*rgb[at+1]+rgb[at+2])/6)
 }
 write(lean?'hero-light.bin':'hero.bin',out)
 console.log('Packed mesh SHA-256',crypto.createHash('sha256').update(out).digest('hex'))
}
async function maps(){
 const rgb=await sharp(color).removeAlpha().raw().toBuffer()
 pack(false,rgb);pack(true,rgb)
 write('hero.webp',await sharp(color).webp({quality:94,smartSubsample:true,effort:4}).toBuffer())
 write('hero-material.webp',await sharp(material).resize(2048).webp({quality:91}).toBuffer())
}
maps().catch(err=>{console.error(err);process.exitCode=1})
