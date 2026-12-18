import {T,V,clamp,group,distance,halo,lit,mesh,cyl} from './graphics.js'
import {stock,carried} from './stock.js'
import {entrance,inShop} from './pawn.js'
import {sfx} from './audio.js'

const $=id=>document.getElementById(id)
const touch=()=>matchMedia('(pointer:coarse)').matches
const mint=0x64ffda,amber=0xffb13a
export function searchMode(scene,world,player,earl,cam,select,toast,clearSight){
 const p=player.root.position,e=earl.root.position
 const kit=world.pawn.loot,wear=carried(player)
 const path=group(scene),pips=[],special=[]
 const ring=lit(0xffad4a,{transparent:true,opacity:.96,depthWrite:false,depthTest:false})
 for(let i=0;i<15;i++){
   const dot=cyl(path,ring,0,0,0,.055,.027,.055,8)
   dot.renderOrder=14
   pips.push(dot)
 }
 const hint=$('scanTag'),mode=$('scope'),active=$('sm'),pin=$('pawnPin')
 const glow=(root,color)=>{
   const glow=halo(root,0,.27,0,color,.86,.57)
   glow.material.depthTest=false;glow.renderOrder=11
   const material=lit(color,{side:T.DoubleSide,transparent:true,opacity:.57,depthWrite:false,depthTest:false})
   const copies=[]
   root.traverse(o=>{
     if(!o.isMesh)return
     const outline=mesh(o.geometry,material);outline.renderOrder=12
     copies.push([o,outline])
   })
   for(const [o,d] of copies)o.add(d)
   return (on,t)=>{
     glow.visible=material.visible=on
     if(on){material.opacity=.38+.21*Math.sin(t*4);glow.material.opacity=.49+.17*Math.cos(t*4)}
   }
 }
 for(const k of kit){
   k.paint=glow(k.model,k.id==='quiet'?amber:mint)
 }
 for(const [id,obj] of [['paper',world.receipt],['kit',world.kit],['loot',world.loot]]){
   special.push({id,pos:obj.position,paint:glow(obj,mint)})
 }
 function switchMode(s,on=!s.savvy){
   s.savvy=on
   $('hud').classList.toggle('savvy',on);active.setAttribute('aria-pressed',String(on))
   mode.hidden=!on;path.visible=on
   if(on){if(s.hunt||inShop(p)&&$('toast').textContent.includes('search the shop'))s.toast=0;sfx('scan')}
   else{
     hint.hidden=pin.hidden=true
     for(const item of [...kit,...special])item.paint(false)
   }
 }
 function reset(s){
   s.pack=new Set();s.held=null;s.visitedPawn=false;s.guarding=false;s.guard=0
   for(const k of kit)k.root.visible=true
   wear(s);switchMode(s,false)
 }
 function closest(s){
   if(!inShop(p)||s.vault||s.cover||s.orbit||s.bagging||s.ambush)return null
   let pick=null,best=1.98
   for(const k of kit){
     if(!k.root.visible||k.id==='quiet'&&!s.savvy)continue
     const d=distance(k.pos,p),dx=k.pos.x-p.x,dz=k.pos.z-p.z
     const dot=(dx*Math.sin(s.yaw)-dz*Math.cos(s.yaw))/Math.max(.01,d)
     if(dot<-.17&&d>.48||k.id==='quiet'&&p.x>20.03)continue
     const rank=d+.49*(1-dot)
     if(rank<best){best=rank;pick=k}
   }
   return pick
 }
 function collect(s,id){
   const k=closest(s)
   if(!k||k.id!==id||s.pendingSwing||s.shot>0)return
   k.root.visible=false;s.pack.add(id)
   select(stock[id].gun?0:1,id)
   sfx('click')
   const quick=touch()?'SWAP to cycle':id==='quiet'?'5 to equip':'6 to cycle tools'
   toast(stock[id].name+'   /   '+quick,1.44)
 }
 function predict(s){
   // Only extend a currently observed, committed route. Avoid drawing a
   // destination while Earl is searching, hiding or changing his mind.
   const n=s.night,visible=!s.dead&&!s.ambush&&!s.bagging&&distance(p,e)<21&&clearSight(p,e)
   const locked=n&&n.stage==='windup'
   const legs=locked?[e.clone().addScaledVector(n.lock,n.range+2.68)]:
     !n&&!s.alert&&!s.found&&!s.stun&&!s.cower?s.path:[]
   let nDots=0
   if(visible&&legs.length){
     const v=e.clone()
     for(const target of legs){
       const delta=target.clone().sub(v).setY(0)
       let len=delta.length()
       delta.normalize()
       while(len>.43&&nDots<pips.length){
         v.addScaledVector(delta,.43);len-=.43
         const dot=pips[nDots++]
         dot.position.copy(v);dot.position.y+=.079
         dot.scale.setScalar(1+.54*Math.sin(s.time*7-nDots*.57))
       }
       if(nDots===pips.length)break
     }
   }
   pips.forEach((o,i)=>o.visible=i<nDots)
   return nDots>1
 }
 function ui(s,project){
   const here=inShop(p),d=distance(p,entrance)
   if(here&&!s.visitedPawn){
     s.visitedPawn=true
     if(!s.savvy)toast((touch()?'Tap SM':'Press TAB')+' to search the shop. Check behind the register.',3.8)
   }
   const on=s.savvy&&!s.orbit&&!s.bagging&&!s.ambush
   pin.hidden=!(on&&!here&&!s.dead&&p.z>0&&d>2.5)
   if(!pin.hidden){
     project(pin,entrance.clone().setY(2.78),true)
     pin.style.left=clamp(parseFloat(pin.style.left),16,84)+'%'
     pin.textContent='LUCKY 7 PAWN   '+Math.round(d)+' M'
   }
   path.visible=on
   let count=0,nearest=null,rank=Infinity
   for(const k of kit){
     const active=on&&here&&k.root.visible
     k.paint(active,s.time)
     if(!active)continue
     count++
     const pc=k.pos.clone().project(cam)
     if(pc.z>1||Math.abs(pc.x)>.87||Math.abs(pc.y)>.81)continue
     const score=Math.hypot(pc.x,pc.y)*(k.id==='quiet'?.36:1)
     if(score<rank){rank=score;nearest=k}
   }
   for(const k of special){
     const reveal=on&&!s[k.id]&&distance(p,k.pos)<10
     k.paint(reveal,s.time)
     if(reveal)count++
   }
   hint.hidden=!nearest||!!s.active||rank>.62
   if(!hint.hidden){
     project(hint,nearest.pos.clone().add(V(0,.55,0)))
     hint.textContent=stock[nearest.id].name+'   '+Math.round(distance(p,nearest.pos))+' M'
     hint.classList.toggle('rare',nearest.id==='quiet')
   }
   if(on){
     const route=predict(s)
     $('readout').textContent=route?(s.night?'LUNGE LOCKED':'PREDICTED PATH'):here?count+' ITEMS  /  '+(s.pack.has('quiet')?'REGISTER CLEAR':'CHECK REGISTER'):count?count+' ITEMS NEARBY':'SCANNING'
   }
   const pick=closest(s)
   if(pick&&!s.active){
     s.active='collect:'+pick.id
     const ui=$('interact')
     ui.hidden=false;ui.classList.remove('coverHint')
     ui.innerHTML='<kbd>'+(touch()?'USE':'E')+'</kbd> Take '+stock[pick.id].name
     hint.hidden=true
   }
   if(s.held)$('weapon').textContent=stock[s.held].name
   if(s.pack.size){
     const list=['1 PISTOL','2 WRENCH',s.loot?'3 SHOTGUN':'',s.bag?'4 BAG':s.dead||s.night||s.lift?'':'4 FIND BAG',s.pack.has('quiet')?'5 QUIET':'',s.pack.size>Number(s.pack.has('quiet'))?'6 TOOLS':'']
     $('weapons').innerHTML=list.map((w,i)=>w&&i===(s.held?s.held==='quiet'?4:5:s.weapon)?'<b>'+w+'</b>':w).filter(Boolean).join(' · ')
   }
 }
 return {kit,wear,switchMode,reset,collect,ui}
}
