// Eight-seat fixed-limit Hold'em. Each seat starts a hand with enough
// play chips to cover every capped bet, so there are no side pots.
export const seats=['Silver','Polo','The Suit','AOC','Goatee','Big Slick','Havana','Crotchcrickets']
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
const next=i=>(i+1)%seats.length
function pay(h,i,count){
 const p=h.players[i]
 if(count<0||count>p.stack)throw Error('Invalid chip transfer')
 p.stack-=count;p.committed+=count;h.pot+=count
}
export function deal(last=null,random=Math.random){
 const deck=Array.from({length:52},(_,i)=>i)
 for(let i=51;i>0;i--){
   const j=Math.floor(random()*(i+1))
   ;[deck[i],deck[j]]=[deck[j],deck[i]]
 }
 const players=seats.map((name,i)=>{
   let stack=last?.players[i].stack??100
   if(stack<36)stack+=100
   return {name,stack,cards:[deck.pop(),deck.pop()],committed:0,folded:false,action:''}
 })
 const dealer=last?next(last.dealer):hero-3
 const small=next(dealer),big=next(small)
 const h={number:(last?.number||0)+1,players,deck,dealer,pot:0,street:0,board:[],turn:next(big),pending:new Set(players.map((_,i)=>i)),price:2,unit:2,done:false,winners:[]}
 pay(h,small,1);pay(h,big,2)
 players[small].action='Small blind';players[big].action='Big blind'
 return h
}
export function options(h){
 const due=h.price-h.players[h.turn].committed
 return {due,raise:h.price<3*h.unit?due+h.unit:0}
}
function settle(h,live){
 if(live.length===1){
   h.winners=live
   h.reason='Everyone else folded'
 }else{
   let best=-1
   for(const i of live){
     const p=h.players[i]
     p.hand=evaluate([...h.board,...p.cards])
     if(p.hand.score>best){best=p.hand.score;h.winners=[i];h.reason=p.hand.name}
     else if(p.hand.score===best)h.winners.push(i)
   }
 }
 // In a split, odd chips start at the first winner left of the dealer.
 const order=i=>(i+seats.length-next(h.dealer))%seats.length
 h.winners.sort((a,b)=>order(a)-order(b))
 const n=h.winners.length
 h.winners.forEach((i,j)=>h.players[i].stack+=Math.floor(h.pot/n)+Number(j<h.pot%n))
 h.done=true;h.turn=-1
}
export function act(h,move){
 if(h.done||!['fold','call','raise'].includes(move))return false
 const i=h.turn,p=h.players[i],{due,raise}=options(h)
 if(move==='raise'&&!raise)return false
 if(move==='fold'){p.folded=true;p.action='Fold'}
 else{
   const cost=move==='raise'?raise:due
   pay(h,i,cost)
   p.action=move==='raise'?(h.price?'Raise':'Bet'):cost?'Call':'Check'
   p.action+=cost?' '+cost:''
 }
 const live=h.players.map((_,i)=>i).filter(i=>!h.players[i].folded)
 if(move==='raise'){
   h.pending=new Set(live)
   h.price=p.committed
 }
 h.pending.delete(i)
 if(live.length===1||(!h.pending.size&&h.street===3))settle(h,live)
 else if(!h.pending.size){
   h.street++;h.unit=h.street>=2?4:2
   h.price=0;h.turn=h.dealer;h.pending=new Set(live)
   h.deck.pop()
   for(let i=0;i<(h.street===1?3:1);i++)h.board.push(h.deck.pop())
   for(const q of h.players){q.committed=0;if(!q.folded)q.action=''}
 }
 if(!h.done)do{h.turn=next(h.turn)}while(!h.pending.has(h.turn))
 return true
}
// Guests see only their two cards and the shared board. A different bluff
// frequency and tolerance for a raise give each seat a distinct tempo.
export function decide(h,random=Math.random){
 const i=h.turn,p=h.players[i],{due,raise}=options(h)
 const [a,b]=p.cards.map(v=>v%13+2).sort(cmp)
 const suited=suit(p.cards[0])===suit(p.cards[1])
 const type=evaluate([...p.cards,...h.board])?.type
 const bold=[.07,.12,.04,.11,.14,.16,.22][i]
 const strength=h.street===0?(a+b)/36+(a===b?.4:suited?.12:0):Math.min(.96,.09+a*.013+type*.227)
 const pressure=due/h.unit
 if(raise&&random()<bold*.5+Math.max(0,strength-.48)*.8)return 'raise'
 if(!due)return 'call'
 const odds=Math.min(.17,h.pot/160)
 return random()<strength+odds+bold+.05-.17*(pressure-1)?'call':'fold'
}
