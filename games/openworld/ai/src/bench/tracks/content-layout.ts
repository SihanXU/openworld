// What a program can say of a map's layout, for the content track's `map` split: a walk of a map too large for
// the engine's own trial, and the measures the layout rules are stated in.
//
// The engine's trial of a new map (creationMaps.ts `trialCreationMap`) refuses a map over 32 cells a side or 64
// objects before it walks it: the bound is written into its `prepared` step and no option lifts it. The walk
// itself has no such bound. `walkMap` is that walk again, from the engine's public parts (a fork of the engine,
// `decodeRawChunk`, `loadChunk`, the world's `walkable`, the engine's `reachOf`, the world's `distance`), so a
// village or a stretch of wild country is held to what a house is held to. Which cells are open and what blocks
// is always the engine's answer, never a table kept here. The builder runs both on every map the engine's trial
// takes, whole and spoiled, and refuses to build when they disagree.
//
// The measures (`measure`) are counts over the cells and the objects. A terrain is open when the engine lets the
// player stand on a cell of it (asked once per world, `groundOf`); an object blocks when the engine says a
// walker cannot enter its cell.

import { Engine, RuleLibrary, buildSandbox, decodeRawChunk, type Entity, type Ontology, type RawChunk } from '@openworld/engine'
// the systems the world's ontology names (an engine made here needs them loaded, whoever imports this file)
import '@openworld/modules'

/** The benchmark's own bounds for a map it walks itself: past them a map is refused unwalked. */
export const WALK = { minSide: 5, maxSide: 128, maxObjects: 512 }

export interface WalkResult {
  ok: boolean
  errors: string[]
  entry?: [number, number]
  /** The cells walked from the entry, as `x,y`. */
  walked: Set<string>
  observed: string
}

const key = (x: number, y: number) => `${x},${y}`
const STEPS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const isText = (v: unknown): boolean => typeof v === 'string' || (!!v && typeof v === 'object' && typeof (v as { en?: unknown }).en === 'string')

/**
 * The engine's map trial without its size bound: the map is installed in a fork of the engine under an id of
 * the trial's own, entered at the first open cell in reading order inside the outer ring, and walked in the four
 * directions. It passes when a second open cell is walked (the way back), every object is on a walked cell or
 * within a hand's reach of one, and, where there are bridge cells, every open cell inside the ring and every
 * bridge cell is walked. Each step follows creationMaps.ts (`prepared`, `installChunk`, `reachable`, `canReach`).
 */
export function walkMap(eng: Engine, raw: RawChunk, chars: Record<string, string>): WalkResult {
  const errors: string[] = []
  const walked = new Set<string>()
  try {
    const m = raw.map
    if (!m || !isText(m.name) || !Number.isSafeInteger(m.width) || !Number.isSafeInteger(m.height) || m.width < WALK.minSide || m.height < WALK.minSide || m.width > WALK.maxSide || m.height > WALK.maxSide) throw new Error(`A map must be ${WALK.minSide} to ${WALK.maxSide} cells on each side and have a name`)
    if (!Array.isArray(m.rows) || m.rows.length !== m.height || m.rows.some((row) => typeof row !== 'string' || [...row].length !== m.width || [...row].some((ch) => !chars[ch]))) throw new Error('Map rows must match their dimensions and known terrain characters')
    if (!Array.isArray(raw.entities) || raw.entities.length > WALK.maxObjects) throw new Error(`A map holds at most ${WALK.maxObjects} things`)
    if (m.zone !== undefined && !['peaceful', 'combat'].includes(m.zone)) throw new Error('A region zone must be peaceful or combat')
    if (m.light !== undefined && !['outdoor', 'indoor', 'dark'].includes(m.light)) throw new Error('Unknown region lighting')
    const id = 'creation.submission.r1'
    const entities = raw.entities.filter((e) => !(e.id === `${m.id}.return` && e.type === 'fixture/chalk/door')).map((e, i): Entity => {
      if (!e || !eng.world.onto.data.types[e.type] || /^(resident|tile)\//.test(e.type)) throw new Error(`Unknown or unsupported map object ${e?.type}`)
      const p = e.place as { on: string; x: number; y: number }
      if (p.on !== 'tile' || !Number.isInteger(p.x) || !Number.isInteger(p.y) || p.x < 0 || p.y < 0 || p.x >= m.width || p.y >= m.height) throw new Error('A map object must stand within its map')
      if (e.props || e.statuses || e.npc || e.held || e.contents || e.frozenBy) throw new Error('Map drafts place ordinary existing kinds; custom state belongs to a separate content package')
      return { id: `${id}.object${i}`, type: e.type, ...(e.name && { name: e.name }), place: { on: 'tile', map: id, x: p.x, y: p.y } }
    })
    const chunk = decodeRawChunk({ map: { id, name: m.name, kind: 'workshop', width: m.width, height: m.height, rows: [...m.rows], portals: [], zone: m.zone ?? 'peaceful', light: m.light ?? 'outdoor', music: m.music ?? 'field' }, entities }, chars)
    const trial = new Engine(structuredClone(eng.world.state), eng.world.onto.data, RuleLibrary.fromJSON(structuredClone(eng.lib.toJSON())))
    trial.graph[id] = chunk.map.portals
    trial.maps[id] = { name: chunk.map.name, width: m.width, height: m.height }
    trial.loadChunk(chunk)
    const w = trial.world
    const open: [number, number][] = []
    for (let y = 1; y < m.height - 1; y++) for (let x = 1; x < m.width - 1; x++) if (w.walkable(id, x, y, w.player.id)) open.push([x, y])
    if (open.length < 2) throw new Error('The region needs walkable entry and return cells')
    const entry = open[0]
    const queue: [number, number][] = [entry]
    while (queue.length) {
      const [x, y] = queue.shift()!
      if (walked.has(key(x, y))) continue
      walked.add(key(x, y))
      for (const [dx, dy] of STEPS) if (!walked.has(key(x + dx, y + dy)) && w.walkable(id, x + dx, y + dy, w.player.id)) queue.push([x + dx, y + dy])
    }
    if (!open.some(([x, y]) => key(x, y) !== key(...entry) && walked.has(key(x, y)))) throw new Error('The return gate is not reachable')
    const cells = [...walked].map((c) => c.split(',').map(Number) as [number, number])
    const bridges = chunk.map.terrain.flatMap((t, i) => (t === 'bridge' ? [[i % m.width, Math.floor(i / m.width)] as [number, number]] : []))
    if (bridges.length) {
      const connected = open.filter(([x, y]) => walked.has(key(x, y))).length
      if (connected < open.length || bridges.some(([x, y]) => !walked.has(key(x, y)))) errors.push('A bridge region leaves a walkable bank disconnected')
    }
    for (const e of entities) {
      const target = w.get(e.id)
      const reach = target ? trial.reachOf('hands', w.player, target, undefined) : undefined
      const reached = !!target && cells.some(([x, y]) => { const d = w.distance({ map: id, x, y }, target); return d !== undefined && (reach === undefined || d <= reach) })
      if (!reached) errors.push(`${e.type} cannot be reached from the entry`)
    }
    return { ok: !errors.length, errors, entry, walked, observed: `${walked.size} connected walkable cells; entry and return connected` }
  } catch (err) { errors.push((err as Error).message) }
  return { ok: false, errors, walked, observed: '' }
}

// ---------------------------------------------------------------- the ground, as the engine has it

export interface Ground {
  /** The terrains the player can stand on (each laid as a cell and asked of the engine). */
  open: Set<string>
  /** The types whose thing closes its cell to a walker (asked of the engine the same way). */
  blocks(type: string): boolean
}

const grounds = new WeakMap<Ontology, Ground>()

/** Which terrains are open and which objects block, each asked of an engine over this ontology, once. */
export function groundOf(ontology: Ontology): Ground {
  const had = grounds.get(ontology)
  if (had) return had
  const ids = Object.keys(ontology.terrains ?? {})
  const base = ids.includes('grass') ? 'grass' : ids[0]
  const eng = buildSandbox({ terrain: [ids.map(() => base), ids], entities: [{ key: 'actor', type: 'actor/person/player', x: 0, y: 0 }], event: {} }, ontology, new RuleLibrary([]))
  const map = eng.world.posOf(eng.world.player)!.map
  const open = new Set(ids.filter((_, k) => eng.world.walkable(map, k, 1, eng.world.player.id)))
  const memo = new Map<string, boolean>()
  const blocks = (type: string): boolean => {
    if (!memo.has(type)) {
      const t = ontology.types[type] ? eng.world.onto.resolve(type) : undefined
      // what `walkable` reads of a thing on a cell: a solid base, or a body that does not fly
      memo.set(type, !!t && (!!t.solid || (t.tags.includes('agent') && !t.tags.includes('airborne'))))
    }
    return memo.get(type)!
  }
  const g = { open, blocks }
  grounds.set(ontology, g)
  return g
}

// ---------------------------------------------------------------- measures of a layout

/**
 * What the layout rules count, of one map. Every number is of the cells and objects as written: nothing here
 * knows what a bed is.
 */
export interface Layout {
  /** Cells that are not `void`. */
  area: number
  /** Open cells: of a terrain the player can stand on. */
  open: number
  /** The share of the cells that are not `void` and are closed (walls, rock, trees, water). */
  closed: number
  /** Rooms: groups of joined open cells, of at least four, once every doorway is taken out. A doorway is an open cell with closed cells on two opposite sides. */
  rooms: number
  /** The side of the largest square of open cells with no object in it, as a share of the map's shorter side. */
  empty: number
  /** The largest share of the objects that stand in one row or one column. */
  line: number
  /** The share of the objects with another object in one of the four cells beside them (or on their own). */
  touching: number
  /** How many of the nine parts of a three-by-three grid laid over the map hold an object. */
  parts: number
  /** The share of the objects that block which stand beside a closed cell (one of the eight around). */
  byWall: number
  /** How many terrains the open cells are of. */
  floors: number
  /** Doorways: open cells with closed cells on two opposite sides. */
  doorways: number
}

export function measure(raw: RawChunk, chars: Record<string, string>, ground: Ground): Layout {
  const { width: w, height: h } = raw.map
  const t = raw.map.rows.map((r) => [...r].map((c) => chars[c] ?? 'void'))
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 'void' : t[y][x])
  const isOpen = (x: number, y: number) => ground.open.has(at(x, y))
  const closedAt = (x: number, y: number) => !isOpen(x, y)
  let area = 0, open = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (t[y][x] !== 'void') area++; if (isOpen(x, y)) open++ }
  const things = raw.entities.map((e) => ({ type: e.type, x: (e.place as { x: number }).x, y: (e.place as { y: number }).y }))
  const occupied = new Map<string, number>()
  for (const o of things) occupied.set(key(o.x, o.y), (occupied.get(key(o.x, o.y)) ?? 0) + 1)

  // rooms: the open cells without the doorways, in groups joined by their sides
  const doorway = (x: number, y: number) => isOpen(x, y) && ((closedAt(x - 1, y) && closedAt(x + 1, y)) || (closedAt(x, y - 1) && closedAt(x, y + 1)))
  const seen = new Set<string>()
  let rooms = 0, doorways = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (doorway(x, y)) doorways++
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!isOpen(x, y) || doorway(x, y) || seen.has(key(x, y))) continue
    let size = 0
    const queue: [number, number][] = [[x, y]]
    seen.add(key(x, y))
    while (queue.length) {
      const [cx, cy] = queue.pop()!
      size++
      for (const [dx, dy] of STEPS) {
        const nx = cx + dx, ny = cy + dy
        if (isOpen(nx, ny) && !doorway(nx, ny) && !seen.has(key(nx, ny))) { seen.add(key(nx, ny)); queue.push([nx, ny]) }
      }
    }
    if (size >= 4) rooms++
  }

  // the largest square of open cells with no object: by the usual table of squares ending at each cell
  let side = 0
  const sq: number[][] = Array.from({ length: h }, () => Array(w).fill(0))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!isOpen(x, y) || occupied.has(key(x, y))) continue
    sq[y][x] = x && y ? Math.min(sq[y - 1][x], sq[y][x - 1], sq[y - 1][x - 1]) + 1 : 1
    side = Math.max(side, sq[y][x])
  }

  const n = things.length
  const most = (of: (o: { x: number; y: number }) => number) => { const c = new Map<number, number>(); for (const o of things) c.set(of(o), (c.get(of(o)) ?? 0) + 1); return Math.max(0, ...c.values()) }
  const touching = things.filter((o) => (occupied.get(key(o.x, o.y)) ?? 0) > 1 || STEPS.some(([dx, dy]) => occupied.has(key(o.x + dx, o.y + dy)))).length
  const parts = new Set(things.map((o) => `${Math.min(2, Math.floor((o.x * 3) / w))},${Math.min(2, Math.floor((o.y * 3) / h))}`)).size
  const blocking = things.filter((o) => ground.blocks(o.type))
  const beside = blocking.filter((o) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && closedAt(o.x + dx, o.y + dy)) return true; return false }).length
  const floors = new Set<string>()
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (isOpen(x, y)) floors.add(t[y][x])
  const share = (a: number, b: number) => (b ? a / b : 0)
  return {
    area, open, closed: share(area - open, area), rooms, empty: share(side, Math.min(w, h)),
    line: share(Math.max(most((o) => o.x), most((o) => o.y)), n), touching: share(touching, n), parts,
    byWall: blocking.length ? beside / blocking.length : 1, floors: floors.size, doorways,
  }
}

// ---------------------------------------------------------------- the bare box

/** What a box is asked to hold: so many objects of a type family, so many cells of a terrain. */
export interface BoxNeed { kind: 'object' | 'terrain'; id: string; min: number }

/**
 * The map no layout rule should let through: a rectangle walled round, its floor in plain bands of the terrains
 * asked for, and the objects asked for set down side by side in rows from row `top` down, `gap` cells apart, with the
 * rows above and the last column left free to walk. Closed terrains that are asked for thicken the bottom wall.
 */
export function bareBox(like: RawChunk, needs: BoxNeed[], chars: Record<string, string>, ontology: Ontology, gap = 1, top = 2): RawChunk {
  const { width: w, height: h } = like.map
  const ground = groundOf(ontology)
  const charOf = Object.fromEntries(Object.entries(chars).map(([c, id]) => [id, c]))
  const solid = Object.entries(chars).filter(([, id]) => id !== 'void' && ontology.terrains?.[id]?.solid)
  const wall = (solid.find(([, id]) => id === 'wall') ?? solid.find(([, id]) => id.includes('wall')) ?? solid[0])[0]
  const terrains = needs.filter((r) => r.kind === 'terrain' && charOf[r.id])
  const openNeeds = terrains.filter((r) => ground.open.has(r.id))
  const floor = openNeeds[0]?.id ?? (ground.open.has('floor_wood') ? 'floor_wood' : [...ground.open][0])
  const rows: string[][] = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (x === 0 || y === 0 || x === w - 1 || y === h - 1 ? wall : charOf[floor])))
  const inner = w - 2
  // closed terrains from the bottom up, whole rows of them: a thicker wall
  let bottom = h - 2
  for (const r of terrains.filter((r) => !ground.open.has(r.id))) {
    const had = r.id === chars[wall] ? 2 * (w + h) - 4 : 0
    for (let left = r.min - had; left > 0 && bottom > 4; left -= inner, bottom--) for (let x = 1; x <= inner; x++) rows[bottom][x] = charOf[r.id]
  }
  // open terrains in bands under the rows the objects take, the last asked for lowest
  let band = bottom
  for (const r of openNeeds.slice(1).reverse()) for (let left = r.min; left > 0 && band > 1; left -= inner, band--) for (let x = 1; x <= inner; x++) rows[band][x] = charOf[r.id]
  const types = Object.keys(ontology.types).sort()
  const entities: Entity[] = []
  let x = 1, y = top
  for (const r of needs.filter((r) => r.kind === 'object')) {
    const type = ontology.types[r.id] && !types.some((t) => t.startsWith(`${r.id}/`)) ? r.id : types.find((t) => t.startsWith(`${r.id}/`)) ?? r.id
    for (let k = 0; k < r.min; k++) {
      if (x > w - 3) { x = 1; y += 2 }
      // out of rows: the rest go on the last one (the count is what the box is after)
      const row = Math.min(y, Math.max(top, bottom))
      entities.push({ id: `${like.map.id}~box${entities.length}`, type, place: { on: 'tile', map: like.map.id, x, y: row } })
      x += gap
    }
  }
  return { map: { ...like.map, rows: rows.map((r) => r.join('')), portals: [] }, entities }
}

// ---------------------------------------------------------------- the layout rules

/** The measures a rule may be about, and which way each is held. */
export const MEASURES = {
  line: { dir: 'max', share: true },
  touching: { dir: 'max', share: true },
  empty: { dir: 'max', share: true },
  parts: { dir: 'min', share: false },
  doorways: { dir: 'min', share: false },
  rooms: { dir: 'min', share: false },
  floors: { dir: 'min', share: false },
  byWall: { dir: 'min', share: true },
  closed: { dir: 'min', share: true },
} as const satisfies Partial<Record<keyof Layout, { dir: 'max' | 'min'; share: boolean }>>
export type Measure = keyof typeof MEASURES

/** One rule of a task: a measure and the number it may not pass (a share as a fraction of one). */
export interface LayoutRule { id: Measure; limit: number }

const pc = (x: number) => `${Math.round(x * 100)}%`
/** A rule in the words the instruction uses. */
export function ruleSaid(r: LayoutRule): string {
  switch (r.id) {
    case 'line': return `No single row and no single column of the map holds more than ${pc(r.limit)} of the objects.`
    case 'touching': return `At most ${pc(r.limit)} of the objects have another object in one of the four cells beside them, or on their own cell.`
    case 'empty': return `The largest square of open cells with no object on any of them has a side of at most ${pc(r.limit)} of the map's shorter side.`
    case 'parts': return `Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least ${r.limit} of its 9 parts.`
    case 'doorways': return `The map has at least ${r.limit} doorway${r.limit > 1 ? 's' : ''}: an open cell with closed cells on two opposite sides (left and right, or above and below).`
    case 'rooms': return `The map has at least ${r.limit} rooms: groups of four or more open cells joined by their sides, once every doorway is taken out.`
    case 'floors': return `The open cells are of at least ${r.limit} different terrains.`
    case 'byWall': return `At least ${pc(r.limit)} of the objects that block their cell stand beside a closed cell (one of the eight cells around them).`
    case 'closed': return `At least ${pc(r.limit)} of the cells that are not \`void\` are closed.`
  }
}

/** The rules a layout breaks, each with what was measured. */
export function broken(l: Layout, rules: LayoutRule[]): string[] {
  return rules.filter((r) => (MEASURES[r.id].dir === 'max' ? l[r.id] > r.limit + 1e-9 : l[r.id] < r.limit - 1e-9))
    .map((r) => `${r.id} ${MEASURES[r.id].share ? pc(l[r.id]) : l[r.id]} (${MEASURES[r.id].dir === 'max' ? 'at most' : 'at least'} ${MEASURES[r.id].share ? pc(r.limit) : r.limit})`)
}
