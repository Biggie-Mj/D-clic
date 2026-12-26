const assert=require('node:assert/strict'),book=require('./DEES.json')
const {fsrs,createEmptyCard,Rating}=require('ts-fsrs')
const groups=book.groups.map(x=>x.id),srcs=book.sources.map(x=>x.id)
assert.equal(groups.length,16)
assert.equal(book.cards.length,new Set(book.cards.map(c=>c.id)).size)
for(const c of book.cards){
 assert(c.prompt.trim()&&c.groupIds.every(x=>groups.includes(x)))
 assert(c.sourceIds.every(x=>srcs.includes(x)))
 if(c.type==='recall')assert(c.answer.trim())
 else {
 assert(c.options.length>c.correctOptionIds.length)
 assert(c.correctOptionIds.every(x=>c.options.find(o=>o.id===x)))
 assert(c.options.every(o=>o.text.trim()&&o.explanation.trim()))
 }
}
const a=fsrs({enable_fuzz:false}),now=new Date()
for(const rating of [Rating.Good,Rating.Again]){
 const first=a.next(createEmptyCard(now),now,rating).card
 assert(first.due>now)
 const second=a.next(first,first.due,rating).card
 assert(second.due>first.due)
}
console.log(book.cards.length+' cartes, groupes, références internes et répétition espacée OK')

const {upgradeCatalog}=require('./catalog.cjs')
const extra=book.cards.filter(c=>c.id.includes('.add.'))
const initial=book.cards.filter(c=>!c.id.includes('.add.'))
assert.equal(initial.length,339)
assert.equal(extra.length,844)
assert.equal(new Set(srcs).size,srcs.length)
assert(book.sources.every(s=>new URL(s.url).protocol==='https:'))
for(const id of groups){
 const cards=extra.filter(c=>c.groupIds.includes(id))
 assert(cards.every(c=>c.reference&&c.tags.includes('Compléments')))
 assert.equal(cards.filter(c=>c.type==='single').length,4)
 assert(cards.some(c=>c.type==='multiple'))
 assert.equal(cards.filter(c=>c.tags.includes('Posture ES')).length,3)
 for(const c of cards.filter(c=>c.type==='single')){
  assert(cards.some(d=>d.type==='recall'&&d.conceptId===c.conceptId))
 }
}
const legacy={book:structuredClone({...book,revision:1,cards:initial,sources:book.sources.slice(0,175)}),
 session:{queue:[initial[0].id]},marks:{[initial[1].id]:{ok:true}},events:[],fav:['perso'],off:[initial[2].id]}
legacy.book.cards[0].prompt='Mon texte'
legacy.book.groups[0].name='Mon groupe'
legacy.book.cards.unshift({...initial[0],id:'perso'})
legacy.book.sources.push({...book.sources[175],url:'https://example.org/'})
const before=structuredClone(legacy)
assert(upgradeCatalog(legacy,book))
assert.equal(legacy.book.cards.length,book.cards.length+1)
assert.deepEqual(legacy.book.cards.slice(0,340),before.book.cards)
assert.deepEqual(legacy.book.groups,before.book.groups)
for(const key of ['session','marks','events','fav','off'])assert.deepEqual(legacy[key],before[key])
const links=new Map(legacy.book.sources.map(s=>[s.id,s.url]))
const original=new Map(book.sources.map(s=>[s.id,s.url]))
legacy.book.cards.slice(340).forEach((c,i)=>{
 assert.deepEqual(c.sourceIds.map(id=>links.get(id)),extra[i].sourceIds.map(id=>original.get(id)))
})
const updated=structuredClone(legacy)
assert.equal(upgradeCatalog(legacy,book),false)
assert.deepEqual(updated,legacy)
console.log('Migration de la bibliothèque et conservation des personnalisations OK')
const library=require('./fiches.json')
const pdf=require('node:fs').readFileSync('docs/originaux.bin')
assert.deepEqual(library.map(d=>d.id),groups)
assert.equal(library.flatMap(d=>d.pages).length,142)
for (const d of library){
 const doc=Buffer.concat(d.parts.map(([a,b])=>pdf.subarray(a,b)))
 assert(doc.subarray(0,5).toString()==='%PDF-')
 assert(doc.subarray(-30).toString().includes('%%EOF'))
 for(const p of d.pages){
  assert(p.title&&p.blocks.length&&p.links.length)
  assert(p.links.every(([label,url])=>label&&/^https?:/.test(url)))
 }
}
console.log('16 fiches, 142 pages et références OK')

// Recueil et migration depuis la deuxième édition
{
 const {makeBook,signature,upgradeGuided}=require('./guided.cjs')
 const guide=require('./recueil.json'), current=makeBook(guide)
 const entries=new Map(guide.entries.map(x=>[x.id,x]))
 assert.equal(entries.size,1000)
 assert.equal(entries.size,guide.entries.length)
 assert.deepEqual(current.groups.map(g=>g.id),groups)
 for(const x of guide.entries){
  const fiche=library.find(d=>d.id===x.theme)
  const theme=guide.themes.find(t=>t.id===x.theme)
  assert.equal(fiche.pages[x.page-theme.start]?.num,x.page,x.id)
  assert(guide.types[x.type]&&x.title.trim()&&x.text.trim())
  const urls=[...x.urls,...x.extra]
  assert(urls.length&&urls.every(url=>new URL(url).protocol==='https:'),x.id)
 }
 assert.equal(current.cards.length,574)
 assert.equal(new Set(current.cards.map(c=>c.id)).size,574)
 const sources=new Set(current.sources.map(s=>s.id))
 for(const c of current.cards){
  assert.equal(c.type,'single')
  assert.deepEqual(c.correctOptionIds,[c.conceptId])
  assert.equal(entries.get(c.conceptId).theme,c.groupIds[0])
  assert.equal(c.options.filter(o=>o.id===c.conceptId).length,1)
  assert(c.options.length>=2&&c.options.every(o=>o.text.trim()&&o.explanation.trim()))
  assert.equal(new Set(c.options.map(o=>o.text.trim().toLowerCase())).size,c.options.length)
  assert(c.sourceIds.length&&c.sourceIds.every(id=>sources.has(id)))
 }
 const signatures=Object.fromEntries(book.cards.map(c=>[c.id,signature(c)]))
 const old=structuredClone(book), [first,edited]=old.cards
 edited.prompt='Question personnalisée'
 old.cards.push({...edited,id:'perso.1'})
 old.sources.push({id:current.sources[0].id,url:'https://example.org/',title:'Personnel'})
 const state={catalogEdition:2,book:old,off:[],fav:[edited.id],marks:{[first.id]:{days:['2026-12-10']}},
  events:[{card:first.id}],session:{queue:[first.id,edited.id]}}
 const before=structuredClone(state)
 assert(upgradeGuided(state,current,signatures))
 assert.equal(state.off.length,book.cards.length-1)
 assert(state.off.includes(first.id)&&!state.off.includes(edited.id)&&!state.off.includes('perso.1'))
 assert.deepEqual(state.book.cards.slice(0,before.book.cards.length),before.book.cards)
 for(const k of ['fav','marks','events','session'])assert.deepEqual(state[k],before[k])
 const merged=new Map(state.book.sources.map(s=>[s.id,s.url]))
 assert.equal(merged.get(current.sources[0].id),'https://example.org/')
 assert.equal(merged.get(state.book.cards[before.book.cards.length].sourceIds[0]),current.sources[0].url)
 const snapshot=structuredClone(state)
 assert.equal(upgradeGuided(state,current,signatures),false)
 assert.deepEqual(snapshot,state)
 console.log('1 000 notices, 574 exercices, renvois aux fiches et migration V3 OK')
}
