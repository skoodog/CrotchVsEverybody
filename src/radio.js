import {T,V,group,mat,lit,box,cyl,flat,segment,shade,halo,paint,PI} from './graphics.js'

// The bench radio in Bay 02. The casing and controls are baked into the
// static scenery. Four small live LED columns follow the speaker signal.
export function workRadio(mall,scene,tex){
 const x=7.38,y=1.17,z=-2.1,rot=.656
 const r=group(mall,x,y,z);r.rotation.y=rot
 const black=mat(0x101418),plastic=mat(0x3b4042,{map:tex.iron}),rim=mat(0xc9bd98,{shininess:88}),brass=mat(0xbc822e),red=mat(0x99280d)
 const chrome=mat(0xacaea5,{shininess:90})
 box(r,black,0,.23,0,.856,.418,.237)
 box(r,plastic,0,.238,.004,.865,.381,.238)
 box(r,rim,0,.235,.125,.84,.372,.012)
 box(r,black,0,.236,.132,.83,.361,.01)
 box(r,plastic,0,.228,.14,.82,.349,.011)
 for(const s of [-1,1]){
   box(r,black,s*.299,.012,0,.11,.024,.174)
   box(r,black,s*.319,.474,-.049,.038,.181,.038)
   box(r,chrome,s*.319,.506,-.041,.021,.087,.038)
   for(let i=0;i<9;i++)box(r,black,.433*s,.181+i*.019,-.014,.005,.009,.127)
   for(const h of [.061,.405])cyl(r,rim,s*.397,h,.15,.007,.009,.007,7).rotation.x=PI/2
 }
 box(r,black,0,.554,-.049,.669,.037,.042)
 box(r,plastic,0,.563,-.049,.44,.027,.049)
 for(let i=0;i<8;i++)box(r,i===0?red:rim,-.18+i*.05,.451,.067,.046,.022,.069)
 // Extendible aerial.
 cyl(r,black,-.366,.447,-.07,.034,.041)
 segment(r,chrome,V(-.366,.463,-.07),V(-.502,.819,-.099),.006)
 segment(r,rim,V(-.502,.819,-.099),V(-.566,.965,-.111),.003)
 cyl(r,black,-.566,.965,-.111,.009,.023)
 const grille=paint(512,512,c=>{
   const g=c.createRadialGradient(206,196,9,256,256,259)
   for(let [t,col] of [[0,'#676965'],[.24,'#242427'],[.28,'#5a5a59'],[.74,'#262628'],[.83,'#666765'],[1,'#101013']])g.addColorStop(t,col)
   c.fillStyle=g;c.fillRect(0,0,512,512)
   for(let i=0;i<64;i++)for(let j=0;j<59;j++){
     const x=j*9+(i%2)*4.5,y=i*8
     c.fillStyle='#0b0c0d';c.beginPath();c.arc(x,y,3.71,0,2*PI);c.fill()
     c.fillStyle='#989790';c.fillRect(x-1,y+3,2,1)
   }
 })
 const cone=mat(0xbdbdbb,{map:grille,shininess:42})
 for(let s of [-1,1]){
   for(let [radius,depth,m] of [[.139,.149,black],[.13,.154,chrome],[.124,.158,black],[.118,.162,brass],[.115,.166,cone]]){
     cyl(r,m,s*.256,.197,depth,radius,.01,radius,44).rotation.x=PI/2
   }
   for(let k=0;k<8;k++){
     const a=k*PI/4
     cyl(r,chrome,s*.256+.135*Math.sin(a),.197+.135*Math.cos(a),.159,.0036,.009,.0036,6).rotation.x=PI/2
   }
 }
 const dial=paint(1536,132,c=>{
   c.fillStyle='#10191a';c.fillRect(0,0,1536,132)
   c.font='italic 86px Display';c.fillStyle='#ffdda4';c.fillText('RIDGELINE',17,96,331)
   c.font='35px Mono';c.fillStyle='#9aefd1'
   c.fillText('FM',378,60);c.fillText('AM',378,108)
   for(let i=0;i<=100;i++){
     c.fillRect(455+i*10.4,55,2,i%5?19:36)
     if(i%10===0)c.fillText(88+i/5,435+i*10.4,43)
   }
   c.fillStyle='#ff4a16';c.fillRect(1213,5,6,113)
 })
 flat(r,lit(0xd2e6ed,{map:dial}),0,.372,.155,.778,.067)
 for(let s of [-1,1]){
   cyl(r,black,s*.067,.285,.154,.036,.028).rotation.x=PI/2
   cyl(r,chrome,s*.067,.285,.171,.029,.027).rotation.x=PI/2
   box(r,black,s*.067,.294,.186,.004,.026,.004).rotation.z=.49*s
 }
 box(r,black,0,.146,.15,.201,.151,.017)
 box(r,plastic,0,.145,.161,.183,.129,.01)
 box(r,black,0,.149,.168,.145,.07,.009)
 for(let s of [-1,1]){
   cyl(r,rim,s*.041,.149,.173,.022,.006).rotation.x=PI/2
   cyl(r,black,s*.041,.149,.177,.011,.006).rotation.x=PI/2
 }
 box(r,brass,0,.09,.17,.162,.006,.007)
 const led=group(scene,x,y,z);led.rotation.y=rot
 const light=lit(0x5af6ab);light.color.multiplyScalar(2.52)
 const bars=Array.from({length:4},(_,i)=>box(led,light,(i-1.5)*.012,.258,.164,.009,.008,.008))
 halo(led,0,.29,.18,0x73ffd8,.174,.26,.098)
 halo(led,.227,.373,.174,0xff521c,.136,.38)
 shade(scene,x,z,1.29,.41,.86,1.169).rotation.set(-PI/2,rot,0,'YXZ')
 return {pos:V(x,y+.23,z),update(levels){
   bars.forEach((b,i)=>{
     const h=.007+Math.max(0,(levels?.[i]||0)-52)*.000302
     b.scale.y=h;b.position.y=.258+h/2
   })
 }}
}
