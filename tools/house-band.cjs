// Original 12-bar shuffle in A, 108 bpm. Regenerate the mono loop with ffmpeg.
const {spawnSync}=require('node:child_process'),sr=24000,beat=60/108
const wave=new Float32Array(Math.round(beat*48*sr)),tau=Math.PI*2
let seed=95328
const noise=()=>2*(seed=seed*16807%2147483647)/2147483647-1
function mix(b,duration,play){
 const start=Math.round(b*beat*sr)
 for(let i=0;i<duration*sr;i++)wave[(i+start)%wave.length]+=play(i/sr)
}
function twang(b,key,level,dur,bend=0){
 const f=440*2**((key-69)/12),phase=noise()*Math.PI
 mix(b,dur,t=>{
   const x=tau*f*(t+.00036*Math.sin(31*t)*t+bend*.0037*(Math.exp(-t*26)-1))
   const gain=Math.min(t*600,1)*Math.exp(-4.28*t/dur)*Math.min(1,(dur-t)*75)
   return level*gain*(Math.sin(x)+.58*Math.sin(2.003*x+phase)+.28*Math.sin(3*x)+.37*Math.sin(4*x+.06)*Math.exp(-8*t)+.17*noise()*Math.exp(-135*t))
 })
}
for(let bar=0;bar<12;bar++){
 const k=bar*4,root=[45,45,45,45,50,50,45,45,52,50,45,52][bar]
 const melody=[[16,19,21,24,22,21],[16,12,0,9,12,0],[10,9,7,12,15,16],[19,16,0,12,0,0]][bar%4]
 for(let i=0;i<4;i++){
   const b=k+i
   twang(b,root-12+[0,7,9,10][i],.28,.61)
   if(i%2)mix(b,.29,t=>.184*(noise()*.93+Math.sin(tau*210*t)*.75)*Math.exp(-t*19))
   else mix(b,.35,t=>.55*Math.sin(tau*(51*t+3.4*(1-Math.exp(-t*20))))*Math.exp(-t*13))
   for(let j=0;j<2;j++){
     let last=0
     mix(b+j*.625,.194,t=>{const n=noise(),hp=n-last;last=n;return hp*.061*Math.exp(-t*(j?28:58))})
   }
   for(const [j,n] of [0,7,12,16,i%2?22:21].entries())twang(b+.615+j*.017,root+n,.054,.25)
 }
 for(const [i,n] of melody.entries())if(n)twang(k+[0,.625,1,1.625,2.625,3][i],root+12+n,.127,i===5?1.22:.69,i%3===0?1:0)
}
const samples=Buffer.alloc(wave.length*2)
wave.forEach((x,i)=>samples.writeInt16LE(Math.round(Math.tanh(x*1.28)*30600),2*i))
const output=spawnSync(process.argv[2]||'ffmpeg',['-y','-loglevel','error','-f','s16le','-ar','24000','-ac','1','-i','-','-b:a','96k','assets/bar/band.mp3'],{input:samples})
if(output.status!==0)throw output.error||Error(output.stderr.toString())
