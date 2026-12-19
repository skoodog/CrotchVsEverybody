// Keep the controls and simulation intact. Advance a fixed clock and render only selected frames.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.TEMP=process.env.TMP=path.resolve('temp')
async function test(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking','--disable-sync']})
 try{
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[]
 await page.context().setOffline(true)
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,470));errors.push(m.text().slice(0,200))}})
 const source=fs.readFileSync('src/bar.js','utf8')
   .replace('render(scene,cam,s.time,s.zoom,false)','if(window.rendering)render(scene,cam,s.time,s.zoom,false)')
   .replace('return {reset,step,press','return {get s(){return s},p,people,items,cam,plan,world,action,frame,draw,player,reset,step,press')
 const js=require('esbuild').buildSync({stdin:{contents:source+"\nimport {wake,loadTakes} from './audio.js';window.startSounds=async()=>{wake(true);await loadTakes()};window.createBar=createBar",resolveDir:path.resolve('src')},bundle:true,write:false}).outputFiles[0].text
 const html=fs.readFileSync('Kickoff.html','utf8')
 await page.setContent(html.slice(0,html.lastIndexOf('<script>'))+'</body></html>')
 await page.addScriptTag({content:js})
 await page.evaluate(async()=>{
   document.getElementById('front').hidden=true
   document.getElementById('hud').hidden=false
   await document.fonts.load('24px Display');await window.startSounds()
   window.g=await createBar(r=>window.result=r)
   while(g.renderMode()!=='Fidelity')g.renderMode(true)
   window.tick=(n=1)=>{while(n-->0&&g.s.running)g.frame(.05);g.draw(.05)}
   window.tap=k=>{g.press(k);g.release(k);tick()}
   window.here=(x,z,yaw=0,pitch=.13)=>{g.p.set(x,0,z);Object.assign(g.s,{yaw,pitch,boom:4});tick()}
   window.init=()=>{window.result=null;g.reset();tick()}
   window.go=(x,z)=>{
     const end=g.p.clone().set(x,0,z)
     if(!g.plan.free(x,z))throw Error('Invalid end '+x+' '+z)
     const route=g.plan.route(g.p,end)
     if(!route.length)throw Error('Missing route '+x+' '+z)
     for(const corner of route){
       const gap=()=>g.p.distanceTo(corner)
       for(let i=0;i<250&&gap()>.072;i++){
         const dx=corner.x-g.p.x,dz=corner.z-g.p.z
         g.s.yaw=Math.atan2(dx,-dz)
         g.stick(0,-Math.min(1,gap()*4.6))
         g.frame(.025)
       }
       g.stick(0,0)
       for(let i=0;i<3;i++)g.frame(.025)
       if(gap()>.2)throw Error('Hit wall '+g.p.toArray()+' going to '+corner.toArray())
     }
     tick()
   }
   window.waitForTime=n=>tick(Math.max(1,Math.round((n-g.s.time)*20)))
   window.log=[]
   window.note=tag=>log.push([tag,+g.s.time.toFixed(1),g.s.action?.label,g.s.tally,g.s.hidden,g.s.alarm,g.s.call])
   window.use=tag=>{note(tag);tap('KeyE');tick(18)}
   init()
 })
 const snap=async id=>{
   if(process.env.NO_STILLS)return
   await page.evaluate(()=>{window.rendering=true;g.draw(.05);window.rendering=false})
   await page.screenshot({path:path.resolve('temp','bar-'+id+'.jpg'),type:'jpeg',quality:96})
 }
 await page.evaluate(()=>{here(-9.52,6.51,Math.PI);tap('KeyE')})
 assert(await page.evaluate(()=>!!g.s.encore))
 for(const [n,label] of [[19,'hello'],[25,'wave'],[29,'pick'],[32,'heart'],[23,'connection'],[25,'cheer'],[18,'shock'],[43,'sigh'],[33,'loss'],[42,'resolve']]){
   await page.evaluate(n=>tick(n),n)
   await snap(label)
   if(label==='cheer')assert.match(await page.innerText('#earlLine'),/Go Hawkeyes!/)
   if(label==='sigh')assert.match(await page.innerText('#earlLine'),/really liked/)
 }
 await page.evaluate(()=>tick(28))
 assert(await page.evaluate(()=>g.s.cheered&&!g.s.encore&&g.action().kind==='show'))
 await page.evaluate(()=>{tap('KeyE');tap('KeyQ')})
 assert(await page.evaluate(()=>g.s.concert&&!g.s.encore))
 await page.evaluate(()=>{init();tap('KeyV');tap('KeyQ');tick(23);tap('Space')})
 assert(await page.evaluate(()=>g.s.concert&&!g.s.cheered&&!g.s.encore))
 console.log('Stage encounter, one cheer, reaction, reset and skip passed')
 if(process.env.DUET_ONLY){assert.deepEqual(errors,[]);return}
 const patio=await page.evaluate(()=>{
   const original=Math.random
   const run=(sprint,roll)=>{
     init();here(9.82,4.69,Math.PI/2)
     if(sprint)g.press('ShiftLeft')
     g.press('KeyW');Math.random=()=>roll
     try{tick(15)}finally{Math.random=original}
     return !!g.s.accident
   }
   return [g.plan.free(11.97,4.69),run(false,0),run(true,.99),run(true,0)]
 })
 assert.deepEqual(patio,[false,false,false,true])
 await page.evaluate(()=>tick(12));await snap('bump')
 await page.evaluate(()=>tick(10));await snap('fall')
 await page.evaluate(()=>tick(42));await snap('sorry')
 assert.match(await page.innerText('#earlLine'),/sorry/i)
 await page.evaluate(()=>tick(29));await snap('flash')
 await page.evaluate(()=>tick(16));await snap('reaction')
 assert.match(await page.innerText('#earlLine'),/flash/i)
 await page.evaluate(()=>tick(78))
 const first=await page.evaluate(()=>result.accident.variant)
 await page.evaluate(()=>{g.reset(false,'patio');tick(5);g.press('Space')})
 assert.equal(await page.evaluate(()=>result.accident.variant),1-first)
 await page.evaluate(()=>{init();window.log=[]})
 assert(await page.evaluate(()=>!g.s.accident&&g.s.health===100&&g.p.y===0&&!document.querySelector('#hud').classList.contains('interlude')))
 console.log('Patio collision, sprint lottery, two endings, skip and reset passed')
 if(process.env.PATIO_ONLY){assert.deepEqual(errors,[]);return}
 await snap('start')
 console.log('Standing',await page.evaluate(()=>g.people.filter(a=>!g.plan.free(a.pos.x,a.pos.z)).map(a=>a.label)))
 await page.evaluate(()=>{here(1.17,2.43,-.24);tick(80)})
 await snap('bar')
 await page.evaluate(()=>{tap('Tab');tick(100)})
 await snap('scan')
 await page.evaluate(()=>{tap('Tab');here(10.17,-2.1,.18);tick(210)})
 await snap('kitchen')
 await page.evaluate(()=>here(-10.99,-3.1))
 await snap('restroom')
 await page.evaluate(()=>here(8.13,3.36,1.96))
 await snap('patio')
 console.log('Circuits',await page.evaluate(()=>g.people.slice(0,11).map(a=>a.label+' '+a.pos.x.toFixed(1)+' '+a.pos.z.toFixed(1)+' wait '+a.wait.toFixed(1))))
 await page.evaluate(()=>{init();tap('Digit2');tap('Space');tick(20)})
 await snap('alarm')
 await page.evaluate(()=>tick(1178))
 assert(await page.evaluate(()=>g.s.alarm>0&&g.s.alarm<.1&&!g.people[11].active))
 await page.evaluate(()=>{tick(9);here(-.215,3.7,Math.PI)})
 await snap('police')
 assert.deepEqual(await page.evaluate(()=>[g.s.alarm,g.s.health,g.people.filter(a=>a.cop&&a.aim).length]),[0,100,5])
 const summary=await page.evaluate(()=>{
    tick(260)
    const lost=window.result
    init();here(1.63,-.13);tap('KeyE')
    const alarm=[g.s.alarm,g.s.call]
    init()
    go(-9.88,4.22);use('beer')
    go(-12.19,-2.2);use('bag')
    go(-11.36,-5.21);waitForTime(23);use('Red')
    go(-11.69,3.72);waitForTime(26.8);tap('KeyT');use('Trey')
    go(8.43,-4.24);use('Dutch')
    go(8.88,-5.99);use('knife')
    go(11.55,-4.99);use('Bo')
    use('carry')
    go(11.68,-2.14);use('ice')
    go(10.59,6.87);use('bat')
    go(11.63,6.39);use('Chip')
    go(0,8.88);use('exit')
    note('done')
    return {lost,alarm,log,result:window.result}
 })
 assert(summary.result.win&&summary.result.clean&&summary.result.count===5&&summary.result.hidden===1)
 assert.deepEqual(summary.result.combo,['Urinal • bag','Last call • bottle','Beer bottle','Fryer','Rain delay • bat'])
 assert(!summary.lost.win&&summary.alarm[0]>59&&summary.alarm[1].includes('spotted'))
 console.log('Clean 5/5, stash, exit, alarm and defeat passed',summary.result)
 await page.evaluate(()=>{init();here(-10.56,6.91,Math.PI,.02)})
 await snap('band')
 await page.evaluate(()=>{tick(156);g.clear();tick();tap('KeyV')})
 await snap('song')
 assert(await page.evaluate(()=>g.s.concert&&g.s.track.active&&g.s.track.local>=0))
 await page.evaluate(()=>tap('KeyE'))
 assert(await page.evaluate(()=>!g.s.concert))
 await page.evaluate(()=>{init();here(-.47,-3.08);tap('KeyE');tick(24);tap('KeyE');tick(8)})
 await snap('pay')
 await page.evaluate(()=>tick(32))
 await snap('drink')
 const drinks=await page.evaluate(()=>{
   tick(36)
   const rows=[]
   for(let i=1;i<5;i++){
     rows.push([g.s.beers,g.s.cash,g.s.action?.label])
     tap('KeyE');tick(76)
   }
   tick(97)
   const drift=g.s.driftX;tick(11)
   rows.push([g.s.beers,g.s.cash,g.s.action?.label,g.s.invited,g.s.driftX!==drift])
   return rows
 })
 assert.deepEqual(drinks.map(d=>d[1]),[24,18,12,6,0])
 assert(drinks[4][3]&&drinks[4][4])
 await snap('invited')
 await page.evaluate(()=>{tap('KeyE');tick(19)})
 await snap('date')
 await page.evaluate(()=>tick(56))
 await snap('rest-cut')
 await page.evaluate(()=>tick(30))
 await snap('lean-in')
 await page.evaluate(()=>tick(26))
 await snap('focus-cut')
 await page.evaluate(()=>tick(33))
 await snap('focus')
 console.log('After party',await page.evaluate(()=>[g.s.ready,g.s.slow,g.p.toArray(),g.s.alarm]))
 assert(await page.evaluate(()=>g.s.slow&&g.s.ready&&g.s.beers===5&&g.s.cash===0&&g.s.invited===false))
 await page.evaluate(()=>{tap('KeyF');go(-10.93,-5.86);go(-9.84,.67);tap('Tab')})
 assert(await page.evaluate(()=>!g.s.slow&&g.people[0].sight.length===64))
 await page.evaluate(()=>{init();here(-.42,-1.74,0,-.18);waitForTime(16)})
 for(let i=0;i<3;i++){
   await page.evaluate(i=>{waitForTime(16+i*60)},i)
   await page.waitForTimeout(460)
   await page.evaluate(()=>tick(10))
   await snap('play'+i)
   await page.evaluate(i=>waitForTime(19.95+i*60),i)
   assert.equal(await page.evaluate(()=>g.people[6].reaction),i===1?-1:1)
   await page.evaluate(i=>waitForTime(43.66+i*60),i)
   await snap('ad'+i)
 }
 await page.evaluate(()=>{init();here(1.63,-.13);tap('KeyE');tick(15)})
 assert(await page.evaluate(()=>g.s.alarm>58&&g.people[10].call))
 await page.evaluate(()=>{init();tap('Digit2');tap('Space');g.frame(.03,12)})
 assert(await page.evaluate(()=>Math.abs(g.s.alarm-47.95)<.01))
 console.log('20 Blender rigs, broadcast, crowd, advertising, beer tab, drifting aim, invitation, cutscenes, focus and real time clock passed')
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
