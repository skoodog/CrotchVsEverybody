// Run from the project root. Pass --cut to edit the local raw takes before building reels.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const ff=process.env.FFMPEG||'ffmpeg'
const names=["Jensen","Paul","Jared","AOC","Tim","Mark","Sugarbear","Crotch"]
const lines=names.map(()=>[])
require('../src/tableTalk.json').forEach((scene,i)=>scene.forEach(([seat,text],j)=>{
 if(text)lines[seat].push('felt'+i+'_'+j)
}))
const cues=[
 [[0,4.51],[4.91,8]],
 [[0,2.7],[3.56,6.2],[6.72,11.68],[12.24,13.55],[14.39,17.8]],
 [[0,2.9],[3.8,8.2],[9.05,12.01],[12.74,17.08]],
 [[0,3.9],[4.49,5.9],[6.55,8.33],[8.82,11.26],[11.87,14.15],[14.68,16.35],[16.74,21.12]],
 [[0,3.03],[4.3,8.13],[8.44,12.79],[14.21,16.94],[17.28,19.78]],
 [[0,4.66],[5.24,7.53],[7.85,10],[10.5,12.28]],
 [[0.18,2.75],[3.58,7.96],[8.3,11.19],[11.62,14.64]],
 [[0,2.36],[3.67,5.67],[6.57,9.76]]
]
const door=[['selected',17.13,18.50],['selected',2.42,4.77],['selected',29.414,31.383],['ref3',.071,3.31],
 ['14',.08,2.09],['15',0,2.21],['16',0,2.44],['17',.21,2.94]]
const asset=key=>'assets/poker/'+key+'.mp3'
function cut(key,roll,start,end){
 const effects=['highpass=f=76','loudnorm=I=-19:TP=-3.5:LRA=8','aresample=32000',
  'afade=t=in:d=0.013','areverse','afade=t=in:d=0.024','areverse']
 // Shorten the pause before “than” to fit the pan. Preserve pitch and speech tempo.
 if(key==='seat3')effects.unshift('atrim=end=3.24,asplit[a][b];[a]atrim=end=1.98[a1];[b]atrim=start=2.26,asetpts=PTS-STARTPTS[b1];[a1][b1]concat=n=2:v=0:a=1')
 execFileSync(ff,['-loglevel','error','-y','-ss',String(start),'-t',String(end-start),'-i','temp/voices/'+roll+'.wav',
   '-map_metadata','-1','-af',effects.join(','),'-ac','1','-ar','32000','-b:a','80k',asset(key)])
}
if(process.argv.includes('--cut')){
 for(const [seat,list] of lines.entries()){
   if(list.length!==cues[seat].length)throw Error(names[seat]+' cue count changed')
   list.forEach((key,j)=>cut(key,seat,...cues[seat][j]))
   cut('seat'+seat,...door[seat])
 }
}
const dest=process.env.REELS||'temp/Seven-of-Spades-Voices'
fs.mkdirSync(dest,{recursive:true})
fs.copyFileSync('assets/poker/CREDITS.md',path.join(dest,'CREDITS.md'))
const pcm=['-ac','1','-ar','32000','-f','s16le']
function reel(name,keys){
 const audio=[]
 for(const key of keys){
   const data=execFileSync(ff,['-loglevel','error','-i',asset(key),...pcm,'pipe:1'])
   if(data.length<32000||key.startsWith('seat')&&data.length>3*64000)throw Error(key+' missing or wrong duration')
   audio.push(data,Buffer.alloc(23040))
 }
 execFileSync(ff,['-loglevel','error','-y',...pcm,'-i','pipe:0','-b:a','112k',
   '-metadata','album=Seven of Spades','-metadata','title='+name,path.join(dest,name+'.mp3')],{input:Buffer.concat(audio)})
}
reel('Opening',names.map((_,i)=>'seat'+i))
names.forEach((name,i)=>reel('0'+(i+1)+'-'+name,['seat'+i,...lines[i]]))
console.log('Prepared',lines.flat().length,'lines,',names.length,'intros and the audition reels in',dest)
