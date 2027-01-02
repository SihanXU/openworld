// Authored-content migration for the people's trade (2026-10-11): every person sells what fits who they are, and the
// merchants of before sell more. A person's goods are its `stock` ("type*count|…": what each morning's restock fills
// back to), and loading a save only gives a person the props it never had (engine game.ts) — so one who already traded
// in an older save would keep its shorter list for good. Each such list takes in what the world's has now: every kind
// it sells, at least as many. It is the author's, run on loading (the caller holds the author's hand: `engine.author`),
// never game code.
import type { Game, WorldIndex } from '@openworld/engine'

/** The two smiths' revised stock and the abbot's story-gated crozier. */
export const STOCK_LAYOUT = 'content.stock-v4'

/** "type*count" or "type*count@fact" → keyed by the type and its fact, so a gated entry stays gated. */
const parse = (s: string): Map<string, number> => new Map(s.split('|').filter(Boolean).map((part) => {
  const [entry, when] = part.split('@')
  const [type, n] = entry.split('*')
  return [when ? `${type}@${when}` : type, Math.max(1, Number(n) || 1)] as const
}))
const format = (key: string, count: number) => {
  const [type, when] = key.split('@')
  return `${type}*${count}${when ? `@${when}` : ''}`
}

export function migrateStock(game: Game, index: WorldIndex): void {
  const w = game.engine.world
  if (w.fact(STOCK_LAYOUT)) return
  for (const n of index.npcs) {
    const now = n.props?.stock
    const e = w.get(n.id)
    const kept = e?.props?.stock
    if (!e || typeof now !== 'string' || typeof kept !== 'string' || kept === now) continue
    const goods = parse(kept)
    // Retire a single ungated dagger. A save may have expanded that line or
    // added other gated stock of the same type.
    if (n.id === 'npc.garrick') {
      const dagger = 'item/weapon/blade/dagger'
      const old = goods.get(dagger) ?? 0
      if (old > 1) goods.set(dagger, old - 1)
      else goods.delete(dagger)
    }
    for (const [type, count] of parse(now)) goods.set(type, Math.max(count, goods.get(type) ?? 0))
    w.setProp(e, 'stock', [...goods].map(([key, count]) => format(key, count)).join('|'))
  }
  w.setFact(STOCK_LAYOUT, true)
}
