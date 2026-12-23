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
