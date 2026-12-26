// One calendar per family and direction, one reference per policy.
function withRecall(book,guide,families){
 const rows=new Map(guide.entries.map(x=>[x.id,x]))
 const sources=new Map(book.sources.map(s=>[s.url,s.id]))
 const categories=['Lois et repères','Acteurs','Structures et dispositifs','Structures et dispositifs','Notions','Textes transversaux']
 const familyById=new Map()
 for(const [family,f] of Object.entries(families)){
  const notices=f.rows.map(id=>rows.get(id)),first=notices[0]
  const urls=new Set()
  for(const x of notices){
   familyById.set(x.id,family)
   for(const u of [].concat(f.links[x.id]||[],x.extra,x.urls))urls.add(u)
  }
  const sourceIds=[...urls].map(url=>{
   if(!sources.has(url)){
    const id='recall.src.'+sources.size
    sources.set(url,id)
    book.sources.push({id,url,title:new URL(url).hostname.replace(/^www\./,'')})
   }
   return sources.get(url)
  })
  const title=[first.date,first.title].filter(Boolean).join(' · ')
  for(const [direction,[question,key]] of Object.entries(f.questions)){
   const inverse=direction==='identify'
   const tags=[categories[first.type],guide.types[first.type],inverse?'Identifier':'Expliquer']
   if(first.expanded)tags.push('Sigles')
   book.cards.push({
    id:'recall.'+family+'.'+direction,revision:1,type:'recall',direction,
    noticeIds:f.rows,conceptId:first.id,family,groupIds:notices.map(x=>x.theme),tags,sourceIds,
    prompt:question+(inverse?'\n\n'+first.text:''),answer:inverse?title:first.text,
    explanation:[inverse?'':title,first.expanded].filter(Boolean).join(' · '),
    reference:'Recueil DEES · '+(first.scope==='page'?'Bibliographie de page':'Rubrique')+' · p. '+notices.map(x=>x.page).join(', '),
    tip:inverse?'À retrouver · '+key:key
   })
  }
 }
 for(const c of book.cards)if(c.type==='single')c.family=familyById.get(c.conceptId)
 book.revision=4
 return book
}
function formatMatches(c,kind,exam){
 if(exam)return c.type!=='recall'
 if(kind==='any')return true
 if(kind==='quiz')return c.type!=='recall'
 if(kind==='recall')return c.type==='recall'
 return c.type==='recall'&&c.direction===kind
}
function recallSummary(events){
 const result={explain:[0,0,0],identify:[0,0,0]}
 for(const ev of events)if(ev.type==='recall'&&Object.hasOwn(result,ev.direction))
  result[ev.direction][!ev.ok?0:ev.doubt?1:2]++
 return result
}
module.exports={withRecall,formatMatches,recallSummary}
