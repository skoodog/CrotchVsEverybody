import {T,V,group,mesh,lit,cyl,mat,flat,PI,halo,radial,clamp} from './graphics.js'
import {handRig} from './hands.js'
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
 [1416,W,1520,264,54,70,1530,258,1561,252,1551,316]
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
 function pose(time,dt,h,pulse){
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
   state.bob=arms.position.y+hy+28
 }
 return {pose,state,hx}
}

function dealerHand(scene,tex){
 const wrist=group(scene),hand=group(wrist)
 hand.scale.setScalar(1320)
 const fingers=handRig(hand,tex.jacket,false,1)
 const orange=mat(0xd65618,{shininess:43}),ivory=mat(0xeccda7)
 cyl(hand,mat(0x793008),0,.067,0,.052,.044,.051)
 for(let i=0;i<9;i++)cyl(hand,orange,0,.05+.004*i,0,.052,.0029,.052,24)
 cyl(hand,orange,0,.195,0,.074,.24,.091,28)
 cyl(hand,ivory,0,.129,0,.079,.022,.081,28)
 cyl(hand,mat(0x743d25),0,.144,0,.0806,.007,.081,28)
 const shadow=flat(scene,lit(0x080303,{transparent:true,map:radial(),opacity:.91,depthWrite:false}),0,0,120,379,210)
 const piles=[]
 for(let i=0;i<3;i++){
   const stack=group(scene,1317+i*63,-824+(i%2)*22,147)
   const chip=mat([0x88251d,0x1f4840,0x282538][i])
   stack.rotation.x=.56
   for(let j=0;j<6+i;j++){
     cyl(stack,chip,0,j*6,0,28,5.5,28,28)
     cyl(stack,ivory,0,j*6+2.7,0,28.1,.91,28,28)
   }
   cyl(stack,chip,0,6*(6+i),0,24,1.6,24,28)
   flat(scene,lit(0x080303,{map:radial(),transparent:true,depthWrite:false,opacity:.86}),stack.position.x,stack.position.y-6,126,137,68)
   piles.push(stack)
 }
 const loose=group(scene,0,0,167)
 cyl(loose,mat(0x9f301c),0,0,0,26,5,26,32)
 cyl(loose,ivory,0,2.6,0,21,1,21,32)
 cyl(loose,mat(0x8c1c10),0,3.22,0,16,1,16,32)
 return (time,dt,pulse)=>{
   wrist.rotation.order='ZYX'
   wrist.rotation.set(.02+.061*sin(time*2.1),-1.39-.16*pulse,-2.26+.044*sin(time*1.73)-pulse*.22,'ZYX')
   wrist.position.set(1502+6*cos(time*1.1)-pulse*134,-871+sin(time*1.83)*7+pulse*113,280)
   shadow.position.x=wrist.position.x;shadow.position.y=wrist.position.y-37
   fingers.pose(dt,.28+.094*sin(time*2.27)+pulse*.31,.21+.14*cos(time*3.16),.41)
   loose.rotation.set(.84+.053*sin(time*3),time*1.8,.1)
   loose.position.set(1430+4*sin(time*1.64)-pulse*146,-795+4*sin(time*2.55)+pulse*117,164)
 }
}
export function performance(renderer,tex){
 const stage=new T.Scene(),cam=new T.OrthographicCamera(0,W,0,-H,.1,1600)
 cam.position.z=960
 const map=tex.table
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 const material=lit(0xffffff,{map,side:T.DoubleSide})
 const guests=people.map((_,i)=>guest(stage,material,i))
 // The lamps and felt stay still while the seats move in front of them.
 const backdrop=flat(stage,lit(0xffffff,{map}),W/2,-H/2,-2,W,H)
 const glow=halo(stage,843,-126,132,0xffc05e,1010,.055,433)
 const ember=halo(stage,1594,-288,158,0xff6322,47,.5,39)
 const smoke=Array.from({length:19},()=>halo(stage,0,0,161,0xb6bdd6,0,0))
 const key=new T.DirectionalLight(0xffd895,2.45)
 key.position.set(-.2,.85,.58);stage.add(key,new T.HemisphereLight(0xf4ddc7,0x2f343d,1.38))
 const hand=dealerHand(stage,tex)
 let t=0,actors=Array(8).fill(-20)
 function animate(dt,h){
   t+=dt
   const pulse=i=>sin(PI*clamp((t-actors[i])/.62,0,1))
   for(let i=0;i<hero;i++)guests[i].pose(t,dt,h,pulse(i))
   hand(t,dt,pulse(hero))
   glow.material.opacity=.071+.011*sin(t*2.91)+.002*sin(t*52)
   ember.position.set(1594+2.1*cos(t*1.05),-288+guests[6].state.bob,158)
   ember.material.opacity=.22+.58*Math.pow(.5+.5*sin(t*1.19),4)
   for(const [j,o] of smoke.entries()){
     const u=(t*.19+j/19)%1
     o.position.x=1595+41*sin(7*u+t*.72)*u+21*u
     o.position.y=-286+u*216+guests[6].state.bob*(1-u)
     o.material.opacity=.073*sin(u*PI)
     o.scale.set(19+u*92,13+u*72,1)
   }
   renderer.setRenderTarget(null);renderer.render(stage,cam)
 }
 return {animate,cue:i=>actors[i]=t}
}
