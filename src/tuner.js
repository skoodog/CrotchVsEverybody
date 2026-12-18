// The supplied clip already loops on the beat. Its AAC edit leaves about
// 0.21 s of silence across the join. Continue the kick from two bars back
// across that short gap. Keep the vocal and the original period intact.
export function loopBuffer(ctx,take){
 const hz=take.sampleRate,n=take.length
 const song=ctx.createBuffer(1,n,hz),x=song.getChannelData(0)
 for(let ch=0;ch<take.numberOfChannels;ch++){
   const src=take.getChannelData(ch)
   for(let i=0;i<n;i++)x[i]+=src[i]/take.numberOfChannels
 }
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
 const at=s=>Math.round(s*hz)
 let band=0
 for(let j=-at(.17);j<=at(.233);j++){
   const t=j/hz,i=(n+j)%n
   const power=smooth((t+.129)/.031)*(1-smooth((t-.135)/.065))
   const sample=x[n+j-at(3.6)]
   band+=(1-Math.exp(-2*Math.PI*1630/hz))*(sample-band)
   x[i]=x[i]*(1-smooth((t+.115)/.066)*(1-smooth((t-.104)/.063)))+.71*band*power
 }
 return song
}
export function speaker(ctx,take,destination){
 const node=ctx.createBufferSource()
 node.buffer=loopBuffer(ctx,take);node.loop=true
 function eq(type,f,q,gain=0){
   const b=ctx.createBiquadFilter()
   b.type=type;b.frequency.value=f;b.Q.value=q;b.gain.value=gain;return b
 }
 const bass=eq('highpass',218,.87),mid=eq('peaking',1380,.86,4.7),cone=eq('lowpass',4110,.67)
 const grit=ctx.createWaveShaper()
 grit.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh(2.63*(i/512-1))*.64)
 const air=eq('lowpass',4900,.62)
 const gain=ctx.createGain(),pan=ctx.createStereoPanner()
 const meter=ctx.createAnalyser();meter.fftSize=512;meter.smoothingTimeConstant=.48
 const data=new Uint8Array(meter.frequencyBinCount)
 gain.gain.value=0
 node.connect(bass).connect(mid).connect(cone).connect(grit).connect(air).connect(meter).connect(gain).connect(pan).connect(destination)
 const delay=ctx.createDelay(.15),reflection=ctx.createGain()
 delay.delayTime.value=.068;reflection.gain.value=.157
 gain.connect(delay).connect(eq('lowpass',1910,.58)).connect(reflection).connect(destination)
 let started=false,epoch=0,pausedAt=null
 function position(distance,side,blocked,talking,phase=0){
   // Start on the approach to Bay 02. Subsequent visits hear the song
   // wherever the loop has reached, even after leaving the building.
   if(!started&&distance<12.8){
     const offset=phase%node.buffer.duration
     node.start(0,offset);started=true;epoch=ctx.currentTime-offset
   }
   const t=ctx.currentTime
   if(pausedAt!==null){
     epoch+=t-pausedAt;node.playbackRate.value=1;pausedAt=null
   }
   const distanceGain=Math.max(0,1-(distance/16.5)**2)/Math.sqrt(1+(distance/4.55)**2)
   const volume=1.59*distanceGain*(blocked?.22:1)*(talking?.325:1)
   gain.gain.setTargetAtTime(volume,t,talking?.046:.179)
   pan.pan.setTargetAtTime(.82*side,t,.063)
   air.frequency.setTargetAtTime(blocked?830:Math.max(1700,4930-190*distance),t,.13)
   meter.getByteFrequencyData(data)
   return {volume,started,playhead:started?(t-epoch)%node.buffer.duration:undefined,levels:[data[4],data[9],data[17],data[31]]}
 }
 function quiet(){
   gain.gain.setTargetAtTime(0,ctx.currentTime,.015)
   if(started&&pausedAt===null){
     pausedAt=ctx.currentTime;node.playbackRate.value=0
   }
 }
 return {position,quiet,node}
}
