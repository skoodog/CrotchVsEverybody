import {box,cyl,flat,lit,mat,paint,group,halo,V,PI} from './graphics.js'
import {deal,decide,act,options,streets,seats,suit,face,evaluate,hero} from './holdem.mjs'
import {performance as tableScene} from './tableScene.js'
import {sfx} from './audio.js'

const $=id=>document.getElementById(id)
const x=23.42,z=-12.97
// The west wall of the unmarked annex faces the pawn shop's rear exit.
export function annex(scene,mall,tex,{wall,solid,brick,metal,concrete}){
 const brass=mat(0xe69f51,{shininess:77}),coal=mat(0x171918)
 const orange=lit(0xffa149);orange.color.multiplyScalar(2.7)
 wall(26.67,-17,6.8,.25,brick,3.65)
 wall(29.93,-13.83,.26,6.31,brick,3.65)
 wall(x,-13.87,.24,6.28,brick,3.65)
 solid(metal,26.65,-13.88,6.89,6.42,3.76,3.53,'wall')
 const frame=group(mall,x-.136,0,z);frame.rotation.y=-PI/2
 box(frame,coal,0,1.3,0,1.56,2.6,.07)
 box(frame,metal,0,1.28,.048,1.29,2.47,.078)
 for(const sign of [-1,1]){
   box(frame,coal,sign*.69,1.29,.069,.088,2.61,.19)
   box(frame,brass,sign*.642,1.3,.091,.012,2.48,.022)
 }
 for(const y of [.38,.83,1.97])box(frame,coal,.67,y,.162,.08,.19,.06)
 box(frame,coal,0,2.58,.087,1.51,.13,.17)
 box(frame,brass,-.475,1.057,.102,.142,.31,.049)
 cyl(frame,brass,-.475,1.12,.159,.048,.13).rotation.x=PI/2
 box(frame,brass,-.38,1.12,.217,.237,.05,.044)
 box(frame,orange,0,.053,.104,1.29,.03,.03)
 box(frame,coal,0,2.865,.11,.42,.26,.28)
 box(frame,orange,0,2.738,.153,.35,.04,.238)
 const plaque=paint(192,264,c=>{
   c.fillStyle='#ccb37b';c.fillRect(0,0,192,264)
   c.strokeStyle=c.fillStyle='#261b11';c.lineWidth=4;c.strokeRect(7,7,178,250)
   c.font='56px Strong';c.fillText('7',18,64)
   c.font='133px Georgia';c.textAlign='center';c.fillText('♠',96,179)
   c.rotate(PI);c.font='56px Strong';c.fillText('7',-163,-201)
 })
 flat(frame,lit(0xc8a679,{map:plaque}),0,1.642,.098,.169,.232)
 for(const side of [-1,1]){
   const conduit=cyl(mall,metal,x-.183,1.65,z+side*1.12,.043,3.3)
   for(const y of [.31,1.61,3.01])cyl(mall,coal,conduit.position.x,y,conduit.position.z,.058,.086)
 }
 const glow=halo(scene,x-.38,2.7,z,0xff812b,2.19,.41,1.32)
 halo(scene,x-.34,.078,z,0xff8522,1.96,.36,.29)
 const shine=halo(scene,x-.266,1.64,z,0xfec450,.8,0)
 return {glow,shine,pos:V(x-.29,1.62,z)}
}

const red=id=>[1,2].includes(Math.floor(id/13))
const card=(id,win=false)=>'<span class="playingCard'+(red(id)?' redSuit':'')+(win?' scored':'')+'"><b>'+face(id)+'</b><i>'+suit(id)+'</i></span>'
const cards=(hand,winner)=>hand.map(id=>card(id,winner?.includes(id))).join('')

export function backRoom(door,renderer,tex){
 let stage
 let h,delay=0,age=0,active=false,board=[],first=true,saved=null
 const room=$('felt'),boardEl=$('boardCards'),actions=$('bets')
 const tags=seats.slice(0,hero).map((name,i)=>{
   const el=document.createElement('div')
   el.innerHTML='<b>'+name+'</b><span></span><div></div>'
   $('players').append(el)
   return el
 })
 function reset(){
   h=saved=null;first=true;hide()
 }
 function hide(){
   $('hud').classList.remove('seated')
   active=false;room.hidden=true
   $('world').classList.remove('atTable')
   room.querySelectorAll('.toss').forEach(el=>el.remove())
   door.shine.material.opacity=0
 }
 function hint(s,p,project){
   const dx=door.pos.x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
   const safe=!s.night&&!s.bagging&&!s.orbit&&!s.cover&&!s.ambush&&!s.vault&&!s.pendingSwing&&(!s.alert||s.dead)&&p.y===0
   const near=safe&&dx>0&&p.z< -11&&p.z> -16.87&&d<5.1
   const tag=$('backHint')
   tag.hidden=true
   door.shine.material.opacity=near&&s.savvy?.46+.24*Math.cos(s.time*5):0
   door.glow.material.opacity=.35+.028*Math.sin(s.time*43)
   if(!near)return
   if(d>1.87){
     if(s.savvy)project(tag,door.pos)
     return
   }
   s.active='knock'
   const prompt=$('interact')
   prompt.hidden=false;prompt.classList.remove('coverHint')
   prompt.innerHTML='<kbd>'+(matchMedia('(pointer:coarse)').matches?'USE':'E')+'</kbd>Knock'
 }
 function enter(){
   active=true;age=0
   sfx('knock')
   room.hidden=false
   $('hud').classList.add('seated')
   $('world').classList.add('atTable')
   stage??=tableScene(renderer,tex)
   stage.animate(0,saved)
   h=saved;board=[];boardEl.replaceChildren()
   draw()
 }
 function leave(){
   if(h&&!h.done){
     // Leaving folds at the next available action. Settle the pot off screen.
     for(let n=0;n<128&&!h.done;n++){
       act(h,h.turn===hero?'fold':decide(h))
     }
   }
   saved=h;hide();sfx('door')
 }
 function draw(){
   const intro=!h,done=h?.done,yourTurn=h?.turn===hero,choices=yourTurn&&options(h)
   const held=h?.players[hero],winner=done&&h.winners.includes(hero)
   const show=done&&h.board.length===5&&h.players.filter(p=>!p.folded).length>1
   const winning=show?h.players[h.winners[0]].hand.cards:null
   $('tableStatus').textContent=intro?'Private game  /  Eight seats':'Hand '+String(h.number).padStart(2,'0')+'   /   '+(done?'Result':streets[h.street])
   $('pot').textContent=intro?'Blinds  1 / 2':'Pot   '+h.pot
   $('yourChips').textContent='You   /   '+(held?.stack??100)+' chips'
   $('yourChips').classList.toggle('won',!!winner)
   $('tableDeal').hidden=!intro&&!done
   $('tableDeal').lastElementChild.textContent=intro?'Deal me in':'Next hand'
   actions.hidden=!yourTurn
   $('foldHint').hidden=!held?.folded||done
   if(yourTurn){
     $('callBet').lastElementChild.textContent=choices.due?'Call '+choices.due:'Check'
     $('raiseBet').disabled=!choices.raise
     $('raiseBet').lastElementChild.textContent=choices.raise?(h.price?'Raise to ':'Bet ')+(h.price+h.unit):'Capped'
   }
   for(const [i,tag] of tags.entries()){
     const p=h?.players[i]
     tag.className=[i===h?.dealer?'dealer':'',p?.folded?'out':'',i===h?.turn?'acting':'',h?.winners.includes(i)?'won':''].join(' ')
     tag.children[1].textContent=intro?'':(p.folded?'Fold':h.winners.includes(i)?'Winner':i===h.turn?'Thinking':p.action||'In')+' · '+p.stack
     tag.children[2].innerHTML=show&&!p.folded?cards(p.cards,winning):''
   }
   if(h){
     for(let i=board.length;i<h.board.length;i++){
       boardEl.insertAdjacentHTML('beforeend',card(h.board[i]))
       board.push(h.board[i])
     }
     for(let i=0;i<board.length;i++)boardEl.children[i].classList.toggle('scored',!!winning?.includes(board[i]))
   }
   const name=held&&!held.folded&&evaluate([...held.cards,...h.board])?.name
   $('pocket').classList.toggle('mucked',!!held?.folded)
   if(!held||!$('pocket').childElementCount||done)$('pocket').innerHTML=held?cards(held.cards,winning):''
   $('rankName').textContent=held?.folded?'Folded':name||''
   $('betMessage').textContent=intro?'“Shut the door. You’re letting the luck out.”':
     done?(h.winners.length>1?'Split pot':winner?'You win '+h.pot:seats[h.winners[0]]+' wins '+h.pot)+'  ·  '+h.reason:
     yourTurn?(choices.due?choices.due+' to call':'Your move'):seats[h.turn]+' to act'
   $('felt').classList.toggle('finished',!!done)
   $('felt').classList.toggle('waiting',intro)
   $('betNote').textContent=intro?'Texas Hold’em   /   Play chips only':done?(held.stack<36?'100 fresh chips next hand':h.winners.length>1?h.winners.map(i=>i===hero?'You':seats[i]).join(' + '):''):''
 }
 function command(code){
   if(!active)return
   if(code==='KeyX'||code==='Escape'){leave();return}
   if(age<.32)return
   if(!h||h.done){
     if(!['KeyE','Space','Enter'].includes(code))return
     first=true;h=deal(h);$('pocket').replaceChildren();board=[];boardEl.replaceChildren()
     sfx('shuffle');delay=.74;draw();return
   }
   if(h.players[hero].folded&&(code==='Space'||code==='KeyE')){delay=0;first=false;return}
   if(h.turn!==hero)return
   const move={KeyF:'fold',KeyC:'call',KeyR:'raise',Enter:'call',Space:'call'}[code]
   if(move)play(move)
 }
 function play(move){
   const street=h.street,seat=h.turn
   if(!act(h,move))return
   stage.cue(seat)
   if(move!=='fold'&&h.players[seat].action!=='Check'){
     const chip=document.createElement('i')
     chip.className='toss'
     chip.style.setProperty('--seat',seat===hero?'83%':(seat+.5)*100/hero+'%')
     chip.style.setProperty('--rail',seat===hero?'84%':'54%')
     room.append(chip)
     chip.onanimationend=()=>chip.remove()
   }
   const reveal=h.street!==street
   sfx(reveal?'shuffle':move==='fold'?'fold':'betChip')
   if(h.done&&h.winners.includes(hero))sfx('cash')
   delay=reveal?.96:.44+Math.random()*.22
   draw()
 }
 function step(dt){
   stage.animate(dt,h)
   const old=age
   age+=dt
   if(old<.54&&age>=.54)sfx('door')
   if(!h||h.done||h.turn===hero)return
   delay-=dt*(h.players[hero].folded?(first?2.9:14):1)
   if(delay<=0)play(decide(h))
 }
 return {reset,hint,enter,command,step,get active(){return active}}
}
