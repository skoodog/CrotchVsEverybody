// 100 points on a garage tachometer, divided into five twenty-point bands.
// Live pressure comes from confirmed hits. The finish can only increase it.
export function addPressure(s,weapon,zone){
 const heavy=weapon===1
 s.pressure=Math.min(94,s.pressure+[8,21,15][weapon]+(zone==='groin'?6:zone==='leg'||zone==='arm'?3:0))
 if(heavy)s.blows++
}
export function closeBill(s,method,fin){
 const extra=(s.impact?.zone==='head'?5:0)+Math.max(0,s.blows-1)*5
 const level=[31,71,51,100,100,100][method]
 s.pressure=Math.min(100,Math.max(s.pressure,level+Math.round(s.pressure*.32)+extra))
 s.verdict={...fin,rating:Math.ceil(s.pressure/20),pressure:s.pressure}
}
export function instrument(node){
 const pt=(angle,r)=>[123+r*Math.sin(angle),115-r*Math.cos(angle)]
 let ticks=''
 for(let i=0;i<=50;i++){
   const a=(i/50-.5)*2.58
   const [x,y]=pt(a,105),[x1,y1]=pt(a,i%5?99:92)
   ticks+='<path stroke="'+(i>=40?'#ff4725':'#fff0d4')+'" stroke-width="'+(i%5?1:2.5)+'" d="M'+x+' '+y+'L'+x1+' '+y1+'"/>'
   if(i%10===0){
     const [a1,b]=pt(a,81)
     ticks+='<text x="'+a1+'" y="'+(b+4)+'">'+i/10+'</text>'
   }
 }
 node.innerHTML='<svg viewBox="0 0 246 145" aria-hidden="true"><defs><linearGradient id="redline"><stop stop-color="#fae1a8"/><stop offset=".5" stop-color="#ff8c33"/><stop offset="1" stop-color="#f52f17"/></linearGradient></defs><path fill="#080e11bf" d="M12 92A114 114 0 0 1 234 92L205 116H41Z"/><g text-anchor="middle" fill="#fff4d9" font-size="13" font-family="Strong">'+ticks+'</g><path stroke="#776c5a" opacity=".43" d="M15 84A112.2 112.2 0 0 1 231 84" fill="none" stroke-width="5"/><path id="burn" pathLength="100" stroke="url(#redline)" d="M15 84A112.2 112.2 0 0 1 231 84" fill="none" stroke-width="5"/><path id="needle" fill="#ff532a" d="M119 112L123 24 127 112Z"/><text x="123" y="89" text-anchor="middle" font-family="Display" font-size="32" stroke="#080809" stroke-width="4" paint-order="stroke" fill="#fff1da" id="pointsValue">0</text><path fill="#161413" d="M25 96H227L217 120H15Z"/><text x="123" y="114" text-anchor="middle" font-family="Display" font-size="17" letter-spacing="1" fill="#ffd5ae">REVENGE-O-METER</text><text x="123" y="139" id="grade" font-family="Strong" text-anchor="middle" font-size="14" fill="#ffddbe" letter-spacing="2"></text></svg>'
 const needle=node.querySelector('#needle'),burn=node.querySelector('#burn'),points=node.querySelector('#pointsValue'),grade=node.querySelector('#grade')
 let angle=0,velocity=0
 return (s,dt)=>{
   if(!dt){angle=s.pressure;velocity=0}
   for(let t=0;t<dt;t+=.01){
     const h=Math.min(.01,dt-t)
     velocity+=((s.pressure-angle)*330-25*velocity)*h
     angle+=velocity*h
   }
   const n=Math.min(100,Math.max(0,angle))
   needle.setAttribute('transform','rotate('+((n-50)*1.478)+' 123 115)')
   burn.setAttribute('stroke-dasharray',n+' 100')
   points.textContent=s.pressure
   grade.textContent=s.verdict?'BRUTALITY   '+s.verdict.rating+' / 5':''
   node.dataset.hot=s.pressure>80?'yes':'no'
   node.setAttribute('aria-valuenow',s.pressure)
 }
}
