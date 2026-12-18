import {T,V,clamp,PI,mesh} from './graphics.js'

// Hand space has +Y at the wrist and the index finger on the -Z side.
// The forearm controls wrist orientation. Each digit sweeps a single
// continuous surface through the knuckles, finger pad and nail.
const N=16, tau=2*PI
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const cross=Array.from({length:N},(_,i)=>[Math.cos(i*tau/N),Math.sin(i*tau/N)])
const palm=[
 [78,1,1,1,0],[68,3,25,29,0],[55,6,32,32,0],[44,10,31,34,0],
 [32,14,29,39,0],[23,18,26,43,-1],[11,21,22,45,0],[1,24,19,44,1],
 [-6,26,17,43,1],[-10,26,13,40,0],[-14,26,7,35,0],[-15,26,1,4,0]
]
// Normalized positions along each first, middle and end joint.
const cuts=[
 [-2,.67],[-1,1.075],
 [0,1.21],[.17,1.16],[.38,1.02],[.67,.98],[.85,1.05],[.98,1.07],[1.04,.98],[1.15,.93],
 [1.46,.86],[1.75,.85],[1.91,.91],[2,.87],[2.06,.78],[2.2,.78],[2.45,.79],[2.71,.75],[2.89,.55],[3,.12]
]
const thumb=[
 [6,43,-19,11],[-4,35,-24,16],[-11,26,-30,18.5],[-17,19,-33,17.5],[-23,11,-37,15],
 [-26,3,-39,13],[-26,-6,-41,12.6],[-25,-13,-40,12],[-23,-21,-38,11.8],[-22,-27,-36,10],[-21,-31,-35,6],[-21,-32,-35,1]
]
export function handRig(hand,texture,boss,side){
 const geometry=new T.BufferGeometry()
 const count=N*(palm.length+4*cuts.length+thumb.length)
 const points=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const colors=new T.BufferAttribute(new Float32Array(count*3),3)
 const uv=new T.BufferAttribute(new Float32Array(count*2),2)
 const indices=[]
 let start=0
 function surface(rows,part){
   for(let j=0;j<rows.length;j++){
     for(let k=0;k<N;k++){
       const i=start+j*N+k
       const [a,b]=cross[k]
       const nail=(part===2?j>=8&&j<=10:part===1&&j>=15&&j<=18)&&a>.47
       let color=part===0?.9+.12*a:part===1?.89+.18*a:.98
       if(part===1&&[7,8,13].includes(j))color*=.83
       if(part===1&&[5,6].includes(j))color*=1.091
       if(part===1&&[5,10,16].includes(j))color*=.94
       if(part===1&&j===0)color*=.84
       if(part===0&&j===5)color*=.97
       colors.setXYZ(i,nail?1.33:color,nail?1.45:color*.95,nail?1.55:color*.89)
       uv.setXY(i,(boss?.952:.951)+b*.015,(boss?.193:.117)+(.5-j/rows.length)*.034)
       if(j+1===rows.length)continue
       const q=start+j*N+(k+1)%N
       if(side>0)indices.push(i,q,i+N,i+N,q,q+N)
       else indices.push(i,i+N,q,i+N,q+N,q)
     }
   }
   start+=rows.length*N
 }
 surface(palm,0)
 for(let i=0;i<4;i++)surface(cuts,1)
 surface(thumb,2)
 geometry.setAttribute('position',points)
 geometry.setAttribute('color',colors);geometry.setAttribute('uv',uv);geometry.setIndex(indices)
 const skin=new T.MeshPhongMaterial({map:texture,color:0xfff2ec,vertexColors:true,shininess:34,specular:0x31211d,side:T.DoubleSide})
 skin.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 n=normal*mat3(viewMatrix);
     float fres=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),2.3);
     vec3 grain=fract(floor(vMapUv.xyx*7604.)*vec3(.117,.127,.103));
     grain+=dot(grain,grain.yzx+27.7);
     float speck=fract((grain.x+grain.z)*grain.y);
     outgoingLight+=diffuseColor.rgb*vec3(.177,.134,.106);
     outgoingLight*=.90+.20*speck;
     outgoingLight+=fres*(vec3(.061,.115,.144)*max(0.,-n.x)+vec3(.18,.034,.012)*max(0.,n.x));
     #include <opaque_fragment>
   `)
 }
 const object=mesh(geometry,skin)
 object.frustumCulled=false;hand.add(object)
 let cursor=0
 const tips=[V(),V(),V(),V(),V()]
 function point(x,y,z){points.setXYZ(cursor++,side*x*.001,y*.001,z*.001)}
 for(const [y,x,w,d,z] of palm)for(const [a,b] of cross)point(x+a*w,y,z+b*d)
 const base=cursor
 let current=-1,prior=-1,priorIndex=-1,priorOpen=-1,priorPoint=-1
 function pose(dt,target,trigger,spread,pointing=0){
   current=dt&&current>=0?current+(target-current)*(1-Math.exp(-dt*24)):target
   if(Math.abs(current-prior)<.002&&Math.abs(trigger-priorIndex)<.002&&Math.abs(spread-priorOpen)<.003&&Math.abs(pointing-priorPoint)<.003)return
   prior=current;priorIndex=trigger;priorOpen=spread;priorPoint=pointing
   cursor=base
   for(let i=0;i<4;i++){
     const scale=[.985,1.02,.986,.92][i],r=[11.85,12.08,11.78,10.72][i]
     const length=[42*scale,27*scale,22*scale]
     const bend=clamp(current+(1-current)*i*.047-.064*spread,0,1)*(i===0?1-pointing:1)
     const angles=[.033+.685*bend,.1+1.91*bend,.12+2.81*bend]
     if(!i&&trigger){
       angles[0]-=.61*trigger;angles[1]-=.38*trigger;angles[2]-=.52*trigger
     }
     let x=30,y=-4-(i===3?4:0),z=-31+i*20.55
     let prev=0
     for(const [u,radius] of cuts){
       if(u<0){
         const start=u===-2
         for(const [a,b] of cross){
           point((start?23:27)+a*r*radius,(start?11:4)-a*(start?0:2.9)-(i===3?3:0),z*(start?.86:.964)+b*r*radius)
         }
         continue
       }
       const q=(prev+u)*.5,segment=Math.min(2,Math.floor(q))
       const angle=angles[0]+(angles[1]-angles[0])*smooth((q-.65)/.71)+(angles[2]-angles[1])*smooth((q-1.66)/.68)
       const c=Math.cos(angle),s=Math.sin(angle),d=length[segment]*(u-prev)
       x-=s*d;y-=c*d
       z+=d*((i-1.38)*(.029+.118*spread)*(1-bend)-(!i?trigger*.207:0))
       for(const [a,b] of cross){
         const pad=a*r*radius
         const knuckle=1.064-.047*Math.sin(u*6.283)
         point(x+c*pad,y-s*pad,z+b*r*radius*knuckle)
       }
       prev=u
     }
     tips[i].set(side*x*.001,y*.001,z*.001)
   }
   for(let i=0;i<thumb.length;i++){
     const [x,y,z,r]=thumb[i],h=i/(thumb.length-1),open=(1-current)*h
     const dx=x-17*open,dy=y-13*open,dz=z-(21+20*spread)*open+18*current*h*h
     for(const [a,b] of cross)point(dx+a*r,dy-a*r*.32,dz+b*r)
     if(i===thumb.length-1)tips[4].set(dx*side*.001,dy*.001,dz*.001)
   }
   points.needsUpdate=true
   geometry.computeVertexNormals()
 }
 pose(0,.31,0,0)
 return {object,tips,pose}
}
