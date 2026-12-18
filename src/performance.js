import {T,V,mesh,clamp} from './graphics.js'

// Distribute dark tapered locks on the actual upper scalp, weighted by
// triangle area. The hairline recedes above each temple and behind the ear.
export function croppedHair(head,face){
 let seed=19
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const geo=face.geometry,index=geo.index.array
 const {position,normal}=geo.attributes
 const a=V(),b=V(),c=V(),n=V(),root=V(),tip=V(),side=V(),across=V(),up=V(0,1,0)
 const pts=[],rgb=[],ids=[]
 for(let j=0;j<index.length;j+=3){
   const i=index[j],l=index[j+1],k=index[j+2]
   a.fromBufferAttribute(position,i);b.fromBufferAttribute(position,l);c.fromBufferAttribute(position,k)
   if(Math.max(a.y,b.y,c.y)<.09)continue
   const area=n.crossVectors(b.clone().sub(a),c.clone().sub(a)).length()*.5
   const count=Math.floor(area*101000+rand())
   for(let m=0;m<count;m++){
     let u=rand(),v=rand()
     if(u+v>1){u=1-u;v=1-v}
     root.copy(a).multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(c,v)
     const front=clamp(.5-root.z*5,0,1)
     const inside=.094+.083*front+.046*front*front+.024*Math.abs(root.x/.092)**2*front
     if(root.y<inside+.004*rand()||root.y<.158&&Math.abs(root.x)>.07)continue
     n.fromBufferAttribute(normal,i).multiplyScalar(1-u-v).addScaledVector(across.fromBufferAttribute(normal,l),u).addScaledVector(across.fromBufferAttribute(normal,k),v).normalize()
     const length=(.003+.008*rand())*clamp(10*root.y-1.1,.4,1)
     const tilt=.27+rand()*.67
     side.crossVectors(n,Math.abs(n.y)>.9?V(0,0,1):up).normalize().applyAxisAngle(n,rand()*Math.PI)
     const w=.00037+.00086*rand(),color=.015+rand()**4*.092
     across.set(.55+rand()*.7,-.38,1.13-.6*front)
     across.addScaledVector(n,-across.dot(n)).normalize()
     root.addScaledVector(n,-.00047)
     tip.copy(root).addScaledVector(across,length).addScaledVector(n,length*tilt)
     const base=pts.length/3
     for(const s of [-w,w]){
       pts.push(root.x+s*side.x,root.y+s*side.y,root.z+s*side.z)
       rgb.push(.006,.005,.005)
     }
     pts.push(tip.x,tip.y,tip.z)
     rgb.push(color,color*.86,color*.73)
     ids.push(base,base+1,base+2)
   }
 }
 const hair=new T.BufferGeometry()
 hair.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 hair.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 hair.setIndex(ids);hair.computeVertexNormals()
 const groom=mesh(hair,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x49413e,shininess:17}))
 head.add(groom)
}

// Only displace soft tissue. The eye surface and the skull stay fixed.
export function expression(face){
 const p=face.geometry.attributes.position,rest=p.array.slice(),zones=[]
 const bell=(x,w)=>Math.exp(-((x/w)**2))
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(z>=-.049||y>.193)continue
   const w=clamp((-z-.049)*35,0,1),side=Math.sign(x)
   const brow=bell(y-.151,.012)*bell(Math.abs(x)-.027,.027)*w
   const cheek=bell(y-.113,.013)*bell(Math.abs(x)-.048,.023)*w
   const jaw=bell(y-.019,.039)*w
   const lip=bell(y-.05,.019)*bell(Math.abs(x)-.028,.013)*w
   zones.push([i,side,brow,cheek,jaw,lip])
 }
 return (squint,breath,flinch,grin=0)=>{
   for(const [i,s,b,c,j,l] of zones){
     p.setXYZ(i,rest[i*3]-s*.0026*b*squint+s*.003*l*grin,
       rest[i*3+1]+(.0025*c-.005*b-.002*l)*squint-.004*j*breath-.007*j*flinch+grin*(.002*c+(.007+s*.003)*l),
       rest[i*3+2]-.003*(b+c)*squint+.003*j*breath-.004*l*flinch)
   }
   p.needsUpdate=true
 }
}

// Sweep the outer rim of each ear around a recessed bowl, with a ridge
// that folds toward the temple. Measurements here are in millimeters.
export function pinnae(head,boss){
 const pos=[],rgb=[],indices=[]
 const rows=[
   [.01,84,.65],[.75,86,.67],[.92,91,.73],[.989,97,.9],[1,101,.98],
   [.96,104,1.11],[.88,106,1.16],[.79,105,.95],[.75,102,.54],
   [.67,102,.68],[.54,104,1.03],[.47,104,.91],[.39,101,.69],
   [.32,98,.51],[.19,96,.46],[.02,96,.48]
 ]
 const n=58
 for(const side of [-1,1]){
   const base=pos.length/3
   for(let j=0;j<rows.length;j++){
     const [r,width,shade]=rows[j]
     for(let k=0;k<n;k++){
       const a=k*2*Math.PI/n
       const y=Math.cos(a)*r,w=Math.sin(a)*r
       const z=w*(.98+.29*y)+.27*y
       const lobe=clamp(-y*4-1.39,0,1)
       const tragus=Math.exp(-(((z+.55)/.21)**2+((y+.16)/.23)**2))
       const bowl=Math.exp(-(((z+.3)/.27)**2+((y+.17)/.25)**2))
       const crease=Math.exp(-(((z-.12)/.14)**2+((y-.49)/.19)**2))
       const x=width+z*3.2+4.1*tragus-1.85*bowl-2.1*crease
       const out=x+(101-x)*lobe*.56
       const color=shade*(1-.61*bowl-.23*crease)+.18*tragus
       pos.push(side*out*.001,.107+.032*y-.0014*Math.sin(a*3)*r,-.005+.017*z)
       rgb.push((boss?.338:.312)*color,.117*color,.083*color)
       if(j===rows.length-1)continue
       const l=base+j*n+k,m=base+j*n+(k+1)%n
       if(side>0)indices.push(l,m,l+n,m,m+n,l+n)
       else indices.push(l,l+n,m,m,l+n,m+n)
     }
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:13,specular:0x1d0a05,emissive:0x140504})
 head.add(mesh(geo,mat))
}
