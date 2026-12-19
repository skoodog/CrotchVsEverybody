// Read back a specific production URL, compare all responses with the
// release and exercise the real play button in a clean browser context.
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const crypto=require('node:crypto')
const files=["index.html","Play.html","Design.html","Pawn.html","Nightmare.html","Defeat.html","Feeding.html","Earl.html","VHS.html","Cover.html","Character.html","Handling.html","Compare.html","Preview.html","Kickoff.html","favicon.ico"]
const base=new URL(process.argv[2])
assert(base.protocol==='https:'&&base.hostname.startsWith('crotchvseverybody')&&base.hostname.endsWith('.vercel.app')&&base.pathname==='/')
const digest=b=>crypto.createHash('sha256').update(b).digest('hex')
const root=path.resolve(__dirname,'..')
const temp=path.join(root,'temp')
process.env.TEMP=process.env.TMP=temp
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking','--disable-sync','--disk-cache-size=1']})
 try{
   const page=await browser.newPage({viewport:{width:1280,height:720}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url().slice(0,140)])})
   const compare=async(file,response)=>{
     const sha=digest(await response.body())
     console.log(file,response.status(),sha.slice(0,16))
     assert.equal(response.status(),200)
     assert.equal(sha,digest(fs.readFileSync(path.join(root,file))),file)
   }
   await page.goto(base.href,{timeout:90000})
   await page.waitForURL('**/Play.html',{timeout:90000})
   assert.equal(new URL(page.url()).origin,base.origin)
   const play=page.getByRole('button',{name:'Start game'})
   await play.waitFor({timeout:20000})
   await page.screenshot({path:path.join(temp,'live-title.jpg'),quality:92})
   await play.click({timeout:45000})
   await page.waitForSelector('#hud:not([hidden])',{timeout:45000})
   await page.keyboard.press('4');await page.keyboard.press('Tab')
   await page.waitForSelector('#hud.savvy')
   await page.waitForFunction(()=>document.getElementById('task').textContent.includes('Gold window'))
   await page.waitForTimeout(320)
   await page.screenshot({path:path.join(temp,'live-start.jpg'),quality:92})
   await page.keyboard.press('p')
   await page.waitForSelector('#sheet')
   console.log('Public start, Lucky 7 objective, Savvy Mode and pause passed')
   for(const file of files){
     const response=await page.request.get(new URL(file==='index.html'?'':file,base).href,{timeout:90000})
     await compare(file,response);await response.dispose()
   }
   await page.goto(new URL('Design.html',base).href,{timeout:90000})
   assert.equal(await page.locator('#gallery button').count(),51)
   await page.getByRole('button',{name:'Ticket 07',exact:true}).first().click()
   assert.match(await page.locator('#route').innerText(),/claim/i)
   await require('./concert.cjs')(page,new URL('Kickoff.html',base).href)
   await require('./practice.cjs')(page,new URL('Play.html',base).href)
   assert.deepEqual(errors,[])
   console.log('Verified 15 pages and icon and the live guide, zero browser errors')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
