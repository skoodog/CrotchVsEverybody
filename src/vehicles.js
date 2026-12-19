import {T,mesh,group,V,box,cyl,oval,halo,lit,mat,segment,PI,clamp,flat,paint,batch} from './graphics.js'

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
export function vehicle(parent,tex,x,z,color,angle=0,on=false,truck=false,rig=null){
 const data=truck?profile.truck:profile.sedan,photo=truck?tex.truck:tex.sedan
 const {rings,scale,center,ground,axle,radius}=data
 const p=group(parent,x,0,z);p.rotation.y=angle
 const doorFaces=[]
 if(rig){rig.wheels=[];rig.tails=[];rig.door=group(p,.948,0,.775)}
 const dark=mat(0x101113),bright=mat(0xabb1b3,{shininess:99}),moulding=mat(0x272b2a)
 const Z=u=>(u-center)*scale,Y=v=>(ground-v)*scale
 // Independent UV charts on a single shell, including flared wheel openings.
 let positions=[],uvs=[],indices=[]
 function vertex(p,u,v){
   positions.push(...p);uvs.push(u/1536,1-v/1024);return positions.length/3-1
 }
 function grid(n,m,sample,cut=false){
   const start=positions.length/3
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     sample(i/n,j/m,i,j)
     if(i<n&&j<m){
       const k=start+j*(n+1)+i
       const faces=cut&&i>=70&&i<108&&j>=4&&j<14?doorFaces:indices
       faces.push(k,k+1,k+n+2,k,k+n+2,k+n+1)
     }
   }
 }
 function finish(material,mount=p,offset){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals()
   if(offset)geo.translate(-offset.x,-offset.y,-offset.z)
   mount.add(mesh(geo,material))
   if(doorFaces.length){
     const panel=geo.clone()
     panel.setIndex(doorFaces);panel.computeVertexNormals();doorFaces.length=0
     const {x,y,z}=rig.door.position
     panel.translate(-x,-y,-z)
     rig.door.add(mesh(panel,material))
   }
   positions=[];uvs=[];indices=[]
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
     if(rig&&s>0){
       const slope=clamp((159-row[0])/125,0,1)
       const rear=702-8*slope,front=Math.min(row[2]-4,1020-130*slope)
       u=i<70?T.MathUtils.lerp(row[1],rear,i/70):i<108?T.MathUtils.lerp(rear,front,(i-70)/38):T.MathUtils.lerp(front,row[2],(i-108)/48)
     }
     const v=Math.min(row[0],archDepth(u,axle[0][0]),archDepth(u,axle[1][0]))
     const crease=Math.max(0,1-Math.abs(v-(truck?204:197))/15)*.009
     let w=widthAt(v)+crease
     let round=Math.min(a,1-a)
     if(round<.035)w-=.073*(1-round/.035)**2
     const vertical=(v-row[0])*-1
     if(vertical>0)w-=.012
     vertex([s*w,Y(v),Z(u)],u,v)
   },rig&&s>0)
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
    const pivot=rig?group(p,side*hub,r,Z(u)):null
    const wheel=rig?group(pivot):p
    const tireProfile=[[0,.139],[.14,.141],[.27,.133],[.31,.151],[.49,.141],[.58,.136],[.625,.126],[.69,.122],[.77,.137],[.9,.129],[.96,.099],[1,.073],[1,-.084],[.94,-.111],[.42,-.117],[0,-.12]]
    grid(52,tireProfile.length-1,(a,b,i,j)=>{
     const [q,d]=tireProfile[j],ang=a*2*PI
     const m=Math.cos(ang)*q,n=Math.sin(ang)*q
     vertex([side*(hub+d),r+n*r,Z(u)+m*r],u+m*(radius-2),v-n*(radius-2))
    })
    for(let n=0;n<6;n++){
      const a=n*PI/3
      const nut=cyl(wheel,moulding,side*(hub+tire+.019),r+r*.238*Math.cos(a),Z(u)+r*.238*Math.sin(a),.012,.013,.011,6)
      nut.rotation.z=PI/2
      if(rig)nut.position.sub(pivot.position)
    }
    if(rig){
      finish(panels(photo,0xffffff,tex.sky,.18),wheel,pivot.position)
      batch(wheel);rig.wheels.push({pivot,wheel,side,front:u>center,r})
    }
    const surround=mesh(new T.TorusGeometry(r+.043,.019,6,38,PI),moulding)
    surround.position.set(.957*side,r,Z(u));surround.rotation.y=PI/2;p.add(surround)
   }
 }
 if(!rig)finish(panels(photo,0xffffff,tex.sky,.18))
 for(let s of [-1,1]){
   const mx=truck?928:963,my=truck?125:143
   const mount=rig&&s===1?group(rig.door,-.948,0,-.775):p
   segment(mount,moulding,V(s*.855,Y(my)-.062,Z(mx)),V(s*.979,Y(my),Z(mx)),.016)
   oval(mount,bright,s*1.016,Y(my),Z(mx),.103,.062,.069)
   oval(mount,moulding,s*1.027,Y(my),Z(mx)-.037,.09,.057,.039)
   const rail=truck?[[692,146],[702,23],[893,23],[1000,143]]:[[421,160],[478,30],[879,29],[1020,158]]
   for(let i=0;i<rail.length-1;i++){
    const point=([a,b])=>V(s*(widthAt(b)+.004),Y(b),Z(a))
     segment(i===2?mount:p,bright,point(rail[i]),point(rail[i+1]),.011)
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
     box(p,tail,s*.643,rig?.717:.734,rig?-2.36:-2.275,.436,rig?.141:.093,.064)
     const glow=halo(p,s*.64,.742,rig?-2.427:-2.372,0xff1d08,1.6,.61,.69)
     if(rig)rig.tails.push({tail,glow})
   }
 }
 if(truck){
  box(p,dark,0,Y(158),Z(412),1.683,.055,2.02)
  for(let j=-9;j<=9;j++)box(p,moulding,.085*j,Y(152),Z(412),.059,.026,2.03)
 }
 if(rig){
   // A separate driver's door uses the same atlas and the same curved
   // section as the body. The hinge stays on the leading edge.
   const trim=group(p),door=group(rig.door,-.948,0,-.775)
   const paintRed=mat(0x752116,{shininess:47})
   box(door,paintRed,.925,.736,.28,.079,.379,.96)
   box(door,dark,.868,.77,.277,.061,.338,.88)
   box(door,bright,.982,.873,-.083,.034,.034,.172)
   box(door,dark,.902,.954,.276,.053,.045,.905)
   box(trim,dark,.785,.48,.295,.25,.12,.98)
   box(trim,dark,.022,.789,.824,1.77,.281,.295)
   for(const s of [-1,1]){
     box(trim,dark,s*.443,.541,.208,.589,.198,.639)
     box(trim,moulding,s*.443,.783,-.066,.597,.548,.131).rotation.x=-.109
     box(trim,dark,s*.443,1.102,-.096,.344,.176,.169)
   }
   const rim=mesh(new T.TorusGeometry(.165,.021,8,36),dark)
   trim.add(rim);rim.position.set(.445,.881,.612);rim.rotation.x=-.5
   box(trim,moulding,.445,.881,.612,.329,.057,.048)
   const plate=paint(512,250,(c,w,h)=>{
     c.fillStyle='#d6d2b9';c.fillRect(0,0,w,h)
     c.strokeStyle='#655034';c.lineWidth=10;c.strokeRect(6,6,w-12,h-12)
     c.textAlign='center';c.fillStyle='#192839';c.font='40px Strong';c.fillText('TENNESSEE',256,52)
     c.font='130px Display';c.fillText('CR1CKTS',256,184,440)
     c.font='26px Strong';c.fillText('DAVIDSON',256,221)
     for(const x of [66,446])for(const y of [32,218]){c.fillStyle='#181a1c';c.beginPath();c.arc(x,y,8,0,PI*2);c.fill()}
   })
   flat(trim,lit(0xccc1ae,{map:plate}),0,.699,-2.391,.423,.209,PI)
   box(trim,bright,0,.366,-2.367,1.893,.08,.069)
   cyl(trim,dark,.612,.237,-2.313,.043,.203).rotation.x=PI/2
   batch(trim);batch(door)
   rig.reverse=lit(0x423f34)
   for(const s of [-1,1])box(p,rig.reverse,s*.361,.72,-2.369,.092,.125,.022)
   rig.chassis=p
   const still=group(p)
   for(const child of p.children.slice()){
     if(child===still||child===rig.door||child===trim||child.isSprite||rig.wheels.some(w=>w.pivot===child))continue
     still.add(child)
   }
   batch(still)
 }
 return p
}
