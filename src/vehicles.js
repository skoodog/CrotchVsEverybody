import {T,mesh,group,V,box,cyl,oval,halo,lit,mat,segment,PI,clamp} from './graphics.js'

// Each row follows a measured horizontal section in the side elevation.
// Columns are lateral image Y, rear, nose, half-width, nose Y and tail Y.
const profile={
 sedan:{
   scale:.00308,center:768,ground:480,radius:111,axle:[[340,369],[1250,369]],front:[388,356],rear:[1148,349],
   rings:[
    [400,87,1448,.856,921,923],[381,58,1482,.925,906,903],[358,22,1510,.942,887,881],
    [354,12,1516,.97,867,867],[303,6,1527,.988,851,850],[292,9,1526,.985,837,839],
    [284,27,1501,.966,827,820],[272,40,1493,.963,814,810],[219,41,1490,.961,751,738],
    [201,45,1483,.949,731,721],[187,49,1437,.934,715,709],[169,60,1253,.914,682,686],
    [152,139,1054,.884,645,654],[136,294,1034,.87,630,638],[34,409,902,.731,527,531],
    [21,433,884,.702,513,516],[15,474,851,.665,506,508],[12,499,823,.59,502,505]
   ]
 },
 truck:{
   scale:.00363,center:765,ground:490,radius:111,axle:[[422,376],[1208,376]],front:[387,301],rear:[1149,314],
   rings:[
    [370,188,1341,.904,892,887],[352,100,1424,.979,875,874],[311,97,1436,.999,834,830],
    [301,115,1408,.985,819,812],[281,115,1410,.971,798,787],[206,114,1410,.962,708,691],
    [187,120,1408,.954,678,663],[170,127,1388,.939,660,641],[151,130,1173,.904,644,632],
    [147,132,1044,.895,636,628],[145,689,1018,.881,629,625],[32,700,908,.721,523,526],
    [18,707,895,.683,514,514],[12,727,862,.63,511,509]
   ]
 }
}
const bodyMaterial=new Map()
function panels(tex,tint,g,wet){
 const key=tex.uuid+':'+tint+':'+wet
 if(bodyMaterial.has(key))return bodyMaterial.get(key)
 const m=new T.MeshPhongMaterial({color:0xffffff,map:tex,side:T.DoubleSide,specular:0x626973,shininess:78})
 m.onBeforeCompile=shader=>{
   shader.uniforms.tint={value:new T.Color(tint)}
   shader.uniforms.sky={value:g}
   shader.uniforms.moist={value:wet}
   shader.fragmentShader='uniform vec3 tint;uniform sampler2D sky;uniform float moist;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`
    vec2 coords=vMapUv*vec2(1536.,-1024.)+vec2(0.,1024.);
    float glass=1.-step(0.0,min(abs(coords.y-87.)-63.,abs(coords.y-575.)-53.));
    float painted=(1.-glass)*step(.7,moist);
    if(coords.y>723.&&coords.y<884.)painted=0.;
    if(coords.y>277.&&coords.y<297.)painted=0.;
    diffuseColor.rgb*=mix(vec3(1.),tint,painted);
    #include <color_fragment>
   `)
   .replace('#include <opaque_fragment>',`
    vec3 wr=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
    vec2 envUv=vec2(atan(wr.z,wr.x)*.159+.45,clamp(wr.y*.9+.104,.03,.86));
    vec3 env=texture2D(sky,envUv).rgb;
    float edge=pow(1.-abs(dot(normalize(vViewPosition),normal)),4.);
    outgoingLight+=env*(.05+edge*.54+glass*.38)*moist+vec3(.12,.165,.23)*edge*moist;
    #include <opaque_fragment>
   `)
 }
 bodyMaterial.set(key,m)
 return m
}
export function vehicle(parent,tex,x,z,color,angle=0,on=false,truck=false){
 const data=truck?profile.truck:profile.sedan,photo=truck?tex.truck:tex.sedan
 const {rings,scale,center,ground,axle,radius}=data
 const p=group(parent,x,0,z);p.rotation.y=angle
 const dark=mat(0x101113),bright=mat(0xabb1b3,{shininess:99}),moulding=mat(0x272b2a)
 const Z=u=>(u-center)*scale,Y=v=>(ground-v)*scale
 // Independent UV charts on a single shell, including flared wheel openings.
 let positions=[],uvs=[],indices=[]
 function vertex(p,u,v){
   positions.push(...p);uvs.push(u/1536,1-v/1024);return positions.length/3-1
 }
 function grid(n,m,sample){
   const start=positions.length/3
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     sample(i/n,j/m,i,j)
     if(i<n&&j<m){
       const k=start+j*(n+1)+i
       indices.push(k,k+1,k+n+2,k,k+n+2,k+n+1)
     }
   }
 }
 function finish(material){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals()
   p.add(mesh(geo,material));positions=[];uvs=[];indices=[]
 }
 const rim=truck?135:126
 function archDepth(u,center){
   const k=Math.abs(u-center)/rim
   return k>1?900:axle[0][1]-rim*Math.sqrt(1-k*k)
 }
 function widthAt(v){
   for(let i=1;i<rings.length;i++){
     let a=rings[i-1],b=rings[i]
     if(v>=b[0])return T.MathUtils.lerp(a[3],b[3],clamp((a[0]-v)/(a[0]-b[0]),0,1))
   }
   return rings.at(-1)[3]
 }
 for(let s of [-1,1]){
   grid(156,rings.length-1,(a,b,i,j)=>{
     const row=rings[j]
     let u=T.MathUtils.lerp(row[1],row[2],a)
     const v=Math.min(row[0],archDepth(u,axle[0][0]),archDepth(u,axle[1][0]))
     const crease=Math.max(0,1-Math.abs(v-(truck?204:197))/15)*.009
     let w=widthAt(v)+crease
     let round=Math.min(a,1-a)
     if(round<.035)w-=.073*(1-round/.035)**2
     const vertical=(v-row[0])*-1
     if(vertical>0)w-=.012
     vertex([s*w,Y(v),Z(u)],u,v)
   })
 }
 for(let end of [-1,1]){
   const [origin,half]=end>0?data.front:data.rear
   grid(30,rings.length-1,(a,b,i,j)=>{
      const row=rings[j]
      const k=a*2-1,width=row[3]-.073
      const u=end>0?row[2]:row[1]
      const hood=truck?row[0]<204&&row[0]>146:row[0]<198&&row[0]>140
      const depth=Z(u)+end*(1-k*k)*(hood?.066:.029)
      const bulge=hood?.023*(1-Math.pow(k,4)):.006*(1-k*k)
      const px=origin+k*(row[3]*half-7)
      vertex([k*width,Y(row[0])+bulge,depth],px,end>0?row[4]:row[5])
   })
 }
 const roof=rings.at(-1)
 grid(14,15,(a,b)=>{
   const h=.027*sinPI(a)*sinPI(b)
   const u=T.MathUtils.lerp(roof[1],roof[2],b),w=roof[3]-.073*Math.pow(Math.abs(b*2-1),10)
   vertex([(2*a-1)*w,Y(roof[0])+h,Z(u)],truck?1180+a*110:402+a*265,truck?164+20*b:174+18*b)
 })
 function sinPI(x){return Math.sin(x*PI)}
 finish(panels(photo,truck?0xffffff:color,tex.sky,1))
 box(p,dark,0,Y(ground-105),0,1.54,.159,truck?4.42:4.1)
 for(let [u,v] of axle){
  const r=scale*radius
  cyl(p,dark,0,r,Z(u),.055,1.88).rotation.z=PI/2
  for(let side of [-1,1]){
    const hub=truck?.858:.84
    const tire=.127
    const tireProfile=[[0,.139],[.14,.141],[.27,.133],[.31,.151],[.49,.141],[.58,.136],[.625,.126],[.69,.122],[.77,.137],[.9,.129],[.96,.099],[1,.073],[1,-.084],[.94,-.111],[.42,-.117],[0,-.12]]
    grid(52,tireProfile.length-1,(a,b,i,j)=>{
     const [q,d]=tireProfile[j],ang=a*2*PI
     const m=Math.cos(ang)*q,n=Math.sin(ang)*q
     vertex([side*(hub+d),r+n*r,Z(u)+m*r],u+m*(radius-2),v-n*(radius-2))
    })
    for(let n=0;n<6;n++){
      const a=n*PI/3
      cyl(p,moulding,side*(hub+tire+.019),r+r*.238*Math.cos(a),Z(u)+r*.238*Math.sin(a),.012,.013,.011,6).rotation.z=PI/2
    }
    const surround=mesh(new T.TorusGeometry(r+.043,.019,6,38,PI),moulding)
    surround.position.set(.957*side,r,Z(u));surround.rotation.y=PI/2;p.add(surround)
   }
 }
 finish(panels(photo,0xffffff,tex.sky,.18))
 for(let s of [-1,1]){
   const mx=truck?928:963,my=truck?125:143
   segment(p,moulding,V(s*.855,Y(my)-.062,Z(mx)),V(s*.979,Y(my),Z(mx)),.016)
   oval(p,bright,s*1.016,Y(my),Z(mx),.103,.062,.069)
   oval(p,moulding,s*1.027,Y(my),Z(mx)-.037,.09,.057,.039)
   const rail=truck?[[692,146],[702,23],[893,23],[1000,143]]:[[421,160],[478,30],[879,29],[1020,158]]
   for(let i=0;i<rail.length-1;i++){
    const point=([a,b])=>V(s*(widthAt(b)+.004),Y(b),Z(a))
    segment(p,bright,point(rail[i]),point(rail[i+1]),.011)
   }
   if(truck){
    box(p,moulding,s*.873,Y(146),Z(409),.052,.036,2.04)
    segment(p,bright,V(s*.773,Y(144),.96),V(s*.783,Y(144)+.411,.98),.005)
   }
   const lightX=truck?.75:.661,lightY=truck?.962:.716
   if(on){
     const head=lit(0xfff7cc)
     head.color.multiplyScalar(4.9)
     box(p,head,s*lightX,lightY,2.269,.33,.095,.017)
     halo(p,s*lightX,lightY,2.36,0xffd597,2.1,.68)
     halo(p,s*lightX,lightY,2.37,0xfff0c5,1.88,.64,.117)
     const tail=lit(0xfd1903);tail.color.multiplyScalar(3)
     box(p,tail,s*.643,.734,-2.275,.436,.093,.064)
     halo(p,s*.64,.742,-2.372,0xff1d08,1.6,.61,.69)
   }
 }
 if(truck){
  box(p,dark,0,Y(158),Z(412),1.683,.055,2.02)
  for(let j=-9;j<=9;j++)box(p,moulding,.085*j,Y(152),Z(412),.059,.026,2.03)
 }
 return p
}
