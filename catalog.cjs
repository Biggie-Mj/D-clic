// Migration additive du catalogue fourni. Les identifiants locaux restent prioritaires.
function upgradeCatalog(state, base) {
  if ((state.catalogEdition || 1) >= base.revision) return false
  const book = state.book
  const ids = new Set(book.cards.map(c => c.id))
  const existingGroups = new Set(book.groups.map(g => g.id))
  const sources = new Map(book.sources.map(s => [s.id, s]))
  const remap = new Map()
  for (const g of base.groups) {
    if (!existingGroups.has(g.id)) book.groups.push({...g})
  }
  for (const source of base.sources) {
    let id = source.id
    while (sources.has(id) && sources.get(id).url !== source.url) id = 'dees.' + id
    remap.set(source.id, id)
    if (!sources.has(id)) {
      const row = {...source, id}
      book.sources.push(row)
      sources.set(id, row)
    }
  }
  for (const c of base.cards) {
    if (!c.id.includes('.add.') || ids.has(c.id)) continue
    const card = JSON.parse(JSON.stringify(c))
    card.sourceIds = c.sourceIds.map(id => remap.get(id))
    book.cards.push(card)
  }
  if (book.id === base.id) book.revision = Math.max(book.revision || 1, base.revision)
  state.catalogEdition = base.revision
  return true
}
module.exports = {upgradeCatalog}

