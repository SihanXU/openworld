// The roster in a sparse save is a delta against the shipped world. An old sword that
// changed hands may have saved only its new holder. Restore its old defaults once.
import { everyThing, madeOf, ROSTER, textOf, type Engine, type Entity, type World } from '@openworld/engine'
import { CANNONS, LEGACY_PROFESSIONS, oldSeals } from './armClaims.ts'
import { FORM_BY_ID, LEGENDARY_ARMS, legendFact } from './items.ts'
import { SET_RECIPES } from './sets.ts'

const dirk = 'item/weapon/blade/dagger/frostfang_briar_dirk'
const dagger = 'item/weapon/blade/dagger'

function oldShelves(w: World): void {
  const katana = w.get('npc.bram.stock4.0')
  if (katana?.from === ROSTER && katana.props?.itemSprite === 'arm:inlaid') w.setProp(katana, 'itemSprite', undefined)
  // The cross didn't exist on this shelf. It arrives on the next restock, if one is needed.
  const cross = w.get('npc.bram.stock5.0')
  if (cross?.from === ROSTER && cross.type === 'item/weapon/blunt/cross' && cross.place.on === 'inside' && cross.place.holder === 'npc.bram') w.destroy(cross)
  const original = w.get('npc.garrick.stock2.0')
  if (original?.from === ROSTER && original.type === dirk) {
    // The shipped v3 file had a level-4 Steel Dagger here. A sparse save can record
    // just its new owner or a custom name. Undo only the v4 defaults on this ID.
    const current = madeOf(w.onto.data, w.onto, dirk, 'iron', undefined, 4)
    const previous = madeOf(w.onto.data, w.onto, dagger, 'steel', undefined, 4)
    if (original.name && typeof original.name !== 'string') {
      for (const lang of ['en', 'zh'] as const) {
        if (original.name[lang] === textOf(current.name, lang)) original.name[lang] = textOf(previous.name, lang)
      }
    }
    if (original.tags?.includes('material:iron')) {
      original.tags = original.tags.map(tag => tag === 'material:iron' ? 'material:steel' : tag)
    }
    if (original.props?.power === current.props?.power) w.setProp(original, 'power', previous.props?.power)
    w.transform(original, dagger)
  }
  const smith = w.get('npc.garrick')
  const left = original?.type === dagger && smith?.contents?.includes(original.id)
    ? original.id
    : smith?.contents?.find((id) => w.get(id)?.type === dagger)
  if (smith && left) w.setProp(smith, `stockAfter:${dirk}`, left)
}

// Point to a real loose original, including in a map the player has since left.
// An item in a chest or someone's possession is never reported as a missed drop.
function pointToDrop(eng: Engine, e: Entity): void {
  if (e.place.on !== 'tile') return
  const { map, x, y } = e.place
  const place = eng.maps[map]?.name
  if (!place) return
  const { en, zh } = FORM_BY_ID[e.type]
  eng.world.fx.push({ t: 'log', text: {
    en: `${en} is still on the ground in ${textOf(place)} (${x}, ${y}).`,
    zh: `${zh}还在${textOf(place, 'zh')}的地上（${x}，${y}）。`,
  } })
}

/** Freeze eligibility before another seal or a later change of profession can affect it. */
export function migrateArms(eng: Engine): void {
  const w = eng.world
  const player = w.get(w.state.player)
  if (!player || w.prop(player, 'campaignArms')) return
  oldShelves(w)
  const defeated = (who: string) => {
    const fact = w.fact(`sins.defeated.${who}`)
    return fact === 1 || fact === true
  }
  const seals = !defeated('alberic') ? 0 : defeated('matthias') ? 2 : 1
  for (const profession of LEGACY_PROFESSIONS) {
    if (seals && w.prop(player, `kit.${profession}`) === true) w.setFact(oldSeals(profession), seals)
  }
  // The world record takes precedence over possession. Recover missing records from
  // actual pieces too, including those put away with a map, never the reverse.
  const legends = new Set(Object.values(LEGENDARY_ARMS).flat())
  const locate = (e: Entity) => { if (legends.has(e.type)) pointToDrop(eng, e) }
  Object.values(w.state.entities).forEach(locate)
  for (const chunk of Object.values(w.state.chunks ?? {})) chunk.things?.forEach(locate)
  const present = new Set(everyThing(w.state).map((e) => e.type))
  for (const type of legends) {
    if (present.has(type) && !w.fact(legendFact(type))) w.setFact(legendFact(type), 1)
  }
  for (const { type, fact } of CANNONS) if (present.has(type) && !w.fact(fact)) w.setFact(fact, 1)
  w.setProp(player, 'campaignArms', true)
}

const forged = new Map(SET_RECIPES.flatMap(({ make, sprite }) => {
  if (!make.props?.itemSprite || !make.name) return []
  const en = typeof make.name === 'string' ? make.name : make.name.en
  return [[`${make.type}:${en}`, sprite] as const]
}))

/** The type and original English name identify old set weapons, even in a chest on another map.
 * No reliable evidence survives on ordinary starter gear or plain forged crosses. */
export function restoreForgedArt(w: World): void {
  for (const piece of w.ofType('item/weapon')) {
    if (piece.props?.itemSprite || !piece.name) continue
    const en = typeof piece.name === 'string' ? piece.name : piece.name.en
    const sprite = forged.get(`${piece.type}:${en}`)
    if (sprite) w.setProp(piece, 'itemSprite', sprite)
  }
}
