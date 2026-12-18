const path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
// The same standalone file, with only its frame clock stepped by the test.
// Use real keyboard and mouse events all the way from New Game to the receipt.
module.exports=async function(page,snap){
 await page.setViewportSize({width:1080,height:660})
 await page.addInitScript(()=>{
   // Observe the actual browser sources without substituting audio.
   window.plays=[]
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
     if(this.buffer?.duration>5)window.plays.push([this.buffer.duration,this.loop,args[1]||0])
     return start.apply(this,args)
   }
   if(location.hash)return
   window.framesQ=[]
   window.requestAnimationFrame=fn=>window.framesQ.push(fn)
   window.advance=(n)=>{while(n-->0){window.testTime=(window.testTime||performance.now())+60;window.framesQ.splice(0).forEach(f=>f(testTime))}}
 })
 await page.goto(pathToFileURL(path.resolve('Play.html')).href)
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>!document.getElementById('hud').hidden,null,{polling:100})
 const advance=n=>page.evaluate(n=>advance(n),n)
 const hold=async (code,n)=>{await page.keyboard.down(code);await advance(n);await page.keyboard.up(code)}
 const report=async()=>console.log('Live HUD:',await page.evaluate(()=>['task','marker','interact'].map(id=>document.getElementById(id).innerText)))
 await advance(2)
 await page.keyboard.down('Shift')
 await hold('w',17)
 await page.mouse.down({button:'right'});await advance(7);await report()
 await hold('Space',13)
 await page.mouse.up({button:'right'})
 await advance(13);await report()
 await hold('s',21);await hold('a',6);await report()
 await page.keyboard.up('Shift')
 await page.keyboard.press('e')
 await page.waitForTimeout(300)
 console.log('Getaway receipt:',await page.locator('#sheet').innerText())
 assert.match(await page.locator('#sheet').innerText(),/PAID IN FULL/i)
 await snap('result')
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>!document.getElementById('hud').hidden,null,{polling:100})
 await advance(2)
 await page.keyboard.press('p')
 for(let i=0;i<3;i++)await page.keyboard.press('ArrowDown')
 await page.keyboard.press('Enter')
 console.log('Updated renderer:',await page.locator('#sheet .choice.selected').innerText())
 await page.keyboard.press('ArrowDown')
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>!document.getElementById('hud').hidden,null,{polling:100})
 await advance(2)
 await page.keyboard.press('h')
 await advance(1)
 await snap('scene')
 await page.keyboard.press('t')
 await advance(4)
 const subtitle=await page.locator('#earlLine').innerText()
 assert(subtitle.includes('papercuts')&&subtitle.includes('CROTCH'),'Keyboard taunt missing')
 await page.keyboard.down('Shift');await hold('w',29);await page.keyboard.up('Shift')
 await advance(3)
 const plays=await page.evaluate(()=>window.plays)
 console.log('Mission audio',JSON.stringify(plays))
 assert.equal(plays.filter(([length,loop])=>length>48&&length<50&&loop).length,1,'Expected one looping bay radio')
 assert(plays.some(([length,loop])=>length>22&&length<23&&!loop),'Crotch did not speak')
 assert(plays.some(([length,loop])=>length>36&&length<37&&!loop),'No recorded dialogue started in Play.html')
}
