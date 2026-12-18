// One source per layer. A pause or a headshot releases the entire voice,
// including a looped breath. On resume, use scene time to rejoin the take.
export function infectedVoice(ctx,bus,takes){
 const sources=new Map()
 const gain=ctx.createGain(),stereo=ctx.createStereoPanner(),air=ctx.createBiquadFilter()
 air.type='lowpass'
 gain.connect(air).connect(stereo).connect(bus)
 function release(id,fade=.019){
   const layer=sources.get(id)
   if(!layer)return
   const t=ctx.currentTime
   layer.level.gain.cancelScheduledValues(t)
   layer.level.gain.setTargetAtTime(.00001,t,fade*.29)
   layer.node.stop(t+fade)
   sources.delete(id)
 }
 function stop(){
   for(const id of sources.keys())release(id,.014)
 }
 function mix(voices,distance=0,pan=0,blocked=false){
   const t=ctx.currentTime
   gain.gain.setTargetAtTime((blocked?.6:1)/(1+distance*.101),t,.035)
   stereo.pan.setTargetAtTime(Math.max(-.89,Math.min(.89,pan)),t,.042)
   air.frequency.setTargetAtTime(blocked?1360:16400/(1+.052*distance),t,.058)
   for(const id of sources.keys())if(!voices.some(v=>v[0]===id))release(id,.046)
   let mouth=0
   for(const [id,take,age,volume,rate,offset=0,loop=false] of voices){
     const buffer=takes[take]
     if(!buffer||age<0)continue
     const pos=offset+age*rate
     if(!loop&&pos>=buffer.duration)continue
     let voice=sources.get(id)
     if(!voice){
       const node=ctx.createBufferSource(),level=ctx.createGain()
       node.buffer=buffer
       node.loop=loop
       node.loopStart=offset
       node.loopEnd=buffer.duration-.023
       node.playbackRate.value=rate
       level.gain.value=.0001
       node.connect(level).connect(gain)
       const point=loop?offset+age*rate%(node.loopEnd-offset):pos
       node.start(t,point)
       voice={node,level}
       sources.set(id,voice)
     }
     voice.level.gain.setTargetAtTime(volume,t,.019)
     voice.node.playbackRate.setTargetAtTime(rate,t,.065)
     const pcm=buffer.getChannelData(0)
     const at=Math.floor(buffer.sampleRate*(loop?offset+age*rate%(buffer.duration-.023-offset):pos))
     let sum=0
     for(let i=0;i<560;i+=7)sum+=Math.abs(pcm[at+i]||0)
     mouth=Math.max(mouth,Math.min(1,sum*.095))
   }
   return mouth
 }
 return {mix,stop}
}

// A narrow, higher register rides on a second, slower version of the
// scream. The vocal peaks just as the telegraphed leap leaves the ground.
export function calls(n,speed,dt){
 const a=n.age,v=[],phase=n.stage
 if(phase==='rise')v.push(['wake','moan',a,1.14,.84,.018])
 if(phase==='hunt'){
   if(speed>.12){
     n.run=(n.run||0)+dt
     v.push(['runner','pant',n.run,1.47,.83+.26*speed,1.075,true])
   }else n.run=0
   if(a>1.38){
     const cycle=Math.floor((a-1.38)/5.71)
     v.push(['groan'+cycle,'moan',(a-1.38)%5.71,.62,cycle%2?.93:.78])
   }
 }else n.run=0
 if(phase==='sniff')v.push(['inhale','pant',a,.79,.76],['scent','moan',a-1.19,.39,.68,1.61])
 if(phase==='windup')v.push(['growl','moan',a,1.09,.73,.34])
 if(phase==='windup'||phase==='pounce'||phase==='land'&&n.launched||phase==='drop'){
   const at=phase==='windup'?a-1.36:phase==='pounce'?a+.14:n.airTime+.14+a
   v.push(['cry','shriek',at,.91,.89],['chest','shriek',at-.038,.56,.61])
 }
 return v
}

export const snapTime=5.38
export function feeding(t){
 if(t>=snapTime)return []
 const voices=[]
 if(t<2.64)voices.push(['wheeze','pant',t-.91,.71,.81])
 if(t<4.49)voices.push(['choose','moan',t-1.77,1.07,.9,.02])
 if(t>=3.84)voices.push(['taste','pant',t-3.84,.9,.85,.32])
 if(t>=4.89)voices.push(['bite','shriek',t-4.89,.91,.82],['snarl','shriek',t-4.93,.62,.56])
 return voices
}
