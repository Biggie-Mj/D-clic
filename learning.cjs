// Inputs are already shuffled for tie breaking. Only reviews that are due
// outrank fresh cards. A narrow filter can force reuse, never a duplicate ID.
function draw(cards,{marks={},recent=[],now=Date.now(),size=10,plan=false,maxNew=Infinity,ordered=false}={}){
 const modes=new Map(),previous=new Set(recent),seen=new Set(),formats=new Map(),groups=new Map(),result=[]
 const pool=[]
 for(const card of cards){
  const m=marks[card.id],date=Date.parse(m?.fs?.due)
  if(plan&&m&&!(date<=now))continue
  const days=Math.floor((now-date)/86400000)
  const rank=!plan?0:!m?0:10+Math.min(days,30)*3+(!m.ok?2:m.doubt?1:0)
  pool.push({card,rank,fresh:!m,format:card.direction||card.type,kind:card.contentType||card.tags[0],group:card.groupIds[0],key:card.family||card.conceptId||card.id,repeat:previous.has(card.id)})
 }
 while(pool.length&&result.length<size){
  let best=-Infinity,index=-1
  for(let i=0;i<pool.length;i++){
   const x=pool[i]
   if(plan&&x.fresh&&maxNew<=0)continue
   const score=10000*x.rank-(ordered?0:
      2000*x.repeat+3500*seen.has(x.key)+Math.min(450,(modes.get(x.format)||0)*35)+500*(!result.length&&recent[0]===x.card.id)
      +Math.min(200,(formats.get(x.kind)||0)*8)+Math.min(150,(groups.get(x.group)||0)*5)
      +4*(x.kind===result.at(-1)?.kind)+3*(x.group===result.at(-1)?.group))
   if(score>best){best=score;index=i}
  }
  if(index<0)break
  const x=pool.splice(index,1)[0]
  if(x.fresh)maxNew--
  seen.add(x.key)
  for(const [map,k] of [[formats,x.kind],[groups,x.group],[modes,x.format]])map.set(k,(map.get(k)||0)+1)
  result.push(x)
 }
 return result.map(x=>x.card)
}

// One recovery per card per period. Immediate retries do not prove retention.
function insights(log,from=0){
 const pending=new Map(),recovered=new Set(),solid=new Set(),confusions=new Map(),sessions=new Map()
 let delayed=0,sure=0
 for(const v of log){
  const inPeriod=v.t>=from
  if(inPeriod){
   let s=sessions.get(v.sid)
   if(!s){s={t:v.t,mode:v.mode,n:0,ok:0,doubts:0,errors:new Set()};sessions.set(v.sid,s)}
   s.n++;s.ok+=Number(!!v.ok);s.doubts+=Number(!!v.doubt)
   if(!v.ok||v.doubt)s.errors.add(v.card)
   if(!v.ok&&v.type==='single'&&v.sel?.length===1){
    const key=JSON.stringify([v.card,v.rev,v.sel[0]])
    confusions.set(key,(confusions.get(key)||0)+1)
   }
  }
  if(v.mode!=='plan')continue
  const key=JSON.stringify([v.card,v.rev])
  if(inPeriod&&v.prior&&v.t-v.prior>=86400000){delayed++;if(v.ok&&!v.doubt)sure++}
  if(!v.ok||v.doubt)pending.set(key,v.t)
  else if(pending.has(key)&&v.t-pending.get(key)>=86400000){
   pending.delete(key);if(inPeriod)recovered.add(v.card)
  }
  if(inPeriod&&v.consolidated)solid.add(v.card)
 }
 return {delayed,sure,recovered,solid,sessions:[...sessions.values()].reverse(),
  confusions:[...confusions].filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]).map(([k,n])=>[...JSON.parse(k),n])}
}
module.exports={draw,insights}
