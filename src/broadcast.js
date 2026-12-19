import {clamp} from './graphics.js'
import {tvLine,crowdReaction,bandMix} from './audio.js'
const outcome=[4.01,2.32,4.26]
const colors=['#ff781e','#ffcc36','#ff781e']
export function programming(s,people,p){
 const minute=Math.floor(s.air/60),index=minute%3,position=s.air%60
 const match=position>=15&&position<22.6,ad=position>=41&&position<48.2
 const offset=match?position-15:ad?position-41:0
 const reaction=match&&offset>=outcome[index]&&s.alarm===null
 const current=(match?'game':ad?'ad':'feed')+minute
 const play=s.channel!==current
 const distant=p.x>7||p.x< -8&&p.z<0
 const volume=distant?.21:.84
 if(play){
   if(match&&!s.concert)tvLine('stadium'+index,volume,0,1,0,offset)
   if(ad&&s.alarm===null&&!s.concert)tvLine('ad'+index,volume*1.49,0,1,.3)
   s.channel=current
 }
 if(reaction&&!s.program?.reaction&&!s.concert){
   const present=people.filter(a=>!a.dead&&a.target&&a.pos.x<7&&!(a.pos.x< -8&&a.pos.z<0))
   crowdReaction(index,present.length,5)
 }
 const dx=-10.7-p.x,dz=8.9-p.z,d=Math.hypot(dx,dz)
 bandMix(s.air,s.concert?0:clamp((Math.cos(s.yaw)*dx+Math.sin(s.yaw)*dz)/Math.max(1,d),-.84,.84),
   s.concert?2.71:(s.alarm!==null?.035:s.subtitle||ad||match||s.scene?.57:1.79)*(distant?.34:1)/(1+.095*d),distant&&!s.concert)
 for(const a of people){
   a.reaction=0
   if(!a.dead&&!a.cop&&!a.staff&&!a.moving&&match&&a.pos.x<7&&(a.pos.x>-8||a.pos.z>0)&&s.alarm===null&&!a.inviting){
     a.angle=Math.atan2(-a.pos.x,-6.74-a.pos.z)
     if(reaction)a.reaction=a.target===(index===1)?1:-1
   }
 }
 s.program={match,ad,index,offset,reaction,position}
}

export function highlights(tex){
 const ads=tex.commercial.image
 const stills=[]
 const videos=ASSETS.replays.map((url,i)=>{
   const el=document.createElement('video')
   el.addEventListener('loadeddata',()=>{
     const image=document.createElement('canvas')
     image.width=768;image.height=432
     image.getContext('2d').drawImage(el,0,0,768,432)
     stills[i]=image
   },{once:true})
   el.playsInline=true;el.muted=true;el.preload='auto';el.src=url
   return el
 })
 let current=null
 function stop(){
   if(current)current.pause()
   current=null
 }
 function paint(c,program){
   if(!program)return false
   const {index,offset,match,ad,reaction}=program
   if(!match&&current)stop()
   if(match){
     const vid=videos[index]
     if(current!==vid||vid.paused&&!vid.ended){
       current=vid
       if(vid.readyState>0)vid.currentTime=offset
       vid.play().catch(()=>{})
     }
     if(vid.readyState<2)return false
     if(Math.abs(vid.currentTime-offset)>.47&&!vid.seeking)vid.currentTime=offset
     c.drawImage(vid,0,0,896,504)
     c.fillStyle='#10101ad9';c.fillRect(24,409,770,70)
     c.fillStyle=colors[index];c.fillRect(24,409,12,70)
     c.font='41px Strong';c.fillStyle='#fff2d8'
     c.fillText(reaction?['TOUCHDOWN  /  TENNESSEE','TOUCHDOWN  /  IOWA','FIELD GOAL  /  TENNESSEE'][index]:'REPLAY    •    IOWA   vs.   TENNESSEE',55,458)
     return true
   }
   if(ad){
     const pack=offset>=4.55,k=pack?3:index
     const w=ads.width/2,h=ads.height/2
     c.drawImage(ads,(k%2)*w+1,Math.floor(k/2)*h+1,w-2,h-2,0,0,896,504)
     const flare=1-clamp(Math.abs(offset-4.55)*7,0,1)
     c.save();c.translate(55,428);c.rotate(-.082)
     const title=pack?'SUNNY HOUND':["SERVE IT COLD!","COAST TO COAST!","DEEP END!"][index]
     c.globalAlpha=clamp((offset-(pack?4.55:.59))*4,0,1)
     c.font='italic 89px Display';c.lineWidth=13;c.strokeStyle='#b91979';c.fillStyle='#fff248'
     c.strokeText(title,0,0,749);c.fillText(title,0,0,749);c.restore()
     c.fillStyle='rgba(255,255,244,'+flare+')';c.fillRect(0,0,896,504)
     c.fillStyle='#13082132'
     for(let y=0;y<504;y+=5)c.fillRect(0,y,896,2)
     c.fillStyle='#f3dfff65';c.fillRect(0,(offset*204)%504,896,3)
     c.font='27px Strong';c.fillStyle='white';c.fillText('SUNNY HOUND    /    LAGER     •     199'+(3+index),35,476)
     return true
   }
   const now=program.position,which=(index+Math.floor(now/9))%3
   if(!stills[which])return false
   c.drawImage(stills[which],0,0,896,504)
   const title=['RUSHING YARDS','PASS COMPLETIONS','FIELD GOALS'][which]
   const stats=[['112','146'],['17/26','21/30'],['1/2','2/2']][which]
   const f=clamp(now%9*2.5,0,1)
   c.save();c.translate(0,167*(1-f))
   c.fillStyle='#0a0d17eb';c.fillRect(31,307,835,159)
   c.fillStyle='#fcbe2a';c.fillRect(31,358,412,108)
   c.fillStyle='#df500f';c.fillRect(443,358,423,108)
   c.fillStyle='#fff';c.font='35px Strong';c.fillText('4TH     /     17   IOWA      •      TENNESSEE   21',52,345)
   c.fillStyle='#ffdbc2';c.fillText(title,595,345,248)
   c.fillStyle='#110e0a';c.font='61px Strong';c.fillText('IOWA',58,431)
   c.font='65px Display';c.fillText(stats[0],261,435,151)
   c.fillStyle='#fff';c.font='61px Strong';c.fillText('VOLS',476,431)
   c.font='65px Display';c.fillText(stats[1],674,435,168)
   c.restore()
   c.fillStyle='#171426d5';c.fillRect(49,41,176,49)
   c.font='28px Strong';c.fillStyle='#ffe3b3';c.fillText('GAME DAY',77,75)
   return true
 }
 return {paint,stop}
}
