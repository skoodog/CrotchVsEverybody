import {V,PI,clamp,distance,box,flat,group,paint,lit,halo} from './graphics.js'
import {sfx,crinkle} from './audio.js'
import {canGrab,beatInfo} from './bag.js'

const $=id=>document.getElementById(id)
const touch=()=>matchMedia('(pointer:coarse)').matches
export function checkout(scene,p,e,earl,select,toast,clearSight){
 const stops=[
  [27.36,1.02,.194,0,'Gold window','Read claim ticket','GOLD • 07'],
  [26.12,1.096,-2.98,0,'Jewelry case','Match tag 07','CLAIM 07'],
  [20.89,.74,-5.03,PI/2,'Register drawer','Take plastic bag','RETURNS']
 ].map(([x,y,z,yaw,name,action,print],i)=>{
   const root=group(scene,x,y,z);root.rotation.y=yaw
   const ink=lit(0xffffff,{map:paint(384,182,c=>{
     c.fillStyle=i===2?'#a22217':'#ffdea4';c.fillRect(0,0,384,182)
     c.fillStyle=i===2?'#fbe8c3':'#29190d';c.font='67px Strong';c.textAlign='center';c.fillText(print,192,94,335)
     for(let x=33;x<351;x+=6)c.fillRect(x,116,2+x%5,33)
   })})
   if(i===2){
     box(root,0x461f10,0,0,0,.76,.33,.16)
     box(root,0x9a7e58,0,.09,.11,.41,.034,.07)
   }
   const tag=flat(root,ink,0,i===2?-.037:0,i===2?.09:.008,.39,.18)
   if(i===1)tag.rotation.x=-PI/2
   const glow=halo(root,0,.04,.07,0xffb130,.96,.62)
   return {name,action,glow,pos:root.position,tag}
 })
 const pin=$('claim'),panel=$('rhythm'),count=$('stamps')
 const pads=[...panel.querySelectorAll('button')]
 count.replaceChildren(...Array.from({length:10},()=>document.createElement('i')))
 function reset(s){
   s.errand=0;s.hunt=false;s.bag=false;s.working=false;s.service=0
   s.bagging=null;pin.hidden=panel.hidden=true
 }
 function locate(s){
   if(s.dead||s.night||s.bag)return
   if(s.lift)return toast('Lift offline. Choose a different finish.')
   if(s.alert)return toast('Lose Earl before starting a new claim.')
   s.hunt=true
   toast('Lucky 7 Pawn   /   '+stops[s.errand].name+'   /   '+(touch()?'Tap SM':'Use TAB')+' to scan',2.4)
 }
 function near(s){
   const item=stops[s.errand]
   return item&&!s.lift&&s.savvy&&!s.alert&&!s.night&&!s.dead&&!s.cover&&!s.orbit&&!s.vault&&!s.pendingSwing&&
     (s.errand?p.z<0:p.z>0)&&distance(p,item.pos)<1.65&&clearSight(p,item.pos)
 }
 function collect(s){
   if(!near(s))return
   s.hunt=true;s.errand++;sfx('click')
   if(s.errand===1)toast('Ticket 07   /   Match it at the jewelry case.',2.5)
   if(s.errand===2)toast('Bag fee   /   $0.10. Check returns by the till.',2.5)
   if(s.errand===3){
     s.bag=true;s.hunt=false;s.call='';s.found=false;s.routeTimer=0
     select(3)
     toast('Plastic bag   /   Earl has a job in Bay 01.',3)
   }
 }
 function lost(s){
   if(!s.bag&&!s.errand&&!s.hunt)return
   if(s.weapon===3){s.weapon=1;s.held=null;s.shot=.34}
   reset(s)
   toast('Earl spotted you. Lose him to retry the claim.',2.6)
 }
 function ui(s,project){
   const b=s.bagging
   $('hud').classList.toggle('duel',!!(b||s.ambush))
   panel.hidden=!b
   const on=!s.night&&!s.dead&&!s.alert&&!s.orbit&&!s.vault&&!s.ambush&&!b
   const clue=on&&!s.lift&&stops[s.errand]
   const show=clue&&(s.hunt||s.savvy&&p.z>0&&distance(p,clue.pos)<11)
   pin.hidden=!show
   for(const item of stops){
     item.glow.visible=!!show&&item===clue&&s.savvy
     if(item.glow.visible)item.glow.material.opacity=.44+.22*Math.sin(s.time*5)
   }
   if(show){
     const d=distance(p,clue.pos)
     project(pin,clue.pos.clone().add(V(0,.42,0)),true)
     pin.style.left=clamp(parseFloat(pin.style.left),17,83)+'%'
     pin.style.top=clamp(parseFloat(pin.style.top),26,66)+'%'
     pin.textContent=clue.name+'   '+Math.ceil(d)+' m'
     $('pawnPin').hidden=true
     if(s.hunt&&!s.call){
       $('task').textContent='Lucky 7  /  '+clue.name
       $('extra').textContent=(s.errand+1)+' / 3   •   '+(s.savvy?'Stay unseen':touch()?'Tap SM to search':'TAB to search')
     }
     if(near(s)){
       s.active='claim';pin.hidden=true
       const prompt=$('interact')
       prompt.hidden=false;prompt.classList.remove('coverHint')
       prompt.innerHTML='<kbd>'+(touch()?'USE':'E')+'</kbd>'+clue.action
     }
   }
   if(on&&s.weapon===3&&s.bag&&!s.call){
     $('task').textContent=s.working?'Catch Earl at work':'Wait for Earl in Bay 01'
     $('extra').textContent=s.working?'Approach from behind':'Watch the lift'
     if(canGrab(s,p,e,earl)&&clearSight(p,e)){
       $('interact').hidden=false;$('interact').classList.remove('coverHint')
       $('interact').innerHTML='<kbd>'+(touch()?'FIRE':'SPACE')+'</kbd> Paper or plastic?'
     }
   }
   if(!b)return
   const {key,low,high,cursor,live}=beatInfo(b)
   const intro=b.t<b.first,lock=b.count===10
   panel.dataset.phase=lock?'done':intro?'intro':live?'go':cursor<0?'ok':'wait'
   $('round').textContent=lock?'PAID IN FULL':intro?'PAPER OR PLASTIC?':'BEAT   '+String(Math.min(b.count+1,10)).padStart(2,'0')+' / 10'
   $('rhythmHint').textContent=lock?'THANK YOU':intro?'Hit the lit key in the gold zone':live?'NOW':cursor<0?'GOOD':'WAIT'
   $('gold').style.left=low*100+'%';$('gold').style.width=(high-low)*100+'%'
   $('beatNeedle').style.left=clamp(cursor,0,1)*100+'%'
   for(const [i,stamp] of [...count.children].entries())stamp.classList.toggle('paid',i<b.count)
   for(const btn of pads)btn.classList.toggle('required',!lock&&btn.dataset.code===key)
 }
 return {reset,locate,lost,collect,ui}
}
