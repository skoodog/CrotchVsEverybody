// Build a self-contained file that can run from file:// or an ordinary web server.
const fs = require('node:fs'), path = require('node:path')
const packMesh=require('./pack-mesh.cjs')
const root=path.resolve(__dirname,'..')
const base=process.env.GAME_TOOLS||root
const dep=path.resolve(base,'node_modules')
const sharp=require(path.join(dep,'sharp')), esbuild=require(path.join(dep,'esbuild'))
const read=p=>fs.readFileSync(path.resolve(root,p),'utf8')
const uri=(type,data)=>'data:'+type+';base64,'+data.toString('base64')
const locate=name=>[root,base].map(p=>path.join(p,'assets',name+'.png')).find(f=>fs.existsSync(f))
;(async()=>{
 const assets={tape:uri('video/mp4',fs.readFileSync(path.join(root,'src/bay-tape.mp4'))),radio:uri('audio/mp4',fs.readFileSync(path.join(root,'src/radio.m4a')))}
 for(const key of ['earl','smash','crotch','sob','gloat','moan','pant','shriek']){
   const src=path.join(root,'src',key+'.mp3')
   assets[key]=uri('audio/mpeg',fs.readFileSync(src))
 }
 for(const id of ['logo','cover','jacket','mechanic','undead','boarding','table','eyes','town','pawn','sky','materials','shop','sedan','truck','details','bay','roadside','props']){
   const source=sharp(locate(id))
   if(id==='town'){
     for(const [i,k] of ['honky','loading','cinema','tower'].entries()){
       assets[k]=uri('image/webp',await source.clone().extract({left:6+768*(i%2),top:7+512*Math.floor(i/2),width:756,height:498}).webp({quality:92}).toBuffer())
     }
   }else if(id==='pawn'){
     for(const [i,k] of ['guitars','stereo','jewels','peg'].entries()){
       assets[k]=uri('image/webp',await source.clone().extract({left:7+768*(i%2),top:i<2?6:520,width:754,height:490}).webp({quality:92}).toBuffer())
     }
   }else if(id==='props'){
     const cells={drum:[2,2,620,620],ochre:[630,2,298,620],blue:[955,2,298,620],tread:[3,629,620,622],switchplate:[630,629,621,622]}
     for(const [k,[left,top,width,height]] of Object.entries(cells)){
       assets[k]=uri('image/webp',await source.clone().extract({left,top,width,height}).webp({quality:89}).toBuffer())
     }
   }else if(id==='shop'){
     for(const [i,k] of ['bench','shelf','drawers','poster'].entries()){
       assets[k]=uri('image/webp',await source.clone().extract({left:5+768*(i%2),top:5+512*Math.floor(i/2),width:758,height:502}).webp({quality:89}).toBuffer())
     }
   }else if(id==='materials'||id==='details'){
     for(const [i,k] of (id==='materials'?['road','brick','stone','iron']:['bulletin','cabinets','stained','desk']).entries()){
       assets[k]=uri('image/webp',await source.clone().extract({left:3+627*(i%2),top:i>1?631:3,width:619,height:619}).webp({quality:92}).toBuffer())
     }
   }else assets[id]=uri('image/webp',await source.webp({quality:['mechanic','undead'].includes(id)?98:id==='logo'?92:90}).toBuffer())
 }
 assets.lightModel=packMesh(fs.readFileSync(path.join(root,'src','hero-light.bin')))
 assets.model=packMesh(fs.readFileSync(path.join(root,'src','hero.bin')))
 for(const key of ['hero','hero-material'])assets[key]=uri('image/webp',fs.readFileSync(path.join(root,'src',key+'.webp')))
 let css=read('src/style.css')
 const licenses=[]
 for(const [name,font,w] of [['Display','anton',400],['Body','barlow-condensed',600],['Strong','barlow-condensed',800],['Mono','ibm-plex-mono',500]]){
    const dir=path.join(dep,'@fontsource',font)
    const data=fs.readFileSync(path.join(dir,'files',font+'-latin-'+w+'-normal.woff2'))
    css='@font-face{font-family:'+name+';src:url('+uri('font/woff2',data)+') format("woff2");font-display:swap}'+css
    if(w!==800) licenses.push(font+'\n'+fs.readFileSync(path.join(dir,'LICENSE'),'utf8'))
 }
 licenses.push(fs.readFileSync(path.join(dep,'three','LICENSE'),'utf8'))
 const output=esbuild.buildSync({entryPoints:[path.join(root,'src/main.js')],nodePaths:[dep],bundle:true,write:false,minify:true,legalComments:'inline',target:'es2020'}).outputFiles[0].text
 assets.mechanicRig=packMesh(fs.readFileSync(path.join(root,'assets','earl.glb')))
 assets.seven=packMesh(fs.readFileSync(path.join(root,'assets','seven.glb')))
 for(const id of ['pokerA','pokerB','sugarbear'])assets[id]=uri('image/webp',await sharp(locate(id)).webp({quality:88}).toBuffer())
 assets.crowd={}
 for(const filename of fs.readdirSync(path.join(root,'assets','poker')).filter(k=>k.endsWith('.mp3'))){
   assets.crowd[filename.slice(0,-4)]=uri('audio/mpeg',fs.readFileSync(path.join(root,'assets','poker',filename)))
 }
 const html=read('src/index.html').replace('/*styles*/',()=>css).replace('/*assets*/',()=>JSON.stringify(assets)).replace('/*game*/',()=>output.replace(/<\/script/ig,'<\\/script')).replace('<!--credits-->',()=>'<!--\n'+licenses.join('\n')+'\n-->')
 fs.writeFileSync(path.join(root,'Play.html'),html.replace('</body>',()=>'<!--\n'+read('assets/poker/CREDITS.md').trimEnd()+'\n-->\n</body>'))
 // Split the chapters so the plaza never downloads the bar's model or voice library.
 const bar={bar:true,crowd:{}}
 for(const id of ['hero','hero-material','model','lightModel','smash','logo','jacket','iron','brick','stone','road'])bar[id]=assets[id]
 for(const id of ['iowa','rivals','hosts','patrol','band','commercial','kickoff'])bar[id==='kickoff'?'cover':id]=uri('image/webp',await sharp(locate(id)).webp({quality:96}).toBuffer())
 for(const [i,k] of ['bottles','history','range','brickyard'].entries()){
   bar[k]=uri('image/webp',await sharp(locate('taproom')).extract({left:768*(i%2)+4,top:i<2?4:516,width:760,height:504}).webp({quality:93}).toBuffer())
 }
 bar.party=packMesh(fs.readFileSync(path.join(root,'assets','party.glb')))
 for(const filename of fs.readdirSync(path.join(root,'assets','bar')).filter(k=>k.endsWith('.mp3'))){
   bar.crowd[filename.slice(0,-4)]=uri('audio/mpeg',fs.readFileSync(path.join(root,'assets','bar',filename)))
 }
 bar.replays=[0,1,2].map(i=>uri('video/mp4',fs.readFileSync(path.join(root,'assets','replay'+i+'.mp4'))))
 const chapter=html.replace(JSON.stringify(assets),()=>JSON.stringify(bar))
 if(chapter===html)throw Error('Missing chapter data')
 fs.writeFileSync(path.join(root,'Kickoff.html'),chapter)
 console.log('Built Kickoff.html',Math.round(chapter.length/1024)+' KiB')
 const gallery={}
 for(const key of ['run','orbit','truck','office','lift','drum','low','stumble']){
   const filename=[path.join(root,'assets','screens',key+'.jpg'),path.join(base,'temp',key+'-photo.jpg')].find(p=>fs.existsSync(p))
   if(filename)gallery[key]=uri('image/jpeg',fs.readFileSync(filename))
 }
 for(const key of ['run','orbit','low','lift']){
   const file=path.join(root,'src','before-'+key+'.jpg')
   if(fs.existsSync(file))gallery['old-'+key]=uri('image/jpeg',fs.readFileSync(file))
 }
 for(const key of ['portrait','ready','running-side','aim','shatter','entry','neon','reload','swing','shotgun','pistol','blast','pump','impact','grip','model','model-back','service','brace','lean','pier','corner','crouched','cover-fire','dial','taunt','savvy','tears','last-laugh','nm-face','nm-jump','nm-over','nm-choose','pawn-door','pawn-scan','sneak-beating','sneak-cue','claim-ticket','bag-slow','bag','wrench-bill','vhs','snow','tape-game','tracking']){
   for(const [base,tag] of [['live-',''],['prior-','old-']]){
     const file=path.join(root,'src',base+key+'.jpg')
     if(fs.existsSync(file))gallery[tag+key]=uri('image/jpeg',fs.readFileSync(file))
   }
 }
 for(const key of ['entry','stumble','portrait','aim','ready','reload','swing','shotgun','pistol']){
   const filename=key==='stumble'?'stumble-photo':key
   gallery['old-'+key]=uri('image/jpeg',fs.readFileSync(path.join(root,'src','last-'+filename+'.jpg')))
 }
 gallery['old-vhs']=gallery.snow
 gallery['old-lean']=gallery.brace
 gallery['old-corner']=gallery.pier
 gallery['old-cover-fire']=gallery.crouched
 gallery.approach=gallery.run
 gallery['old-approach']=uri('image/jpeg',fs.readFileSync(path.join(root,'src','plaza-before.jpg')))
 gallery.change=gallery.neon
 gallery['old-change']=uri('image/jpeg',fs.readFileSync(path.join(root,'src','last-neon.jpg')))
 gallery['old-neon']=assets.cover
 // Several comparisons share a frame. Embed each screenshot once, keeping the
 // original pixel dimensions and the source JPEGs for the development archive.
 const images=[],index={},frames=new Map()
 for(const [key,src] of Object.entries(gallery)){
   if(!frames.has(src)){
     frames.set(src,images.length)
     const photo=src.startsWith('data:image/jpeg;')
     images.push(photo?uri('image/webp',await sharp(Buffer.from(src.split(',')[1],'base64')).webp({quality:86}).toBuffer()):src)
   }
   index[key]=frames.get(src)
 }
 const photos='((images,index)=>Object.fromEntries(Object.entries(index).map(([key,n])=>[key,images[n]])))('+JSON.stringify(images)+','+JSON.stringify(index)+')'
 const listen=esbuild.buildSync({entryPoints:[path.join(root,'src/listen.js')],bundle:true,write:false,minify:true}).outputFiles[0].text
 const plan=read('src/design.html').replace('__SOUND__',()=>JSON.stringify({earl:assets.earl,smash:assets.smash,crotch:assets.crotch,sob:assets.sob,gloat:assets.gloat,pant:assets.pant,moan:assets.moan,shriek:assets.shriek})).replace('/*audition*/',()=>listen).replace('__GALLERY__',()=>photos).replace('/*fonts*/',()=>css.slice(0,css.indexOf('*{box-sizing'))).replace('__COVER__',()=>assets.cover).replace('__LOGO__',()=>assets.logo).replace('<!--credits-->',()=>'<!--\n'+licenses.join('\n')+'\n-->')
 fs.writeFileSync(path.join(root,'Design.html'),plan)
 console.log('Built Play.html',Math.round(html.length/1024)+' KiB')
})().catch(err=>{console.error(err);process.exitCode=1})
