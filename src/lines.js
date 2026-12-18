import {hush,speak,vocalFrame} from './audio.js'

// Cut points exclude the pauses between takes. One clip at a time,
// with a matching subtitle even when sound has been switched off.
export const lines={
 gurgle:[0,3.95,'[Sobbing, then gurgling for breath]','sob'],
 price:[0,5.31,'Ten grand for a wiper blade. That’s the friends and family price!'],
 sales:[6.08,8.34,'All sales are final, buddy!'],
 broke:[9.05,12.68,'You want a second opinion? You’re broke!'],
 shop:[13.31,14.71,'Get outta my shop!'],
 hurt:[15.48,17.94,'Ow! What the hell, man?'],
 refund:[18.57,20.94,'Wait! Wait! I’ll give it back!'],
 mercy:[21.52,24.25,'Crotch, please! Don’t kill me!'],
 sorry:[24.97,28.91,'[Sobbing] I’m sorry… I’m so sorry.'],
 cry:[29.33,34.04,'[Crying] Please…'],
 panic:[34.25,36.72,'No! Get that thing away from me!']
}
export const lastWords={
 banjo:[0,4.34,'You hear that banjo? That’s your ride, boy.','gloat'],
 canoe:[4.91,8.86,'I told you, Crotch. Shoulda stayed in the canoe.','gloat'],
 valley:[9.18,13.68,'They’ll dam this whole valley. Who’s gonna find you then?','gloat'],
 delivery:[13.91,18.37,'Deliverance? Hell, son, we charge extra for that.','gloat'],
 brakes:[18.78,23.44,'All that squealin’… and it wasn’t even your brakes.','gloat']
}
export const heroLines={
 cuts:[0,3.94,'I’ll shove $10,000 up your ass so hard you shit papercuts!'],
 savvy:[4.34,6.41,'Another Savvy Crotch move!'],
 clock:[6.97,10.85,'Hey, Earl! You charge by the hour? Start the damn clock!'],
 blade:[11.31,14.21,'It was a wiper blade, you thieving son of a bitch!'],
 warranty:[14.45,17.48,'You hear that, Earl? That’s your warranty running out.'],
 cash:[17.79,20.72,'You wanted cash? Here’s your fucking change!'],
 receipt:[21.01,22.8,'Keep the receipt, asshole.']
}
const jabs=['cuts','clock','blade','warranty','cash']
// Gesture accents use seconds from the start of each recorded line.
const gestures={
 cuts:['point',.56,1.37,2.5,3.42],
 clock:['palm',.4,1.39,2.95,3.51],
 blade:['point',.59,1.15,2.54],
 warranty:['palm',.78,1.87,2.77],
 cash:['fist',.82,1.86,2.38],
 savvy:['fist',.79,1.52],
 receipt:['palm',.33,1.22]
}
function gestureFor(id,t,length){
 const [pose,...accents]=gestures[id]
 const weight=Math.min(1,Math.max(0,t/.32),Math.max(0,(length-t)/.39))
 const beat=accents.reduce((n,at)=>Math.max(n,Math.exp(-(((t-at)/.16)**2))),0)
 return {pose,weight:weight*weight*(3-2*weight),beat}
}
const silent={mouth:0,cry:0,hero:false}
export function voiceTrack(caption){
 let line='',elapsed=0,next=[],cool=0,mouth=0,buffered=false,intro=false,rant=0
 let jab=0,delay=0,quipLock=0
 const words=caption.querySelector('span'),name=caption.querySelector('b')
 const leading=()=>!!heroLines[line||next[0]]
 function stop(){
   line='';hush();next=[];mouth=0;caption.hidden=true;delay=0
 }
 function reset(){
   stop();intro=false;cool=0;rant=jab=quipLock=0
 }
 function silenceEarl(){
   if(leading())next=next.filter(id=>heroLines[id])
   else stop()
 }
 function queue(...ids){
   // A reply can follow the hero without talking over him.
   if(leading()){next=[...next.filter(id=>heroLines[id]),...ids];return}
   stop();next=ids
 }
 function taunt(s,range){
   if(leading()||s.bagging||s.vault)return false
   const id=s.dead?'receipt':jabs[jab++%jabs.length]
   const reply=!s.night&&!s.dead&&range<12?(s.enemyHP<=45?'cry':s.alert?'shop':'broke'):null
   stop();next.push(id)
   if(reply)next.push(reply)
   return true
 }
 function wrench(s){
   const reply=s.dead||s.night?[]:[s.enemyHP<=50?'mercy':'refund',s.blows>1?'cry':'gurgle']
   if(quipLock>0){
     if(reply.length)queue(...reply)
     return
   }
   stop()
   // Let the attack transient through before the quip. A second strike
   // in the same exchange never restarts the phrase mid-word.
   delay=.139;quipLock=5.6;next=['savvy',...reply]
 }
 function update(s,dt,range,pan){
   cool=Math.max(0,cool-dt);quipLock=Math.max(0,quipLock-dt)
   if(s.dead){
     if(!leading()){if(line||next.length)stop();return silent}
     if(next.length)silenceEarl()
   }
   if(delay>0){delay-=dt;if(delay>0)return silent}
   if(!s.night&&s.zone!=='Lucky 7 Pawn'&&!intro&&range<14.5&&!line&&!s.alert&&!s.bagging&&!next.length){
     intro=true;queue('price')
   }
   if(!s.night&&!line&&!next.length&&!cool&&s.alert&&range<13&&s.lost<.24&&!s.bagging){
     queue(s.enemyHP<=40?['mercy','cry','refund'][rant++%3]:['broke','shop','sales'][rant++%3])
   }
   if(!line&&next.length){
     line=next.shift();elapsed=0;intro=true
     const hero=!!heroLines[line]
     const [from,until,quote,track]=heroLines[line]||lines[line]
     buffered=!!speak(from,until,pan,range,hero,track)
     caption.hidden=false;words.textContent=quote;cool=until-from+4.25
     name.textContent=hero?'CROTCH':'EARL'
     caption.classList.toggle('heroLine',hero)
   }
   if(!line)return silent
   const hero=!!heroLines[line]
   const frame=buffered?vocalFrame():null
   elapsed=frame?.t??(elapsed+dt)
   const [start,end]=heroLines[line]||lines[line]
   const gesture=hero?gestureFor(line,elapsed,end-start):null
   const want=frame?.mouth??(.51+.31*Math.sin(elapsed*23)+.14*Math.cos(elapsed*37))
   mouth+=(want-mouth)*(1-Math.exp(-dt*29))
   const cry=line==='gurgle'?1.27:line==='cry'||line==='sorry'?1:line==='mercy'||line==='refund'?.5:0
   if(frame?.done||elapsed>end-start){
     line='';caption.hidden=true;hush()
   }
   return {mouth,cry,hero,gesture}
 }
 return {queue,stop,reset,taunt,wrench,silenceEarl,update,get line(){return line}}
}
