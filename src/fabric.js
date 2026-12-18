import {T,V,clamp} from './graphics.js'

// Keep the seams shared visually but separate in UV space. Extra samples
// between the cut lines carry diagonal compression folds around each panel.
export function resample(rings,n){
 const result=[]
 for(let j=0;j<rings.length-1;j++){
   const a=rings[j],b=rings[j+1]
   const count=Math.max(1,Math.ceil((b[0]-a[0])*n))
   for(let k=0;k<count;k++)result.push(a.map((v,i)=>v+(b[i]-v)*k/count))
 }
 return result.concat([rings.at(-1)])
}
const wave=(x)=>Math.sin(x)*.68+.225*Math.sin(2*x-.41)+.095*Math.sin(3*x-.17)
const bell=(x,width)=>Math.exp(-((x/width)**2))
export function drape(y,x,z,sleeve){
 const angle=Math.atan2(x,z)
 const a=angle
 if(sleeve){
   const elastic=clamp((y+.568)*39,0,1)*clamp((.088-y)*10,0,1)
   const elbow=bell(y+.299,.123)
   const cuff=bell(y+.505,.079)
   return elastic*(
     .032*wave(11*a+9*y+1.31*Math.sin(35*y+3*a))+
     .019*wave(23*a+21*y+1.37*Math.cos(25*y+4*a))+
     (.023+.06*elbow+.079*cuff)*wave(133*y+2.4*Math.cos(a*3+y*8)+.78*Math.sin(7*a+29*y))
     +.017*wave(184*y+6.1*Math.sin(a*2+1.06)))
 }
 const band=clamp((y-.042)*26,0,1)*clamp((.555-y)*8,0,1)
 const zip=z<0?1-bell(x,.094):1
 const waist=bell(y-.154,.105),rib=bell(y-.29,.135)
 return band*zip*(
    (.033+waist*.042)*wave(86*y+2.83*Math.sin(3*a+7*y)+1.57*Math.sin(6*a-12*y))+
    .031*wave(17*a+3.67*Math.sin(9*y+4*a)+12*y)+
    .019*wave(26*a+15*y+2.37*Math.cos(17*y+5*a))+
    .027*rib*wave(127*y+6.3*Math.sin(2*a+7*y))+
    .012*wave(37*a+37*y+3.3*Math.cos(19*y+9*a)))
}

// Two precomputed deformation fields. Anchor the shoulders and the zip,
// compress the lower back on crouch, trail the shoulders when turning.
export function fitJacket(garment){
 const geo=garment.geometry,positions=geo.attributes.position,base=positions.array.slice()
 const sway=new Float32Array(base.length),fold=new Float32Array(base.length)
 const shapes=[]
 for(let i=0;i<positions.count;i++){
   const x=base[3*i],y=base[3*i+1],z=base[3*i+2]
   const k=clamp((.475-y)/.461,0,1)
   const bias=k*k*(3-2*k)
   const line=Math.sin(72*y+9*x-1.3*Math.cos(21*x))
   const slack=bell(y-.17,.114)*clamp((y-.061)*12,0,1)
   sway[3*i]=z*bias*.41;sway[3*i+1]=-.069*x*bias;sway[3*i+2]=-x*bias*.41
   fold[3*i]=x*.081*slack*line;fold[3*i+1]=.024*bias+.005*line*slack
   fold[3*i+2]=z*slack*(.078*line+.073)+bias*.063
 }
 const initialNormals=geo.attributes.normal.clone()
 for(const offset of [sway,fold]){
   for(let i=0;i<base.length;i++)positions.array[i]=base[i]+offset[i]
   geo.computeVertexNormals()
   const change=geo.attributes.normal.clone()
   for(let i=0;i<base.length;i++)change.array[i]-=initialNormals.array[i]
   shapes.push(change)
 }
 positions.array.set(base)
 geo.attributes.normal.copy(initialNormals)
 geo.morphAttributes.position=[sway,fold].map(array=>new T.BufferAttribute(array,3))
 geo.morphAttributes.normal=shapes
 geo.morphTargetsRelative=true;garment.updateMorphTargets()
 let tail=0,momentum=0
 return function settle(dt,torsion,bend){
   const steps=Math.max(1,Math.ceil(dt*120))
   if(!dt){tail=momentum=0}
   for(let i=0;i<steps;i++){
     const h=dt/steps
     momentum+=((torsion-tail)*194-momentum*21)*h
     tail+=momentum*h
   }
   garment.morphTargetInfluences[0]=clamp(tail,-.87,.87)
   garment.morphTargetInfluences[1]=clamp(bend,0,1)
 }
}
