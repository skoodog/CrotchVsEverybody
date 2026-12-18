import {scenes} from './showcase.js'
import {createGame} from './game.js'
import {wake,sfx,toggle,music} from './audio.js'
import {canvas} from './graphics.js'
const $=id=>document.getElementById(id)
$('logo').src=ASSETS.logo
$('art').style.backgroundImage='url('+ASSETS.cover+')'
document.documentElement.style.setProperty('--earl','url('+ASSETS.mechanic+')')
let seed=15
const rand=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
const paint=canvas(760,150,(c,w,h)=>{
 c.translate(0,13);c.transform(1,-.014,-.06,1,0,0)
 for(let i=0;i<310;i++){
  const y=10+rand()*110,x=21+rand()*19
  c.fillStyle='rgba(250,'+(62+rand()*19)+',18,'+(.45+rand()*.55)+')'
  c.fillRect(x,y,603+rand()*98,1+rand()*6)
 }
 for(let j=0;j<650;j++){
   let x=rand()<.25?20+rand()*32:565+rand()*172
   c.fillStyle='rgba(255,69,14,'+rand()+')'
   c.fillRect(x,10+rand()*115,1+rand()*11,.75+rand()*1.8)
 }
 c.globalCompositeOperation='destination-out'
 for(let i=0;i<2000;i++){
   let x=rand()*737,y=rand()*134
   c.fillStyle='rgba(0,0,0,'+rand()*(x>590?.85:.28)+')'
   c.fillRect(x,y,rand()*(x>600?49:4),rand()*1.8)
 }
})
document.documentElement.style.setProperty('--paint','url('+paint.toDataURL()+')')
let mode='home',page='home',game,buttons=[],selected=0,pressed=false,last=0,hasLock=false,lockFailed=false,waiting=false
const front=$('front'),hud=$('hud'),sheet=$('sheet'),screenCanvas=$('world')
const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const label=(id,title)=>'<div class="eyebrow">'+svg(id)+title+'</div>'
const icon=(id,k)=>$(id).innerHTML=svg(k)
function highlight(n,noise=true){
 if(buttons.length===0)return
 let i=(n+buttons.length)%buttons.length
 if(noise&&selected!==i)sfx('hover')
 selected=i
 buttons.forEach((b,j)=>{b.classList.toggle('selected',j===selected);b.tabIndex=j===selected?0:-1})
}
function choices(host,opts){
 host.replaceChildren();buttons=[]
 opts.forEach(([name,id,fn],i)=>{
  let b=document.createElement('button')
  b.className='choice';b.innerHTML=svg(id)+name
  if(name==='Nightmare mode')b.classList.add('nightChoice')
  b.onclick=()=>{wake();sfx('click');fn()}
  b.onpointerenter=()=>highlight(i)
  b.onfocus=()=>highlight(i,false)
  host.append(b);buttons.push(b)
 })
 highlight(0,false)
}
const play=['Start game','play',()=>start(true)],back=['Back','back',()=>show(mode)],resume=['Resume','play',()=>start(false)],restart=['Restart mission','restart',()=>start(true)]
const home=['Main menu','stop',()=>show('home')],controls=['Controls','pad',()=>show('controls')],brief=['Mission brief','file',()=>show('brief')]
const night=['Nightmare mode','target',()=>start(true,false,true)]
const retryNight=['Retry Nightmare','restart',night[2]]
const pawn=['Lucky 7 Pawn','target',()=>start(true,false,false,true)]
const watchBite=['Watch Earl feed','play',()=>start(true,true,true)]
const watchLoss=['Watch Earl’s last laugh','play',()=>start(true,true)]
function show(id,result){
 if(document.pointerLockElement)document.exitPointerLock()
 hasLock=false;pressed=false
 if(id!=='controls'&&id!=='brief')mode=id
 page=id
 const pickup=!!(result?.win&&result?.night)
 front.classList.toggle('pickup',pickup)
 $('art').style.backgroundImage='url('+(pickup?ASSETS.boarding:ASSETS.cover)+')'
 front.hidden=false;hud.hidden=true;$('home').hidden=id!=='home';sheet.hidden=id==='home'
 $('loading').hidden=true
 music(true)
 game?.clear()
 if(id==='home'){
  choices($('primary'),location.hash==='#pawn'?[pawn,play,brief,controls]:location.hash==='#lastlaugh'?[watchLoss,play,controls]:location.hash==='#feeding'?[watchBite,night,play]:location.hash==='#nightmare'?[night,watchBite,play,controls]:[play,brief,night,controls])
  return
 }
 let html,opts
 switch(id){
  case 'pause':
   html=label('pin','Deadcreek Plaza &nbsp; / &nbsp; Tennessee')+'<h2>Paused</h2>'
   const quality=['Graphics · '+game.renderMode(),'full',()=>{
     const b=buttons[3];b.innerHTML=svg('full')+'Graphics · '+game.renderMode(true);highlight(3,false)
   }]
   opts=[resume,brief,controls,quality,game.nightMode?retryNight:restart,home];break
  case 'controls':{
   const undead=mode==='pause'?game.nightMode:['#nightmare','#feeding'].includes(location.hash)
   const rows=[
    ['W A S D','Move'],['Shift / C','Sprint / toggle crouch'],['F / A D','Take or leave cover / slide along it'],['Mouse / ↑ ↓ ← →','Look around'],['RMB','Aim at Earl, then move to pick a zone'],['LMB / Space','Shoot or swing'],['Q / 1 2 3 4','Switch gear · 4 tracks the bag'],['R / X','Reload / switch shoulder'],['E / T','Use or pick up / taunt'],['Hold V / H','Orbit character / hide HUD'],['Esc / P','Pause']
   ]
   rows.push(['Tab / SM','Savvy Mode · scan for clues and routes'],['5 / 6','Suppressed pistol / cycle pawn tools'])
   if(!undead)rows.push(['E / G','Behind Earl with wrench · quick / beatdown'])
   if(undead){
     rows[2]=['A / D','Press once when the ring reaches gold']
     rows[4]=['RMB','Aim at Earl’s head']
     rows[6]=['Q / 1 2 3','Pistol, wrench or recovered shotgun']
   }
   html=label('pad',undead?'Nightmare':'Field guide')+'<h2>Controls</h2><div class="grid">'+rows.map(([a,b])=>'<span>'+a.split(' ').map(k=>k==='/'?' / ':'<kbd>'+k+'</kbd>').join('')+'</span><span>'+b+'</span>').join('')+'</div><p>'+ (matchMedia('(pointer:coarse)').matches?(undead?'Tap A or D when the white ring reaches gold. Use the left stick to run and drag on the right to look.':'Use the left stick to move. Drag on the right to look. Tap AIM and drag to choose a hit zone.'):undead?'Bait Earl at the edge. Press A or D once when the white ring touches gold. A headshot stops him for 15 seconds.':'Hit A, D or Space on cue. For the bag, wait for the white bar to enter the gold zone.')+'</p>'
   opts=mode==='home'?[back,['Animation preview','play',openReel]]:[back];break
  }
  case 'brief':
   if(mode==='pause'&&game.nightMode){
     html=label('target','Deadcreek Plaza &nbsp; / &nbsp; Nightmare')+'<h2>The last bus</h2><p>Earl’s back. Shoot his head for 15 seconds of breathing room. Get far enough ahead and he’ll have to sniff you out.</p><p>Run up the west ramp to the flashing beacons. Stand near the open edge. When he locks on, press A or D once as the white ring reaches gold. You can also tap a side. Only the fall will finish him.</p>'
     opts=[resume,back];break
   }
   html=label('pin','Deadcreek Plaza &nbsp; / &nbsp; Outside Nashville, TN')+'<h2>The $10,000 Fix</h2><div class="targetPhoto"><div></div><section><small>Target &nbsp; / &nbsp; Mechanic</small>EARL “EASY MONEY” DOBBS</section></div><p>Crotchcrickets came in for a wiper blade. Earl wanted ten grand. Then he had the nerve to ask for a tip.</p><p><strong>Take out Earl and return to your red sedan.</strong> Ring the bell in Bay 01 and wait for Earl under the lift, or use the office phone to call him to the drum. The tax office holds the invoice and a shotgun.</p><p>Lucky 7 Pawn is next to Bay 03. Use Tab or SM to scan behind the till or follow ticket 07 from the GOLD window to the jewelry case and returns drawer. Stay unseen.</p>'
   opts=[mode==='pause'?resume:play,back];break
  case 'result':{
   if(result.night){
     if(result.preview){
       html=label('target','Nightmare &nbsp; / &nbsp; Preview')+'<h2>Fresh meat.</h2><p>Earl just picked his next meal.</p>'
       opts=[['Watch again','restart',watchBite[2]],night,home]
     }else if(result.win){
       html=label('target','Nightmare cleared &nbsp; / &nbsp; '+result.time)+'<h2>Last bus out.</h2><small>Headshots &nbsp; '+result.downed+' &nbsp; / &nbsp; Brutality &nbsp; 5 of 5</small>'
       opts=[['Play again','restart',night[2]],home]
     }else{
       html=label('target','Nightmare &nbsp; / &nbsp; '+result.time)+'<h2>He caught you.</h2><p>Run up the ramp on the west side. Wait by the open edge. Press A or D when the ring enters gold. A headshot buys you 15 seconds.</p>'
       opts=[retryNight,home]
     }
     break
   }
   if(result.preview){
     html=label('target','Chapter 01 &nbsp; / &nbsp; Preview')+'<h2>Earl’s last laugh</h2><p>Five takes. Earl’s got plenty of time to kill.</p>'
     opts=[['Another take','restart',watchLoss[2]],play,home];break
   }
   const {win,fin,score,time,paper,stealth,damage,zone}=result
   let best=score
   try{best=Math.max(score,Number(localStorage.getItem('cc-best')||0));if(win)localStorage.setItem('cc-best',String(best))}catch{}
   html=label('target',win?'Chapter 01 &nbsp; / &nbsp; Mission complete':'Chapter 01 &nbsp; / &nbsp; Mission failed')
   if(win){
    sfx('win')
    html+='<h2>Paid in full</h2><div class="rating">'+'★'.repeat(fin.rating)+'<i>'+'★'.repeat(5-fin.rating)+'</i></div><small>Revenge-O-Meter &nbsp; '+fin.pressure+' / 100 &nbsp; • &nbsp; Brutality &nbsp; '+fin.rating+' / 5 &nbsp; • &nbsp; '+fin.name+(zone?' &nbsp; / &nbsp; '+zone:'')+'</small><p>“'+fin.line+'”</p><div class="grid"><span>Time</span><span>'+time+'</span><span>Invoice</span><span>'+(paper?'Recovered':'Still on file')+'</span><span>Approach</span><span>'+(stealth?'Undetected':'Loud')+(damage===0?' &nbsp; • &nbsp; Unhurt':'')+'</span><span>Score</span><span>'+score+' &nbsp; / &nbsp; Best '+best+'</span></div>'
   }else{
    html+='<h2>Dead on arrival</h2><p>Earl’s still charging you for labor.</p><p>Try the lift switch in bay 01, or cut through the offices for a shotgun and a first aid kit.</p>'
   }
   opts=[restart,home];break
  }
  default: html='<h2>Unable to start</h2><p>This level requires WebGL 2. Try Chrome or Edge with graphics acceleration enabled.</p>';opts=[back]
 }
 sheet.innerHTML=html+'<nav aria-label="Options"></nav>'
 sheet.scrollTop=0;choices(sheet.querySelector('nav'),opts)
}
function lock(){
 if(!screenCanvas.requestPointerLock||document.pointerLockElement||matchMedia('(pointer:coarse)').matches)return
 try{screenCanvas.requestPointerLock()?.catch(()=>lockFailed=true)}catch{lockFailed=true}
}
let take=0,playhead=0,frozen=false
const studio={sound:false,angle:.68,zoom:0,gear:1,dirty:false,hold:false,drag:null}
const inspecting=()=>mode==='reel'&&take===8
function redraw(){
 studio.dirty=true
 $('pose').textContent=['Pistol','Wrench','Shotgun'][studio.gear]
 $('closer').textContent=studio.zoom>.54?'Full body':'Close-up'
}
$('pose').onclick=()=>{studio.gear=(studio.gear+1)%3;redraw()}
$('closer').onclick=()=>{studio.zoom=studio.zoom>.54?0:1;redraw()}
screenCanvas.addEventListener('pointerdown',ev=>{
 if(!inspecting())return
 ev.preventDefault();screenCanvas.setPointerCapture(ev.pointerId)
 studio.drag={id:ev.pointerId,x:ev.clientX}
 studio.hold=true
})
screenCanvas.addEventListener('pointermove',ev=>{
 if(!inspecting()||studio.drag?.id!==ev.pointerId)return
 studio.angle-=(ev.clientX-studio.drag.x)*.009
 studio.drag.x=ev.clientX;redraw()
})
screenCanvas.addEventListener('lostpointercapture',()=>studio.drag=null)
screenCanvas.addEventListener('wheel',ev=>{
 if(!inspecting())return
 ev.preventDefault()
 studio.zoom=Math.max(0,Math.min(1,studio.zoom-ev.deltaY*.0013));redraw()
},{passive:false})
function chooseTake(index){
 if(take===10)game?.stopTape()
 take=(index+scenes.length)%scenes.length;playhead=0
 $('tapeSound').hidden=take!==10
 studio.sound=false;$('tapeSound').textContent='Play sound'
 music(take!==10)
 $('take').textContent=String(take+1).padStart(2,'0')+'   /   '+scenes[take]
 $('inspect').hidden=take!==8;screenCanvas.classList.toggle('inspecting',take===8)
 Object.assign(studio,{angle:.68,zoom:0,gear:1,drag:null,hold:false,dirty:false})
 if(take===8)redraw()
}
function closeReel(){
 $('reel').hidden=true;screenCanvas.classList.remove('inspecting')
 if(['#motion','#neon','#handling','#character','#cover','#vhs'].includes(location.hash))location.hash=''
 show('home')
}
async function openReel(){
 if(waiting)return
 waiting=true;mode=page='loading';$('loading').hidden=false
 try{
   if(!game){await document.fonts.load('24px Display');await document.fonts.ready;game=await createGame(data=>show('result',data))}
   game.reset();chooseTake(location.hash==='#neon'?5:location.hash==='#handling'?6:location.hash==='#character'?8:location.hash==='#cover'?9:location.hash==='#vhs'?10:0);frozen=false
   $('freeze').textContent='Pause';front.hidden=true;hud.hidden=true;$('reel').hidden=false
   last=performance.now();mode=page='reel'
 }catch(e){console.error(e);show('error')}
 finally{waiting=false;$('loading').hidden=true}
}
$('prevTake').onclick=()=>chooseTake(take-1)
$('nextTake').onclick=()=>chooseTake(take+1)
$('tapeSound').onclick=()=>{
 wake()
 studio.sound=!studio.sound
 if(!studio.sound)game.stopTape()
 $('tapeSound').textContent=studio.sound?'Mute tape':'Play sound'
}
$('freeze').onclick=()=>{frozen=!frozen;if(frozen)game.stopTape();$('freeze').textContent=frozen?'Play':'Pause'}
$('returnHome').onclick=closeReel
async function start(fresh,watchLoss=false,nightMode=false,shopStart=false){
 if(waiting)return
 waiting=true;wake();music(false)
 mode='loading';page='loading';$('loading').hidden=false
 lockFailed=false;if(!watchLoss)lock()
 try{
   if(!game){
    await document.fonts.load('24px Display');await document.fonts.ready
    game=await createGame(data=>show('result',data))
   }
   if(fresh)game.reset(nightMode,shopStart)
   if(watchLoss)game.beginDefeat()
   front.hidden=true;hud.hidden=false;$('loading').hidden=true
   $('hud').classList.remove('clean');aim=false;$('aim').style.color='';js.firstElementChild.style.transform='';last=performance.now();mode=page='game'
 }catch(e){console.error(e);mode='home';show('error')}
 finally{waiting=false}
}
function pause(){if(mode==='game')show('pause')}
$('pause').onclick=pause
$('skipScene').onclick=()=>game.press('Space')
$('volume').onclick=()=>{const on=toggle();icon('volume',on?'sound':'mute');$('volume').title=on?'Mute':'Unmute';$('volume').setAttribute('aria-pressed',String(!on))}
$('fullscreen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{$('fullscreen').title='Press F11 for fullscreen'}
}
document.addEventListener('fullscreenchange',()=>icon('fullscreen',document.fullscreenElement?'small':'full'))
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement){hasLock=true;lockFailed=false}
 else {if(hasLock&&mode==='game')pause();hasLock=false}
})
document.addEventListener('pointerlockerror',()=>{lockFailed=true})
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('keydown',ev=>{
 if(ev.metaKey||ev.ctrlKey||ev.altKey||waiting)return
 const k=ev.code
 if(k==='Tab'&&mode==='game')ev.preventDefault()
 if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(k))ev.preventDefault()
 if(ev.repeat)return
 wake()
 if(mode==='reel'){
   if(k==='Escape')closeReel()
   if(inspecting()&&k==='KeyQ')$('pose').click()
   if(inspecting()&&k==='KeyV')$('closer').click()
   if(k==='ArrowLeft')chooseTake(take-1)
   if(k==='ArrowRight')chooseTake(take+1)
   if(k==='Space')$('freeze').click()
   if(k==='Enter'&&$('reel').contains(document.activeElement))document.activeElement.click()
   return
 }
 if(mode==='game'){
  if(k==='KeyP'||k==='Escape'){pause();return}
  game.press(k)
 }else{
  if(k==='ArrowDown'||k==='KeyS'||k==='ArrowUp'||k==='KeyW')document.activeElement.blur()
  if(k==='ArrowDown'||k==='KeyS')highlight(selected+1)
  if(k==='ArrowUp'||k==='KeyW')highlight(selected-1)
  if(k==='Space'||k==='Enter'){
    if($('utils').contains(document.activeElement)&&document.activeElement.matches(':focus-visible'))document.activeElement.click()
    else buttons[selected]?.click()
  }
  if(k==='Escape'||k==='Backspace'||k==='KeyP'&&mode==='pause'){
   if(page==='brief'||page==='controls')show(mode)
   else if(mode==='pause')start(false)
   else if(mode==='result')show('home')
  }
 }
})
window.addEventListener('keyup',ev=>game?.release(ev.code))
window.addEventListener('contextmenu',ev=>ev.preventDefault())
screenCanvas.addEventListener('mousedown',ev=>{
 if(mode!=='game')return
 pressed=true
 if(!document.pointerLockElement&&!lockFailed)lock()
 game.pointer(ev.button,true)
})
window.addEventListener('mouseup',ev=>{if(mode==='game'){pressed=false;game.pointer(ev.button,false)}})
window.addEventListener('mousemove',ev=>{if(mode==='game'&&(document.pointerLockElement||pressed))game.look(ev.movementX,ev.movementY)})
screenCanvas.addEventListener('wheel',ev=>{if(mode==='game')game.press('KeyQ')})
let touchId=-1,tx,ty,aim=false
screenCanvas.addEventListener('pointerdown',ev=>{
 if(mode!=='game'||ev.pointerType!=='touch')return
 ev.preventDefault();screenCanvas.setPointerCapture(ev.pointerId);touchId=ev.pointerId;tx=ev.clientX;ty=ev.clientY
})
screenCanvas.addEventListener('pointermove',ev=>{
 if(touchId!==ev.pointerId||mode!=='game')return
 game.look((ev.clientX-tx)*2,(ev.clientY-ty)*2);tx=ev.clientX;ty=ev.clientY
})
screenCanvas.addEventListener('pointerup',()=>touchId=-1)
const js=$('stick')
function joystick(ev){
 if(!js.hasPointerCapture(ev.pointerId))return
 const r=js.getBoundingClientRect(),x=ev.clientX-r.left-r.width/2,y=ev.clientY-r.top-r.height/2,k=1/Math.max(39,Math.hypot(x,y))
 js.firstElementChild.style.transform='translate('+x*k*39+'px,'+y*k*39+'px)';game.stick(x*k,y*k)
}
js.onpointerdown=ev=>{js.setPointerCapture(ev.pointerId);joystick(ev)}
js.onpointermove=joystick
js.onlostpointercapture=()=>{js.firstElementChild.style.transform='';game.stick(0,0)}
$('fire').onpointerdown=ev=>{ev.target.setPointerCapture(ev.pointerId);game.pointer(0,true)}
$('fire').onlostpointercapture=()=>game.pointer(0,false)
for(const [id,key] of [['sm','Tab'],['fastFinish','KeyE'],['slowFinish','KeyG'],['leftCue','KeyA'],['rightCue','KeyD'],['endCue','Space']]){
 $(id).onclick=()=>{if(mode==='game'){game.press(key);game.release(key)}}
}
for(const el of document.querySelectorAll('#dodgeKeys button'))el.onpointerdown=ev=>{
 ev.preventDefault()
 if(mode==='game'){game.press(el.dataset.key);game.release(el.dataset.key)}
}
for(const el of document.querySelectorAll('#rhythm button'))el.onpointerdown=ev=>{
 ev.preventDefault()
 if(mode==='game'){game.press(el.dataset.code);game.release(el.dataset.code)}
}
$('taunt').onclick=()=>{game.press('KeyT');game.release('KeyT')}
$('brace').onclick=()=>{game.press('KeyF');game.release('KeyF')}
$('action').onclick=()=>game.press('KeyE')
$('swap').onclick=()=>game.press('KeyQ')
$('aim').onclick=()=>{aim=!aim;game.pointer(2,aim);$('aim').style.color=aim?'#ff734e':''}
const rain=$('rain'),ctx=rain.getContext('2d'),drops=Array.from({length:250},()=>[rand(),rand(),rand()])
function frame(now){
 const dt=Math.min(.09,Math.max(0,(now-last)/1000));last=now
 if(mode==='reel'){
   if(!frozen||playhead===0||studio.dirty){
     const advance=frozen&&playhead?0:dt
     playhead+=Math.max(.00001,advance)
     const stay=take===10&&location.hash==='#vhs'||take===8&&(location.hash==='#character'||studio.hold||studio.zoom>0||studio.gear!==1)
     if(playhead>=5.6&&!stay)chooseTake(take===9&&location.hash==='#cover'?9:take+1)
     if(take===8&&!studio.hold)studio.angle-=advance*(stay?.33:2*Math.PI/5.6)
     game.preview(advance,take,playhead,studio)
     if(frozen)game.stopTape()
     studio.dirty=false
   }
 }
 else if(mode==='game')game.step(dt)
 else if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  if(rain.width!==innerWidth||rain.height!==innerHeight){rain.width=innerWidth;rain.height=innerHeight}
  ctx.clearRect(0,0,innerWidth,innerHeight)
  for(let drop of drops){
   const [x,y,w]=drop,a=x*innerWidth,b=y*innerHeight
   ctx.strokeStyle='rgba(200,228,246,'+(.025+w*.12)+')'
   ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a-2*w,b+23*w);ctx.stroke()
   drop[1]=(y+dt*(.4+w*.84))%1;drop[0]=(x+1-dt*.048)%1
  }
 }
 requestAnimationFrame(frame)
}
show('home');requestAnimationFrame(frame)
if(['#motion','#neon','#handling','#character','#cover','#vhs'].includes(location.hash))openReel()
