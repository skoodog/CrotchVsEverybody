import {box,cyl,flat,lit,mat,paint,group,halo,V,PI,batch} from './graphics.js'
import {deal,autoPlay,act,options,streets,seats,suit,face,evaluate,hero,buyIn} from './holdem.mjs'
import {positions} from './shed.js'
import {performance as tableScene} from './tableScene.js'
import {sfx,quietParty,barVoice,tableSound} from './audio.js'
import introductions from './doorLines.json'
import quips from './tableTalk.json'

const $=id=>document.getElementById(id)
const x=23.42,z=-12.97
// Batch separately so the whole shed, including light spills, can disappear.
export function annex(scene,tex,{block,obstacles,walls,metal,concrete}){
 const hut=group(scene),mall=group(hut)
 const brass=mat(0xe69f51,{shininess:77}),coal=mat(0x171918)
 const orange=lit(0xffa149);orange.color.multiplyScalar(2.7)
 const cx=25.84,cz=-13.34
 const blocker=block(cx,cz,5.08,5.64,3.6,0,'wall'),floorPlan=walls.at(-1)
 const wood=[0x875136,0x915939,0x74472f,0x69442e].map(c=>mat(c,{map:tex.stone,shininess:4}))
 box(mall,concrete,cx,.099,cz,5.25,.2,5.76)
 box(mall,wood[2],cx,1.69,cz,5,3.12,5.53)
 for(const s of [-1,1]){
   for(let i=0;i<24;i++){
     const xf=cx-2.43+i*.211,ht=3.22+.49*(1-Math.abs(xf-cx)/2.55)
     box(mall,wood[(i*3+2)%4],xf,ht*.5,cz+s*2.78,.205,ht,.087)
     box(mall,wood[i%4],cx+s*2.51,1.69,cz-2.69+i*.234,.07,3.12,.226)
   }
   for(const t of [-1,1])box(mall,coal,cx+2.52*s,1.67,cz+2.79*t,.156,3.3,.157)
   const roof=group(mall,cx+s*1.37,3.49,cz)
   roof.rotation.z=-s*.197
   box(roof,metal,0,0,0,2.83,.145,6.16)
   for(let j=-12;j<=12;j++)box(roof,coal,0,.074,j*.25,2.83,.064,.039)
   box(roof,coal,s*1.38,-.062,0,.093,.2,6.18)
 }
 box(mall,metal,cx,3.8,cz,.19,.13,6.2)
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
 const glow=halo(hut,x-.38,2.7,z,0xff812b,2.19,.41,1.32)
 halo(hut,x-.34,.078,z,0xff8522,1.96,.36,.29)
 const shine=halo(hut,x-.266,1.64,z,0xfec450,.8,0)
 batch(mall)
 function show(on){
   if(hut.visible===on)return
   hut.visible=on
   for(const [list,item] of [[obstacles,blocker],[walls,floorPlan]]){
     const i=list.indexOf(item)
     if(on&&i===-1)list.push(item)
     else if(!on&&i!==-1)list.splice(i,1)
   }
 }
 return {glow,shine,pos:V(x-.29,1.62,z),show}
}

const red=id=>[1,2].includes(Math.floor(id/13))
const card=(id,win=false)=>'<span class="playingCard'+(red(id)?' redSuit':'')+(win?' scored':'')+'"><b>'+face(id)+'</b><i>'+suit(id)+'</i></span>'
const cards=(hand,winner)=>hand.map(id=>card(id,winner?.includes(id))).join('')

const lineup=[
 ['Jensen Huang','NVIDIA chief. Notorious skirt chaser. Can track a trillion pixels and still miss her eye line.','Finally looks down at his cards.'],
 ['Paul Rudnick','Sheboygan’s arms dealer and Glock watch salesman. Small-town charm. Razor-sharp mouth.','Checks whether his warranty covers this.'],
 ['Jared Kushner','A demon in a plastic human suit. Dislikes mankind. States it as a scheduling conflict.','Runs out of chips. Shows one emotion.'],
 ['Alexandria Ocasio-Cortez','The fiery congresswoman from New York. One hair flip, one “um” and the question disappears.','Yields the balance of her time.'],
 ['Tim Acree','Northern California royalty. Knows Humboldt weed, Saltillo tile and when to say absolutely nothing.','Takes a long, philosophical moment.'],
 ['Mark Bowman','Baseball analyst. Would sooner spend ninety more minutes and half a liter of oil in a tanning bed than fold.','Asks for a replay. The call stands.'],
 ['Sugarbear O’Hara','L.A. injury lawyer. Only solicits business. Never pleasure.','Leaves his card. Takes the next ambulance call.']
]
const cash=n=>'$'+n.toLocaleString('en-US')
const shots=[['open',2.29],['pan',.98,-1],...lineup.map((_,i)=>['pan',3.36,i]),['sit',3.95]]
function chatter(){
 const el=$('tableChat')
 // Sequence numbers are also the IDs on the recorded takes. Alternate
 // topical exchanges with the original table stories without renaming audio.
 const rotation=[0,11,6,12,1,18,2,13,8,14,3,15,4,16,9,17,5,10,7]
 let wait,scene,line,beat,next,span
 function stop(){
   quietParty();el.hidden=true;beat=null;scene=-1;line=0;wait=3.2
 }
 function reset(){stop();next=0}
 function tick(dt,h){
   const here=i=>!h||(!h.players[i].out&&(!h.done||h.players[i].stack))
   const ready=n=>quips[n].every(([i])=>here(i))
   if(scene>=0&&!ready(scene)){stop();return}
   wait-=dt
   if(beat)beat.progress=Math.min(1,1-wait/span)
   if(wait>0)return beat
   if(beat){
     // During a pause the speaker stops gesturing and the insert clears.
     const phone=beat.cue==='siren'||quips[scene][line]?.[2]==='siren'
     beat=null;el.hidden=true
     if(line===quips[scene].length){
       stop();wait=12+Math.random()*8
     }else wait=phone ? .5 : 1.45+Math.random()*.95
     return
   }
   if(scene===-1){
     for(let j=0;j<rotation.length;j++){
       const n=rotation[next];next=(next+1)%rotation.length
       if(ready(n)){scene=n;break}
     }
     if(scene===-1){wait=9;return}
   }
   const [seat,text,cue]=quips[scene][line]
   span=cue==='siren'?2.05:barVoice('felt'+scene+'_'+line,positions[seat].x*.51)+.18
   if(cue==='siren')tableSound(cue)
   wait=span;line++;beat={seat,cue,progress:0}
   el.hidden=false;el.firstElementChild.textContent=(seat===hero?'Crotch':seats[seat])+(text?'  ·  Parody':'')
   el.lastElementChild.textContent=text||'♪  Ambulance siren  ♪'
   return beat
 }
 return {stop,tick,reset}
}

export function backRoom(door,renderer,tex,eject){
 let stage,h,delay=0,age=0,active=false,board=[],fast=false,gone=false,seen=false
 let shot=0,time=0,queue=[],mode='play',idx=-1,beat,ended=false
 const room=$('felt'),boardEl=$('boardCards'),actions=$('bets'),size=$('raiseSize'),talk=chatter()
 const tags=seats.slice(0,hero).map((name,i)=>{
   const el=document.createElement('div')
   el.innerHTML='<b>'+name+'</b><span></span><div></div>'
   const {x,z}=positions[i]
   el.style.left=50+x*38.5+'%';el.style.top=43.7+z*35.8+'%'
   el.style.setProperty('--dx',-x*9.8+'vw')
   el.style.setProperty('--dz',-z*9.1+'vh')
   $('players').append(el)
   return el
 })
 function reset(){
   h=null;seen=gone=ended=false;door.show(true);hide();talk.reset()
 }
 function hide(){
   $('hud').classList.remove('seated')
   active=false;room.hidden=true;talk.stop();beat=null
   $('world').classList.remove('atTable')
   room.querySelectorAll('.toss').forEach(el=>el.remove())
   door.shine.material.opacity=0
 }
 function hint(s,p,project){
   const dx=door.pos.x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
   const safe=!gone&&!s.night&&!s.bagging&&!s.orbit&&!s.cover&&!s.ambush&&!s.vault&&!s.pendingSwing&&(!s.alert||s.dead)&&p.y===0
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
 function film(kind,i=-1){
   mode=kind;idx=i;time=0;beat=null
   room.classList.toggle('cinema',kind!=='play')
   room.dataset.shot=kind
   room.style.setProperty('--black',0)
   talk.stop()
   $('doorQuote').hidden=true
   if(kind==='play'){seen=true;draw();return}
   const card=lineup[i]
   $('skipShed').hidden=kind==='exit'
   $('shotLabel').textContent=kind==='exit'?'No rebuys':kind==='out'?'Seat 0'+(i+1)+'  /  Busted':kind==='sit'?'Seat 08  /  $10,000 buy-in':card?'Seat 0'+(i+1)+'  /  A fictional roast':'Lucky 7  /  After hours'
   $('shotName').textContent=kind==='exit'?'You’re out':kind==='sit'?'Crotchcrickets':card?.[0]||'Seven of Spades'
   $('shotLine').textContent=kind==='exit'?'That was your last chip.':kind==='sit'?'One chair left. One shot at $80,000.':card?card[kind==='out'?2:1]:''
 }
 function enter(){
   if(gone||active)return
   active=true;age=0;shot=0;queue=[];$('tableLeave').hidden=false
   sfx('knock');room.hidden=false
   $('hud').classList.add('seated');$('world').classList.add('atTable')
   stage??=tableScene(renderer,tex)
   film(seen?'play':'open')
   stage.animate(0,h,mode,time,idx)
 }
 function leave(){
   if(mode==='exit'||mode==='out'||mode==='reveal')return
   if(h&&!h.done){
     // An all-in hand always plays to showdown. Leaving otherwise folds.
     while(!h.done){if(h.turn===hero)act(h,'fold');else autoPlay(h)}
     draw()
     if(h.eliminated.length){results();return}
   }
   if(ended){gone=true;door.show(false)}
   hide();sfx('door')
 }
 function labelRaise(){
   if(!h||h.turn!==hero)return
   const choices=options(h)
   $('raiseBet').lastElementChild.textContent=!choices.raise?'No raise':+size.value===choices.max?'All in '+cash(+size.value):(h.price?'Raise to ':'Bet ')+cash(+size.value)
 }
 size.oninput=labelRaise
 function draw(){
   const intro=!h,done=h?.done,yourTurn=h?.turn===hero,choices=yourTurn&&options(h)
   const held=h?.players[hero],winner=done&&h.winners.includes(hero)
   const show=done&&h.board.length===5&&h.players.filter(p=>!p.folded).length>1
   const winning=show?h.players[h.winners[0]].hand.cards:null
   ended=done&&h.players.filter(p=>p.stack).length===1&&held.stack>0
   $('tableStatus').textContent=intro?'Texas Hold’em':'Hand '+String(h.number).padStart(2,'0')+'   /   '+(done?'Result':streets[h.street])
   $('pot').textContent=intro?'Blinds  $10 / $20':'Pot  '+cash(h.pot)
   $('yourChips').textContent=(h?.dealer===hero?'Ⓓ  ':'')+'You  /  '+cash(held?.stack??buyIn)
   $('yourChips').classList.toggle('won',!!winner)
   $('tableDeal').hidden=!intro&&!done
   $('tableDeal').lastElementChild.textContent=intro?'Deal me in':ended?'Cash out':'Next hand'
   actions.hidden=!yourTurn
   $('sizing').hidden=!choices.raise
   $('foldHint').hidden=!held||done||(!held.folded&&held.stack>0)
   if(yourTurn){
     $('callBet').lastElementChild.textContent=choices.due?(choices.due===held.stack?'All in ':'Call ')+cash(choices.due):'Check'
     $('raiseBet').disabled=!choices.raise
     size.min=choices.min;size.max=choices.max;size.value=choices.min;labelRaise()
   }
   for(const [i,tag] of tags.entries()){
     const p=h?.players[i]
     tag.hidden=!!p?.out||!!(done&&!p.stack&&mode!=='reveal')
     tag.className=[i===h?.dealer?'dealer':'',p?.folded?'out':'',i===h?.turn?'acting':'',h?.winners.includes(i)?'won':''].join(' ')
     tag.children[1].textContent=(intro?'':(p.folded?'Fold':done&&!p.stack?'Bust':p.won?'Winner':i===h.turn?'Thinking':p.action||'In')+' · ')+cash(p?.stack??buyIn)
     tag.children[2].innerHTML=show&&!p.folded?cards(p.cards,p.won?p.hand.cards:null):''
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
   if(!held||!$('pocket').childElementCount||done)$('pocket').innerHTML=held?cards(held.cards,winner?held.hand?.cards:null):''
   $('rankName').textContent=held?.folded?'Folded':name||''
   $('betMessage').textContent=intro?'“Shut the door. You’re letting the luck out.”':ended?'You swept the table  ·  '+cash(held.stack):
     done?(h.pots.length>1?'Side pots paid':h.winners.length>1?'Split pot':winner?'You win '+cash(held.won):seats[h.winners[0]]+' wins '+cash(h.pot))+'  ·  '+h.reason:
     yourTurn?(choices.due?cash(choices.due)+' to call':'Your move'):seats[h.turn]+' to act'
   room.classList.toggle('finished',!!done);room.classList.toggle('waiting',intro)
   $('betNote').textContent=intro?'No limit   /   $10,000 each   /   No rebuys':done&&h.winners.length>1?h.winners.map(i=>(i===hero?'You':seats[i])+' '+cash(h.players[i].won)).join('  ·  '):''
 }
 function results(){
   if(!h?.done)return
   for(const i of h.players.keys())if(!h.players[i].out&&!h.winners.includes(i))stage.cue(i)
   queue=h.eliminated.slice()
   if(queue.length){
     mode='reveal';time=0;room.dataset.shot=mode;beat=null;talk.stop()
     draw();$('tableDeal').hidden=true;$('tableLeave').hidden=true
   }
 }
 function nextExit(){
   $('tableLeave').hidden=false
   sfx('scrape')
   if(!queue.length)film('play')
   else if(queue[0]===hero)film('exit')
   else film('out',queue.shift())
 }
 function command(code){
   if(!active||mode==='exit'||mode==='reveal')return
   if(code==='KeyX'||code==='Escape'){leave();return}
   const confirm=['KeyE','Space','Enter'].includes(code)
   if(mode!=='play'){
     if(confirm&&age>.18){if(mode==='out')nextExit();else film('play')}
     return
   }
   if(!h||h.done){
     if(!confirm)return
     if(ended){leave();return}
     const next=deal(h)
     if(!next)return
     fast=false;h=next;$('pocket').replaceChildren();board=[];boardEl.replaceChildren()
     sfx('shuffle');delay=.58;draw();results();return
   }
   if((h.players[hero].folded||!h.players[hero].stack)&&confirm){delay=0;fast=true;return}
   if(h.turn!==hero)return
   const {due,max,raise}=options(h)
   if(code==='Digit1'||code==='Digit2'){
     size.value=h.price+Math.round((h.pot+due)*(code==='Digit1'?.5:1));labelRaise();return
   }
   if(code==='KeyA'){if(raise)play('raise',max);else if(due===h.players[hero].stack)play('call');return}
   const move={KeyF:'fold',KeyC:'call',KeyR:'raise',Enter:'call',Space:'call'}[code]
   if(move)play(move,+size.value)
 }
 function play(move,to){
   const street=h.street,seat=h.turn
   if(!move)move=autoPlay(h)
   else if(!act(h,move,to))return
   stage.cue(seat)
   if(move!=='fold'&&h.players[seat].action!=='Check'){
     const chip=document.createElement('i'),{x,z}=positions[seat]
     chip.className='toss'
     chip.style.setProperty('--seat',50+x*30+'%')
     chip.style.setProperty('--rail',42+z*28+'%')
     room.append(chip);chip.onanimationend=()=>chip.remove()
   }
   const reveal=h.street!==street
   sfx(reveal?'shuffle':move==='fold'?'fold':'betChip')
   if(h.done&&h.winners.includes(hero))sfx('cash')
   delay=reveal?.77:.35+Math.random()*.21
   draw();results()
 }
 function step(dt){
   const old=time;time+=dt;age+=dt
   if(mode==='play'){
     beat=talk.tick(dt,h)
     if(h&&!h.done&&h.turn!==hero){
       delay-=dt*(fast?14:h.players[hero].folded?2.9:1)
       if(delay<=0)play()
     }
   }else if(mode==='reveal'){
     if(time>=3.08)nextExit()
   }else if(mode==='out'){
     if(time>=2)nextExit()
   }else if(mode==='exit'){
     if(old<2.5&&time>=2.5)sfx('door')
     room.style.setProperty('--black',Math.min(1,Math.max(0,(time-3)*1.8)))
     if(time>=3.72){gone=true;door.show(false);hide();sfx('door');eject();return}
   }else{
     if(mode==='open'&&old<.49&&time>=.49)sfx('door')
     if(mode==='sit'&&old<.87&&time>=.87)sfx('scrape')
     const seat=mode==='sit'?hero:idx
     const lead=mode==='sit'?.94:.215
     if(seat>=0&&old<lead&&time>=lead){
       const [source,quote]=introductions[seat],caption=$('doorQuote')
       caption.firstElementChild.textContent=source?'Archive  /  '+source:'Runway performance'
       caption.lastElementChild.textContent='“'+quote+'”'
       caption.hidden=false
       beat={seat,progress:0,duration:barVoice('seat'+seat,positions[seat].x*.32)}
     }
     if(beat){
       beat.progress=Math.min(1,(time-lead)/beat.duration)
       if(beat.progress>=1)beat=null
     }
     if(time>=shots[shot][1]){
       shot++
       if(shot>=shots.length)film('play')
       else film(shots[shot][0],shots[shot][2])
     }
   }
   stage.animate(dt,h,mode,time,idx,beat)
 }
 return {reset,hint,enter,command,step,get active(){return active}}
}
