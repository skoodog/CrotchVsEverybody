// Copy the AAC packets and timing tables from the supplied MP4 into a
// standalone M4A. The video stream and container metadata stay out of play.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const input=fs.readFileSync(process.argv[2]||'../eUAIZgglgFa-yK8K.mp4')
function boxes(data){
 const list=[]
 for(let p=0;p+8<=data.length;){
   const size=data.readUInt32BE(p)
   assert(size>=8&&p+size<=data.length,'Expected a standard 32-bit box')
   list.push(data.subarray(p,p+size))
   p+=size
 }
 return list
}
function box(id,...parts){
 const h=Buffer.alloc(8)
 h.writeUInt32BE(8+parts.reduce((n,b)=>n+b.length,0));h.write(id,4)
 return Buffer.concat([h,...parts])
}
const type=b=>b.toString('ascii',4,8)
const children=b=>boxes(b.subarray(8))
const child=(b,id)=>children(b).find(b=>type(b)===id)
const moov=boxes(input).find(b=>type(b)==='moov')
const track=children(moov).filter(b=>type(b)==='trak').find(b=>child(child(b,'mdia'),'hdlr').toString('ascii',16,20)==='soun')
const trak=Buffer.from(track)
const tbl=child(child(child(trak,'mdia'),'minf'),'stbl')
assert.equal(child(tbl,'stsd').toString('ascii',20,24),'mp4a')
const [stco,stsc,stsz]=['stco','stsc','stsz'].map(id=>child(tbl,id))
const sizes=stsz.readUInt32BE(12),count=stco.readUInt32BE(12),rows=stsc.readUInt32BE(12)
const ftyp=box('ftyp',Buffer.from('M4A \0\0\0\0M4A isommp42','binary'))
const movie=()=>box('moov',child(moov,'mvhd'),trak)
let offset=ftyp.length+movie().length+8,sample=0,row=0
const chunks=[]
for(let i=0;i<count;i++){
 const p=16+i*4,start=stco.readUInt32BE(p)
 while(row+1<rows&&stsc.readUInt32BE(16+12*(row+1))<=i+1)row++
 let bytes=0
 for(let j=0;j<stsc.readUInt32BE(20+12*row);j++,sample++)bytes+=sizes||stsz.readUInt32BE(20+sample*4)
 assert(start+bytes<=input.length)
 chunks.push(input.subarray(start,start+bytes));stco.writeUInt32BE(offset,p);offset+=bytes
}
assert.equal(sample,stsz.readUInt32BE(16))
const output=Buffer.concat([ftyp,movie(),box('mdat',...chunks)])
assert.equal(output.length,offset)
fs.writeFileSync(path.resolve(__dirname,'../src/radio.m4a'),output)
console.log(sample,'preserved AAC packets in',count,'chunks,',output.length,'bytes')
