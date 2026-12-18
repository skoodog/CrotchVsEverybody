import {T,V,PI,lit,box,mesh,cyl,clamp,group,batch} from './graphics.js'

// Proprietary fictional sidearm and pump-action shotgun. The finish is
// evaluated in local space so scratches remain attached through cycling.
export function finish(tint,kind='metal'){
 const wood=kind==='wood',rough=kind==='rubber'
 const m=new T.MeshPhongMaterial({color:tint,shininess:wood?25:rough?12:62,specular:wood?0x473424:rough?0x282326:0x7c7e82})
 m.customProgramCacheKey=()=>kind
 m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 local;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n local=position;')
   s.fragmentShader=`varying vec3 local;
   float hashTool(vec2 p){
     vec3 w=fract(p.xyx*vec3(.1189,.103,.0967));
     w+=dot(w,w.zxy+33.33);
     return fract((w.x+w.y)*w.z);
   }
   float noiseTool(vec2 p){
     vec2 u=floor(p),f=smoothstep(vec2(0.),vec2(1.),fract(p));
     return mix(mix(hashTool(u),hashTool(u+vec2(1.,0.)),f.x),
       mix(hashTool(u+vec2(0.,1.)),hashTool(u+vec2(1.,1.)),f.x),f.y);
   }
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 coord=vec2(local.z+.41*local.x,local.y+.61*local.x);
     float patina=noiseTool(coord*373.);
     float scuff=noiseTool(coord*vec2(110.,1900.));
     float speck=hashTool(floor(coord*2283.));
     vec3 n=normal*mat3(viewMatrix);
     vec3 toEye=normalize(vViewPosition);
     float rim=pow(clamp(1.-dot(toEye,normal),0.,1.),2.);
     vec3 reflectDir=reflect(-normalize(toEye*mat3(viewMatrix)),n);
     float bar=pow(max(0.,1.-abs(reflectDir.y-.42)),8.);
     vec3 env=vec3(.214,.295,.373)*max(0.,n.y+.29)+vec3(.63,.155,.047)*max(0.,n.x)*rim;
     env+=vec3(.44,.57,.63)*rim*max(0.,-n.x)+vec3(.38,.32,.207)*bar;
     ${wood?`
       float knot=noiseTool(coord*vec2(21.,59.));
       float grain=noiseTool(vec2(coord.x*26.,coord.y*612.+knot*7.));
       outgoingLight=(outgoingLight+.18*diffuseColor.rgb)*(.45+.77*grain+.4*knot+.13*speck)+env*.071;
     `:rough?`
       float diamond=abs(sin((coord.y+coord.x)*1370.)*sin((coord.y-coord.x)*1370.));
       outgoingLight=(outgoingLight+.006)*(.46+.93*diamond)+env*.055;
     `:`
       float exposed=smoothstep(.765,.918,patina*.38+scuff*.47+speck*.15+rim*.14);
       outgoingLight=(outgoingLight+diffuseColor.rgb*.24)*(.65+.37*scuff+.11*speck);
       outgoingLight+=env*(.051+.166*patina+.054*speck)+vec3(.23,.17,.128)*exposed;
     `}
     #include <opaque_fragment>
   `)
 }
 return m
}
const black=finish(0x202428),blued=finish(0x4d555a),light=finish(0x99948c),grip=finish(0x302b24,'rubber'),walnut=finish(0x9d512e,'wood')
const rear=lit(0xdcffbf),front=lit(0xff5821),bore=lit(0x080707)
function contour(g,m,points,w,b=.002,x=0){
 const shape=new T.Shape(points.map(([z,y])=>new T.Vector2(-z*.001,y*.001)))
 const geo=new T.ExtrudeGeometry(shape,{depth:w,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:8})
 const item=mesh(geo,m);item.rotation.y=PI/2;item.position.x=x-w*.5;g.add(item)
}
function join(root){
 root.traverse(m=>{if(m.isMesh&&m.geometry.index)m.geometry=m.geometry.toNonIndexed()})
 batch(root)
}
function rail(g,m,x,y,z,r,length){
 return cyl(g,m,x,y,z,r,length,r,20).rotateX(PI/2)
}
function pin(g,m,x,y,z,r){
 return cyl(g,m,x,y,z,r,.002).rotateZ(PI/2)
}
export function magazine(parent){
 const g=group(parent)
 box(g,blued,0,0,0,.024,.104,.036)
 box(g,black,0,-.057,0,.031,.012,.045)
 rail(g,light,0,.051,-.002,.004,.029)
 for(let i=-3;i<=3;i++)pin(g,bore,.012,.012*i,.01,.0026)
 join(g);return g
}
export function firearm(g,id){
 const long=id===2
 const frame=group(g),action=group(g),control=group(g)
 contour(frame,black,[[42,78],[32,45],[51,-50],[47,-61],[-1,-61],[-6,-39],[-13,24],[-23,48],[-49,55],[-94,54],[-101,67],[-135,74],[-138,84],[33,84]],.032,.003)
 for(const s of [-1,1]){
   contour(frame,grip,[[25,48],[41,-47],[37,-54],[2,-54],[-6,28],[-4,41]],.003,.001,.019*s)
   pin(frame,blued,s*.022,.021,.012,.004)
   pin(frame,blued,s*.022,-.036,.024,.004)
   pin(frame,light,s*.019,.068,.0005,.0035)
   box(frame,light,.018*s,.073,-.042,.002,.003,.047)
   for(let i=0;i<4;i++)box(frame,blued,.016*s,.052+i*.005,.026,.006,.002,.025)
 }
 // A curved guard and separate trigger follow the index finger.
 const guard=new T.CatmullRomCurve3([V(0,.024,-.012),V(0,.016,-.032),V(0,.016,-.065),V(0,.025,-.076),V(0,.059,-.073)])
 frame.add(mesh(new T.TubeGeometry(guard,16,.004,7,false),black))
 const trigger=new T.CatmullRomCurve3([V(0,0,0),V(0,-.016,.009),V(0,-.029,.005)])
 control.add(mesh(new T.TubeGeometry(trigger,9,.004,7,false),blued))
 control.position.set(0,.059,-.043)
 if(long){
   contour(frame,walnut,[[24,102],[99,108],[188,91],[299,75],[313,42],[316,-51],[297,-58],[185,-14],[104,28],[39,50]],.053,.007)
   contour(frame,grip,[[305,71],[323,68],[329,-56],[309,-56]],.056,.005)
   contour(frame,blued,[[54,61],[48,108],[-12,131],[-187,127],[-201,116],[-194,65],[-157,51],[-64,52]],.047,.004)
   rail(frame,black,0,.107,-.417,.018,.534)
   rail(frame,blued,0,.068,-.361,.015,.412)
   rail(frame,bore,0,.107,-.685,.012,.005)
   for(const z of [-.63,-.545,-.205])rail(frame,light,0,.107,z,.019,.007)
   box(frame,black,0,.129,-.419,.012,.005,.514)
   box(frame,front,0,.135,-.657,.006,.008,.01)
   contour(action,walnut,[[-228,93],[-388,93],[-411,81],[-395,43],[-257,32],[-224,54]],.059,.005)
   for(let j=0;j<19;j++){
     const z=-.254-j*.0073
     for(const s of [-1,1])box(action,grip,s*.032,.067,z,.003,.041,.003).rotation.x=.118
   }
   box(frame,black,.026,.097,-.08,.002,.036,.106)
   box(frame,light,.028,.097,-.093,.002,.031,.063)
   box(frame,black,.031,.097,-.06,.022,.008,.009)
 }else{
   // The barrel and sights remain distinct from the slide and frame.
   rail(frame,light,0,.105,-.126,.0127,.141)
   rail(frame,bore,0,.105,-.196,.009,.003)
   contour(action,blued,[[49,83],[48,114],[38,124],[-169,124],[-184,117],[-184,85],[-140,80],[47,80]],.032,.003)
   for(const s of [-1,1]){
     box(action,black,.012*s,.129,.032,.011,.012,.022)
     box(action,rear,.012*s,.13,.044,.004,.004,.002)
     for(let i=0;i<10;i++)box(action,black,.019*s,.1,.037-.005*i,.002,.034,.0023).rotation.x=.245
     for(let i=0;i<5;i++)box(action,black,.019*s,.099,-.153-.004*i,.002,.035,.0019).rotation.x=.245
     box(action,light,.018*s,.119,-.069,.002,.0016,.193)
     box(action,black,.0187*s,.092,-.09,.002,.002,.095)
   }
   box(action,black,0,.129,-.169,.009,.01,.022)
   box(action,front,0,.13,-.157,.004,.006,.002)
   box(action,black,.009,.124,-.056,.019,.005,.056)
   box(action,light,.013,.122,-.053,.014,.005,.042)
   box(action,black,0,.102,.051,.026,.031,.004)
   pin(frame,blued,-.019,.067,-.022,.004)
   rail(frame,light,0,.101,.053,.006,.004)
 }
 join(frame);join(action)
 const inserted=long?null:magazine(g)
 if(inserted){inserted.position.set(0,-.007,.016);inserted.rotation.x=-.174}
 g.userData.action=action;g.userData.inserted=inserted
 g.userData.animate=(kick,reload,empty,pump)=>{
   const t=reload?1-reload/1.12:0
   if(long)action.position.z=pump*.087
   else{
     const snap=kick?Math.sin(PI*clamp((1-kick)*1.87,0,1)):0
     const lock=empty&&(!reload||t<.82)
     action.position.z=.035*(lock?1:snap)
     inserted.visible=!reload||t<.15||t>.73
   }
   control.rotation.x=-.26*kick
 }
 return g
}
