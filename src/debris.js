import {T,V,mesh,clamp,lit,PI} from './graphics.js'
import {sfx} from './audio.js'
import {firearm} from './armory.js'
import {vapor} from './smoke.js'
const random=Math.random
// A pane is triangulated around the point of impact. Keep its outer edge
// straight, vary the interior vertices and give each shard its own spin.
export function debris(scene,panes){
 const smoke=vapor(scene)
 // One persistent dropped sidearm. It starts at the animated grip and
 // tumbles independently once Earl lets go.
 const sidearm=firearm(new T.Group(),0)
 const toss=V(),flat=new T.Quaternion()
 let touches=0
 sidearm.visible=false
 scene.add(sidearm)
 function drop(actor,direction){
   if(!actor.guns[0].visible)return
   actor.grip.getWorldPosition(sidearm.position)
   actor.grip.getWorldQuaternion(sidearm.quaternion)
   toss.set(1.46,.73,-.52).applyQuaternion(actor.root.quaternion).addScaledVector(direction,.53)
   flat.setFromEuler(new T.Euler(0,actor.root.rotation.y+.81,PI/2,'YXZ'))
   touches=0;sidearm.visible=true
 }
 function tumble(dt){
   if(!sidearm.visible||touches>=3)return
   const p=sidearm.position
   toss.y-=dt*9.81
   p.addScaledVector(toss,dt)
   if(!touches){sidearm.rotateX(4.68*dt);sidearm.rotateZ(-7.6*dt)}
   if(touches||p.y<.23)sidearm.quaternion.slerp(flat,1-Math.exp(-dt*25))
   if(p.y<.052){
     if(!touches)sfx('case')
     p.y=.052;touches++
     toss.y*=-.26;toss.x*=.57;toss.z*=.57
     if(touches>=3)sidearm.quaternion.copy(flat)
   }
 }
 const fragment=new T.BufferGeometry()
 const coords=new T.BufferAttribute(new Float32Array(8*9*10*2*9),3)
 coords.setUsage(T.DynamicDrawUsage)
 fragment.setAttribute('position',coords);fragment.setDrawRange(0,0)
 const glints=new T.BufferAttribute(new Float32Array(coords.array.length),3)
 fragment.setAttribute('color',glints)
 const glass=mesh(fragment,new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,
   vertexShader:`
    attribute vec3 color;
    varying vec3 radiance,edge;
    void main(){
      int id=gl_VertexID%3;
      edge=id==0?vec3(1.,0.,0.):id==1?vec3(0.,1.,0.):vec3(0.,0.,1.);
      radiance=color;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec3 radiance,edge;
    void main(){
      vec3 dist=smoothstep(vec3(0.),fwidth(edge)*1.2,edge);
      float rim=1.-min(min(dist.x,dist.y),dist.z);
      float alpha=.196+rim*.46+smoothstep(.46,2.4,radiance.b)*.36;
      gl_FragColor=vec4(radiance*(.49+.71*rim)+rim*vec3(.12,.18,.23),alpha);
      #include <colorspace_fragment>
    }`
 }))
 glass.frustumCulled=false;glass.renderOrder=2;scene.add(glass)
 const shards=[],tmp=V(),turn=new T.Quaternion(),eye=V(),surface=V()
 const water=new T.InstancedMesh(new T.SphereGeometry(1,5,4),lit(0xb6e5fc,{transparent:true,opacity:.55,depthWrite:false}),144)
 const brass=new T.InstancedMesh(new T.CylinderGeometry(.007,.007,.028,9),new T.MeshPhongMaterial({color:0xffba52,emissive:0x71340a,shininess:60,specular:0xffedcb}),38)
 const hullBody=new T.CylinderGeometry(.0101,.0101,.059,14,7,true)
 const colors=[]
 for(let i=0;i<hullBody.attributes.position.count;i++){
   const y=hullBody.attributes.position.getY(i)
   colors.push(...(y<-.018?[1,.47,.105]:[.53,.026,.014]))
 }
 hullBody.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const hulls=new T.InstancedMesh(hullBody,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:46,specular:0x958477,emissive:0x470e03}),38)
 const drops=[],shells=[],dummy=new T.Object3D()
 for(const obj of [water,brass,hulls]){obj.frustumCulled=false;obj.count=0;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(obj)}
 function shatter(pane,point,dir){
   if(!pane?.panel||pane.broken)return
   pane.broken=true;pane.panel.visible=false
   const {min,max}=pane
   const at=(x,y)=>V(min.x+(max.x-min.x)*x/9,min.y+(max.y-min.y)*y/10,0)
   const grid=[]
   for(let j=0;j<=10;j++){
     const row=[]
     for(let i=0;i<=9;i++){
       const inner=i&&i<9&&j&&j<10
       const p=at(i+(inner?.81*(random()-.5):0),j+(inner?.81*(random()-.5):0))
       if(inner)p.lerp(tmp.copy(point).setZ(0),.22*Math.exp(-p.distanceTo(point)*1.3))
       row.push(p)
     }
     grid.push(row)
   }
   function crack(a,b,c){
     const center=a.clone().add(b).add(c).multiplyScalar(1/3)
     const dist=center.distanceTo(point)
     const force=1.68/(.25+dist)
     const v=center.clone().sub(point).multiplyScalar(force).addScaledVector(dir,force*(.4+random()))
     v.y+=random()*.87
     v.z+=(random()-.5)*1.77
     shards.push({center,v,age:-dist*.082,axis:V(random()-.5,random()-.5,random()-.5).normalize(),spin:random()*15+3,offsets:[a,b,c].map(p=>p.clone().sub(center)),tint:random()})
   }
   for(let j=0;j<10;j++)for(let i=0;i<9;i++){
     const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i],d=grid[j+1][i+1]
     if(random()<.5){crack(a,b,c);crack(c,b,d)}else{crack(a,b,d);crack(a,d,c)}
   }
   sfx('glass')
 }
 function splash(foot,speed){
   if(speed<.16)return
   const n=10+speed*21
   for(let i=0;i<n;i++){
     const a=random()*2*PI,l=.067+.051*random(),x=Math.cos(a),z=Math.sin(a)
     const spread=(.3+random())*speed
     if(drops.length>=water.instanceMatrix.count)drops.shift()
     drops.push({p:V(foot.x+x*l,.029,foot.z+z*l),v:V(x*spread,(.41+random()*1.42)*speed,z*spread),r:.002+random()*.006})
   }
 }
 function eject(actor,shotgun=false){
   if(shells.length>=brass.instanceMatrix.count)shells.shift()
   const pos=actor.grip.localToWorld(V(.023,.121,-.049))
   const velocity=V(1.5+random(),1.39+random(),random()*.7).applyQuaternion(actor.root.quaternion)
   shells.push({p:pos,v:velocity,spin:random()*PI,bounces:0,shotgun})
 }
 function update(dt,cam){
   smoke.update(dt);tumble(dt)
   const active=shards.some(s=>!s.landed)
   let written=0
   // Once the last piece settles keep the world-space buffers on the GPU.
   if(active)for(let i=shards.length-1;i>=0;i--){
     const s=shards[i]
     s.age+=dt
     if(s.age>0&&!s.landed){
       s.v.y-=9.81*dt;s.center.addScaledVector(s.v,dt)
       if(s.center.y<.039){
         s.landed=true;s.center.y=.03+random()*.014
         s.spin=random()*PI*2
       }
     }
     if(s.landed)turn.setFromAxisAngle(tmp.set(1,0,0),-PI*.5).multiply(s.axisAngle||(s.axisAngle=new T.Quaternion().setFromAxisAngle(V(0,0,1),s.spin)))
     else turn.setFromAxisAngle(s.axis,Math.max(0,s.age)*s.spin)
     surface.set(0,0,1).applyQuaternion(turn)
     eye.copy(cam.position).sub(s.center).normalize().reflect(surface)
     const glint=Math.pow(Math.abs(eye.y),34)*2.48
     const scale=s.landed?.38:s.age<0?.983:.88
     const color=s.landed?.135*s.tint:.088+.34*s.tint+glint
     for(const pt of s.offsets){
       tmp.copy(pt).multiplyScalar(scale).applyQuaternion(turn).add(s.center)
       coords.setXYZ(written,tmp.x,tmp.y,tmp.z)
       glints.setXYZ(written,color*.72+glint*.26,color*.98,color*1.12)
       written++
     }
   }
   if(written){
     fragment.setDrawRange(0,written)
     coords.needsUpdate=glints.needsUpdate=true
   }
   for(let i=drops.length-1;i>=0;i--){
     const {p,v,r}=drops[i]
     v.y-=9.81*dt;p.addScaledVector(v,dt)
     if(p.y<.015){drops.splice(i,1);continue}
   }
   for(let i=0;i<drops.length;i++){
     const {p,v,r}=drops[i]
     dummy.position.copy(p);dummy.scale.set(r,r,r*(1+v.length()*1.77))
     dummy.quaternion.setFromUnitVectors(surface.set(0,0,1),tmp.copy(v).normalize())
     dummy.updateMatrix();water.setMatrixAt(i,dummy.matrix)
   }
   brass.count=hulls.count=0
   for(let i=0;i<shells.length;i++){
     const s=shells[i]
     if(s.bounces<3){
       s.v.y-=9.81*dt;s.p.addScaledVector(s.v,dt);s.spin+=19*dt
       if(s.p.y<.041){
         if(!s.bounces)sfx('case')
         s.p.y=.041;s.v.y*=-.36;s.v.x*=.54;s.v.z*=.54;s.bounces++
       }
     }
     dummy.position.copy(s.p);dummy.scale.setScalar(1)
     dummy.rotation.set(s.bounces===3?PI/2:s.spin,s.spin*.61,0,'YXZ')
     dummy.updateMatrix()
     const batch=s.shotgun?hulls:brass
     batch.setMatrixAt(batch.count++,dummy.matrix)
   }
   water.count=drops.length
   for(const obj of [brass,hulls,water]){
     if(obj.count)obj.instanceMatrix.needsUpdate=true
   }
 }
 function reset(){
   smoke.reset();sidearm.visible=false
   for(const pane of panes){pane.broken=false;pane.panel.visible=true}
   drops.length=shards.length=shells.length=water.count=brass.count=hulls.count=0
   fragment.setDrawRange(0,0)
 }
 return {drop,sidearm,fire:smoke.fire,smoke,splash,shatter,reset,update,eject,shards,shells,drops}
}
