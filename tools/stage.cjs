// Publish only the static pages. Keep the exact game build that passed QA.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..'),dir=path.join(root,'dist')
const pages=["index.html","Play.html","Design.html","Pawn.html","Nightmare.html","Defeat.html","Feeding.html","Earl.html","VHS.html","Cover.html","Character.html","Handling.html","Compare.html","Preview.html","Kickoff.html","favicon.ico"]
fs.mkdirSync(dir,{recursive:true})
for(const file of pages){
 const src=path.join(root,file),out=path.join(dir,file)
 fs.copyFileSync(src,out)
 assert(fs.readFileSync(out).equals(fs.readFileSync(src)),file)
}
assert.deepEqual(fs.readdirSync(dir).sort(),pages.slice().sort(),'Unexpected files in the publish folder')
console.log('Prepared '+pages.length+' verified static files')
