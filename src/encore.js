import {T,V,PI,clamp,mat,group,lamp} from './graphics.js'
import {reachHand} from './motion.js'
import {sfx,bandMix,quietParty} from './audio.js'
const {sin}=Math
const ease=n=>{n=clamp(n,0,1);return n*n*(3-2*n)}
const $=id=>document.getElementById(id)

// Both actors use their gameplay rigs. The pick travels between the actual
// wrists, then falls from the hand when the cheer sinks in.
export function encore(scene,player,picker,cam,say){
 const shape=new T.Shape()
 shape.moveTo(0,-.035);shape.bezierCurveTo(-.066,.038,-.01,.041,.026,.025)
 shape.quadraticCurveTo(.043,.012,0,-.035)
 const pick=group(scene)
 const shell=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.003,bevelSegments:2,bevelSize:.001,bevelThickness:.001}),
   mat(0xffac24,{emissive:0x9d2d04,shininess:90}))
 pick.add(shell)
 const fill=lamp(scene,-9.12,2.24,7.38,0xffe0ac,0,2.7)
 const jaw=picker.face.geometry.attributes.position,neutral=jaw.array.slice()
 // Separate the lips along the original lip line in the band's 1254px atlas.
 // The same opening drives the mesh so the jaw also moves in profile.
 const opening={value:0}
 const skin=picker.face.material=picker.face.material.clone()
 skin.onBeforeCompile=shader=>{
   shader.uniforms.opening=opening
   shader.fragmentShader='uniform float opening;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 lip=vMapUv*1254.-vec2(940.,695.);
     lip.y+=1.1-.028*lip.x*lip.x;
     vec2 uv=lip/vec2(7.7, .3+3.4*opening);
     float inside=1.-smoothstep(.8,1.06,length(uv));
     vec3 enamel=mix(vec3(.46,.31,.23),vec3(.042,.003,.004),smoothstep(-.53,-.32,uv.y));
     diffuseColor.rgb=mix(diffuseColor.rgb,enamel,inside*smoothstep(.0,.38,opening));
   `)
 }
 const p=player.root.position
 const from=V(),target=V()
 const cheerAt=7.22
 function reset(){
   fill.intensity=0;pick.visible=false;opening.value=0
   jaw.array.set(neutral);jaw.needsUpdate=true
 }
 function start(s){
   if(s.cheered||s.encore||s.alarm!==null||s.carrying||s.scene||s.accident)return
   s.encore={t:0,origin:p.clone(),yaw:s.yaw,concert:!!s.concert}
   s.concert=s.scan=s.aiming=false
   s.velocity.set(0,0,0);s.subtitle=s.toast=s.cheer=s.chant=0
   quietParty()
 }
 function stop(s){
   const b=s.encore
   if(!b)return
   p.copy(b.origin);s.yaw=b.yaw;s.concert=b.concert
   s.encore=null;s.subtitle=0;s.heckle=7;s.channel='';s.boom=4
   player.root.visible=true;player.grip.visible=true
   quietParty();reset()
 }
 function tick(s,dt){
   const b=s.encore,old=b.t,t=b.t+=dt
   const hit=when=>old<when&&t>=when
   s.subtitle=Math.max(0,s.subtitle-dt)
   bandMix(s.air,-.13,t<6.86?1.57:t<13.53?.21:.85,false)
   if(hit(2.55))sfx('pick')
   if(hit(4.07))sfx('betChip')
   if(hit(cheerAt)&&!s.cheered){
     s.cheered=true;say('BANJO','hawkeyes','Go Hawkeyes!')
   }
   if(hit(10.08))say('CROTCH','heartbreak','Damn it. I really liked this one.')
   if(hit(14.09))sfx('sheet')
   if(t>=15.35)stop(s)
 }
 function pose(s,dt){
   const t=s.encore.t
   const gate=(a,b,span=.37)=>ease((t-a)/span)*(1-ease((t-b)/span))
   const hello=gate(.36,2.49),wave=gate(1.2,2.22),give=gate(2.68,3.84)
   const caught=gate(3.32,8.99),heart=gate(4.3,8.58,.64)
   const gasp=gate(7.42,8.64,.29),bow=gate(8.67,13.12,.94)
   const gameFace=ease((t-13.05)/1.31)
   const call=gate(cheerAt,8.72,.17)
   const speech=gate(10.25,10.81,.08)+gate(12.16,13.6,.11)
   const blush=gate(4.7,6.4,.48)
   const lift=gate(6.85,8.86,.39)
   player.root.visible=true
   p.set(-9.55,0,6.47+.15*ease(t/1.31))
   player.root.rotation.y=PI-.07+.72*gameFace
   player.pose({dt,time:s.air,phase:t*6,speed:.23*(1-ease(t/1.21)),equip:3,
     speech:{hero:true,mouth:speech*(.49+.28*sin(t*23)),cry:bow*.6}})
   player.grip.visible=false
   player.upper.rotation.x+=.065*blush+.105*gasp-.2*bow
   player.head.rotation.x=.104+.06*hello-.08*blush*sin(t*7)+.093*gasp-.41*bow+.07*gameFace
   player.head.rotation.z=.114*hello+.088*blush-.099*gasp-.22*bow
   player.head.rotation.y=-.07+.11*blush+.22*bow*sin(t*3.26)-.46*gameFace
   const hand=player.limbs[1]
   reachHand(hand,V(.215+.082*sin(10*t),.681,-.33),wave)
   reachHand(hand,V(.139-.126*heart,.407+.052*heart,-.51+.291*heart),caught)
   reachHand(player.limbs[0],V(-.11,.64,-.233),gate(9.5,11.36,.55))
   hand.fingers.pose(dt,.12+.61*caught+.82*gameFace,.41,1-caught)
   picker.body.rotation.x+=.118*hello+.14*give+.09*blush-.113*lift
   picker.face.rotation.set(.145+.08*hello*sin(t*6)+.09*blush-.46*lift+.09*call*sin(13*t),-.108-.46*lift,.195*hello-.12*blush+.11*lift)
   opening.value=call*(.87+.13*sin(13*t))
   for(let i=0;i<jaw.count;i++){
     const u=neutral[i*3],v=neutral[i*3+1],z=neutral[i*3+2]
     if(z<.032||v>.116)continue
     const mouth=Math.exp(-((u/.052)**2)-(((v-.063)/.037)**2))
     jaw.setY(i,v-mouth*opening.value*.024+.007*blush*mouth*Math.abs(u)*28)
   }
   jaw.needsUpdate=true
   const offer=picker.hands[1]
   if(t<3.39)offer.getWorldPosition(from)
   if(t<8.98)hand.hand.localToWorld(target.set(0,-.066,-.016))
   const toss=ease((t-3.38)/.69),drop=clamp((t-8.95)/.55,0,1)
   pick.visible=t>2.79&&t<9.51
   pick.position.copy(from).lerp(target,toss)
   pick.position.y+=.224*sin(PI*toss)-1.49*drop*drop
   pick.rotation.set(.31+7*toss+12*drop,1.3+.52*sin(t*8),.52*t)
   fill.intensity=1.16+.61*blush-.45*bow
   fill.color.set(t<7.41?0xffdbac:0xc3dfff)
   const portrait=cam.aspect<1
   const shot=(x,y,z,a,b,c,fov)=>{
     cam.position.set(x,y,z);cam.lookAt(a,b,c)
     cam.fov=fov+(portrait?19:0)
   }
   if(t<1.73)shot(-9.03,1.82,6.08+.14*t,-9.64,1.8,8.01,38)
   else if(t<2.9)shot(-10.39,1.89,7.64,-9.55,1.55,6.61,40)
   else if(t<4.7)shot(-7.83,1.671,7.28,-9.61,1.55,7.39,portrait?70:48)
   else if(t<5.94)shot(-9.32,1.788,7.67,-9.56,1.5,6.58,42)
   else if(t<8.15)shot(-9.3,1.72,6.84+.103*(t-6),-9.61,1.865,8.13,44-3*lift)
   else if(t<13.88){
     shot(-10.22+.02*(t-8),1.765-.24*bow,7.64-.046*(t-8),-9.54,1.644-.054*bow,6.66,35+9*bow)
     cam.rotateZ(-.07*bow)
   }else shot(-8.18,1.5,7.56,-9.53,1.39,6.73,44)
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   $('hud').classList.add('interlude')
   $('cutTitle').hidden=$('skipScene').hidden=false
   $('cutTitle').textContent=t<8.21?'THE PALACE PLAYERS   /   ONE MORE SONG':'FOURTH & WRONG   /   COMMITTED TO THE BIT'
   $('feedback').style.background='rgba(0,0,0,'+Math.max(1-ease(t/.39),ease((t-14.84)/.5))+')'
 }
 return {reset,start,tick,pose,stop}
}
