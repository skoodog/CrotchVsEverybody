import {T,V,paint} from './graphics.js'
import {sfx} from './audio.js'

// On contact only, cast a short ray against the finished vehicle skin or
// architecture. The combat boxes alone are too coarse for surface details.
export function scars(scene,surfaces){
 const probe=new T.Raycaster(),z=V(0,0,1),stamp=new T.Object3D()
 const pools=[false,true].map(metal=>{
   const map=paint(128,128,c=>{
     let state=735823
     function rnd(){state=(state*48271)%2147483647;return state/2147483647}
     c.translate(64,64)
     const wash=c.createRadialGradient(0,0,5,0,0,63)
     wash.addColorStop(0,'#130e0cd9');wash.addColorStop(1,'#30271c00')
     c.fillStyle=wash;c.fillRect(-64,-64,128,128)
     function ring(n,r,spread,color){
       c.beginPath()
       for(let i=0;i<n;i++){
         const a=Math.PI*2*i/n,k=r+rnd()*spread
         c.lineTo(k*Math.cos(a),k*Math.sin(a))
       }
       c.closePath();c.fillStyle=color;c.fill()
     }
     for(let i=0;i<110;i++){
       c.save();c.rotate(rnd()*Math.PI*2);c.translate(19+rnd()*37,0)
       ring(5,1,rnd()*3.8,i%3?'#231d17ac':metal?'#e1e4e3d0':'#988876ce')
       c.restore()
     }
     ring(36,23,18,metal?'#302a28':'#615140')
     ring(28,18,19,metal?'#b8b9ae':'#bbac95')
     c.translate(0,-5)
     ring(22,18,10,metal?'#4b4742':'#705f53')
     ring(20,12,11,'#231c18');ring(20,10,6,'#080605')
   })
   const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
   const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,56)
   mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=2;scene.add(mesh)
   return {mesh,index:0}
 })
 function mark(a,from,point){
   if(!a||!['vehicle','cab','toolbox','bin','wall','desk'].includes(a.kind))return
   const metal=a.kind!=='wall'&&a.kind!=='desk'
   sfx(metal?'sheet':'chip')
   const dir=point.clone().sub(from).normalize()
   probe.set(point.clone().addScaledVector(dir,-.31),dir)
   probe.far=.77
   const hit=probe.intersectObjects(surfaces,true).find(h=>h.face&&!h.object.material.transparent)
   if(!hit)return
   const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
   if(normal.dot(dir)>0)normal.negate()
   if(Math.abs(normal.dot(dir))<.18)return
   const pool=pools[+metal]
   stamp.position.copy(hit.point).addScaledVector(normal,.003)
   stamp.quaternion.setFromUnitVectors(z,normal);stamp.rotateZ(Math.random()*6.28)
   stamp.scale.setScalar((metal?.079:.139)*(.83+Math.random()*.48))
   stamp.updateMatrix()
   pool.mesh.setMatrixAt(pool.index,stamp.matrix)
   pool.index=(pool.index+1)%56
   pool.mesh.count=Math.min(56,pool.mesh.count+1)
   pool.mesh.instanceMatrix.needsUpdate=true
 }
 return {mark,get count(){return pools[0].mesh.count+pools[1].mesh.count},
   reset(){for(const pool of pools)pool.index=pool.mesh.count=0}}
}
