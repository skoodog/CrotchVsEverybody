import {T,V,mesh,group,box,cyl,oval,segment,mat,lit,batch,PI} from './graphics.js'
import {firearm,finish} from './armory.js'

// Same mesh on the pegboard and in hand. Lengths are in world meters.
// Delay is measured from the start of a swing to the next possible swing.
export const stock={
 bat:{name:'Baseball bat',reach:2.29,delay:.57,force:1.18},
 hockey:{name:'Hockey stick',reach:2.62,delay:.72,force:.86,long:true},
 baton:{name:'Police baton',reach:1.87,delay:.34,force:.7},
 oar:{name:'Boat oar',reach:2.7,delay:.94,force:1.27,long:true},
 crowbar:{name:'Crowbar',reach:2.07,delay:.49,force:.95},
 shovel:{name:'Shovel',reach:2.42,delay:.88,force:1.38,long:true},
 katana:{name:'Katana',reach:2.47,delay:.53,force:1.62,sharp:true,long:true},
 cleaver:{name:'Cleaver',reach:1.72,delay:.42,force:1.26,sharp:true},
 saw:{name:'Chainsaw',reach:2.08,delay:.255,force:.68,sharp:true,long:true},
 quiet:{name:'Suppressed 9 mm',gun:true}
}
const wood=finish(0xae6628,'wood'),maple=finish(0xe9b070,'wood'),steel=finish(0x999e9f),edge=finish(0xf1e8cf),dark=finish(0x20252a),blue=finish(0x264a6b),red=finish(0xc53616),black=finish(0x1b1718,'rubber'),tape=finish(0xd8cab1,'rubber'),gold=finish(0xb8863e)
const bore=lit(0x010202)
function combine(g){
 g.traverse(o=>{if(o.isMesh&&o.geometry.index)o.geometry=o.geometry.toNonIndexed()})
 batch(g)
 return g
}
export function suppressor(parent){
 const can=group(parent)
 const ring=(m,y,r,h)=>cyl(can,m,0,.101,y,r,h,r,18).rotateX(PI/2)
 ring(dark,-.265,.022,.187);ring(black,-.212,.024,.062)
 for(const z of [-.18,-.247,-.348,-.359])ring(steel,z,.0227,.0031)
 ring(bore,-.361,.012,.005)
 return combine(can)
}
function blade(g,m,pts,w=.016){
 const shape=new T.Shape(pts.map(p=>new T.Vector2(...p)))
 const item=mesh(new T.ExtrudeGeometry(shape,{bevelThickness:.002,bevelSize:.001,bevelSegments:1,depth:w}),m)
 item.position.z=-w/2;g.add(item)
}
export function stockModel(id,parent){
 const root=group(parent),g=group(root)
 const stem=(material,y,Y,r,R=r)=>cyl(g,material,0,(y+Y)/2,0,r,Y-y,R,18)
 const wrap=(y,Y,r=.022)=>{stem(black,y,Y,r);for(let a=y;a<Y;a+=.023)stem(dark,a,a+.005,r+.001)}
 if(id==='quiet'){const pistol=firearm(g,0);suppressor(pistol);return root}
 if(id==='bat'){
   stem(maple,-.14,.23,.016,.019);stem(maple,.23,.52,.019,.039);stem(maple,.52,.74,.039,.038)
   stem(wood,-.156,-.14,.027);oval(g,maple,0,.74,0,.038,.014,.038);wrap(-.14,.102,.018)
   stem(red,.58,.616,.04);stem(blue,.621,.639,.04);stem(wood,.319,.379,.029)
 }else if(id==='baton'){
   stem(dark,-.15,.494,.021,.017);wrap(-.145,.115,.025)
   stem(steel,.125,.137,.021)
   for(let a of [-.158,.496])oval(g,black,0,a,0,.022,.018,.022)
   segment(g,black,V(0,.168,0),V(.141,.168,0),.019)
   oval(g,dark,.141,.168,0,.024,.024,.024)
 }else if(id==='crowbar'){
   const pipe=new T.CatmullRomCurve3([V(-.056,-.21,0),V(0,-.082,0),V(0,.424,0),V(.02,.533,0),V(.094,.532,0),V(.121,.48,0)])
   g.add(mesh(new T.TubeGeometry(pipe,43,.017,8,false),red))
   for(let s of [-1,1])box(g,steel,.123,.45,.011*s,.014,.071,.014).rotation.z=.075
   box(g,steel,-.062,-.226,0,.015,.061,.041).rotation.z=-.44
 }else if(id==='oar'){
   stem(wood,-.249,.692,.023,.029);wrap(-.08,.106,.024)
   box(g,maple,0,-.25,0,.13,.033,.044)
   blade(g,maple,[[-.025,.591],[-.09,.8],[-.097,1.168],[0,1.192],[.097,1.168],[.09,.8],[.025,.591]],.032)
   for(const [a,m] of [[.95,blue],[1.018,tape],[1.086,red]])box(g,m,0,a,0,.194,.061,.036)
 }else if(id==='hockey'){
   box(g,blue,0,.412,0,.049,1.38,.031)
   wrap(-.274,-.092,.027)
   for(const a of [.484,.566,.64,.939])box(g,tape,0,a,0,.052,.044,.033).rotation.z=-.14
   blade(g,black,[[-.024,1.012],[-.042,1.112],[.244,1.23],[.301,1.216],[.305,1.153],[.051,1.066],[.023,1.019]],.035)
   for(let i=0;i<7;i++)box(g,tape,.146+i*.022,1.146+i*.008,0,.021,.088,.039).rotation.z=.36
 }else if(id==='shovel'){
   stem(wood,-.157,.679,.021,.026);stem(dark,.557,.742,.031)
   for(let s of [-1,1])segment(g,dark,V(0,-.12,0),V(.069*s,-.26,0),.014)
   segment(g,red,V(-.07,-.26,0),V(.07,-.26,0),.022)
   blade(g,steel,[[-.133,.676],[-.122,.891],[-.06,.969],[0,1.004],[.06,.969],[.122,.891],[.133,.676]],.022)
   box(g,dark,0,.678,0,.274,.019,.056)
   for(let s of [-1,1])box(g,dark,.079*s,.803,0,.011,.206,.035).rotation.z=.27*s
 }else if(id==='katana'){
   wrap(-.21,.113);stem(gold,-.223,-.207,.025);stem(gold,.101,.127,.025)
   stem(dark,.128,.145,.071);stem(gold,.133,.139,.072)
   for(let i=0;i<11;i++)box(g,red,0,-.185+.026*i,0,.018,.011,.044).rotation.z=.74
   blade(g,steel,[[-.023,.146],[-.022,.59],[-.012,.789],[.012,.979],[.04,.925],[.019,.59],[.019,.146]],.011)
   blade(g,edge,[[.009,.147],[.009,.59],[.031,.925],[.012,.979],[.042,.926],[.021,.59],[.021,.147]],.012)
 }else if(id==='cleaver'){
   box(g,wood,0,-.017,0,.045,.224,.035)
   for(const y of [-.077,-.009,.056])cyl(g,gold,0,y,0,.008,.037).rotation.x=PI/2
   blade(g,steel,[[-.02,.068],[-.048,.364],[-.026,.378],[.135,.378],[.143,.153],[.017,.099]],.016)
   blade(g,edge,[[.112,.161],[.12,.378],[.137,.378],[.146,.154]],.018)
   cyl(g,bore,-.004,.334,0,.014,.023).rotation.x=PI/2
 }else if(id==='saw'){
   box(g,red,0,.257,0,.221,.283,.204)
   box(g,dark,-.018,.221,0,.207,.126,.229)
   for(let i=0;i<8;i++)box(g,black,-.092+i*.021,.238,0,.011,.075,.234)
   box(g,gold,0,.34,0,.168,.061,.209)
   for(const s of [-1,1])cyl(g,steel,.061*s,.34,0,.014,.218).rotation.x=PI/2
   wrap(-.084,.148,.023)
   for(const y of [-.073,.135])box(g,black,.047,y,0,.146,.041,.041)
   box(g,dark,.109,.036,0,.033,.23,.039)
   for(const s of [-1,1])segment(g,black,V(.096,.256,s*.085),V(-.168,.295,s*.121),.016)
   segment(g,black,V(-.168,.295,-.121),V(-.168,.295,.121),.022)
   box(g,steel,0,.598,0,.108,.459,.025)
   cyl(g,steel,0,.824,0,.054,.025).rotation.x=PI/2
   for(const s of [-1,1]){
     box(g,dark,.057*s,.606,0,.008,.466,.032)
     for(let j=0;j<24;j++)box(g,black,.063*s,.384+.019*j,0,.014,.011,.037).rotation.z=.27*s
   }
   for(let i=0;i<=13;i++){
     const a=i*PI/13
     box(g,black,.062*Math.cos(a),.824+.062*Math.sin(a),0,.012,.014,.034).rotation.z=a
   }
   box(g,red,0,.65,0,.041,.19,.027)
 }
 combine(g)
 return root
}

export function carried(player){
 const rack={},can=suppressor(player.guns[0])
 can.visible=false
 for(const id in stock)if(!stock[id].gun){
   rack[id]=stockModel(id,player.grip)
   rack[id].visible=false
 }
 return s=>{
   can.visible=s.held==='quiet'
   for(const id in rack){
     const tool=rack[id]
     tool.visible=s.held===id&&!s.vault&&!s.bagging
     if(tool.visible){
       player.guns[1].visible=false
       tool.rotation.z=id==='saw'&&s.kick?.017*Math.sin(s.time*124):0
     }
   }
 }
}
