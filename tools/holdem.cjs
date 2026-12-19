const assert=require('node:assert/strict')
module.exports=async function verify(){
 const {seats,hero,deal,autoPlay,evaluate,act,options}=await import('../src/holdem.mjs')
 assert.equal(seats.length,8);assert.equal(hero,7)
 const read=str=>str.split(' ').map(card=>'cdhs'.indexOf(card[1])*13+'23456789TJQKA'.indexOf(card[0]))
 const score=s=>evaluate(read(s))
 const cases=['2s 3d 4c 5s 7d 8h Tc','2d 2s 3d 4h 7c 8d Qs','2s 2d 3s 3d 7c 8d Qs',
 '2s 2d 2h 5d 7c 8d Qs','Ac 2s 3d 4h 5h 8d Qs','2d 3d 5d 8d Qd 7c As',
 '2s 2d 2h 5d 5c 5h Qs','2s 2c 2d 2h 7c 8d Qs','Ts Js Qs Ks As 8d 7h']
 assert.deepEqual(cases.map(s=>score(s).type),[0,1,2,3,4,5,6,7,8])
 assert(score('2d 3c 4c 5s 6d 8d Qs').score>score(cases[4]).score)
 assert(score('Qh Qs Kd Ad 8d 6h 3s').score>score('Qc Qd Kd Jd 8d 6h 3s').score)
 assert.equal(score(cases.at(-1)).name,'Royal flush')
 const split=deal()
 for(const p of split.players){p.stack=9999;p.total=1}
 split.pot=8
 split.board=read('9c Tc Jc Qc Kc');split.street=3;split.price=0
 for(const p of split.players){p.committed=0;p.cards=read('2s 3d')}
 act(split,'fold')
 while(!split.done)act(split,'call')
 assert.equal(split.winners.length,7);assert.equal(split.winners[0],5)
 assert.equal(split.players.reduce((a,p)=>a+p.stack,0),80000)
 assert.equal(split.players[5].stack,10001)
 const stacks=(...amounts)=>deal({done:true,number:1,dealer:5,players:[...Array(8-amounts.length).fill(0),...amounts].map(stack=>({stack}))})
 const heads=stacks(12000,68000)
 assert.deepEqual([heads.small,heads.big,heads.turn],[6,7,6])
 assert.equal(heads.players.filter(p=>p.out&&!p.cards.length).length,6)
 assert(!act(heads,'raise',39))
 assert(act(heads,'call'));assert(act(heads,'call'))
 assert.equal(heads.turn,7)
 // Unequal all-ins, a main pot for seat 5, side pot for 6, unmatched chips back to 7.
 const side=stacks(100,300,600)
 side.players[5].cards=read('Ac Ad');side.players[6].cards=read('Ks Kd');side.players[7].cards=read('Qs Qh')
 side.deck=read('2s 3s 4h 6d 8c Tc 9s 5h').reverse()
 assert.equal(side.turn,6)
 assert(act(side,'raise',300));assert(act(side,'call'));assert(act(side,'call'))
 assert(side.done)
 assert.deepEqual(side.pots,[{amount:300,winners:[5]},{amount:400,winners:[6]}])
 assert.deepEqual(side.players.slice(5).map(p=>p.stack),[300,400,300])
 const short=stacks(125,600,600)
 act(short,'raise',100);act(short,'call');act(short,'raise',125)
 assert.equal(options(short).raise,0);assert.equal(options(short).due,25)
 const gone=stacks(79000,1000)
 gone.players[6].cards=read('Ac Ad');gone.players[7].cards=read('Qs Qh');gone.deck=read('2s 3s 4h 6d 8c Tc 9s 5h').reverse()
 act(gone,'raise',79000);act(gone,'call')
 assert.equal(gone.pot,2000);assert.equal(gone.players[6].stack,80000)
 assert.deepEqual(gone.eliminated,[hero]);assert.equal(deal(gone),null)
 let seed=725,h
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 for(let i=0;i<650;i++){
   h=deal(h,random)||deal(null,random)
   const total=h.players.reduce((a,p)=>a+p.stack,h.pot)
   assert.equal(total,80000)
   assert.equal(new Set([...h.deck,...h.players.flatMap(p=>p.cards)]).size,52)
   let n=0
   while(!h.done){
     assert(++n<=100)
     assert(!h.players[h.turn].folded)
     const action=h.turn===hero?(random()<.15?'fold':random()<.6&&options(h).raise?'raise':'call'):null
     if(!options(h).raise)assert(!act(h,'raise'))
     if(action)assert(act(h,action))
     else autoPlay(h,random)
     assert(h.players.every(p=>p.stack>=0))
     assert.equal(h.players.reduce((a,p)=>a+p.stack,h.done?0:h.pot),total)
   }
   assert(h.winners.length>0&&h.winners.every(i=>!h.players[i].folded))
 }
 console.log('Eight seats, all hand ranks, split pot, odd chips, blinds, heads-up, side pots, all-ins, no rebuys and 650 complete deals passed')
}
if(require.main===module)module.exports().catch(e=>{console.error(e);process.exitCode=1})
