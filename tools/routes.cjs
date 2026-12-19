// Load the production HTML with an in-memory instrumented copy of the gameplay
// module. Only the test harness can inspect state or advance a fixed clock.
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
module.exports=async function testRoutes(page,base,snap){
 const root=path.resolve('src')
 const source=fs.readFileSync('src/game.js','utf8')
 .replace('render(scene,cam,s.time,zoom,s.orbit||s.defeat)','if(window.draw)render(scene,cam,s.time,zoom,s.orbit||s.defeat)')
 .replace('return {step,reset,press,look','return {p,e,world,marks,plastic,dialogue,cam,collapse,debrisFX,earl,player,get s(){return s},render:()=>render(scene,cam,s.time,zoom,s.orbit||s.defeat),step,reset,press,look')
 const esbuild=require(path.resolve(base,'node_modules/esbuild'))
 const js=esbuild.buildSync({stdin:{contents:source+"\nimport {wake,loadTakes} from './audio.js';window.readySounds=async()=>{wake(true);await loadTakes()};window.createGame=createGame",resolveDir:root},nodePaths:[path.resolve(base,'node_modules')],bundle:true,write:false}).outputFiles[0].text
 const html=fs.readFileSync('Play.html','utf8')
 await page.goto('about:blank')
 await page.setViewportSize({width:1600,height:900})
 await page.setContent(html.slice(0,html.lastIndexOf('<script>'))+'</body></html>')
 await page.addScriptTag({content:js})
 await page.evaluate(async()=>{
   document.querySelector('#front').hidden=true
   document.querySelector('#hud').hidden=false
   await document.fonts.load('24px Display')
   window.g=await window.createGame(r=>window.result=r)
   while(g.renderMode()!=='Fidelity')g.renderMode(true)
   window.tick=(n=1)=>{while(n-->0)g.step(.05)}
   window.init=(x,z,yaw=0,pitch=.1)=>{
     g.reset();window.result=null
     if(x!==undefined){g.p.x=x;g.p.z=z;g.s.yaw=yaw;g.s.pitch=pitch}
     tick()
   }
   window.use=()=>{g.press('KeyE');g.release('KeyE');tick()}
   window.walk=(x,z)=>{
    for(let i=0;i<170;i++){
     const dx=x-g.p.x,dz=z-g.p.z
     if(Math.hypot(dx,dz)<.17)break
     g.s.yaw=Math.atan2(dx,-dz);g.press('KeyW');tick()
    }
    g.release('KeyW')
    if(Math.hypot(x-g.p.x,z-g.p.z)>.38)throw Error('Blocked at '+g.p.toArray()+' on way to '+[x,z])
   }
   window.inspectRoute=()=>({dead:g.s.dead,method:g.s.method,call:g.s.call,found:g.s.found,active:g.s.active,alert:g.s.alert,hp:g.s.enemyHP,pos:g.e.toArray(),player:g.p.toArray(),result:window.result})
 })
 const poses=async (name,fn)=>{
   const state=await page.evaluate(fn)
   console.log(name,JSON.stringify(state))
   if(snap&&state.result===null){await page.evaluate(()=>g.render());await snap(name)
    if(['run','orbit','truck','office','lift','drum','wide','sedan'].includes(name)){
      await page.locator('#hud').evaluate(hud=>hud.classList.add('clean'))
      await snap(name+'-photo')
      await page.locator('#hud').evaluate(hud=>hud.classList.remove('clean'))
    }
   }
   return state
 }
 await require('./rig.cjs')(page)
 await require('./cover.cjs')(page,snap)
 await require('./tape.cjs')(page,snap)
 await require('./revenge.cjs')(page,snap)
 await require('./defeat.cjs')(page,snap)
 await require('./nightmare.cjs')(page,snap)
 await require('./dodge.cjs')(page,snap)
 await require('./getaway.cjs')(page,snap)
 await require('./pawn.cjs')(page,snap)
 await require('./tuner.cjs')(page,base,snap)
 await page.evaluate(()=>{
   init(5.29,11.28,.28)
   if(g.renderMode(true)!=='Performance')throw Error('Performance preset failed')
   g.press('Digit2');g.press('KeyV');g.press('KeyH');tick(2)
 })
 await snap('light-hero')
 await page.evaluate(()=>{g.renderMode(true);g.renderMode(true);init()})
 await require('./motion.cjs')(page)
 await require('./handling.cjs')(page,snap)
 await require('./stunts.cjs')(page,snap)
 await require('./visibility.cjs')(page)
 for(const [shot,t,name] of [[0,2.25,'portrait'],[1,2.2,'running-side'],[2,1.025,'ready'],[2,3.08,'reload'],[3,1.34,'swing'],[4,3.27,'takeoff'],[4,3.54,'entry'],[5,3.64,'neon'],[6,1.166,'blast'],[6,1.688,'pump'],[6,3.402,'feed'],[7,2.05,'impact'],[7,4.42,'resting'],[8,.33,'model'],[8,3.46,'model-back'],[9,1.62,'crouched'],[9,3.101,'cover-fire'],[9,5.07,'tucked']]){
   await page.evaluate(([shot,t])=>{
     g.reset();document.querySelector('#hud').classList.add('clean')
     if(shot===6){
       for(let i=0;i<7;i++)g.player.pose({aim:true,equip:2,dt:.055,time:t-.54+i*.055})
     }
     g.preview(.06,shot,t-.06)
     if(shot===4)for(let i=0;i<Math.round((t-.85)*.57*60);i++)g.debrisFX.update(1/60,g.cam)
     g.preview(.06,shot,t)
   },[shot,t])
   if(name==='swing'){
     const gap=await page.evaluate(()=>g.player.grip.localToWorld(g.p.clone().set(0,.6,0)).distanceTo(g.e.clone().setY(.87)))
     console.log('Swing contact gap (meters)',gap)
     assert(gap<.115,'Wrench outside contact zone')
   }
   await snap(name)
 }
 for(const [shot,t,offset,focus,name] of [
   [5,3.64,[.105,.055,.57],[0,.039,0],'grip'],
   [2,1.12,[.57,.13,.194],[0,.061,-.081],'sights'],
   [2,3.15,[-.89,-.12,-.254],[-.052,-.027,-.06],'magazine']
 ]){
   await page.evaluate(([shot,t,offset,focus])=>{
     init()
     document.getElementById('hud').classList.add('clean')
     g.preview(.05,shot,t-.05);g.preview(.05,shot,t)
     const origin=g.player.grip.getWorldPosition(g.p.clone())
     g.cam.position.copy(origin).add(g.p.clone().set(...offset))
     g.cam.lookAt(origin.add(g.p.clone().set(...focus)))
     g.cam.fov=33;g.cam.updateProjectionMatrix();g.cam.updateMatrixWorld()
     g.render()
   },[shot,t,offset,focus])
   await snap(name)
 }
 await require('./zones.cjs')(page,snap)
 await require('./contact.cjs')(page,snap)
 await poses('truck',()=>{init(12.93,10.45,.62,.155);tick(3);return inspectRoute()})
 await poses('sedan',()=>{init(4.47,13.71,-2.38,.1);tick(3);return inspectRoute()})
 await poses('wide',()=>{init(-1.63,11.38,.19,.074);tick(3);return inspectRoute()})
 await poses('run',()=>{init(4.31,11,.28);g.press('ShiftLeft');g.press('KeyW');tick(9);return inspectRoute()})
 const orbit=await poses('orbit',()=>{init();g.press('KeyV');tick(6);return inspectRoute()})
 await poses('wrench-portrait',()=>{init();g.press('Digit2');tick(8);g.press('KeyV');tick(8);g.press('KeyH');return inspectRoute()})
 await poses('wrench-back',()=>{g.release('KeyV');tick(3);return inspectRoute()})
 await poses('stride',()=>{init();g.press('KeyW');g.press('ShiftLeft');tick(6);g.press('KeyH');return inspectRoute()})
 const aim=await poses('aim',()=>{init();walk(6.8,8.44);g.s.yaw=.17;g.pointer(2,true);tick(11);return inspectRoute()})
 const shots=await poses('pistol',()=>{g.pointer(0,true);tick(20);g.pointer(0,false);return inspectRoute()})
 const won=await poses('escape',()=>{walk(2.61,17.82);use()
   g.press('KeyD');g.release('KeyD');g.press('KeyW');tick(380)
   if(result?.trip.road!=='River Road'||result.trip.contacts<1||result.bonus!==100)throw Error('Traffic / finish failed')
   return inspectRoute()})
 const lift=await poses('lift',()=>{init();walk(2.84,1.8);walk(1.81,-2.7);use();tick(80);g.s.yaw=.34;tick();return inspectRoute()})
 const drop=await poses('drop',()=>{use();tick(36);return inspectRoute()})
 const items=await poses('tax',()=>{init();walk(5.12,10);walk(-15.32,10);walk(-15.32,1.74);walk(-13.45,1.72);walk(-13.45,-3.58);walk(-14.12,-3.54);use();walk(-13.54,-6.04);use();g.s.yaw=-.36;tick();return {...inspectRoute(),paper:g.s.paper,loot:g.s.loot}})
 const back=await poses('office',()=>{walk(-13.52,-10.95);walk(-4.54,-10.86);walk(-4.52,-3.69);use();g.s.yaw=-1.95;tick();return inspectRoute()})
 const drum=await poses('drum',()=>{
    init(-4.63,-3.68);use();tick(60)
    g.p.set(12.11,0,-.88);g.s.yaw=.004;g.s.pitch=.167;tick();g.pointer(0,true);g.pointer(0,false);tick(4)
    return inspectRoute()
 })
 const shot=await poses('shotgun',()=>{init(-13.55,-6.05);use();g.p.set(9.03,0,.9);tick(8);g.pointer(2,true);tick(8);g.pointer(0,true);tick(3);return inspectRoute()})
 const wrench=await poses('melee',()=>{init(9.64,-2.56);g.press('Digit2');tick(5);g.pointer(0,true);tick(16);return inspectRoute()})
 const lost=await poses('failure',()=>{init(9.64,-2.56);tick(900);return inspectRoute()})
 const check=[shots.method===0,!!won.result?.win,lift.found,drop.method===3,items.loot&&items.paper,back.call==='phone',drum.method===4,shot.method===2,wrench.method===1,lost.result?.win===false]
 console.log('Route tests: ',check)
 assert(check.every(Boolean),'One or more routes failed')
 await require('./lift.cjs')(page)
}
