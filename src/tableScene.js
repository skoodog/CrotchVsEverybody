import {T,V,group,lit,cyl,mat,flat,PI,halo,clamp,box,segment} from './graphics.js'
import {handRig} from './hands.js'
import {shedScene} from './shed.js'
import {hero} from './holdem.mjs'

// Coordinates on the 1672 x 941 portrait atlas. Each seat has its own
// skeletal hierarchy with a chest, neck, forearms and a separate blink.
const W=1672,H=941
const people=[
 // left, right, skull center/radii, eyes, hands
 [0,245,155,272,62,80,148,280,185,288,194,428],
 [245,498,385,264,48,69,365,255,399,260,398,428],
 [498,713,587,256,49,70,575,260,607,256,602,429],
 [713,936,826,236,45,60,816,233,850,239,832,429],
 [936,1158,1032,254,53,70,1014,255,1044,246,1040,430],
 [1158,1416,1274,264,55,74,1254,267,1290,261,1265,430],
 [1416,W,1524,264,52,76,1506,270,1541,269,1559,373]
]
const soft=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const bell=(v,w)=>Math.exp(-v*v/(w*w))
const {sin,cos}=Math
function guest(scene,material,idx){
 const [a,b,cx,cy,rx,ry,ex,ey,fx,fy,hx,hy]=people[idx]
 const points=[],uv=[],faces=[],weights=[],indices=[],blink=[]
 const cols=Math.ceil((b-a)/2),rows=194
 const depth=(x,y,px,py,w,h)=>Math.sqrt(Math.max(0,1-((x-px)/w)**2-((y-py)/h)**2))
 // Profile the cranium, nose, ribcage, shoulders and knuckles. The face is
 // projected onto the curved surface in its neutral pose.
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const x=a+(b-a)*i/cols,y=126+j*2
   const k=j*(cols+1)+i
   const face=depth(x,y,cx,cy,rx,ry)
   const nose=depth(x,y,(ex+fx)*.5,(ey+fy)*.5+16,11,20)
   const rib=depth(x,y,(a+b)/2,392,123,117)
   const palm=depth(x,y,hx,hy,idx===6?62:76,49)
   const mask=soft(Math.min(b-x,x-a),0,21)*soft(y,126,168)*(1-soft(y,456,478))
   const neck=1-soft(Math.hypot((x-cx)/rx,(y-cy)/ry),.9,1.36)
   const wrist=(1-neck)*(1-soft(Math.hypot((x-hx)/98,(y-hy)/70),.49,1.19))
   const chest=(1-neck-wrist)*soft(y,249,331)
   const z=54*face+13*nose+43*rib+81*palm
   points.push(x,-y,z)
   uv.push(x/W,1-y/H)
   const lid=(xx,yy)=>bell(x-xx,8.2)*bell(y-yy,5.4)*(y-yy)*.89
   blink.push(0,(lid(ex,ey)+lid(fx,fy))*(idx===3?.47:1),0)
   indices.push(0,1,2,3)
   weights.push(1-(neck+wrist+chest)*mask,chest*mask,neck*mask,wrist*mask)
   if(j<rows&&i<cols)faces.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2)
 }
 const surface=new T.BufferGeometry()
 surface.setAttribute('position',new T.Float32BufferAttribute(points,3))
 surface.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 surface.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 surface.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
 surface.morphAttributes.position=[new T.Float32BufferAttribute(blink,3)]
 surface.morphTargetsRelative=true;surface.setIndex(faces)
 const body=new T.SkinnedMesh(surface,material)
 const [anchor,chest,head,arms]=Array.from({length:4},()=>new T.Bone)
 body.add(anchor);anchor.add(chest,arms);chest.add(head)
 chest.position.set(cx,-451,0);head.position.set(0,451-cy-ry*.61,9)
 arms.position.set(hx,-hy-28,37)
 body.bind(new T.Skeleton([anchor,chest,head,arms]))
 body.frustumCulled=false;scene.add(body)
 const phase=idx*2.79,frequency=1.33+.097*idx
 const signs=[1,-1,1,-1,-1,1,-1]
 const state={look:0,fold:0,bob:0,breath:0,turn:0}
 function pose(time,dt,h,pulse,beat,lookUp,loss){
   const turn=h?.turn===idx,folded=h?.players[idx].folded
   const wonder=sin(time*.77+phase*2)*.5+.5
   const side=signs[idx]
   const winner=h?.winners.includes(idx)
   state.turn=T.MathUtils.damp(state.turn,turn?1:0,6,dt)
   state.fold=T.MathUtils.damp(state.fold,folded?1:0,4.6,dt)
   const look=h&&h.turn!==-1&&h.turn!==hero?clamp((h.turn-idx)*.41,-1,1):side*.12
   state.look=T.MathUtils.damp(state.look,look,3.3,dt)
   const breath=sin(time*frequency+phase)+.21*sin(time*frequency*1.94+phase)
   const fidget=sin(time*(.98+.035*idx)+phase)+.21*cos(time*3.3+phase)
   const active=state.turn,fold=state.fold
   chest.position.y=-451+breath*1.69+active*2.16-fold*1.4
   chest.rotation.x=.022*breath-.038*active
   chest.rotation.z=.016*fidget+.014*side*active
   head.rotation.order='YXZ'
   head.rotation.y=.113*state.look+.075*fidget+.027*sin(time*2.2+phase)
   head.rotation.x=-.082*sin(time*1.28+phase)-active*.128-.151*pulse+(winner?.09:0)+.061*fold
   head.rotation.z=.045*cos(time*.72+phase)+side*.04*(active+pulse)
   const t=(time+phase)%(3.58+.31*idx)
   body.morphTargetInfluences[0]=Math.max(0,1-Math.abs(t-.135)/.102)
   arms.rotation.x=.066*sin(time*2.2+phase)+.109*active
   arms.rotation.z=side*(.049*fidget+.081*pulse)
   arms.position.x=hx+2.7*breath+side*pulse*3.41
   arms.position.y=-hy-28+2.2*sin(time*1.8+phase)+wonder*4+active*8-pulse*6-fold*8
   if(idx===6){
     arms.position.y+=sin(time*1.28+phase)*4.9
     arms.position.x+=head.rotation.y*21
   }
   // React to the knock, then follow the active seat and table talk.
   head.rotation.x+=.19*(1-lookUp)
   head.position.y=451-cy-ry*.61-10*(1-lookUp)
   const scene=beat?.cue,part=beat?.seat===idx
   const speaking=part&&scene!=='siren'
   if(speaking){
     head.position.y+=2*sin(time*22);head.rotation.z+=.04*sin(time*7)
     chest.position.y+=3.3
   }
   if(idx===0&&h&&(!turn||scene==='glance')){
     const glance=soft(sin(time*1.83),-.59,.56)
     head.rotation.y+=.29*glance;head.rotation.x+=.18*glance*cos(time*3.5)
   }
   if(idx===1&&h){
     const check=scene==='watch'?1:soft(sin(time*1.47),.52,.99)
     head.rotation.x+=.25*check;head.rotation.y-=.16*check
     arms.rotation.z-=.096*check
     if(scene==='poke')arms.position.x+=14*sin(PI*beat.progress)
   }
   if(idx===2&&scene==='poke')head.rotation.y-=.33*soft(beat.progress,.27,.74)
   if(idx===3&&scene==='hair'){
     head.rotation.z+=.139*sin(PI*beat.progress)
     chest.rotation.z+=.049*sin(time*6)
   }
   if(idx===3&&scene==='pivot'){
     // Check the room, glance down at the felt, then deliver the deflection.
     const u=beat.progress
     head.rotation.y+=.24*sin(2*PI*u)
     head.rotation.x+=.19*sin(PI*u)
     chest.rotation.z-=.056*sin(PI*u)
   }
   if(idx===6){
     if(speaking){
       const lean=sin(PI*beat.progress)
       head.position.y+=8*lean;chest.rotation.x+=.091*lean
       arms.rotation.x+=.14*lean
     }
   }
   if(idx===6&&(scene==='alert'||scene==='siren')){
     head.rotation.y+=.39*sin(8*time);head.position.y+=8;chest.position.y+=6
   }
   if((idx===1||idx===2)&&scene==='snicker'){
     head.rotation.x+=.12;chest.position.y+=3.5*sin(time*22)
   }
   // Each losing player has a different tell, amplified on elimination.
   const k=loss+(!winner&&h?.done&&!h.players[idx].out?.28*pulse:0)
   if(k){
     head.rotation.x+=k*[.34,.32,-.17,-.22,.21,-.26,.12][idx]
     head.rotation.y+=k*[.26,-.29,.02,.18,-.24,0,.42][idx]*cos(time*6)
     head.rotation.z+=k*[-.19,.03,.18,-.16,.23,-.08,.18][idx]
     arms.position.y+=k*[-21,12,-19,-22,-16,21,-24][idx]
     chest.position.y-=k*[11,7,3,0,11,-7,8][idx]
     chest.rotation.z+=k*.061*side
   }
   state.bob=arms.position.y+hy+28
 }
 return {pose,state,hx}
}

function props(stage,tex){
 const gold=mat(0xd9ae64),steel=mat(0x211d1a)
 const watch=group(stage,330,-446,120)
 box(watch,steel,0,0,0,17,43,9)
 for(let i=-3;i<=3;i++)box(watch,gold,0,i*6,5,16,3,2)
 for(let j=0;j<2;j++)cyl(watch,j?steel:gold,0,0,7+4*j,14-3*j,4).rotation.x=PI/2
 box(watch,gold,0,4,14,1,8,1);box(watch,gold,-3,1,14,6,1,1)
 const phone=group(stage,356,-433,130)
 box(phone,steel,0,0,0,37,67,6);box(phone,lit(0x365580),0,0,4,32,60,2)
 const lamp=box(phone,lit(0xf82926),0,0,6,24,14,2)
 const touch=group(stage),hand=group(touch)
 hand.scale.setScalar(407)
 const fingers=handRig(hand,tex.jacket,false,1)
 const forearm=segment(stage,mat(0xb97050),V(0,0,0),V(0,1,0),13)
 return (t,dt,beat,h)=>{
   const cue=beat?.cue,u=beat?.progress||0
   const check=cue==='watch'?1:soft(sin(t*1.47),.52,.99)
   watch.position.y=-445+2.7*sin(t)+check*8;watch.rotation.z=.39+check*.24*sin(9*t)
   phone.visible=cue==='siren'
   phone.position.y=-434+98*soft(u,0,.22)*(1-soft(u,.84,1))
   phone.rotation.z=.21+sin(12*t)*.063
   lamp.material.color.setHex(sin(18*t)>0?0xf42222:0x37cdff)
   const hair=cue==='hair',poke=cue==='poke'
   touch.visible=forearm.visible=hair||poke
   if(!touch.visible)return
   const f=soft(u,0,.37)*(1-soft(u,.57,.92))
   touch.position.set(hair?875+f*4:435+81*f,hair?-434+156*f:-431+62*f,147)
   touch.rotation.set(0,-1.06,hair?PI-.11:-1.42,'ZYX')
   fingers.pose(dt,.38,.2,1)
   const elbow=hair?V(910,-455,102):V(417,-454,109)
   const direction=touch.position.clone().sub(elbow)
   forearm.position.copy(elbow).lerp(touch.position,.5)
   forearm.scale.y=direction.length()
   forearm.quaternion.setFromUnitVectors(V(0,1,0),direction.normalize())
 }
}
export function performance(renderer,tex){
 const stage=new T.Scene(),cam=new T.OrthographicCamera(0,W,0,-H,.1,1600)
 cam.position.z=960
 const map=tex.eyes
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 const material=lit(0xffffff,{map,side:T.DoubleSide})
 const alwaysBare=material.clone()
 const guests=people.map((_,i)=>guest(stage,i===6?alwaysBare:material,i))
 // The lamps and felt stay still while the seats move in front of them.
 const backdrop=flat(stage,lit(0xffffff,{map}),W/2,-H/2,-2,W,H)
 const glow=halo(stage,843,-126,132,0xffc05e,1010,.055,433)
 const ember=halo(stage,1596,-358,158,0xff6322,47,.5,39)
 const smoke=Array.from({length:19},()=>halo(stage,0,0,161,0xb6bdd6,0,0))
 const key=new T.DirectionalLight(0xffd895,2.45)
 key.position.set(-.2,.85,.58);stage.add(key,new T.HemisphereLight(0xf4ddc7,0x2f343d,1.38))
 const actProps=props(stage,tex)
 const screen=new T.WebGLRenderTarget(W,H,{depthBuffer:true})
 const room=shedScene(renderer,tex,screen.texture,people)
 let t=0,actors=Array(8).fill(-20)
 function animate(dt,h,mode,time,idx,beat){
   t+=dt
   const pulse=i=>sin(PI*clamp((t-actors[i])/.62,0,1))
   if(mode==='open'||mode==='exit'||mode==='sit'&&time<2.86){
     room(dt,t,h,pulse,mode,time);return
   }
   const pan=mode==='pan',cut=mode==='out'||pan
   for(let i=0;i<hero;i++){
     const look=pan&&idx===-1?soft(time,.13+i*.058,.56+i*.058):1
     guests[i].pose(t,dt,h,pulse(i),beat,look,mode==='out'&&idx===i?sin(PI*clamp(time/2,0,1)):0)
   }
   actProps(t,dt,beat,h)
   material.map=(pan&&idx===-1&&time<.27||!cut&&!beat)?tex.table:tex.eyes
   glow.material.opacity=.071+.011*sin(t*2.91)+.002*sin(t*52)
   ember.position.set(1596+2.1*cos(t*1.05),-358+guests[6].state.bob,158)
   ember.material.opacity=.22+.58*Math.pow(.5+.5*sin(t*1.19),4)
   for(const [j,o] of smoke.entries()){
     const u=(t*.19+j/19)%1
     o.position.x=1595+41*sin(7*u+t*.72)*u+21*u
     o.position.y=-356+u*216+guests[6].state.bob*(1-u)
     o.material.opacity=.073*sin(u*PI)
     o.scale.set(19+u*92,13+u*72,1)
   }
   let width=W,height=H,x=W/2,y=H/2
   if(cut){
     const aspect=innerWidth/innerHeight,wide=idx===-1
     const target=people[Math.max(0,idx)]
     height=wide?Math.min(H,Math.max(570,W/aspect)):Math.min(560,Math.max(374,302/aspect))
     width=Math.min(W,height*aspect);height=width/aspect
     const slide=pan&&!wide?soft(time,0,.34):1
     const from=idx>0?people[idx-1][2]:W/2
     if(idx===0){
       const intro=Math.min(W,Math.max(570*aspect,W*.85))
       width=width*slide+intro*(1-slide);height=width/aspect
     }
     x=wide?W/2:clamp(from+(target[2]-from)*slide,width*.5,W-width*.5)
     y=wide?Math.max(height/2,346):target[3]+56
     if(height>H)y=H/2
     stage.background=new T.Color(0x080603)
   }
   cam.left=x-width/2;cam.right=x+width/2;cam.top=-y+height/2;cam.bottom=-y-height/2;cam.updateProjectionMatrix()
   renderer.setRenderTarget(cut?null:screen);renderer.render(stage,cam)
   if(!cut){
     room(dt,t,h,pulse,mode,time,beat)
     // Show the speaking player's hands and face in a live insert above captions.
     if(mode==='play'&&beat&&beat.seat!==hero&&innerWidth>innerHeight*1.3){
       const who=beat.cue==='siren'&&beat.progress>.49?6:beat.seat
       const cx=people[who][2]
       const w=Math.floor(innerWidth*.138),height=Math.floor(Math.min(innerHeight*.237,w*.93))
       const width=348*w/height
       cam.left=clamp((beat.cue==='poke'?cx+77:cx)-width*.5,0,W-width)
       cam.right=cam.left+width;cam.top=-145;cam.bottom=-493;cam.updateProjectionMatrix()
       const rect=[Math.floor(.018*innerWidth),Math.floor(.197*innerHeight),w,height]
       renderer.setViewport(...rect);renderer.setScissor(...rect);renderer.setScissorTest(true)
       renderer.render(stage,cam)
       renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight)
     }
   }
 }
 return {animate,cue:i=>actors[i]=t}
}
