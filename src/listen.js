import {wake,loadTakes,hush,speak,growl,muteGrowl,crunch,crinkle} from './audio.js'
import {lines,heroLines,lastWords} from './lines.js'
const buttons=document.querySelectorAll('#takes button,#heroTakes button')
const results=['quote','heroQuote'].map(id=>document.getElementById(id))
let version=0,timer=0
function stop(){
 clearTimeout(timer);hush();muteGrowl();version++
 for(const b of buttons)b.setAttribute('aria-pressed','false')
}
for(const button of buttons){
 button.onclick=async()=>{
   const index=Number(button.parentElement.id==='heroTakes')
   const result=results[index]
   results[1-index].textContent='Choose a take.'
   const cancel=button.getAttribute('aria-pressed')==='true'
   stop()
   if(cancel){result.textContent='Choose a take.';return}
   const active=version
   button.setAttribute('aria-pressed','true')
   wake(true);await loadTakes()
   if(version!==active)return
   const name=button.dataset.take
   let duration=.62
   if(name==='moan'||name==='pant'||name==='shriek'){
     const [text,seconds,rate]={moan:['Undead moan',4.16,.84],pant:['Runner’s breath',2.94,1.05],shriek:['Attack scream',2.18,.89]}[name]
     const voices=[[name,name,0,1.03,rate]]
     if(name==='shriek')voices.push(['chest','shriek',0,.56,.61])
     growl(voices)
     result.textContent=text;duration=seconds
   }else if(name==='crunch'){
     const i=crunch('chest',true)
     result.textContent='Wrench impact  '+(i+1)+' / 6'
   }else if(name==='bag'){
     crinkle();result.textContent='Bag rustle'
   }else{
     const [at,end,text,track]=heroLines[name]||lines[name]||lastWords[name]
     speak(at,end,0,2.1,!!heroLines[name],track);result.textContent=text;duration=end-at
   }
   timer=setTimeout(stop,duration*1000+85)
 }
}
window.addEventListener('pagehide',stop)
