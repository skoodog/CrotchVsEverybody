import {infectedVoice} from './growl.js'
import {speaker} from './tuner.js'
// Synthesize a rain bed, baritone strings, impacts and reports locally.
let audio,bus,enabled=true,noise,at=0,track=true
export function wake(dry=false){
 if(!window.AudioContext)return
 if(audio){if(audio.state==='suspended')audio.resume();return}
 audio=new AudioContext()
 bus=audio.createGain();bus.gain.value=enabled?.43:0
 const safety=audio.createDynamicsCompressor()
 safety.threshold.value=-7;safety.knee.value=5;safety.ratio.value=9;safety.attack.value=.002;safety.release.value=.15
 bus.connect(safety).connect(audio.destination)
 throat=infectedVoice(audio,bus,clips)
 loadTakes()
 noise=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 if(dry===true)return
 if(ASSETS.radio){
   const raw=atob(ASSETS.radio.split(',')[1])
   const data=Uint8Array.from(raw,c=>c.charCodeAt(0))
   audio.decodeAudioData(data.buffer).then(take=>{radio=speaker(audio,take,bus)})
 }
 for(let [freq,gain] of [[410,.2],[3300,.048]]){
  const buffer=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain()
  filter.frequency.value=freq;g.gain.value=gain;buffer.buffer=noise;buffer.loop=true
  buffer.connect(filter).connect(g).connect(bus);buffer.start()
 }
 let step=0
 setInterval(()=>{
  if(!enabled||audio.state!=='running'||!track||document.hidden)return
  const f=[73.42,110,146.83,174.61,220,146.83,110,82.41,65.41,98,130.81,164.81,196,164.81,130.81,98][step%16]
  if(step%4===0)note(f*.5,.12,2.7,'sine',.1)
  if(step%4!==3){note(f,.073,1.8,'triangle');note(f*2.006,.052,1.35,'sine',.015)}
  if(step%8===6)note(293.66,.037,2.3,'triangle',.09)
  step++
 },430)
}
export function music(on){track=on}
export function toggle(){enabled=!enabled;wake();if(!enabled){hush();muteGrowl();silenceRoom()};if(bus)bus.gain.setTargetAtTime(enabled?.43:0,audio.currentTime,.025);return enabled}
function note(f,vol,dur,type='sine',delay=0,end=f){
 if(!audio||!enabled)return
 const g=audio.createGain(),n=audio.createOscillator(),t=audio.currentTime+delay
 n.frequency.setValueAtTime(f,t);n.frequency.exponentialRampToValueAtTime(end,t+dur);n.type=type
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+dur)
 n.connect(g).connect(bus);n.start(t);n.stop(t+dur)
}
function puff(freq,volume,duration,delay=0){
 if(!audio||!enabled)return
 let t=audio.currentTime+delay
 const n=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain()
 filter.frequency.value=freq
 g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 n.buffer=noise;n.connect(filter).connect(g).connect(bus);n.start(t,Math.random());n.stop(t+duration)
}
export function sfx(name){
 switch(name){
  case 'door':puff(520,.63,.22);note(91,.52,.31,'sine',0,29);puff(1850,.18,.14,.054);break
  case 'knock':
    for(const t of [0,.157,.392]){puff(327,.32,.127,t);note(119,.4,.103,'sine',t,62)}
    break
  case 'shuffle':
    for(let i=0;i<9;i++){puff(3250+i*78,.105,.071,i*.034);note(420,.041,.048,'triangle',i*.034,167)}
    break
  case 'betChip':
    for(let i=0;i<3;i++){note(1041+i*179,.079,.081,'sine',i*.044,825+i*114);puff(2345,.12,.062,i*.044)}
    break
  case 'fold':puff(1753,.093,.19);puff(3797,.063,.161,.068);break
  case 'cash':
    for(const [j,f] of [330,415,495,660].entries())note(f,.126,.53,'triangle',j*.096,f*1.002)
    break
  case 'pick':
    for(const [i,hz] of [392,494,587,784].entries()){
      note(hz,.16,.48,'triangle',i*.113,hz*.998);note(2*hz,.058,.22,'sine',i*.113)
    }
    break
  case 'shutter':
    puff(6100,.42,.061);puff(3230,.31,.09,.091);note(1280,.096,.13,'sine',.11,710);break
  case 'embers':
    puff(223,.81,1.17);puff(810,.72,1.36);note(111,.47,.49,'sine',0,37)
    for(let k=1;k<9;k++)puff(1700+283*k,.29,.052,.034*k*k)
    break
  case 'scrape':puff(1650,.51,.54);puff(440,.89,.37);note(162,.32,.26,'triangle',0,43);break
  case 'scan':
    note(494,.15,.32,'sine',0,988);note(988,.08,.43,'sine',.058,1174)
    puff(1700,.14,.34);break
  case 'liftDrop':
    puff(1750,.81,.52);note(64,.71,.82,'sine',0,26)
    for(const f of [164,263,371,508])note(f,.14,1.12,'triangle',.04,f*.98)
    clip('sob',2.06,3.93,1.42,.89,.126)
    break
  case 'quiet':
    puff(980,.47,.109);note(284,.42,.15,'sine',0,79);puff(4450,.27,.051,.065)
    note(1380,.075,.091,'triangle',.071,783);break
  case 'swing':puff(358,.33,.196);puff(1103,.17,.12,.063);break
  case 'blade':puff(2012,.22,.209);note(1870,.069,.39,'sine',0,899);break
  case 'cut':puff(2120,.52,.33);puff(490,.76,.205);note(179,.45,.22,'sine',0,37);break
  case 'saw':
    for(let i=0;i<6;i++){
      note(106+i*19,.108,.182,'sawtooth',i*.04,154+i*21)
      puff(2380,.184,.11,i*.04)
    }
    break
  case 'wakeDead':
    note(92,.49,2.5,'sine',0,27);note(123,.15,1.95,'triangle',.53,68)
    puff(323,.49,2.26,.23);puff(1310,.19,.63,1.33)
    for(let j=0;j<5;j++)note(73+11*j,.17,.83,'triangle',1.62,39+14*j)
    break
  case 'deadHit':
    puff(890,.77,.31);note(122,.36,.48,'triangle',0,34);break
  case 'sniff':
    for(const t of [0,.32,1.09,1.55,2.04]){
      puff(1210,.21,.24,t);puff(2190,.16,.15,t+.08);note(93,.05,.29,'triangle',t,171)
    }
    break
  case 'snarl':
    note(78,.18,.63,'sine',0,43)
    puff(550,.53,.88);puff(2471,.25,.38,.17);break
  case 'lunge':
    puff(1254,.43,.62);note(179,.16,.58,'triangle',0,47);break
  case 'plunge':puff(940,.35,.95);note(132,.25,1.03,'triangle',0,22);break
  case 'bus':
    puff(526,.72,.57);note(83,.46,.61,'sine',0,22)
    for(const f of [196,247])for(const t of [.12,.45])note(f,.082,.61,'sawtooth',t,f*.98)
    puff(3100,.39,1,.64)
    for(const [i,f] of [196,247,294,392,494,587,784].entries())note(f,.22,1.4,'triangle',.79+.105*i)
    break
  case 'hover':puff(2600,.19,.056);note(226,.12,.07,'triangle');break
  case 'click':puff(730,.62,.14);note(135,.29,.29,'sine',0,41);break
  case 'glass':
    puff(6600,.56,.34);puff(2900,.49,.55,.09)
    for(let i=0;i<19;i++)note(1280+Math.random()*4140,.032+Math.random()*.029,.23+Math.random()*.26,'sine',Math.random()*.68)
    break
  case 'case':note(2890,.037,.178,'sine');note(4103,.024,.13,'sine',.068);break
  case 'brace':puff(1370,.24,.29);puff(530,.36,.18,.09);note(103,.11,.14,'sine',.07,44);break
  case 'sheet':puff(4500,.41,.091);note(852,.23,.234,'sine',.012,650);note(199,.37,.26,'triangle',.011,112);break
  case 'chip':puff(2100,.53,.16);puff(4110,.22,.071,.052);break
  case 'land':puff(520,.56,.31);note(91,.31,.193,'sine',0,56);break
  case 'foot':puff(880,.22,.14);puff(3190,.06,.22,.03);break
  case 'enemy':puff(2050,.82,.32);note(125,.5,.36,'triangle',0,46);break
  case 'gun':case 'shotgun':{
    const r=name==='gun'?1:1.5
    puff(4900,1.27,.25*r);puff(810,1.25,.57*r);note(168,.84,.23*r,'triangle',0,46)
    puff(1580,.39,.5,.12);puff(967,.26,.5,.25);break
  }
  case 'crash':puff(4500,1.7,.5);puff(600,2,1.9);note(102,1,1.34,'triangle',0,22)
    for(let i=0;i<12;i++)note(560+Math.random()*2200,.09,.24,'triangle',.2+Math.random()*.5)
    break
  case 'hit':puff(551,.89,.35);note(96,.66,.24,'sine',0,43);note(734,.07,.45,'triangle');break
  case 'miss':puff(922,.34,.37);break
  case 'pump':
    puff(3100,.43,.21);note(322,.15,.086,'triangle',.015,134)
    puff(2600,.37,.149,.164);note(552,.091,.13,'triangle',.167,340);break
  case 'shell':puff(3900,.26,.082);note(669,.074,.094,'triangle',.022,260);break
  case 'reload':puff(3800,.37,.17);puff(2400,.29,.16,.34);note(401,.1,.08,'triangle',.34);break
  case 'ring':for(let i=0;i<3;i++)note(981,.11,.39,'sine',i*.22);break
  case 'win':for(let i of [0,1,2,3])note([73.42,110,146.83,220][i],.29,2.1,'triangle',i*.19);break
 }
}

// Standalone, local takes. Decode once on the first user gesture. Dialogue
// has a single interruptible channel, separate from the overlapping impacts.
const clips={}
let loadingTakes,throat
export function growl(...args){return enabled?throat?.mix(...args)||0:0}
export function muteGrowl(){throat?.stop()}
let dialogue=null,hitIndex=0
export function loadTakes(){
 if(!audio)return
 return loadingTakes??=Promise.all((ASSETS.bar?[...Object.keys(ASSETS.crowd),'smash']:['crotch','earl','smash','gloat','sob','moan','pant','shriek',...Object.keys(ASSETS.crowd||{})]).map(async key=>{
   if(!clips[key]){
     const raw=atob((ASSETS.crowd?.[key]||ASSETS[key]).split(',')[1])
     const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
     clips[key]=await audio.decodeAudioData(bytes.buffer)
   }
 }))
}
export function hush(){
 if(dialogue){
   const {node,gain}=dialogue,t=audio.currentTime
   gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(.0001,t,.009)
   node.stop(t+.045);dialogue=null
 }
}
function clip(name,at,end,volume,rate=1,delay=0,pan=0){
 if(!audio||!clips[name]||!enabled)return
 const node=audio.createBufferSource(),gain=audio.createGain(),stereo=audio.createStereoPanner()
 node.buffer=clips[name];node.playbackRate.value=rate;stereo.pan.value=pan
 const t=audio.currentTime+delay
 gain.gain.value=volume
 node.connect(gain).connect(stereo).connect(bus)
 node.start(t,at,end-at)
 return {node,gain,start:t,at,end,volume}
}
export function speak(from,until,pan,range,hero=false,track='earl'){
 hush()
 const gain=track==='sob'?1.24:track==='gloat'?1.84:2.13
 dialogue=hero?clip('crotch',from,until,1.85):clip(track,from,until,gain/(1+range*.038),1,0,pan*.45)
 return dialogue
}
export function vocalFrame(){
 if(!dialogue)return null
 const {start,at,end,node}=dialogue
 const t=audio.currentTime-start
 if(t>end-at){dialogue=null;return {done:true}}
 const buffer=node.buffer.getChannelData(0)
 const pos=Math.floor((at+Math.max(0,t))*node.buffer.sampleRate)
 let sum=0
 for(let j=0;j<640;j+=5)sum+=Math.abs(buffer[pos+j]||0)
 return {done:false,mouth:Math.min(1,sum*.093),t}
}
const hits=[.398,1.008,1.765,2.504,3.174,3.957]
export function crunch(zone,heavy=false){
 // Start on the contact frame. Pair a distinct pitched crack with the
 // low thump, then add short irregular snaps and a decaying metal ring.
 const i=hitIndex++%hits.length
 const k=[.81,.6,.71,.53,.62,.74][i]*(heavy?.83:1)
 const soft=zone==='gut'||zone==='groin'
 const rate=soft?.84:1
 clip('smash',hits[i],hits[i]+.28,2.34,k*rate)
 const second=hits[(i+3)%6]
 clip('smash',second,second+.235,1.62,k*.53,.033+.014*Math.random())
 note(161+12*i,.94,.244,'sine',0,41)
 puff(548,1.4,.246);puff(3840,.82,.101)
 for(let j=0;j<(heavy?10:6);j++){
   const when=.018+.016*j+Math.random()*.019
   puff(1080+Math.random()*3280,.44+Math.random()*.24,.023+Math.random()*.044,when)
   note(320+Math.random()*460,.15,.036,'triangle',when,97)
 }
 if(!soft)note(1440+i*53,.093,.271,'sine',.009)
 return i
}
export function crinkle(){
 for(let j=0;j<14;j++)puff(3350+4600*Math.random(),.09+.18*Math.random(),.011+Math.random()*.082,.017*j)
}

let radio=null
export function tune(distance,side,blocked,dialogue,phase){
 return radio?.position(distance,side,blocked,dialogue,phase)
}
export function quietBay(){radio?.quiet()}

// Shared mix for the sedan. Two firing harmonics follow load and gear,
// with band-limited tyre hiss under the rain. Stop all loops on pause.
let motor
export function engine(speed,throttle=0,slip=0){
 if(!audio)return
 const t=audio.currentTime
 if(speed==null){
   if(!motor)return
   motor.gain.gain.setTargetAtTime(0,t,.024)
   for(const o of motor.sources)o.stop(t+.14)
   motor=null
   return
 }
 if(!motor){
   const gain=audio.createGain(),filter=audio.createBiquadFilter(),spray=audio.createGain()
   const sources=[audio.createOscillator(),audio.createOscillator(),audio.createBufferSource()]
   gain.gain.value=0;gain.connect(bus)
   filter.frequency.value=260;filter.connect(gain)
   sources[0].type='triangle';sources[1].type='sawtooth'
   sources[0].connect(filter);sources[1].connect(filter)
   const road=audio.createBiquadFilter()
   road.type='bandpass';road.frequency.value=1260;road.Q.value=.51
   sources[2].buffer=noise;sources[2].loop=true
   sources[2].connect(road).connect(spray).connect(gain)
   spray.gain.value=0
   for(const o of sources)o.start()
   motor={gain,filter,sources,spray}
 }
 const {gain,filter,sources,spray}=motor
 const pulse=32+throttle*11+speed*5.5-(speed>10?22:0)-(speed>19?26:0)
 sources[0].frequency.setTargetAtTime(pulse,t,.085)
 sources[1].frequency.setTargetAtTime(pulse*1.509,t,.072)
 filter.frequency.setTargetAtTime(165+speed*7+throttle*185,t,.08)
 spray.gain.setTargetAtTime(speed*.062+slip*1.28,t,.057)
 gain.gain.setTargetAtTime(.094+throttle*.043+speed*.0018,t,.055)
}

const activeParty=new Set()
export function quietParty(){
 for(const node of activeParty)node.stop()
 activeParty.clear()
}
export function barVoice(key,pan=0,rate=1){
 quietParty()
 function take(k,delay,side,gain,pitch){
   const line=clip(k,0,clips[k]?.duration||1,gain,pitch,delay,side)
   if(line){
     activeParty.add(line.node)
     line.node.onended=()=>activeParty.delete(line.node)
   }
 }
 if(key!=='chant'){
   take(key,0,pan,1.68,rate)
   return (clips[key]?.duration||3.7)/rate
 }
 // An original seven-beat stand chant, harmonized across the two sides of the bar.
 for(const [i,word] of ['hey','go','home','corn','boy','go','vols'].entries()){
   const beat=[0,2,3,4,5,7,8][i]*.385
   const pitch=2**([3,5,3,0,-2,0,3][i]/12)
   for(let j=0;j<4;j++)take(word+(j%2?'ZiraM':'MarkM'),beat+.041*j,(j-1.5)*.48,.58,pitch*(.945+j*.034))
 }
 for(let i=0;i<10;i++){
   note(i%2?157:81,.29,.22,'sine',.385*i,41)
   if(i%2)puff(4200,.39,.144,.385*i)
 }
 return 4.25
}
export function barBed(cheer,alert){
 puff(1000,cheer?.64:.14,2.27)
 if(alert)note(712,.098,1.31,'sine',0,984)
 else if(cheer){puff(2650,.32,.82);note(1680,.023,.28,'sine',.19,1960)}
}

let ensemble,setList
// Four beats of pickup twice, the complete featured track and an instrumental
// break. Compose at playback sample rate once so pause/resume preserves the bar.
function liveSet(){
 if(setList)return setList
 const song=clips.feature,bridge=clips.band
 const pickup=Math.round(8*60/108*audio.sampleRate)
 const length=pickup*3+song.length
 const set=audio.createBuffer(2,length,audio.sampleRate)
 const vocals=[]
 for(let side=0;side<2;side++){
   const out=set.getChannelData(side),src=song.getChannelData(side%song.numberOfChannels),instrumental=bridge.getChannelData(0)
   for(let j=0;j<pickup;j++)out[j]=instrumental[j]*.62*Math.min(1,(pickup-j)/2300,j/440)
   for(let j=0;j<src.length;j++)out[j+pickup]=src[j]*2.46*Math.min(1,(src.length-j)/2000,j/450)
   for(let j=0;j<pickup*2;j++)out[j+pickup+src.length]=instrumental[j+pickup]*.61*Math.min(1,(pickup*2-j)/2500,j/340)
   if(side===0){
     const window=Math.floor(audio.sampleRate/48)
     for(let i=0;i<src.length;i+=window){
       let power=0
       for(let j=i;j<Math.min(i+window,src.length);j+=4)power+=src[j]*src[j]
       vocals.push(Math.min(1,Math.max(0,(Math.sqrt(power*4/window)-.023)*12)))
     }
   }
 }
 return setList={set,vocals,offset:pickup/audio.sampleRate,duration:song.duration}
}
export function bandClock(t){
 const offset=setList?.offset??8*60/108,duration=setList?.duration??45.87
 const clock=ensemble?audio.currentTime-ensemble.start:t
 const local=(clock%(duration+offset*3))-offset
 const active=local>=0&&local<duration
 const beat=active?(local-.192)*104.2/60:clock*108/60
 const sung=active&&local<43.8&&!(local>10.72&&local<13.42)&&!(local>29.6&&local<32.6)&&!(local>36.2&&local<39.74)
 return {local,active,beat,voice:sung?(setList?.vocals[Math.floor(local*48)]||0):0}
}
const television=new Set()
export function silenceRoom(){
 quietParty()
 for(const n of television)n.stop()
 television.clear()
 if(ensemble){ensemble.source.stop();ensemble=null}
}
export function bandMix(t,pan,level,muffled){
 if(!enabled||!audio||!clips.band||!clips.feature)return
 if(!ensemble){
   const source=audio.createBufferSource(),gain=audio.createGain(),side=audio.createStereoPanner(),filter=audio.createBiquadFilter()
   source.buffer=liveSet().set;source.loop=true
   gain.gain.value=0;source.connect(filter).connect(side).connect(gain).connect(bus)
   source.start(0,t%source.buffer.duration)
   ensemble={source,gain,side,filter,start:audio.currentTime-t}
 }
 const at=audio.currentTime
 ensemble.side.pan.setTargetAtTime(pan,at,.14)
 ensemble.filter.frequency.setTargetAtTime(muffled?670:8700,at,.22)
 ensemble.gain.gain.setTargetAtTime(level,at,.15)
}
export function tvLine(k,vol=1,pan=0,rate=1,delay=0,skip=0){
 const sound=clip(k,skip,clips[k]?.duration||1,vol,rate,delay,pan)
 if(!sound)return
 television.add(sound.node)
 sound.node.onended=()=>television.delete(sound.node)
}
export function crowdReaction(i,ia,tn){
 tvLine(['ref','catch','field'][i],1.22)
 const cheers=i===1?ia:tn,boos=i===1?tn:ia
 for(let j=0;j<cheers;j++)tvLine('yay',.74,i===1?-.51:.51,.82+.116*j,.18*j)
 for(let j=0;j<boos;j++)tvLine('boo',.63,i===1?.46:-.46,.79+.092*j,.16*j+.29)
}
export function lager(){
 for(let k=0;k<4;k++)note(271+k*48,.19,.29,'sine',.14*k,91)
 puff(970,.46,.68)
}

// The laugh is part of the cast performance. Only the phone siren is synthesized.
export function tableSound(){
 if(!audio||!enabled)return
 const at=audio.currentTime,len=1.92
 const filter=audio.createBiquadFilter(),pan=audio.createStereoPanner()
 filter.type='bandpass';filter.frequency.value=1230;filter.Q.value=1.06
 filter.connect(pan).connect(bus);pan.pan.value=-.48
 const node=audio.createOscillator(),g=audio.createGain()
 node.type='triangle'
 for(let k=0;k<=80;k++)node.frequency.linearRampToValueAtTime(975-333*Math.cos(k*.31),at+len*k/80)
 g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(.24,at+.04)
 g.gain.exponentialRampToValueAtTime(.001,at+len)
 node.connect(g).connect(filter);node.start(at);node.stop(at+len+.02)
 activeParty.add(node);node.onended=()=>activeParty.delete(node)
}
