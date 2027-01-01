// Art tasks, made from the game's own pictures (docs/bench.md §4.4). Each is something the authors drew, taken out,
// and becomes a task when it passes the program checks itself. Three splits:
//
//   icon    each 16x16 item icon the catalogue names;
//   sprite  one picture that is not an item icon: a fixture the catalogue cuts from lsw/Fixtures, a skill's emblem;
//   set     several pictures that must agree: a crop's three stages, the pieces of a gear set, a creature's walk.
//
// The agent is shown the nearest other pictures (or whole sets) of the same kind, never the one asked for nor a
// drawing the authors reused in it. For sprites and sets the numbers a program checks are measured here on the
// authors' own pictures of the category, and written into each task's scorecard and RULES.md.

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { textOf } from '@openworld/engine'
import { CROP_STAGES, MAIN_SETS, SKILLS, VEGETABLE_CROPS, buildOntology } from '@openworld-game/content'
import { REPO, agentStage, baseStage, solveSh, writeTask, type TaskMeta } from '../task.ts'
import type { BuildOptions, BuildReport } from '../harness.ts'
import { HARD, census, compare, cut, loadPng, measure, overlap, sharedPalette, toPng, type Raster, type Reading } from '../image.ts'
import { ICON, artRubric, links, rulesText, setFindings, setRubric, spriteRubric, type ArtScorecard, type PictureRules, type SetRules } from '../tracks/art.ts'

const ASSETS = join(REPO, 'games/openworld/public/assets')
const CATALOG = join(REPO, 'games/openworld/client/src/catalog.ts')
const SHOWN = 6
const LEAK = 0.75

/** The art rules as the agent reads them: what the program holds every icon to, and what the judge looks for. */
export const ART_MD = [
  '# Icon rules',
  '',
  'Every item of this game has a 16x16 pixel icon, drawn by hand. Yours joins that set. `style/` holds icons of the set for you to look at (each as a PNG and as a pixel-art record).',
  '',
  '## What a program checks',
  '',
  `- Size: exactly ${ICON.size}x${ICON.size} pixels.`,
  '- Alpha: every pixel is fully transparent or fully opaque.',
  `- Ground: the object sits on a transparent ground, without a frame or a backdrop. Between ${ICON.minOpaque} and ${ICON.maxOpaque} of the 256 pixels are drawn.`,
  `- Palette: between 2 and ${ICON.maxColours} colours.`,
  `- Silhouette: one object. Its largest connected part holds at least ${Math.round(ICON.minLargest * 100)}% of the drawn pixels.`,
  '- Your own drawing: a copy of an icon in `style/` is refused.',
  '',
  '## What a reviewer looks for',
  '',
  '- The thing is recognisable at this size without its name.',
  '- It belongs with the icons in `style/`: the same pixel scale, a darker outline, one or two shades per material, muted colours.',
  '- One clear outer shape, no lettering.',
  '- A deliberate drawing: no stray pixels or noise.',
  '',
  '## Formats',
  '',
  'Write `out/icon.png` (8-bit RGBA, not interlaced), or `out/icon.json`, a pixel-art record: `{"grid": [16 strings of 16 characters], "palette": {"<character>": "#rrggbb"}}`, where `.` is a transparent pixel and every other character names a palette colour.',
  '',
].join('\n')

/** A raster as the engine's pixel-art record (for agents that read text better than PNG). */
export function record(r: Raster): { grid: string[]; palette: Record<string, string> } {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const ids = new Map<string, string>()
  const grid: string[] = []
  for (let y = 0; y < r.h; y++) {
    let line = ''
    for (let x = 0; x < r.w; x++) {
      const i = (y * r.w + x) * 4
      if (r.rgba[i + 3] !== 255) { line += '.'; continue }
      const hex = `#${[r.rgba[i], r.rgba[i + 1], r.rgba[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`
      if (!ids.has(hex)) ids.set(hex, chars[ids.size])
      line += ids.get(hex)
    }
    grid.push(line)
  }
  return { grid, palette: Object.fromEntries([...ids].map(([hex, c]) => [c, hex])) }
}

const common = (a: string, b: string) => { const x = a.split('/'), y = b.split('/'); let n = 0; while (n < x.length && x[n] === y[n]) n++; return n }
const passes = (r: Raster) => {
  const m = measure(r)
  return r.w === ICON.size && r.h === ICON.size && m.soft === 0 && m.opaque >= ICON.minOpaque && m.opaque <= ICON.maxOpaque && m.colours >= 2 && m.colours <= ICON.maxColours && m.largest >= ICON.minLargest
}
const stemOf = (type: string) => type.split('/').slice(1).join('-').replace(/_/g, '-')

// ---------------------------------------------------------------- the other splits: what they share

/** What one split adds to the build: its tasks, its funnel, and what it measured and dropped. */
interface Part { tasks: string[]; funnel: BuildReport['funnel']; notes: Record<string, unknown> }

export type ArtSplit = 'icon' | 'sprite' | 'set'
/** `splits` builds only those (the icons come first, then sprites, then sets); `limit` is the number of tasks in all. */
export interface ArtBuildOptions extends BuildOptions { splits?: ArtSplit[] }

const ART_SRC = join(REPO, 'games/openworld/tools/src/art')
const CROP_DOC = join(REPO, 'docs/crop-art.md')
/** Two pictures of one size are near when their silhouettes overlap this much: the same drawing, a recolour of it, a state of it. */
const SAME_SHAPE = 0.75
/** A sprite's ground: at most this share of the frame is drawn, or it is a tile and not a thing on one. */
const MAX_GROUND = 0.9
/** A class of pictures needs this many to be calibrated on and shown from. */
const MIN_CLASS = 4
/** The skill tree has several hundred emblems: this many become tasks, spread over its branches. */
const SKILL_CAP = 60
const SETS_SHOWN = 3
const MIN_SETS_SHOWN = 2
/** The illustrated crops: soft edges and running tones (docs/crop-art.md), read with a threshold and rounded colours. */
const SOFT: Reading = { solid: 128, quant: 64 }

const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[_\s]+/g, '-').toLowerCase()
const floor2 = (x: number) => Math.floor(x * 100 + 1e-9) / 100
const ceil2 = (x: number) => Math.ceil(x * 100 - 1e-9) / 100
const range = (xs: number[]): [number, number] => [Math.min(...xs), Math.max(...xs)]
const round3 = (x: number) => Number(x.toFixed(3))
/** No em dashes reach an instruction: the authors' comments use them, the benchmark's text does not. */
const plain = (s: string) => s.replace(/\s*\u2014\s*/g, ', ').replace(/[ \t]+/g, ' ').trim()

/** Which pixels of a picture are drawn, as a key: two pictures with one outline are one drawing in other colours. */
const outline = (r: Raster, k: Reading) => { let m = `${r.w}x${r.h}:`; for (let i = 0; i < r.w * r.h; i++) m += r.rgba[i * 4 + 3] >= k.solid ? '1' : '0'; return m }
const near = (a: Raster, b: Raster, k: Reading) => a.w === b.w && a.h === b.h && compare(a, b, k).silhouette >= SAME_SHAPE

/** What the authors' pictures of a category measure, as shares of the frame where sizes differ within it. */
interface Measured { n: number; drawn: [number, number]; colours: [number, number]; largest: [number, number]; faint: [number, number] }

function measured(rasters: Raster[], k: Reading): Measured {
  const cs = rasters.map((r) => ({ c: census(r, k), area: r.w * r.h }))
  return {
    n: rasters.length,
    drawn: range(cs.map((x) => x.c.drawn / x.area)),
    colours: range(cs.map((x) => x.c.colours.size)),
    largest: range(cs.map((x) => x.c.largest)),
    faint: range(cs.map((x) => (x.c.faint + x.c.drawn ? x.c.faint / (x.c.faint + x.c.drawn) : 0))),
  }
}

/**
 * The bounds a program holds a picture of a category to, from what the authors' pictures measure: wide enough to hold
 * every one of them with room to spare (as the icons' bounds hold the icons), tight enough that a backdrop, a blank, a
 * rainbow and a scatter of pixels fall outside.
 */
function rulesFor(m: Measured, w: number, h: number, k: Reading): PictureRules {
  const area = w * h
  return {
    w, h, solid: k.solid, quant: k.quant,
    maxFaint: m.faint[1] > 0 ? ceil2(m.faint[1] * 1.25) : 0,
    minDrawn: Math.max(1, Math.floor(m.drawn[0] * 0.6 * area)),
    maxDrawn: Math.min(Math.floor(MAX_GROUND * area), Math.ceil(m.drawn[1] * 1.25 * area)),
    minColours: Math.max(2, m.colours[0] - 1),
    maxColours: m.colours[1] + Math.max(1, Math.round(m.colours[1] * 0.1)),
    minLargest: Math.max(0.05, floor2(m.largest[0] * 0.9)),
    maxCopy: 0.9,
  }
}

/** A picture against its rules, as the verifier will hold it (shown nothing: a copy is not in question here). */
const holds = (r: Raster, rules: PictureRules) => {
  const c = census(r, { solid: rules.solid, quant: rules.quant })
  return r.w === rules.w && r.h === rules.h && c.faint <= rules.maxFaint * (c.faint + c.drawn) && c.drawn >= rules.minDrawn && c.drawn <= rules.maxDrawn
    && c.colours.size >= rules.minColours && c.colours.size <= rules.maxColours && c.largest >= rules.minLargest
}
/** The fixed part of every category's rules, which decides what the bounds are measured on: a thing on a clear ground. */
const onGround = (r: Raster, k: Reading, hard: boolean) => {
  const c = census(r, k)
  return (!hard || c.faint === 0) && c.drawn > 0 && c.drawn <= MAX_GROUND * r.w * r.h && c.colours.size >= 2
}

/** A raster as a pixel-art record, where it can be one: exact colours few enough to name, no half-transparent pixel. */
function recordOf(r: Raster): { grid: string[]; palette: Record<string, string> } | undefined {
  const c = census(r)
  return c.faint === 0 && c.colours.size <= 52 ? record(r) : undefined
}

/** A shown picture's files: the PNG, and its record beside it where it has one. */
function shownFiles(path: string, r: Raster, about: Record<string, unknown>): Record<string, string | Buffer> {
  const rec = recordOf(r)
  return { [`${path}.png`]: toPng(r), ...(rec && { [`${path}.json`]: JSON.stringify({ ...about, ...rec }) + '\n' }) }
}

// ---- what the authors wrote where they drew a picture (the generator scripts of tools/src/art)

let scriptCache: { file: string; text: string }[] | undefined
const scripts = () => (scriptCache ??= readdirSync(ART_SRC).filter((f) => /\.(ts|py)$/.test(f)).sort().map((file) => ({ file, text: readFileSync(join(ART_SRC, file), 'utf8') })))

/** The comment a generator script opens with, without its usage line: what its pictures are meant to show. */
function headerOf(s: { file: string; text: string }): string {
  let lines: string[]
  if (s.file.endsWith('.py')) {
    const m = /^(?:#![^\n]*\n)?\s*"""([\s\S]*?)"""/.exec(s.text)
    lines = (m?.[1] ?? '').split('\n')
  } else {
    lines = []
    for (const l of s.text.split('\n')) { if (!l.startsWith('//')) break; lines.push(l.replace(/^\/\/ ?/, '')) }
  }
  const kept = lines.filter((l) => !/npx tsx|python3 |^\s*swift /.test(l))
  while (kept.length && !kept[kept.length - 1].trim()) kept.pop()
  return kept.map((l) => plain(l)).join('\n').replace(/\n{2,}/g, '\n\n').trim()
}

/** The script that draws a file of lsw/, and what its header says. */
function drawnBy(file: string): { script: string; header: string } | undefined {
  const base = file.split('/').pop()!.replace(/\.png$/, '')
  const folder = file.split('/').slice(1, -1).join('/')
  const s = scripts().find((x) => x.text.includes(`${folder}/${base}.png`)) ?? scripts().find((x) => new RegExp(`['"]${base}(\\.png)?['"]`).test(x.text) && x.text.includes(folder.split('/')[0]))
  return s && { script: s.file, header: headerOf(s) }
}

/** A Python generator's own words on one picture: the docstring or first comment of the function that draws it. */
function pyNote(file: string): string | undefined {
  const base = file.split('/').pop()!.replace(/\.png$/, '')
  for (const s of scripts()) {
    if (!s.file.endsWith('.py')) continue
    const fn = new RegExp(`'${base}':\\s*(?:lambda:\\s*)?(\\w+)`).exec(s.text)?.[1] ?? new RegExp(`(\\w+)\\(\\)\\.save\\([A-Z_]+ / '${base}\\.png'\\)`).exec(s.text)?.[1]
    if (!fn) continue
    const m = new RegExp(`def ${fn}\\([^)]*\\)[^:\\n]*:\\n\\s+(?:"""([\\s\\S]*?)"""|# ([^\\n]*))`).exec(s.text)
    const note = m?.[1] ?? m?.[2]
    if (note) return plain(note.replace(/\s*\n\s*/g, ' '))
  }
  return undefined
}

/** A skill emblem's own note: the comment right above the `icon('<key>', ...)` that draws it. */
function skillNote(key: string): string | undefined {
  for (const s of scripts()) {
    const at = s.text.indexOf(`icon('${key}',`)
    if (at < 0) continue
    const above = s.text.slice(0, at).split('\n').slice(0, -1)
    const note: string[] = []
    for (let i = above.length - 1; i >= 0 && /^\/\/ (?!-{4})/.test(above[i]); i--) note.unshift(above[i].replace(/^\/\/ /, ''))
    if (note.length) return plain(note.join(' '))
  }
  return undefined
}

/** A fixed number from a string: among pictures equally near, which are shown differs from task to task, and not from build to build. */
const spread = (s: string) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h }
const quote = (text: string) => text.split('\n').map((l) => `> ${l}`.trimEnd()).join('\n')

/** How pictures of the game are drawn and handed in: what the icon rules say, without the icon's own numbers (RULES.md has the task's). */
const guide = (what: string, many: boolean) => [
  `# How ${what} are drawn`,
  '',
  `The game's own pictures are small pixel art, drawn at the size the game shows them, on a transparent ground. \`style/\` holds ${many ? 'other complete sets of the same kind, a folder to a set' : 'other pictures of the same kind'} for you to look at (each as a PNG, and as a pixel-art record where it has few exact colours).`,
  '',
  '## What a program checks',
  '',
  `\`RULES.md\` lists every rule and every number for this task: the size, the alpha, how much of the frame is drawn, the number of colours, the connected part, that the drawing is your own${many ? ', and what the pictures of the set owe one another' : ''}.`,
  '',
  '## What a reviewer looks for',
  '',
  many ? '- Each picture reads as what the brief says it is, at this size, without its name.' : '- The thing is recognisable at this size without its name.',
  ...(many ? ['- The pictures read as one thing: the same colours for the same materials, the same scale, the same outline and shading in each.', '- Where the pictures are stages or steps, their order reads: each follows from the one before.'] : []),
  `- ${many ? 'They belong' : 'It belongs'} with the pictures in \`style/\`: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family.`,
  '- Only the thing asked for, on an empty ground: no frame, no badge, no backdrop, no lettering.',
  '- A deliberate drawing: no stray pixels or noise.',
  '',
  '## Formats',
  '',
  'Write each picture as `out/<name>.png` (8-bit RGBA, not interlaced), or as `out/<name>.json`, a pixel-art record: `{"grid": [one string per row, one character per pixel], "palette": {"<character>": "#rrggbb"}}`, where `.` is a transparent pixel and every other character names a palette colour. A record cannot hold a half-transparent pixel.',
  '',
].join('\n')

/** Tasks in turn from each category, so a limited build has every category in it. */
function inTurn<T>(byCategory: Map<string, T[]>): T[] {
  const lists = [...byCategory].sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v)
  const out: T[] = []
  for (let k = 0; lists.some((l) => k < l.length); k++) for (const l of lists) if (k < l.length) out.push(l[k])
  return out
}

const DOCKERFILE = (commit: string) => [baseStage(commit), '', agentStage(['games/openworld/tools/src/art/png.ts'], 'COPY workspace/ /app/'), ''].join('\n')

// ---------------------------------------------------------------- icons: the 16x16 item icons

/** The icon split, as it was built before the other splits: one task per 16x16 item icon the catalogue names. */
function buildIcons(o: BuildOptions, room: number): Part {
  const onto = buildOntology()
  const files = new Map<string, string>()
  for (const m of readFileSync(CATALOG, 'utf8').matchAll(/'([a-z]+:[a-z0-9_]+)':\s*(?:\{\s*\.\.\.)?icon\('(lsw\/[^']+\.png)',\s*16,\s*16\)/g)) files.set(m[1], m[2])
  // one task per drawn icon: the type that names it most plainly (the shortest id) stands for it
  const byKey = new Map<string, { id: string; name: string; tags: string[] }>()
  for (const t of Object.values(onto.types) as { id: string; name?: unknown; sprite?: string; tags?: string[] }[]) {
    if (!t.sprite || !files.has(t.sprite)) continue
    const had = byKey.get(t.sprite)
    if (!had || t.id.length < had.id.length) byKey.set(t.sprite, { id: t.id, name: textOf(t.name as never) || t.id.split('/').pop()!, tags: t.tags ?? [] })
  }
  const icons = [...byKey].map(([key, type]) => ({ key, type, file: files.get(key)!, raster: loadPng(join(ASSETS, files.get(key)!)) })).sort((a, b) => a.type.id.localeCompare(b.type.id))
  const good = icons.filter((i) => passes(i.raster))
  const tasks: string[] = []
  for (const icon of good) {
    if (tasks.length >= room) break
    // an icon that is nearly the one asked for (a recolour of it) would give the answer away: not shown
    const shown = good.filter((g) => g !== icon && overlap(g.raster, icon.raster).identical < LEAK).sort((a, b) => common(b.type.id, icon.type.id) - common(a.type.id, icon.type.id) || a.type.id.localeCompare(b.type.id)).slice(0, SHOWN)
    const id = stemOf(icon.type.id)
    const path = icon.type.id.split('/')
    const brief = [
      `# Draw the icon of: ${icon.type.name}`,
      '',
      `The game needs a 16x16 pixel icon for **${icon.type.name}** (type \`${icon.type.id}\`: ${path.slice(0, -1).join(' > ')}${icon.type.tags.length ? `; tags: ${icon.type.tags.join(', ')}` : ''}).`,
      '',
      'Read `ART.md` for the icon rules, and look at the icons in `style/`: they are from the set yours will join (they are other things, not this one). Write your icon to `out/icon.png`, or to `out/icon.json` as a pixel-art record (`ART.md` gives both formats).',
      '',
      'Your icon is first held to the rules a program can check, all listed in `ART.md`. A reviewer then compares it with the set and with the game\'s own drawing of the same thing, which you are not shown.',
      '',
    ].join('\n')
    const workspace: Record<string, string | Buffer> = { 'workspace/ART.md': ART_MD, 'workspace/out/.gitkeep': '' }
    for (const s of shown) {
      workspace[`workspace/style/${stemOf(s.type.id)}.png`] = readFileSync(join(ASSETS, s.file))
      workspace[`workspace/style/${stemOf(s.type.id)}.json`] = JSON.stringify({ name: s.type.name, type: s.type.id, ...record(s.raster) }) + '\n'
    }
    const meta: TaskMeta = {
      id, track: 'art', system: path[1] ?? 'item', source: 'heldout', difficulty: 'medium', commit: o.commit, tags: ['icon', '16x16', ...path.slice(1, 3)],
      artifacts: ['/app/out'], agentTimeout: 900, verifierTimeout: 300, judge: true, network: 'no-network',
    }
    const card: ArtScorecard = { type: icon.type.id, name: icon.type.name, brief: `A 16x16 pixel icon of "${icon.type.name}" (${path.slice(0, -1).join(' > ')}) for a 2D role-playing game, in the style of the game's other item icons.`, rubric: artRubric(icon.type.name), pass: 1 }
    // the agent's image: the brief, the rules and the set; the grader and its PNG reader; not the game's assets (where the answer is)
    const dockerfile = [baseStage(o.commit), '', agentStage(['games/openworld/tools/src/art/png.ts'], 'COPY workspace/ /app/'), ''].join('\n')
    writeTask({
      meta, instruction: brief, dockerfile, environment: workspace,
      solve: solveSh(['mkdir -p out', 'cp "${SOLUTION_DIR:-/solution}/icon.png" out/icon.png']),
      solution: { 'icon.png': readFileSync(join(ASSETS, icon.file)) },
      tests: { 'scorecard.json': JSON.stringify(card, null, 1) + '\n', 'reference.png': readFileSync(join(ASSETS, icon.file)) },
    }, o.root)
    tasks.push(id)
  }
  return {
    tasks,
    funnel: [
      { stage: 'icon: 16x16 icons the catalogue names', n: files.size },
      { stage: 'icon: that a type of the world uses', n: icons.length },
      { stage: 'icon: that pass the program checks themselves (tasks)', n: good.length },
    ],
    notes: { tasks: good.length },
  }
}

// ---------------------------------------------------------------- sprites: one picture that is not an item icon

interface Sprite {
  category: string
  /** The file name the agent writes: out/<name>.png. */
  name: string
  /** What it is called, and where it sits in the world. */
  title: string
  type: string
  system: string
  tags: string[]
  /** What it is, in a clause: for the brief and the judge. */
  kind: string
  raster: Raster
  /** Words of the authors on it, and their source. */
  notes: string[]
  /** How near another sprite is in the world (higher: shown first). */
  kin: (other: Sprite) => number
  /** Where it sits among its kind (a skill's profession, path and branch): a capped category takes from each group in turn. */
  group: string
  /** A sprite that must not be shown with this one whatever it looks like (another state of the same thing). */
  sibling: (other: Sprite) => boolean
  lines: string[]
}

function fixtureSprites(onto: ReturnType<typeof buildOntology>, drop: (why: string, what: string) => void): { all: number; named: Sprite[] } {
  const byRect = new Map<string, { file: string; x: number; y: number; w: number; h: number; keys: string[] }>()
  for (const m of readFileSync(CATALOG, 'utf8').matchAll(/'(fixture:[a-z0-9_]+)':\s*\{\s*base:\s*px\('(lsw\/Fixtures\/[^']+\.png)',\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+)/g)) {
    const [, key, file, x, y, w, h] = m
    const id = `${file}@${x},${y},${w},${h}`
    byRect.set(id, { file, x: +x, y: +y, w: +w, h: +h, keys: [...(byRect.get(id)?.keys ?? []), key] })
  }
  const types = Object.values(onto.types) as { id: string; name?: unknown; sprite?: string; tags?: string[] }[]
  const named: Sprite[] = []
  for (const f of [...byRect.values()].sort((a, b) => a.file.localeCompare(b.file) || a.x - b.x)) {
    // the type that names the picture most plainly (the shortest id) stands for it
    const type = types.filter((t) => t.sprite && f.keys.includes(t.sprite)).sort((a, b) => a.id.length - b.id.length || a.id.localeCompare(b.id))[0]
    if (!type) { drop('no type of the world uses it', f.file); continue }
    const raster = cut(loadPng(join(ASSETS, f.file)), f.x, f.y, f.w, f.h)
    const title = textOf(type.name as never) || type.id.split('/').pop()!
    const path = type.id.split('/')
    const category = f.w === 16 && f.h === 16 ? 'fixture-tile' : f.w === 16 ? 'fixture-tall' : 'fixture-wide'
    const by = drawnBy(f.file), own = pyNote(f.file)
    named.push({
      category, name: kebab(type.sprite!.split(':')[1]), title, type: type.id, system: path[1] ?? 'fixture', tags: [...path.slice(1, 3)], raster,
      kind: category === 'fixture-tile' ? 'a fixture of the world, one 16x16 tile' : category === 'fixture-tall' ? 'a fixture of the world, one tile wide and taller than a tile' : 'a fixture of the world, wider than one tile',
      notes: [...(own ? [own] : []), ...(by?.header ? [by.header] : [])],
      kin: (o) => common(o.type, type.id) * 10 + (o.raster.w === f.w && o.raster.h === f.h ? 1 : 0),
      group: '', sibling: () => false,
      lines: [
        `The game needs a ${f.w}x${f.h} pixel picture of **${title}** (type \`${type.id}\`: ${path.slice(0, -1).join(' > ')}${type.tags?.length ? `; tags: ${type.tags.join(', ')}` : ''}). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. ${f.h > 16 || f.w > 16 ? `Its picture is ${f.w / 16 === 1 ? 'one tile' : `${f.w / 16} tiles`} wide and ${f.h} pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.` : 'Its picture fills one tile at most.'}`,
      ],
    })
  }
  return { all: byRect.size, named }
}

function skillSprites(drop: (why: string, what: string) => void): { all: number; named: Sprite[] } {
  interface Skill { id: string; branch: string; icon?: string; profession?: string; path?: string; name: { en: string }; doc?: { en: string } }
  const byPicture = new Map<string, Skill>()
  for (const s of SKILLS as unknown as Skill[]) {
    const key = s.icon ?? s.id
    const had = byPicture.get(key)
    if (existsSync(join(ASSETS, 'lsw/skills', `${key}.png`)) && (!had || s.id.length < had.id.length)) byPicture.set(key, s)
  }
  const named: Sprite[] = []
  const base = (k: string) => k.replace(/-plus$/, '')
  for (const [key, s] of [...byPicture].sort(([a], [b]) => a.localeCompare(b))) {
    const raster = loadPng(join(ASSETS, 'lsw/skills', `${key}.png`))
    const note = skillNote(key)
    if (!note) { drop('its generator does not say what the emblem shows', key); continue }
    const where = [s.profession, s.path, s.branch].filter(Boolean).join(' > ')
    named.push({
      category: 'skill', name: key, title: s.name.en, type: `skill/${s.id}`, system: s.branch, tags: [s.branch, ...(s.profession ? [s.profession] : [])], raster,
      kind: 'the emblem of a skill in the skill tree',
      notes: [note],
      kin: (o) => { const t = byPicture.get(o.name); return t ? (t.path && t.path === s.path ? 4 : 0) + (t.profession && t.profession === s.profession ? 2 : 0) + (t.branch === s.branch ? 1 : 0) : 0 },
      // a skill and its stronger form share an emblem's design
      group: where, sibling: (o) => base(o.name) === base(key),
      lines: [
        `The game needs a ${raster.w}x${raster.h} pixel emblem for the skill **${s.name.en}** (\`${s.id}\`; ${where}). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.`,
        ...(s.doc?.en ? ['', `What the skill does: ${plain(s.doc.en)}`] : []),
      ],
    })
  }
  return { all: byPicture.size, named }
}

function buildSprites(o: BuildOptions, room: number): Part {
  const dropped: Record<string, string[]> = {}
  const drop = (why: string, what: string) => { (dropped[why] ??= []).push(what) }
  const fixtures = fixtureSprites(buildOntology(), drop), skills = skillSprites(drop)
  const named = [...fixtures.named, ...skills.named]
  // the bounds are measured on hard-edged pixel art on a clear ground: the rest is another kind of picture
  const clean = named.filter((s) => onGround(s.raster, HARD, true) || (drop('not hard-edged pixel art on a clear ground (half-transparent pixels, or over 90% of the frame drawn)', `${s.category}/${s.name}`), false))
  const classes = new Map<string, Sprite[]>()
  for (const s of clean) classes.set(s.category, [...(classes.get(s.category) ?? []), s])
  for (const [c, list] of classes) if (list.length < MIN_CLASS) { for (const s of list) drop(`its class has fewer than ${MIN_CLASS} pictures`, `${c}/${s.name}`); classes.delete(c) }
  const inClass = [...classes.values()].flat()
  const calibration: Record<string, unknown> = {}
  const measures = new Map<string, Measured>()
  for (const [c, list] of classes) {
    const m = measured(list.map((s) => s.raster), HARD)
    measures.set(c, m)
    const sizes = [...new Set(list.map((s) => `${s.raster.w}x${s.raster.h}`))].sort()
    calibration[c] = { pictures: m.n, sizes, drawn_share: m.drawn.map(round3), colours: m.colours, largest_part: m.largest.map(round3), rules_at: `${list[0].raster.w}x${list[0].raster.h}`, rules: rulesFor(m, list[0].raster.w, list[0].raster.h, HARD) }
  }
  // the skill tree's emblems are many: a fixed number of them, in turn from each profession, path and branch
  const kept = new Map<string, Sprite[]>()
  for (const [c, list] of classes) {
    if (c !== 'skill') { kept.set(c, list); continue }
    const byPath = new Map<string, Sprite[]>()
    // a skill's stronger form shares its emblem's design: within a group it comes after every skill of its own
    for (const s of [...list].sort((a, b) => Number(a.name.endsWith('-plus')) - Number(b.name.endsWith('-plus')) || a.name.localeCompare(b.name))) byPath.set(s.group, [...(byPath.get(s.group) ?? []), s])
    kept.set(c, inTurn(byPath).slice(0, SKILL_CAP))
  }
  const candidates = inTurn(kept)
  const good = candidates.filter((s) => holds(s.raster, rulesFor(measures.get(s.category)!, s.raster.w, s.raster.h, HARD)) || (drop('fails its own program checks', `${s.category}/${s.name}`), false))
  const tasks: string[] = []
  for (const s of good) {
    if (tasks.length >= room) break
    const rules = rulesFor(measures.get(s.category)!, s.raster.w, s.raster.h, HARD)
    // a picture that is nearly the one asked for (a recolour, another state of it) would give the answer away: not shown
    const shown = classes.get(s.category)!.filter((g) => g !== s && !s.sibling(g) && !near(g.raster, s.raster, HARD)).sort((a, b) => s.kin(b) - s.kin(a) || spread(s.name + a.name) - spread(s.name + b.name) || a.name.localeCompare(b.name)).slice(0, SHOWN)
    const id = `sprite-${s.category}-${s.name}`
    const card: ArtScorecard = {
      split: 'sprite', category: s.category, type: s.type, name: s.title, pictures: [s.name], rules,
      brief: `A ${rules.w}x${rules.h} pixel picture of "${s.title}" (${s.kind}) for a 2D role-playing game, in the style of the game's other pictures of that kind.${s.notes[0] && s.category === 'skill' ? ` The emblem is meant to show: ${s.notes[0]}` : ''}`,
      rubric: spriteRubric(s.title, s.kind), pass: 1,
    }
    const instruction = [
      `# Draw ${s.category === 'skill' ? 'the skill emblem' : 'the fixture'}: ${s.title}`,
      '',
      ...s.lines,
      '',
      ...(s.notes.length ? [s.category === 'skill' ? 'What the authors meant the emblem to show:' : 'What the authors wrote where they drew it (the note may cover other pictures drawn with it):', '', ...s.notes.flatMap((n) => [quote(n), '']),] : []),
      `Read \`ART.md\` (how these pictures are drawn, the two file formats) and \`RULES.md\` (every rule and number a program checks for this picture). Look at the pictures in \`style/\`: they are other ${s.category === 'skill' ? 'skill emblems' : 'fixtures'} of the game (other things, not this one). Write your picture to \`out/${s.name}.png\`, or to \`out/${s.name}.json\` as a pixel-art record.`,
      '',
      `Your picture is first held to the rules in \`RULES.md\`: exactly ${rules.w}x${rules.h} pixels, between ${rules.minDrawn} and ${rules.maxDrawn} of them drawn, ${rules.minColours} to ${rules.maxColours} colours, and the rest of that file. A reviewer then compares it with the pictures in \`style/\` and with the game's own drawing of the same thing, which you are not shown.`,
      '',
    ].join('\n')
    const workspace: Record<string, string | Buffer> = { 'workspace/ART.md': guide(s.category === 'skill' ? 'the skill emblems' : 'the fixtures', false), 'workspace/RULES.md': rulesText(card), 'workspace/out/.gitkeep': '' }
    for (const g of shown) Object.assign(workspace, shownFiles(`workspace/style/${g.name}`, g.raster, { name: g.title, type: g.type }))
    const meta: TaskMeta = {
      id, track: 'art', system: s.system, source: 'heldout', difficulty: rules.w * rules.h > 256 ? 'hard' : 'medium', commit: o.commit, tags: ['sprite', s.category, `${rules.w}x${rules.h}`, ...s.tags],
      artifacts: ['/app/out'], agentTimeout: 900, verifierTimeout: 300, judge: true, network: 'no-network',
    }
    writeTask({
      meta, instruction, dockerfile: DOCKERFILE(o.commit), environment: workspace,
      solve: solveSh(['mkdir -p out', `cp "\${SOLUTION_DIR:-/solution}/${s.name}.png" out/${s.name}.png`]),
      solution: { [`${s.name}.png`]: toPng(s.raster) },
      tests: { 'scorecard.json': JSON.stringify(card, null, 1) + '\n', [`reference/${s.name}.png`]: toPng(s.raster) },
    }, o.root)
    tasks.push(id)
  }
  const per = (xs: Sprite[]) => Object.fromEntries([...new Set(xs.map((s) => s.category))].sort().map((c) => [c, xs.filter((s) => s.category === c).length]))
  return {
    tasks,
    funnel: [
      { stage: 'sprite: pictures the game names that are not item icons (fixture frames the catalogue cuts, skill emblems)', n: fixtures.all + skills.all },
      { stage: 'sprite: that a type of the world uses, or whose generator says what the emblem shows', n: named.length },
      { stage: 'sprite: that are hard-edged pixel art on a clear ground', n: clean.length },
      { stage: `sprite: in a class of at least ${MIN_CLASS} such pictures`, n: inClass.length },
      { stage: `sprite: kept (every fixture; ${SKILL_CAP} skill emblems, in turn from each branch of the tree)`, n: candidates.length },
      { stage: 'sprite: that pass the program checks themselves (tasks)', n: good.length },
    ],
    notes: { tasks: per(good), in_class: per(inClass), calibration, dropped },
  }
}

// ---------------------------------------------------------------- sets: several pictures that must agree

interface PictureSet {
  category: string
  name: string
  title: string
  type: string
  system: string
  tags: string[]
  kind: string
  /** The pictures in order, each with what it is. */
  pictures: { name: string; what: string; raster: Raster }[]
  chains: string[][]
  lines: string[]
  /** How near another set is (higher: shown first). */
  kin: (other: PictureSet) => number
}

interface SetCategory {
  id: string
  reading: Reading
  hard: boolean
  cyclic: boolean
  distinct: SetRules['distinct']
  /** The overlap and the change of area between pictures that follow one another are held to the authors' range. */
  sequence: boolean
  what: string
  each: (s: PictureSet) => string
  order: (s: PictureSet) => { id: string; ask: string }
}

/** The crops' three stages (client crops.ts: lsw/Crops/<crop>/<stage>.png, 16x24), with what the authors asked of each. */
function cropSets(): PictureSet[] {
  const doc = readFileSync(CROP_DOC, 'utf8')
  const asked = new Map<string, Record<string, string>>()
  for (const m of doc.matchAll(/### (\w+)\n\n```text\n([\s\S]*?)\n```/g)) {
    const part = (label: string) => plain(new RegExp(`${label}: ([^]*?)(?= (?:Sprout|Young|Mature|Harvest|Seed pouch):|$)`).exec(m[2])?.[1] ?? '')
    asked.set(m[1], { sprout: part('Sprout'), young: part('Young'), ripe: part('Mature') })
  }
  const more = readFileSync(join(ART_SRC, 'crops-more.ts'), 'utf8')
  const baseOf = Object.fromEntries([...(/const BASE = \{([^}]*)\}/.exec(more)?.[1] ?? '').matchAll(/(\w+): '(\w+)'/g)].map((m) => [m[1], m[2]]))
  const hex = (rgb: string) => `#${rgb.split(',').map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`
  const SHAPE: Record<string, string> = { root: 'a tapering root', round: 'a round root', head: 'a pale head between two leaves', melon: 'a striped melon', cob: 'a cob', berries: 'a cluster of berries', heart: 'a heart-shaped berry', pepper: 'a pepper', drop: 'a drop-shaped fruit' }
  const HABIT: Record<string, string> = { leafy: 'leafy', sprawl: 'sprawling', climb: 'climbing' }
  const derived = new Map<string, { habit: string; base: string; ripe: string }>()
  for (const m of more.matchAll(/\{ id: '(\w+)', habit: '(\w+)', shape: '(\w+)', light: \[([\d, ]+)\], dark: \[([\d, ]+)\](?:, accent: \[([\d, ]+)\])?/g)) {
    derived.set(m[1], { habit: HABIT[m[2]] ?? m[2], base: baseOf[m[2]], ripe: `the young plant carrying its produce: ${SHAPE[m[3]] ?? m[3]}, ${hex(m[4])} in the light and ${hex(m[5])} in the shade${m[6] ? `, with ${hex(m[6])} for its accent` : ''}, rimmed in a dark ink.` })
  }
  const wheat = headerOf({ file: 'wheat.ts', text: readFileSync(join(ART_SRC, 'wheat.ts'), 'utf8') })
  const crops = [...(VEGETABLE_CROPS as unknown as { id: string; en: string }[]).map((c) => ({ id: c.id, title: c.en })), { id: 'wheat', title: 'Wheat' }]
  const out: PictureSet[] = []
  for (const c of crops.sort((a, b) => a.id.localeCompare(b.id))) {
    const stages = CROP_STAGES as readonly string[]
    if (!stages.every((s) => existsSync(join(ASSETS, 'lsw/Crops', c.id, `${s}.png`)))) continue
    const d = derived.get(c.id), own = asked.get(c.id), base = d && asked.get(d.base)
    // wheat's three stages are named in one line of its generator's header: "a tuft of shoots, a stand of green blades, ripe gold heads ..."
    const listed = c.id === 'wheat' ? /: (a [^,:.]+), (a [^,:.]+), ([^,:.]+)\./.exec(wheat.replace(/\n/g, ' ')) : null
    const named: Record<string, string> = listed ? { sprout: listed[1], young: listed[2], ripe: listed[3] } : {}
    const what = (stage: string) => own?.[stage] || (d && stage === 'ripe' ? d.ripe : base?.[stage]) || named[stage] || { sprout: 'the first shoots', young: 'the plant half grown, nothing to harvest yet', ripe: 'the plant ready for harvest' }[stage]!
    out.push({
      category: 'crop', name: c.id, title: c.title, type: `fixture/crop/${c.id}`, system: 'crop', tags: ['crop', 'stages'], kind: 'crop growing through its stages',
      pictures: stages.map((s) => ({ name: s, what: what(s), raster: loadPng(join(ASSETS, 'lsw/Crops', c.id, `${s}.png`)) })),
      chains: [[...stages]],
      lines: [
        `The game's farm shows a crop on its tile in three pictures, one for each stage of its growth: \`sprout\`, \`young\`, \`ripe\`. Draw the three for **${c.title}** (type \`fixture/crop/${c.id}\`). Each is 16x24 pixels: the plant is rooted at the middle of the bottom edge, the base of its tile, and grows up over the tile behind it.`,
        ...(d ? ['', `The authors drew this crop as one of their ${d.habit} crops: its sprout and its young plant have that habit, and its ripe plant shows its own produce.`] : c.id === 'wheat' ? ['', 'What the authors wrote where they drew it:', '', quote(wheat)] : []),
      ],
      // a crop the authors drew whole (not on another's young plant) shows more of the style
      kin: (o) => (asked.has(o.name) || o.name === 'wheat' ? 1 : 0),
    })
  }
  return out
}

/** The main line's gear sets (content sets.ts; tools/src/art/sets.ts: lsw/Items/Sets/<set>/<slot>.png, 16x16 a piece). */
function gearSets(): PictureSet[] {
  interface Piece { slot: string; form: string; en: string; text?: string }
  interface Def { id: string; en: string; look?: string; chapter?: string; palette?: string[]; pieces: Piece[] }
  const out: PictureSet[] = []
  for (const s of [...(MAIN_SETS as unknown as Def[])].sort((a, b) => a.id.localeCompare(b.id))) {
    const file = (p: Piece) => join(ASSETS, 'lsw/Items/Sets', s.id, `${p.slot}.png`)
    if (!s.pieces.length || !s.pieces.every((p) => existsSync(file(p))) || new Set(s.pieces.map((p) => p.slot)).size !== s.pieces.length) continue
    const [main, shade, trim, light] = s.palette ?? []
    out.push({
      category: 'gear', name: s.id, title: s.en, type: `gearset/${s.id}`, system: 'gear', tags: ['gear', ...(s.chapter ? [s.chapter] : [])], kind: 'gear set, a 16x16 icon for each of its pieces',
      pictures: s.pieces.map((p) => ({ name: p.slot, what: `${p.en} (${p.form.split('/').pop()!.replace(/_/g, ' ')}, worn on the ${p.slot})${p.text ? `. ${plain(p.text)}` : ''}`, raster: loadPng(file(p)) })),
      chains: [],
      lines: [
        `The game needs a 16x16 pixel icon for each of the ${s.pieces.length} pieces of the gear set **${s.en}** (\`${s.id}\`${s.look ? `; its look: ${s.look}` : ''}). The pieces of one set are found apart and worn together, so they must read as one set: the authors drew every piece of a set in the same few colours.`,
        ...(main ? ['', `The set's colours, as its definition gives them: main ${main}, its shade ${shade}, trim ${trim}, highlight ${light}, with an outline darker than the shade.`] : []),
      ],
      kin: (o) => o.pictures.filter((p) => s.pieces.some((q) => q.slot === p.name)).length,
    })
  }
  return out
}

/**
 * The creature sheets the authors drew whole (tools/src/art/creatures.ts, animals.ts): four directions, four steps of
 * the walk, 16x16 a frame. Each note is put together from the comments of the section that draws the creature.
 */
const WALKS: { id: string; dir: string; sprite: string; title: string; note: string }[] = [
  { id: 'zombie', dir: 'Creature/Zombie', sprite: 'creature:zombie', title: 'zombie', note: 'One of the dead in a pilgrim\'s rags.' },
  { id: 'stone-golem', dir: 'Creature/StoneGolem', sprite: 'creature:golem', title: 'stone golem', note: 'A golem of stone. Each part is drawn on its own in its middle tone, lit from the top left and shaded to the bottom right, so an arm or a head reads apart from the body.' },
  { id: 'ice-golem', dir: 'Creature/IceGolem', sprite: 'creature:golem:ice_golem', title: 'ice golem', note: 'A golem of ice: the golem\'s body, in ice.' },
  { id: 'crab', dir: 'Creature/Crab', sprite: 'creature:crab', title: 'giant crab', note: 'The giant crab. It walks sideways: one look every way.' },
  { id: 'storm-wisp', dir: 'Creature/StormWisp', sprite: 'creature:wisp', title: 'storm wisp', note: 'A ball of lightning with a crackling tail. It floats: no walk, a slow rise and fall, and its tail crackles anew every frame. A spark leaps off it, here or there. Two dark eyes look where it goes (none seen from behind, one from its side).' },
  { id: 'bog-wisp', dir: 'Creature/BogWisp', sprite: 'creature:wisp:bog_wisp', title: 'bog wisp', note: 'A wisp of the bog, green. It floats: no walk, a slow rise and fall, and its tail flickers anew every frame.' },
  { id: 'cow', dir: 'Animal/Cow', sprite: 'creature:cow', title: 'cow', note: 'The meadow\'s cow. Its side view is seen from the left. The walk is a bob: the body lifts by a pixel on the step.' },
  { id: 'chicken', dir: 'Animal/Chicken', sprite: 'creature:chicken', title: 'chicken', note: 'The meadow\'s chicken. The walk is a bob: the body lifts by a pixel on the step.' },
  // the sheep has no generator in tools/src/art: its name is all the repository says of it
  { id: 'sheep', dir: 'Animal/Sheep', sprite: 'creature:sheep', title: 'sheep', note: '' },
]
const DIRECTIONS = ['down', 'up', 'left', 'right']
const FACING: Record<string, string> = { down: 'facing the viewer', up: 'seen from behind', left: 'facing left', right: 'facing right' }

function walkSets(onto: ReturnType<typeof buildOntology>): PictureSet[] {
  const types = Object.values(onto.types) as { id: string; sprite?: string }[]
  const out: PictureSet[] = []
  for (const c of WALKS) {
    const path = join(ASSETS, 'lsw', c.dir, 'SpriteSheet.png')
    if (!existsSync(path)) continue
    const sheet = loadPng(path)
    if (sheet.w !== 64 || sheet.h !== 64) continue
    const type = types.filter((t) => t.sprite === c.sprite).sort((a, b) => a.id.length - b.id.length)[0]?.id ?? `actor/creature/${c.id}`
    out.push({
      category: 'walk', name: c.id, title: c.title, type, system: 'creature', tags: ['creature', 'animation'], kind: 'creature walking, four steps in each of four directions',
      pictures: DIRECTIONS.flatMap((d, col) => [0, 1, 2, 3].map((step) => ({ name: `${d}-${step + 1}`, what: `${FACING[d]}, step ${step + 1} of 4`, raster: cut(sheet, col * 16, step * 16, 16, 16) }))),
      chains: DIRECTIONS.map((d) => [1, 2, 3, 4].map((n) => `${d}-${n}`)),
      lines: [
        `The game moves a creature over its tiles with a sheet of sixteen 16x16 frames: four directions (\`down\` is facing the viewer, \`up\` is seen from behind, \`left\`, \`right\`), and for each the four steps of its walk, played in a loop. Draw the sixteen for the **${c.title}** (type \`${type}\`).`,
        ...(c.note ? ['', 'From the authors\' notes where they drew it:', '', quote(c.note)] : []),
      ],
      kin: () => 0,
    })
  }
  return out
}

const SET_CATEGORIES: SetCategory[] = [
  {
    id: 'crop', reading: SOFT, hard: false, cyclic: false, distinct: 'all', sequence: true, what: 'the crops',
    each: (s) => `Would a player recognise the last picture as a ripe ${s.title.toLowerCase()}, and the first two as the same plant younger?`,
    order: () => ({ id: 'stages', ask: 'Do the pictures of image 1 read as one plant growing, in this order: a sprout, a young plant, the ripe plant, each larger than the one before and rooted in the same spot at the bottom of its picture?' }),
  },
  {
    id: 'gear', reading: HARD, hard: true, cyclic: false, distinct: 'all', sequence: false, what: 'the gear sets',
    each: (s) => `Does each picture read as the piece it is named for: ${s.pictures.map((p) => `${p.name} (${p.what.split(' (')[0]})`).join(', ')}?`,
    order: (s) => ({ id: 'pieces', ask: `Are the ${s.pictures.length} pictures of image 1 ${s.pictures.length} different pieces of gear, each for its own part of the body, and none a copy of another with a detail changed?` }),
  },
  {
    id: 'walk', reading: HARD, hard: true, cyclic: true, distinct: 'chain', sequence: true, what: 'the creature sheets',
    each: (s) => `Would a player recognise the creature as a ${s.title}, in each of the four rows (facing the viewer, seen from behind, facing left, facing right)?`,
    order: () => ({ id: 'motion', ask: 'In each row of image 1, do the four frames read as steps of one movement played in a loop: the creature keeps its place, size and shape while a part of it moves, and no frame jumps or changes the creature?' }),
  },
]

/** What the authors' sets of a category measure against each other, and the rules that follow from it. */
function setRulesFor(cat: SetCategory, sets: PictureSet[], rules: PictureRules): { measured: Record<string, unknown>; rulesOf: (s: PictureSet) => SetRules } {
  const k = cat.reading
  const shares = new Map<string, number[]>()
  const colours: number[] = [], overlaps: number[] = [], differs: number[] = []
  const ratios: number[][] = []
  for (const s of sets) {
    const pics = Object.fromEntries(s.pictures.map((p) => [p.name, p.raster]))
    const names = s.pictures.map((p) => p.name)
    for (const n of names) shares.set(n, [...(shares.get(n) ?? []), sharedPalette(pics[n], names.filter((x) => x !== n).map((x) => pics[x]), k)])
    const all = new Set<number>()
    for (const n of names) for (const c of census(pics[n], k).colours) all.add(c)
    colours.push(all.size)
    const follow = links({ chains: s.chains, cyclic: cat.cyclic } as SetRules)
    for (const l of follow) {
      overlaps.push(compare(pics[l.a], pics[l.b], k).silhouette)
      ;(ratios[l.link] ??= []).push(census(pics[l.b], k).drawn / census(pics[l.a], k).drawn)
    }
    const pairs = cat.distinct === 'all' ? names.flatMap((a, x) => names.slice(x + 1).map((b) => ({ a, b }))) : follow
    for (const p of pairs) differs.push(compare(pics[p.a], pics[p.b], k).differ)
  }
  const minShared = Object.fromEntries([...shares].map(([n, xs]) => [n, floor2(Math.min(...xs) * 0.9)]))
  const maxColours = Math.max(...colours) + Math.max(1, Math.round(Math.max(...colours) * 0.1))
  const minOverlap = cat.sequence && overlaps.length ? floor2(Math.min(...overlaps) * 0.9) : undefined
  const area = cat.sequence && ratios.length ? ratios.map((xs): [number, number] => [floor2(Math.min(...xs) * 0.9), ceil2(Math.max(...xs) * 1.1)]) : undefined
  const minDiffer = Math.max(1, Math.floor(Math.min(...differs) * 0.5))
  return {
    measured: {
      sets: sets.length,
      shared_palette: Object.fromEntries([...shares].map(([n, xs]) => [n, range(xs).map(round3)])),
      colours_over_a_set: range(colours),
      ...(overlaps.length && { overlap_of_consecutive: range(overlaps).map(round3), area_ratio_by_link: ratios.map((xs) => range(xs).map(round3)) }),
      pixels_differing: range(differs),
      rules: { minShared, maxColours, minOverlap, area, distinct: cat.distinct, minDiffer },
      size: `${rules.w}x${rules.h}`,
    },
    rulesOf: (s) => ({
      chains: s.chains, cyclic: cat.cyclic,
      minShared: Object.fromEntries(s.pictures.map((p) => [p.name, minShared[p.name] ?? 0])),
      maxColours, ...(minOverlap !== undefined && { minOverlap }), ...(area && { area }), distinct: cat.distinct, minDiffer,
    }),
  }
}

function buildSets(o: BuildOptions, room: number): Part {
  const dropped: Record<string, string[]> = {}
  const drop = (why: string, what: string) => { (dropped[why] ??= []).push(what) }
  const onto = buildOntology()
  const source: Record<string, PictureSet[]> = { crop: cropSets(), gear: gearSets(), walk: walkSets(onto) }
  const calibration: Record<string, unknown> = {}
  const ready = new Map<string, { set: PictureSet; card: ArtScorecard; shown: PictureSet[] }[]>()
  let all = 0, drawn = 0, shownEnough = 0, good = 0, own = 0
  const perCategory: Record<string, number> = {}
  for (const cat of SET_CATEGORIES) {
    const sets = source[cat.id]
    all += sets.length
    const k = cat.reading
    // the picture rules are measured on every picture of every set of the category that is a thing on a clear ground
    const clean = sets.filter((s) => s.pictures.every((p) => p.raster.w === s.pictures[0].raster.w && p.raster.h === s.pictures[0].raster.h && onGround(p.raster, k, cat.hard)) || (drop('a picture of it is not a drawing on a clear ground at the set\'s size', `${cat.id}/${s.name}`), false))
    drawn += clean.length
    if (clean.length < MIN_CLASS) { for (const s of clean) drop(`its category has fewer than ${MIN_CLASS} sets`, `${cat.id}/${s.name}`); continue }
    const { w, h } = clean[0].pictures[0].raster
    const m = measured(clean.flatMap((s) => s.pictures.map((p) => p.raster)), k)
    const rules = rulesFor(m, w, h, k)
    const cross = setRulesFor(cat, clean, rules)
    calibration[cat.id] = { pictures: m.n, drawn_share: m.drawn.map(round3), colours: m.colours, largest_part: m.largest.map(round3), faint_share: m.faint.map(round3), picture_rules: rules, ...cross.measured }
    const list: { set: PictureSet; card: ArtScorecard; shown: PictureSet[] }[] = []
    const seenShapes = new Set<string>()
    for (const s of clean) {
      // a set is shown only when no picture of it is nearly a picture asked for: the authors reuse drawings across sets
      // (a crop's sprout, a helm's shape in another set's colours), and a reused drawing is the answer
      const shown = clean.filter((e) => e !== s && !e.pictures.some((p) => s.pictures.some((q) => near(p.raster, q.raster, k)))).sort((a, b) => s.kin(b) - s.kin(a) || a.name.localeCompare(b.name)).slice(0, SETS_SHOWN)
      if (shown.length < MIN_SETS_SHOWN) { drop(`fewer than ${MIN_SETS_SHOWN} other sets can be shown without showing a drawing of its own`, `${cat.id}/${s.name}`); continue }
      shownEnough++
      const set = cross.rulesOf(s)
      const names = s.pictures.map((p) => p.name)
      const pics = Object.fromEntries(s.pictures.map((p) => [p.name, p.raster]))
      const failing = [...(s.pictures.every((p) => holds(p.raster, rules)) ? [] : ['a picture rule']), ...setFindings(names, pics, rules, set).findings.filter((f) => !f.ok).map((f) => f.id)]
      if (failing.length) { drop(`fails its own program checks (${failing.join(', ')})`, `${cat.id}/${s.name}`); continue }
      good++
      // the authors recolour drawings across sets (the ice golem is the stone golem in blue, an armour set is its slot
      // templates in four colours): a set that brings no silhouette of its own asks for what an earlier task asked
      const shapes = s.pictures.map((p) => outline(p.raster, k))
      if (shapes.every((m) => seenShapes.has(m))) { drop('every silhouette of it is one an earlier set of the category has (a recolour)', `${cat.id}/${s.name}`); continue }
      for (const m of shapes) seenShapes.add(m)
      own++
      perCategory[cat.id] = (perCategory[cat.id] ?? 0) + 1
      const card: ArtScorecard = {
        split: 'set', category: cat.id, type: s.type, name: s.title, pictures: names, rules, set,
        brief: `${names.length} pictures, ${rules.w}x${rules.h} pixels each, of one ${s.kind}: "${s.title}", for a 2D role-playing game, in the style of the game's other sets of that kind. In order: ${s.pictures.map((p) => `${p.name} (${p.what.split('. ')[0]})`).join('; ')}.`,
        rubric: setRubric(s.title, s.kind.split(',')[0], cat.each(s), cat.order(s)), pass: 1,
      }
      list.push({ set: s, card, shown })
    }
    ready.set(cat.id, list)
  }
  const tasks: string[] = []
  for (const { set: s, card, shown } of inTurn(ready)) {
    if (tasks.length >= room) break
    const rules = card.rules!, cross = card.set!
    const cat = SET_CATEGORIES.find((c) => c.id === s.category)!
    const id = `set-${s.category}-${s.name}`
    const instruction = [
      `# Draw a set: ${s.title} (${s.pictures.length} pictures)`,
      '',
      ...s.lines,
      '',
      'The pictures, and what each is:',
      '',
      ...s.pictures.map((p) => `- \`out/${p.name}.png\`: ${p.what}`),
      '',
      `Read \`ART.md\` (how these pictures are drawn, the two file formats) and \`RULES.md\` (every rule and number a program checks: for each picture, and for the pictures against each other). \`style/\` holds ${shown.length} other complete sets of the same kind from the game, a folder to a set (other ${cat.id === 'crop' ? 'crops' : cat.id === 'gear' ? 'sets' : 'creatures'}, not this one). Write each picture to \`out/<name>.png\`, or to \`out/<name>.json\` as a pixel-art record.`,
      '',
      `The pictures are first held to the rules in \`RULES.md\`. Each is exactly ${rules.w}x${rules.h} pixels with ${rules.minDrawn} to ${rules.maxDrawn} of them drawn. Then they are held to each other: a shared palette (at most ${cross.maxColours} colours over the set)${cross.minOverlap !== undefined ? `, pictures that follow one another overlapping by at least ${cross.minOverlap.toFixed(2)} and changing in drawn area within a stated range` : ''}, and ${cross.distinct === 'all' ? 'no two pictures' : 'no two pictures that follow one another'} the same. A reviewer then compares the set with the sets in \`style/\` and with the game's own drawing of the same set, which you are not shown.`,
      '',
    ].join('\n')
    const workspace: Record<string, string | Buffer> = { 'workspace/ART.md': guide(cat.what, true), 'workspace/RULES.md': rulesText(card), 'workspace/out/.gitkeep': '' }
    for (const e of shown) for (const p of e.pictures) Object.assign(workspace, shownFiles(`workspace/style/${e.name}/${p.name}`, p.raster, { set: e.title, picture: p.name, what: p.what.split('. ')[0] }))
    const meta: TaskMeta = {
      id, track: 'art', system: s.system, source: 'heldout', difficulty: 'hard', commit: o.commit, tags: ['set', s.category, `${rules.w}x${rules.h}`, `${s.pictures.length}-pictures`, ...s.tags.filter((t) => t !== s.category)],
      artifacts: ['/app/out'], agentTimeout: 1800, verifierTimeout: 300, judge: true, network: 'no-network',
    }
    writeTask({
      meta, instruction, dockerfile: DOCKERFILE(o.commit), environment: workspace,
      solve: solveSh(['mkdir -p out', ...s.pictures.map((p) => `cp "\${SOLUTION_DIR:-/solution}/${p.name}.png" out/${p.name}.png`)]),
      solution: Object.fromEntries(s.pictures.map((p) => [`${p.name}.png`, toPng(p.raster)])),
      tests: { 'scorecard.json': JSON.stringify(card, null, 1) + '\n', ...Object.fromEntries(s.pictures.map((p) => [`reference/${p.name}.png`, toPng(p.raster)])) },
    }, o.root)
    tasks.push(id)
  }
  return {
    tasks,
    funnel: [
      { stage: 'set: sets of pictures the game names (a crop\'s stages, a gear set\'s pieces, a creature\'s walk)', n: all },
      { stage: 'set: whose every picture is a drawing on a clear ground, at one size', n: drawn },
      { stage: `set: with at least ${MIN_SETS_SHOWN} other sets to show that hold no drawing of its own`, n: shownEnough },
      { stage: 'set: that pass every program check themselves, picture by picture and against each other', n: good },
      { stage: 'set: that bring a silhouette no earlier set has, so no task is a recolour of another (tasks)', n: own },
    ],
    notes: { tasks: perCategory, candidates: Object.fromEntries(Object.entries(source).map(([c, v]) => [c, v.length])), calibration, dropped },
  }
}

export async function build(o: ArtBuildOptions): Promise<BuildReport> {
  const splits = o.splits ?? ['icon', 'sprite', 'set']
  const parts: Record<ArtSplit, (room: number) => Part> = { icon: (room) => buildIcons(o, room), sprite: (room) => buildSprites(o, room), set: (room) => buildSets(o, room) }
  const tasks: string[] = []
  const funnel: BuildReport['funnel'] = []
  const notes: Record<string, unknown> = {}
  // the icons first, then the sprites, then the sets: a limited build fills in that order
  for (const split of ['icon', 'sprite', 'set'] as const) {
    if (!splits.includes(split)) continue
    const part = parts[split](o.limit ? Math.max(0, o.limit - tasks.length) : Infinity)
    tasks.push(...part.tasks)
    funnel.push(...part.funnel)
    notes[split] = part.notes
  }
  return { track: 'art', tasks, funnel, notes }
}
