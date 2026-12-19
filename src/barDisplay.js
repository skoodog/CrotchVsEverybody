import {V,distance,PI} from './graphics.js'
import {zone} from './taproom.js'
import {routes} from './watchParty.js'

const $=id=>document.getElementById(id)
const orange='#ff8745',gold='#ffd456',mint='#75ffe2',red='#ff5346'
export function barDisplay(world,people,items,door,ice){
 const panel=$('points'),map=$('map').getContext('2d')
 const touch=matchMedia('(pointer:coarse)').matches
 const pins=Array.from({length:12},()=>{
   const div=document.createElement('div');div.className='interest';panel.append(div);return div
 })
 function reset(){
   for(const id of ['marker','revenge','toast','earlLine','interact','scope','dispatch'])$(id).hidden=true
   $('hud').classList.add('watchParty');$('hud').classList.remove('savvy')
   $('taunt').textContent='CHANT';$('fire').textContent='HIT'
   $('location').lastElementChild.textContent='NASHVILLE  /  TN'
 }
 function radar(s,p){
   const c=map
   c.save();c.fillStyle='#0b1016ec';c.fillRect(0,0,392,392)
   c.translate(196,196);c.scale(9.55,9.55);c.translate(3,-1)
   c.fillStyle='#232a29';c.fillRect(-14,-8,28,18)
   c.fillStyle='#1b3339';c.fillRect(7,-8,7,18);c.fillRect(-20,-8,12,8)
   for(const b of world.boxes){
     c.fillStyle=b.h>2?'#d0cbad':'#636358'
     c.fillRect(b.x-b.w/2,b.z-b.d/2,Math.max(b.w,.25),Math.max(b.d,.25))
   }
   function dot(pos,color,r){
     c.fillStyle=color;c.beginPath();c.arc(pos.x,pos.z,r,0,2*PI);c.fill()
   }
   for(const a of people){
     if(!a.active||a.stored||a.carried)continue
     if(a.dead){if(s.scan)dot(a.pos,'#ae8b60',.32);continue}
     const color=a.cop?red:a.target?gold:a.staff?mint:orange
     if(s.scan&&a.sight){
       c.fillStyle=color+'1c';c.beginPath();c.moveTo(a.pos.x,a.pos.z)
       for(const [x,z] of a.sight)c.lineTo(x,z)
       c.closePath();c.fill()
       c.strokeStyle=a.target?gold:a.cop?red:mint;c.lineWidth=a.target?.16:.085
       c.setLineDash([.38,.27]);c.beginPath();c.moveTo(a.pos.x,a.pos.z)
       for(const v of a.preview)c.lineTo(v.x,v.z)
       c.stroke();c.setLineDash([])
     }
     dot(a.pos,color,a.target||a.cop?.6:.36)
   }
   if(s.scan)for(const item of items)if(item.obj.visible)dot(item.pos,mint,.35)
   if(s.scan||s.carrying)dot(ice,mint,.57)
   if(s.tally===5)dot(door,mint,.69)
   c.translate(p.x,p.z);c.rotate(s.yaw)
   c.fillStyle='white';c.strokeStyle='#051221';c.lineWidth=.25
   c.beginPath();c.moveTo(0,-1.51);c.lineTo(-.97,1.07);c.lineTo(0,.68);c.lineTo(.97,1.07);c.closePath();c.stroke();c.fill()
   c.restore()
   c.font='26px Strong';c.textAlign='center';c.fillStyle='#f2e8cc';c.fillText('N',196,49)
   c.fillStyle=gold;c.fillText('IOWA',196,358)
 }
 function update(s,p,cam,held){
   const quiet=s.alarm===null,complete=s.tally===5
   $('state').textContent='02   /   '+(quiet?'Unseen':'Spotted')
   $('task').textContent=complete?'Leave through the front':'Iowa fans   '+s.tally+' / 5'
   $('extra').textContent=s.carrying?'Carry to the kitchen freezer':s.danger?'Body in view   '+Math.round(s.danger*100)+'%':s.hidden+' stashed   •   '+(s.cheer?'Cheering  '+Math.ceil(s.cheer)+'s':quiet?s.cooldown?'Chant  '+Math.ceil(s.cooldown)+'s':'Chant ready':'Get out alive')
   $('extra').style.color=s.danger?red:s.cheer?mint:''
   $('area').textContent=zone(p)
   $('dispatch').hidden=quiet
   if(!quiet){
     $('dispatch').firstElementChild.textContent=s.alarm>0?'Police inbound':'Officers inside'
     const n=Math.ceil(s.alarm)
     $('dispatch').lastElementChild.textContent=n===60?'01:00':n?'00:'+String(n).padStart(2,'0'):'911'
   }
   $('hud').classList.toggle('savvy',s.scan);$('scope').hidden=!s.scan
   $('sm').setAttribute('aria-pressed',String(s.scan))
   $('readout').textContent='CONE • SIGHT   /   DASH • ROUTE'
   $('feedback').style.boxShadow=s.hurt?'inset 0 0 14vw rgba(255,18,0,'+s.hurt*1.6+')':'none'
   $('health').querySelector('i').style.width=s.health+'%'
   $('ammo').textContent=s.carrying?'':s.held==='gun'?s.ammo:''
   $('weapon').textContent=s.carrying?'Carrying '+s.carrying.label:held
   $('weapons').textContent=s.carrying?'E   /   DROP':'Q   /   SWITCH   '+(s.inventory.indexOf(s.held)+1)+' OF '+s.inventory.length
   $('cross').style.color=s.focus?gold:'#fff';$('hit').style.opacity=s.hit?1:0
   $('fire').textContent=s.held==='gun'?'FIRE':'HIT'
   $('hints').textContent='TAB  Scan     •     E  Use     •     '+(s.ready?'F  Bullet time':'T  Chant')+'     •     Q  Gear     •     P  Pause'
   $('toast').hidden=!s.toast
   if(s.toast)$('toast').textContent=s.notice
   $('earlLine').hidden=!s.subtitle
   if(s.subtitle){
     $('earlLine').firstElementChild.textContent=(s.speaker.label||s.speaker).toUpperCase()
     $('earlLine').lastElementChild.textContent=s.lineText
   }
   $('interact').hidden=!s.action||s.delay>.11
   if(s.action){
     const msg='<kbd>'+(touch?'USE':'E')+'</kbd>'+s.action.label
     if($('interact').innerHTML!==msg)$('interact').innerHTML=msg
   }
   let k=0
   const occupied=[]
   function pin(pos,y,text,color){
     const uv=V(pos.x,y,pos.z).project(cam)
     if(uv.z<0||uv.z>=1||Math.abs(uv.x)>.94||Math.abs(uv.y)>.91)return
     const px=(1+uv.x)*innerWidth/2,py=(1-uv.y)*innerHeight/2
     if(occupied.some(([x,y])=>Math.abs(px-x)<(touch?84:114)&&Math.abs(py-y)<43))return
     occupied.push([px,py])
     const el=pins[k++];el.hidden=false;el.textContent=text
     el.style.left=px+'px';el.style.top=py+'px';el.style.setProperty('--mark',color)
   }
   if(s.carrying||s.scan)pin(ice,1.43,'Freezer',mint)
   if(complete)pin(door,2.37,'EXIT',mint)
   if(s.drunk&&s.invited&&s.alarm===null)pin(people[8].pos,1.98,'Kat • Party',mint)
   if(s.scan){
     if(s.alarm===null&&s.beers<5)pin(people[10].pos,1.95,'Maggie • $6 beer',mint)
     for(const item of items)if(item.obj.visible)pin(item.pos,item.pos.y+.28,item.label,mint)
     for(const a of people)if(a.target&&!a.dead){
       const stops=routes[a.i],next=stops[(a.stop+(a.path.length?0:1))%stops.length]
       pin(a.pos,2.08,a.label+' › '+next[4],gold)
     }
   }else if(s.focus)pin(s.focus.pos,2.06,s.focus.label,gold)
   for(;k<pins.length;k++)pins[k].hidden=true
   radar(s,p)
 }
 return {reset,update}
}
