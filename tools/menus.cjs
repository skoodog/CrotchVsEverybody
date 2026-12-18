const path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
module.exports=async function menus(page){
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(path.resolve('Play.html')).href)
 await page.evaluate(()=>localStorage.setItem('cc-render','Performance'))
 const pick=name=>page.getByRole('button',{name,exact:true}).click({timeout:35000})
 const until=sel=>page.waitForSelector(sel,{timeout:30000})
 for(const muted of ['true','false']){
   await page.locator('#volume').click()
   assert.equal(await page.getAttribute('#volume','aria-pressed'),muted)
 }
 for(const state of [true,false]){
   await page.locator('#fullscreen').click()
   await page.waitForFunction(on=>Boolean(document.fullscreenElement)===on,state,{timeout:4000})
 }
 console.log('Mute, restore sound, enter and exit fullscreen passed')
 await pick('Controls');await pick('Animation preview');await until('#reel:not([hidden])')
 await page.keyboard.press('Escape');await until('#home')
 await pick('Start game');await until('#hud')
 await page.keyboard.press('Tab');await until('#hud.savvy')
 await page.keyboard.press('p');await pick('Mission brief')
 await pick('Back');await pick('Controls');await pick('Back');await pick('Resume')
 await until('#hud.savvy')
 await page.keyboard.press('p');await pick('Restart mission')
 await until('#hud:not(.savvy)')
 await page.keyboard.press('p');await pick('Main menu')
 await until('#home')
 await pick('Nightmare mode');await until('#hud.night')
 await page.keyboard.press('p');await pick('Controls')
 assert((await page.locator('#sheet').innerText()).includes('Sidestep'))
 await pick('Back');await pick('Main menu');await until('#home')
 assert.deepEqual(errors,[])
 console.log('Preview, pause sheets, resume, restart, scan reset and Nightmare menu passed')
}
