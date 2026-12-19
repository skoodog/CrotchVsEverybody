// No-limit freezeout. Chips and the dealer button persist between deals.
export const buyIn=10000,smallBlind=10,bigBlind=20
export const seats=['Jensen','Paul','Jared','AOC','Tim','Mark','Sugarbear','Crotchcrickets']
export const streets=['Pre-flop','Flop','Turn','River']
export const ranks=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush']
export const suits=['♣','♦','♥','♠']
export const face=id=>['2','3','4','5','6','7','8','9','10','J','Q','K','A'][id%13]
export const suit=id=>suits[Math.floor(id/13)]
export const hero=seats.length-1
const cmp=(a,b)=>b-a

// Score five cards by category, then lexicographic tiebreaks in base 15.
function five(hand){
 const v=hand.map(id=>id%13+2).sort(cmp)
 const flush=hand.every(id=>suit(id)===suit(hand[0]))
 const groups=[...new Set(v)].map(k=>[k,v.filter(a=>a===k).length])
 groups.sort(([a,n],[b,m])=>m-n||b-a)
 const straight=groups.length===5&&(v[0]-v[4]===4?v[0]:v[0]===14&&v[1]===5?5:0)
 const [n,m]=[groups[0][1],groups[1][1]]
 const type=straight&&flush?8:n===4?7:n===3&&m===2?6:flush?5:straight?4:n===3?3:n===2&&m===2?2:n===2?1:0
 const order=straight?[straight]:groups.map(g=>g[0])
 let score=type
 for(let i=0;i<5;i++)score=score*15+(order[i]||0)
 return {score,name:type===8&&straight===14?'Royal flush':ranks[type],type,cards:hand}
}
export function evaluate(cards){
 let best=null
 for(let i=0;i<cards.length-4;i++)
 for(let j=i+1;j<cards.length-3;j++)
 for(let k=j+1;k<cards.length-2;k++)
 for(let l=k+1;l<cards.length-1;l++)
 for(let m=l+1;m<cards.length;m++){
   const h=five([cards[i],cards[j],cards[k],cards[l],cards[m]])
   if(!best||h.score>best.score)best=h
 }
 return best
}
const clockwise=i=>(i+1)%seats.length
const indices=seats.map((_,i)=>i)
function next(i,test){
 for(let n=0;n<seats.length;n++){i=clockwise(i);if(test(i))return i}
 throw Error('No eligible seat')
}
function pay(h,i,count){
 const p=h.players[i]
 if(!Number.isInteger(count)||count<0||count>p.stack)throw Error('Invalid chip transfer')
 p.stack-=count;p.committed+=count;p.total+=count;h.pot+=count
}
export function deal(last=null,random=Math.random){
 if(last&&(!last.done||!last.players[hero].stack||last.players.filter(p=>p.stack).length<2))return null
 const deck=Array.from({length:52},(_,i)=>i)
 for(let i=51;i>0;i--){
   const j=Math.floor(random()*(i+1))
   ;[deck[i],deck[j]]=[deck[j],deck[i]]
 }
 const players=seats.map((name,i)=>{
   const stack=last?.players[i].stack??buyIn
   return {name,stack,cards:stack?[deck.pop(),deck.pop()]:[],committed:0,total:0,folded:!stack,out:!stack,actedAt:null,action:'',won:0}
 })
 const playing=i=>!players[i].out,live=indices.filter(playing)
 const dealer=last?next(last.dealer,playing):hero-3
 const small=live.length===2?dealer:next(dealer,playing),big=next(small,playing)
 const h={number:(last?.number||0)+1,players,deck,dealer,small,big,pot:0,street:0,board:[],turn:big,
   pending:new Set(live),price:bigBlind,unit:bigBlind,done:false,winners:[],pots:[],eliminated:[]}
 for(const [i,amount,label] of [[small,smallBlind,'SB'],[big,bigBlind,'BB']]){
   pay(h,i,Math.min(amount,players[i].stack));players[i].action=label+' $'+players[i].committed
 }
 advance(h)
 return h
}
// Raises are specified as the total street wager, including prior payments.
// A short all-in doesn't reopen betting until cumulative raises are full.
export function options(h){
 const p=h.players[h.turn],max=p.committed+p.stack
 const due=Math.min(p.stack,Math.max(0,h.price-p.committed))
 const open=p.actedAt===null||h.price-p.actedAt>=h.unit
 const others=h.players.some(q=>q!==p&&!q.folded&&q.stack)
 const min=Math.min(max,h.price+h.unit)
 return {due,min,max,raise:open&&others&&max>h.price?min:0}
}
function settle(h,live){
 if(live.length>1)for(const i of live){
   const p=h.players[i]
   p.hand=evaluate([...h.board,...p.cards])
 }
 const order=i=>(i+seats.length-clockwise(h.dealer))%seats.length
 let prev=0
 for(const level of [...new Set(h.players.map(p=>p.total))].filter(Boolean).sort((a,b)=>a-b)){
   const contributors=indices.filter(i=>h.players[i].total>=level)
   const amount=(level-prev)*contributors.length
   prev=level
   const eligible=contributors.filter(i=>!h.players[i].folded)
   // An unmatched overbet belongs to its owner, never to a side pot.
   if(contributors.length===1||!eligible.length){
     for(const i of contributors)h.players[i].stack+=amount/contributors.length
     h.pot-=amount;continue
   }
   const score=i=>h.players[i].hand?.score??0
   const best=Math.max(...eligible.map(score))
   const winners=eligible.filter(i=>score(i)===best).sort((a,b)=>order(a)-order(b))
   const n=winners.length
   winners.forEach((i,j)=>{
     const share=Math.floor(amount/n)+Number(j<amount%n)
     h.players[i].stack+=share;h.players[i].won+=share
     if(!h.winners.includes(i))h.winners.push(i)
   })
   const prior=h.pots.at(-1)
   if(prior&&prior.winners.join()===winners.join())prior.amount+=amount
   else h.pots.push({amount,winners})
 }
 if(!h.winners.length)h.winners=live
 h.reason=live.length===1?'Everyone else folded':h.players[h.winners[0]].hand.name
 h.eliminated=indices.filter(i=>!h.players[i].out&&!h.players[i].stack)
 h.done=true;h.turn=-1
}
function advance(h){
 const live=indices.filter(i=>!h.players[i].folded)
 const active=live.filter(i=>h.players[i].stack)
 while(true){
   const pending=active.filter(i=>h.pending.has(i)&&(active.length>1||h.players[i].committed<h.price))
   if(live.length>1&&pending.length){
     h.turn=next(h.turn,i=>pending.includes(i));return
   }
   if(live.length===1||h.street===3){settle(h,live);return}
   h.street++;h.unit=bigBlind;h.price=0;h.turn=h.dealer;h.pending=new Set(active)
   h.deck.pop()
   for(let i=0;i<(h.street===1?3:1);i++)h.board.push(h.deck.pop())
   for(const q of h.players){
     q.committed=0;q.actedAt=null
     if(!q.folded)q.action=q.stack?'':'All in'
   }
 }
}
export function act(h,move,to){
 if(!h||h.done||!['fold','call','raise'].includes(move))return false
 const i=h.turn,p=h.players[i],{due,raise,max}=options(h)
 if(move==='fold'){p.folded=true;p.action='Fold'}
 else{
   if(move==='raise'){
     to??=raise
     if(!raise||!Number.isInteger(to)||to<raise||to>max)return false
     pay(h,i,to-p.committed)
     p.action=(h.price?'Raise':'Bet')+' $'+to
     h.unit=Math.max(h.unit,to-h.price);h.price=to
     h.pending=new Set(indices)
   }else{
     pay(h,i,due);p.action=due?'Call $'+due:'Check'
   }
   if(!p.stack)p.action='All in'
   p.actedAt=h.price
 }
 h.pending.delete(i);advance(h)
 return true
}
// Decisions use only the guest's own cards, common board and betting state.
export function decide(h,random=Math.random){
 const i=h.turn,p=h.players[i],{due,raise}=options(h)
 const [a,b]=p.cards.map(v=>v%13+2).sort(cmp)
 const suited=suit(p.cards[0])===suit(p.cards[1])
 const type=evaluate([...p.cards,...h.board])?.type
 const bold=[.07,.12,.04,.11,.14,.16,.22,.1][i]
 const strength=!h.street?(a+b)/36+(a===b?.39:suited?.11:0):Math.min(.99,.06+a*.014+type*.21)
 const risk=due/Math.max(60,h.pot)+due/(p.stack+due)*.66
 if(raise&&random()<Math.max(.01,bold*.53+(strength-.55)*.65-risk*.44))return 'raise'
 if(!due)return 'call'
 return random()<Math.max(.035,strength+bold+.12-risk*.73)?'call':'fold'
}
export function autoPlay(h,random=Math.random){
 const move=decide(h,random)
 const {due,min,max}=options(h)
 const to=Math.max(min,Math.min(max,h.price+Math.round((h.pot+due)*(.32+.51*random())/10)*10))
 act(h,move,to)
 return move
}
