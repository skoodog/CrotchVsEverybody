import {T,V,PI,group,mat,lit,box,mesh,cyl,segment,paint,flat,halo,lamp} from './graphics.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Tube geometry and tape noise are confined to the glass. Keep the movie
// in its native aspect ratio inside the old 4:3 mask, with a little overscan.
const tubeShader=`
uniform sampler2D picture;
uniform float clock,loss,roll,signal;
varying vec2 screenUV;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.11369,.13787,.0973));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
void main(){
 vec2 r=(screenUV-.5)*2.;
 vec2 uv=.5+r*.5*(.973+.026*dot(r,r));
 float field=floor(clock*29.97);
 float line=floor(uv.y*288.);
 float grain=hash(vec2(floor(screenUV.x*512.)+field*4.,line+.13*field));
 float jump=hash(vec2(line,field));
 float band=1.-smoothstep(.005,.083,abs(uv.y-fract(1.-clock*.369)));
 float scrape=band*roll;
 float scan=.965+.035*sin(uv.y*1472.)*(1.-smoothstep(.001,.005,fwidth(uv.y)));
 float skew=(jump-.5)*(.0017+.13*scrape)+sin(uv.y*8.+clock*9.)*.0014;
 skew+=.011*exp(-uv.y*42.)*sin(75.*clock)+.012*roll*sin(field*7.3);
 uv.x+=skew;
 uv.y=fract(uv.y+.007*roll*sin(field*4.)+.52*loss+.0009*(hash(vec2(field,7.))-.5));
 vec2 tape=(uv-.5)*vec2(.985,1.31)+.5;
 float activeFilm=smoothstep(-.004,.008,tape.y)*(1.-smoothstep(.992,1.004,tape.y));
 vec2 d=vec2(.0026+.006*roll,0.);
 vec3 video=texture2D(picture,tape).rgb;
 vec3 bleed=vec3(texture2D(picture,tape-d).r,video.g,texture2D(picture,tape+d).b);
 video=mix(video,bleed,.58);
 float lum=dot(video,vec3(.30,.58,.12));
 video=mix(vec3(lum),video,.87-.69*roll)*activeFilm;
 video*=vec3(.94,1.01,1.055)*(.96+.042*hash(vec2(2.,field)));
 video+=.23*scrape*(jump-.23)+.043*(grain-.5);
 float torn=max(scrape,loss);
 float noise=grain*.63+jump*.23;
 video=mix(video,vec3(noise*.95,noise,noise*1.03),clamp(torn+.86*(1.-signal),0.,1.));
 if(uv.y<.04+.011*jump)video=mix(video,vec3(grain),.3+.45*roll);
 video*=scan*(1.-.12*dot(r,r));
 vec2 q=abs(r)-vec2(.866,.828);
 float glass=1.-smoothstep(.119,.144,length(max(q,0.)));
 float sheen=pow(max(0.,1.-length((r-vec2(-.63,.83))*vec2(.81,3.4))),3.);
 vec3 linearColor=pow(max(video,vec3(0.)),vec3(2.16))*1.68+vec3(.009,.018,.023);
 linearColor+=vec3(.11,.128,.145)*sheen+.013*max(0.,r.y);
 gl_FragColor=vec4(mix(vec3(.0034,.004,.005),linearColor,glass),1.);
 #include <colorspace_fragment>
}`
const cycles=t=>Math.sin(t*1.21)*.5+.5
const clamp=x=>Math.min(1,Math.max(0,x))
export function television(scene,mall,tex){
 const x=7.62,y=2.17,z=-2.23,angle=.547
 const shelf=group(mall,x,y,z)
 shelf.rotation.y=angle
 const iron=mat(0x454545,{map:tex.iron}),dark=mat(0x161718),trim=mat(0x303336),metal=mat(0xaeb2b5,{shininess:60})
 const amber=lit(0xff6421),green=lit(0x84f99a),black=mat(0x080c11)
 const shell=new T.MeshPhongMaterial({color:0x303235,shininess:37,specular:0x33302b})
 const soft=new T.MeshPhongMaterial({color:0x101112,shininess:41,specular:0x242624})
 function molded(p,m,x,y,z,w,h,d,r){
   const o=mesh(new RoundedBoxGeometry(w,h,d,3,r),m)
   o.position.set(x,y,z);p.add(o);return o
 }
 // Suspended steel angle shelf independent of the working tool chest.
 box(shelf,iron,0,-.035,0,1.53,.071,.956)
 box(shelf,dark,0,-.057,.472,1.551,.043,.037)
 box(shelf,iron,0,-.119,-.36,1.55,.099,.07)
 for(const s of [-1,1]){
   box(shelf,iron,s*.73,-.086,0,.051,.09,1.03)
   box(shelf,iron,s*.735,.965,-.416,.047,2.18,.063)
   segment(shelf,iron,V(s*.732,-.092,.361),V(s*.731,1.64,-.41),.014)
   for(const h of [.003,.081,.154,1.52,1.79])cyl(shelf,metal,s*.738,h,-.38,.015,.012,.015,6).rotation.x=PI/2
   box(shelf,metal,.737*s,2.03,-.418,.205,.044,.186)
 }
 const set=group(shelf,0,.468,.078)
 set.rotation.x=.11
 molded(set,shell,0,0,.052,1.243,.86,.568,.057)
 molded(set,soft,0,.021,-.207,1.08,.741,.448,.072)
 molded(set,soft,0,.024,.316,1.168,.762,.062,.046)
 molded(set,shell,0,.019,.347,1.105,.751,.038,.039)
 molded(set,soft,0,.026,.37,1.012,.716,.037,.034)
 for(const s of [-1,1]){
   box(shelf,black,.42*s,.041,.165,.119,.078,.372)
   for(let i=0;i<38;i++)box(set,black,.534*s,-.282+i*.0163,.366,.044,.009,.013)
   for(let i=0;i<21;i++)box(set,dark,.622*s,.24-i*.017,-.034,.007,.009,.272)
   for(let i=0;i<5;i++)box(set,trim,.623*s,.31-i*.011,-.035,.01,.005,.27)
 }
 // Convex picture tube with softened corners and dark glass border.
 const video=document.createElement('video')
 video.defaultMuted=video.muted=true;video.loop=true;video.playsInline=true;video.preload='auto'
 video.src=ASSETS.tape
 const texture=new T.VideoTexture(video)
 texture.minFilter=texture.magFilter=T.LinearFilter
 const uniforms={picture:{value:texture},clock:{value:0},roll:{value:0},loss:{value:0},signal:{value:0}}
 const shader=new T.ShaderMaterial({uniforms,vertexShader:'varying vec2 screenUV;void main(){screenUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:tubeShader})
 const glass=new T.PlaneGeometry(.972,.702,40,34),p=glass.attributes.position
 for(let i=0;i<p.count;i++){
   const x=p.getX(i)/.486,y=p.getY(i)/.351
   p.setXYZ(i,x*.486*(1-.019*y*y),y*.351*(1-.024*x*x),.055*(1-x*x)*(1-y*y))
 }
 const tube=mesh(glass,shader)
 const screen=group(scene,x,y,z);screen.rotation.y=angle
 const pivot=group(screen,0,.468,.078);pivot.rotation.x=.11
 tube.position.set(0,.026,.39);pivot.add(tube)
 const glow=halo(pivot,0,.05,.487,0x6bbdff,1.72,.125,1.29)
 const wash=lamp(scene,x+.44,2.58,z+.62,0x73b9ff,1.24,3.2)
 const badge=paint(512,78,c=>{
   c.fillStyle='#121318';c.fillRect(0,0,512,78);c.fillStyle='#eaddc2'
   c.font='italic 65px Strong';c.fillText('CUMBERLAND',35,62,442)
 })
 flat(set,lit(0xcdbb9d,{map:badge}),0,-.382,.338,.208,.032)
 for(let i=0;i<6;i++)box(set,i===5?metal:dark,.301+i*.042,-.377,.34,.031,.018,.011)
 box(set,green,.561,-.377,.337,.009,.009,.013)
 for(let i=0;i<3;i++)cyl(set,[amber,metal,black][i],-.51+i*.031,-.375,.345,.011,.026).rotation.x=PI/2
 // Top-mounted cassette deck with a recessed gate and backlit time counter.
 const deck=group(shelf,.04,.984,.075)
 for(let s of [-1,1])box(deck,black,s*.253,-.081,0,.074,.047,.29)
 molded(deck,soft,0,0,0,.713,.141,.436,.011)
 box(deck,iron,0,.054,.216,.697,.025,.007)
 box(deck,dark,-.146,.005,.222,.342,.062,.009)
 box(deck,black,-.146,-.015,.228,.334,.012,.009)
 const logo=paint(512,70,c=>{
   c.fillStyle='#14161a';c.fillRect(0,0,512,70);c.fillStyle='#d4d3ce'
   c.font='italic 49px Strong';c.fillText('VHS',21,53)
   c.font='33px Mono';c.fillText('HI-FI   4 HEAD',185,51,308)
 })
 flat(deck,lit(0xc9c7b4,{map:logo}),-.147,.011,.23,.307,.042)
 box(deck,black,.133,.012,.224,.18,.069,.014)
 const lcd=paint(512,144,()=>{})
 flat(deck,lit(0x72ffb7,{map:lcd}),.133,.012,.234,.175,.059)
 for(let i=0;i<6;i++)box(deck,i===3?metal:trim,.052+i*.03,-.042,.22,.025,.013,.014)
 box(deck,amber,.316,.041,.226,.017,.008,.01)
 cyl(deck,metal,.285,-.009,.226,.035,.024,.035,26).rotation.x=PI/2
 cyl(deck,trim,.285,-.009,.239,.028,.008,.028,26).rotation.x=PI/2
 for(let i=0;i<18;i++)box(deck,trim,.115+i*.011,.071,0,.005,.003,.206)
 function lead(points){
   const curve=new T.CatmullRomCurve3(points)
   shelf.add(mesh(new T.TubeGeometry(curve,32,.009,7,false),black))
 }
 lead([V(.355,1,-.055),V(.58,.92,-.05),V(.699,.74,-.08),V(.672,.12,-.255),V(.52,.11,-.36)])
 lead([V(-.46,.35,-.306),V(-.647,.262,-.38),V(-.589,.617,-.41),V(-.716,1.1,-.391),V(-.73,2,-.43)])
 let last=-1,starting=false,seeks=0
 function update(t,playhead){
   if(video.paused&&!starting){
     starting=true;video.play().catch(()=>{}).finally(()=>starting=false)
   }
   if(video.readyState>=2&&Number.isFinite(video.duration)&&Number.isFinite(playhead)&&!video.seeking){
     const error=playhead-video.currentTime
     const d=error-Math.round(error/video.duration)*video.duration
     if(Math.abs(d)>.245){video.currentTime=playhead;seeks++}
     else video.playbackRate=1+Math.max(-.04,Math.min(.04,d*.19))
   }
   const sec=Math.floor(video.currentTime)
   if(last!==sec){
     last=sec
     const c=lcd.image.getContext('2d')
     c.fillStyle='#04100d';c.fillRect(0,0,512,144)
     c.fillStyle='#c9fff3';c.font='96px Mono';c.fillText('0:00:'+String(sec).padStart(2,'0'),20,105,472)
     lcd.needsUpdate=true
   }
   const pulse=(period,phase,w)=>clamp(1-Math.abs(((t+phase)%period)-period*.5)/w)
   const roll=Math.max(pulse(7.71,.68,.71),pulse(11.73,1.14,1.04))
   const loss=pulse(13.27,1.594,.29)
   uniforms.clock.value=t;uniforms.signal.value=Number(video.readyState>=2)
   uniforms.roll.value=roll;uniforms.loss.value=loss*loss*(3-2*loss)
   const flicker=(.85+.23*cycles(t)+.042*Math.sin(23*t))*(1-.74*loss)
   glow.material.opacity=.102*flicker;wash.intensity=1.31*flicker
 }
 return {video,tube,uniforms,update,get seeks(){return seeks},pause(){video.pause()}}
}
