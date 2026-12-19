// Load the distributable through loopback with case-sensitive, explicit routes.
// No browsing of the source tree and no connection to a hosting provider.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const files=["index.html","Play.html","Design.html","Pawn.html","Nightmare.html","Defeat.html","Feeding.html","Earl.html","VHS.html","Cover.html","Character.html","Handling.html","Compare.html","Preview.html","Kickoff.html"]
const root=path.resolve(__dirname,'..')
process.env.TEMP=process.env.TMP=path.join(root,'temp')
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost')
 const file=url.pathname==='/'?'index.html':url.pathname.slice(1)
 if(file==='favicon.ico')return res.writeHead(204).end()
 if(!files.includes(file))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff'})
 fs.createReadStream(path.join(root,file)).pipe(res)
})
async function check(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const base='http://127.0.0.1:'+server.address().port+'/'
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking','--disable-sync','--disk-cache-size=1']})
 try{
   const page=await browser.newPage({viewport:{width:960,height:540}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('requestfailed',r=>errors.push(r.url().slice(0,110)))
   await page.route('**/*',route=>{
     const url=route.request().url()
     if(/^https?:/i.test(url)&&!url.startsWith(base)){errors.push('external '+url.slice(0,120));return route.abort()}
     return route.continue()
   })
   for(const name of files){
     const resp=await page.request.get(base+name)
     assert.equal(resp.status(),200)
     assert((await resp.body()).equals(fs.readFileSync(path.join(root,name))))
     await resp.dispose()
   }
   await page.goto(base)
   await page.waitForURL('**/Play.html')
   await page.getByRole('button',{name:'Start game'}).click()
   await page.waitForSelector('#hud:not([hidden])',{timeout:20000})
   await page.keyboard.press('4')
   await page.keyboard.press('Tab')
   await page.waitForSelector('#hud.savvy')
   await page.waitForFunction(()=>document.getElementById('task').textContent.includes('Gold window'))
   await page.keyboard.press('p')
   console.log('Web entry, first play, ticket and scan verified')
   await page.goto(base+'Play.html')
   await page.getByRole('button',{name:/Chapter 2/i}).click()
   await page.waitForURL(base+'Kickoff.html')
   await page.getByRole('button',{name:/mission brief/i}).click()
   await page.getByRole('button',{name:/start chapter/i}).click()
   await page.waitForSelector('#hud.watchParty:not([hidden])',{timeout:30000})
   await page.keyboard.press('Tab');await page.waitForSelector('#hud.savvy')
   await page.keyboard.press('p')
   console.log('Chapter link, brief, start, scan and pause verified')
   for(const name of files.slice(3,-1)){
     const dest=fs.readFileSync(path.resolve(root,name),'utf8').match(/location\.replace\('([^']+)'\)/)[1]
     assert(files.includes(dest.split('#')[0]))
     await page.goto(base+name,{waitUntil:'commit'})
     await page.waitForURL(base+dest)
     if(dest.startsWith('Design'))await page.waitForSelector('#gallery button')
     else if(['#pawn','#lastlaugh','#feeding','#nightmare'].includes(new URL(page.url()).hash)){
       await page.waitForSelector('#primary button')
     }else await page.waitForSelector('#reel:not([hidden])',{timeout:25000})
     console.log(name,dest)
   }
   await page.goto(base+'Design.html')
   const links=await page.locator('a').evaluateAll(a=>a.map(n=>n.getAttribute('href')))
   for(const link of links)assert(link.startsWith('#')||files.includes(link.split('#')[0]),link)
   assert.deepEqual(errors,[])
   console.log('Web release verified',files.length,'files,',links.length,'guide links, no browser errors')
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
