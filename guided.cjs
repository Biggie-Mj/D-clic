// The same projection runs in the browser and in the content tests.
function makeBook(data) {
  const entries = new Map(data.entries.map(row => [row.id, row]))
  const sources = new Map()
  const labels = {Date:'Dates', Situation:'Mise en situation', Mission:'Acteurs', Sigle:'Sigles'}
  const prompts = {
    Mission:'Quel acteur ou dispositif correspond à cette description ?',
    Date:'Quel repère de la chronologie correspond à cet événement ?',
    Situation:'Quelle réponse correspond à cette situation ?',
    Sigle:'Quel sigle correspond à cet intitulé ?'
  }
  const cards = data.exercises.map(q => {
    const row = entries.get(q.correct)
    const sourceIds = [...new Set([...row.extra,...row.urls])].map(url => {
      if (!sources.has(url)) sources.set(url, {
        id:'rec.src.'+sources.size, title:new URL(url).hostname.replace(/^www\./,''), url
      })
      return sources.get(url).id
    })
    const tags = [labels[q.mode],data.types[row.type]]
    if (q.mode==='Date' && /loi|ordonnance|décret|convention/i.test(row.title+' '+row.kind)) tags.push('Lois et repères')
    if (q.mode!=='Date' && row.type===4) tags.push('Notions')
    const options = q.choices.map(id => {
      const o=entries.get(id)
      return {id, text:q.mode==='Date'?o.date:o.title,
        explanation:q.mode==='Date'?o.title+' · '+o.text:[o.expanded,o.text].filter(Boolean).join(' · ')}
    })
    // Never store the answer systematically at the first position.
    options.sort((a,b)=>a.text.localeCompare(b.text,'fr'))
    return {id:'rec.'+q.mode+'.'+row.id, revision:1, type:'single', conceptId:row.id,
      groupIds:[q.theme],tags,sourceIds,options,correctOptionIds:[row.id],
      reference:'Recueil DEES · p. '+row.page, prompt:prompts[q.mode]+'\n'+q.prompt}
  })
  return {id:'declic.dees',schemaVersion:1,revision:3,language:'fr-FR',title:'Déclic · Recueil DEES',
    cards,groups:data.themes.map(({id,name})=>({id,name})),sources:[...sources.values()]}
}

// A compact comparison key keeps the old question texts out of the web bundle.
function signature(card) {
  let n=2166136261
  const text=JSON.stringify(card)
  for(let i=0;i<text.length;i++) n=Math.imul(n^text.charCodeAt(i),16777619)
  return n>>>0
}
function upgradeGuided(state,base,legacy) {
  if(state.catalogEdition>=base.revision)return false
  const book=state.book
  const old=state.catalogEdition>=3?[]:book.cards.filter(c=>Object.hasOwn(legacy,c.id)&&signature(c)===legacy[c.id])
  const disabled=new Set([...state.off,...old.map(c=>c.id)])
  state.off=Array.from(disabled)
  if(old.length)state.previousEdition=old.map(c=>c.id)
  // Keep old cards, marks and events linked for exports, stats and a paused session.
  const groups=new Set(book.groups.map(g=>g.id))
  for(const g of base.groups)if(!groups.has(g.id))book.groups.push({...g})
  const src=new Map(book.sources.map(s=>[s.id,s.url])), remap=new Map()
  for(const s of base.sources){
    let id=s.id
    while(src.has(id)&&src.get(id)!==s.url)id='v3.'+id
    if(!src.has(id)){src.set(id,s.url);book.sources.push({...s,id})}
    remap.set(s.id,id)
  }
  // Preserve the learner’s copy of existing questions, even when edited.
  const families=new Map(base.cards.filter(c=>c.family).map(c=>[c.id,c.family]))
  for(const c of book.cards)if(families.has(c.id))c.family=families.get(c.id)
  const ids=new Set(book.cards.map(c=>c.id))
  for(const c of base.cards)if(!ids.has(c.id)){
    book.cards.push({...JSON.parse(JSON.stringify(c)),sourceIds:c.sourceIds.map(id=>remap.get(id))})
  }
  if(book.id===base.id){book.revision=base.revision;book.title=base.title}
  state.catalogEdition=base.revision
  return true
}
module.exports={makeBook,signature,upgradeGuided}
