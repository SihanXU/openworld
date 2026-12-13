// Art tasks, made from the game's own drawn icons (docs/bench.md §4.4): each 16x16 item icon the catalogue names
// is taken out and becomes a task when it passes the program checks itself. The agent is shown the nearest other
// icons of the set, never the one asked for.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { textOf } from '@openworld/engine'
import { buildOntology } from '@openworld-game/content'
import { REPO, agentStage, baseStage, solveSh, writeTask, type TaskMeta } from '../task.ts'
import type { BuildOptions, BuildReport } from '../harness.ts'
import { loadPng, measure, overlap, type Raster } from '../image.ts'
import { ICON, artRubric, type ArtScorecard } from '../tracks/art.ts'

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

export async function build(o: BuildOptions): Promise<BuildReport> {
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
    if (o.limit && tasks.length >= o.limit) break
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
    track: 'art', tasks,
    funnel: [
      { stage: '16x16 icons the catalogue names', n: files.size },
      { stage: 'that a type of the world uses', n: icons.length },
      { stage: 'that pass the program checks themselves (tasks)', n: good.length },
    ],
  }
}
