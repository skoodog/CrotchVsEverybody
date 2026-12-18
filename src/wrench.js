import {T,mesh,box,cyl,PI} from './graphics.js'

// Forged metal with chipped enamel on the high edges and grime in the recesses.
function iron(map,color,coated=false){
 const material=new T.MeshPhongMaterial({color,map,shininess:coated?26:54,specular:coated?0x49433b:0x827b6e})
 material.customProgramCacheKey=()=>coated?'enamel':'alloy'
 material.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 localP,localN;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     localP=position; localN=normal;
   `)
   s.fragmentShader=`varying vec3 localP,localN;
   float fleck(vec2 a){
     vec3 q=fract(a.xyx*vec3(.1031,.1030,.0973));
     q+=dot(q,q.yzx+33.33);
     return fract((q.x+q.y)*q.z);
   }
   float patina(vec2 uv){
     vec2 a=floor(uv),f=fract(uv);f=f*f*(3.-2.*f);
     return mix(mix(fleck(a),fleck(a+vec2(1.,0.)),f.x),mix(fleck(a+vec2(0.,1.)),fleck(a+1.),f.x),f.y);
   }
   `+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 a=abs(normalize(localN));
      vec2 proj=(a.z>.63?localP.xy:a.x>.63?localP.zy:localP.xz);
      vec2 uv0=mat2(.58,-.82,.82,.58)*proj*2.71;
      float rust=patina(uv0*23.)*.37+patina(uv0*68.)*.33+patina(uv0*131.)*.3;
      float grit=texture2D(map,uv0*.135).r;
      float fine=fleck(floor(uv0*511.));
      float edge=clamp((1.-max(a.x,max(a.z,a.y)))*7.,0.,1.);
      float scuff=smoothstep(.69,.83,rust*.8+.27*fine+.43*edge);
      diffuseColor.rgb*=.18+.145*grit+rust*.59+fine*.15;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.255,.207,.165),scuff*${coated?'.78':'.31'});
   `).replace('#include <opaque_fragment>',`
      vec3 worldN=normalize(normal*mat3(viewMatrix));
      float sheen=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.1);
      outgoingLight+=diffuseColor.rgb*.23+vec3(.102,.07,.049)*pow(scuff,2.);
      outgoingLight+=sheen*(vec3(.081,.176,.21)*max(0.,-worldN.x)+vec3(.43,.053,.013)*max(0.,worldN.x));
      #include <opaque_fragment>
   `)
 }
 return material
}
function forge(g,m,outline,depth,chamfer=.0025,z=0){
 const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
 const piece=mesh(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:3,bevelThickness:chamfer,bevelSize:chamfer,curveSegments:6}),m)
 piece.position.z=z-depth/2;g.add(piece)
 return piece
}
export function pipeWrench(g,map){
 const red=iron(map,0xc03b1d,true),ironHead=iron(map,0x88867e),shank=iron(map,0x534b46)
 const handle=[[-.024,-.058],[-.021,.09],[-.024,.3],[-.03,.392],[-.046,.417],[-.046,.448],[.053,.448],[.046,.413],[.031,.382],[.023,.23],[.022,.048],[.023,-.058],[.009,-.069],[-.009,-.069]]
 forge(g,red,handle,.032,.004)
 forge(g,red,[[-.058,.496],[-.063,.526],[-.037,.549],[.042,.549],[.071,.539],[.07,.492],[.056,.451],[.048,.447],[.026,.457],[.024,.493]],.052,.006)
 forge(g,ironHead,[[-.047,.401],[-.047,.599],[-.039,.618],[-.012,.629],[.073,.629],[.084,.614],[.079,.594],[.066,.583],[.01,.583],[-.012,.57],[-.012,.401]],.042,.004)
 forge(g,shank,[[.003,.544],[.066,.544],[.066,.557],[.002,.557]],.059,.002)
 for(const side of [-1,1]){
   forge(g,shank,[[-.014,.071],[-.018,.363],[-.011,.38],[.013,.38],[.021,.365],[.012,.071],[0,.055]],.002,.001,side*.02)
   forge(g,red,[[-.01,.075],[-.013,.36],[0,.372],[.016,.36],[.008,.074],[0,.064]],.002,.001,side*.022)
   cyl(g,ironHead,.043,.513,side*.033,.008,.006,.008,8).rotation.x=PI/2
   for(let k=0;k<3;k++)box(g,ironHead,.001,.31+k*.011,side*.024,.022,.002,.001)
 }
 cyl(g,shank,-.026,.471,0,.044,.048,.044,32)
 for(let j=0;j<32;j++){
   const a=2*PI*j/32
   const ridge=box(g,ironHead,-.026+.044*Math.sin(a),.471,.044*Math.cos(a),.003,.036,.003)
   ridge.rotation.y=a
 }
 for(let j=0;j<8;j++){
   for(const y of [.582,.557]){
     const tooth=box(g,ironHead,.006+j*.008,y,0,.005,.005,.048)
     tooth.rotation.z=PI/4
   }
 }
 const ring=mesh(new T.TorusGeometry(.016,.007,8,22),red)
 ring.position.y=-.077;g.add(ring)
 return g
}
