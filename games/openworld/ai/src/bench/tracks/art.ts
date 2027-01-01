// The art track: the agent draws pictures for the game, in the style of the pictures it is shown.
//
// A task is something the game's authors drew, taken out. Three splits share this module, and the scorecard says
// which one a task is of:
//
//   icon    one 16x16 item icon (out/icon.png);
//   sprite  one picture that is not an item icon: a fixture of the world, a skill's emblem (out/<name>.png), at the
//           size the game uses it, held to bounds measured on the authors' pictures of its category;
//   set     several pictures that must agree: a crop's growth stages, the pieces of a gear set, a creature's walk
//           (out/<name>.png each). Beyond the rules for each picture, the pictures are held to each other: a shared
//           palette, the overlap and the change of area from one stage or frame to the next, no two the same.
//
// A program checks what a program can. A vision-language model then answers a short checklist with the authors'
// drawing beside the submission. The reward needs both; without a judge the grade is pending, and its program
// checks still stand.

import { cpSync, existsSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { census, compare, enlarge, loadPicture, loadPng, measure, moved, overlap, row, sharedPalette, stack, toPng, type Raster, type Reading } from '../image.ts'
import { judgeChecks, type JudgeQuestion } from '../judge.ts'
import { gradeOf, type Check, type Grade, type Task } from '../task.ts'
import type { BreakCase, GradeInput } from '../harness.ts'

/** The icon rules a program holds a picture to (ART.md says them to the agent; the numbers bound the game's own icons). */
export const ICON = { size: 16, minOpaque: 24, maxOpaque: 224, maxColours: 12, minLargest: 0.85, maxCopy: 0.9 }

export type Split = 'icon' | 'sprite' | 'set'

/** What a program holds one picture of a sprite or set task to. The builder measures the bounds on the authors' pictures of the category. */
export interface PictureRules {
  w: number
  h: number
  /** The alpha from which a pixel counts as drawn (255: the category is hard-edged). */
  solid: number
  /** Colours are counted after each channel is divided by this and rounded down (1: exact colours). */
  quant: number
  /** The most pixels that are neither clear nor drawn, as a share of the pixels that are not clear (0: none). */
  maxFaint: number
  minDrawn: number
  maxDrawn: number
  minColours: number
  maxColours: number
  /** The least share of the drawn pixels in the largest connected part. */
  minLargest: number
  /** A picture is a copy of one it was shown when this share of the pixels drawn in either is drawn in both in the same colour. */
  maxCopy: number
}

/** What a program holds the pictures of a set to, against each other. */
export interface SetRules {
  /** Lines of pictures that follow one another (the stages of a crop, the steps of a walk in one direction). */
  chains: string[][]
  /** The last picture of a chain is followed by its first (a walk loops). */
  cyclic: boolean
  /** For each picture, the least share of its drawn pixels whose colour is also drawn in another picture of the set. */
  minShared: Record<string, number>
  /** The most colours over all the pictures together. */
  maxColours: number
  /** The least silhouette overlap (IoU) of two pictures that follow one another. */
  minOverlap?: number
  /** For each link of a chain, the range of the drawn area of the later picture over the earlier one's. */
  area?: [number, number][]
  /** Which pictures must differ: every two, or only those that follow one another. */
  distinct: 'all' | 'chain'
  /** The least number of pixels by which they must differ. */
  minDiffer: number
}

export interface ArtScorecard {
  type: string
  name: string
  brief: string
  rubric: JudgeQuestion[]
  /** The share of the checklist a submission must pass. */
  pass: number
  /** Absent on a task built before the splits: an icon. */
  split?: Split
  category?: string
  /** The pictures asked for, in order: out/<name>.png or out/<name>.json each. */
  pictures?: string[]
  rules?: PictureRules
  set?: SetRules
}

export const artRubric = (name: string): JudgeQuestion[] => [
  { id: 'recognizable', basis: 'instruction', ask: `Image 1 is the submitted icon, enlarged. Would a player recognise it as "${name}"? Image 3 is one accepted drawing of it; the submission need not match it, only be as readable.` },
  { id: 'style', basis: 'art_bible#style', ask: 'Image 2 shows icons of the set this one joins. Does image 1 belong with them: the same pixel scale, the same use of a darker outline and one or two shades per material, colours of the same muted family?' },
  { id: 'silhouette', basis: 'art_bible#silhouette', ask: 'Is image 1 one object with a clear outer shape on an empty ground, without a frame, a badge, a backdrop or lettering?' },
  { id: 'craft', basis: 'art_bible#craft', ask: 'Is image 1 a deliberate drawing: no stray pixels, no noise, no parts that read as an accident?' },
]

/** The checklist of a sprite task: is it the thing, is it of its category, is it only the thing, is it deliberate. */
export const spriteRubric = (name: string, kind: string): JudgeQuestion[] => [
  { id: 'recognizable', basis: 'instruction', ask: `Image 1 is the submitted picture, enlarged. Would a player recognise it as "${name}" (${kind})? Image 3 is the game's own drawing of it; the submission need not match it, only be as readable.` },
  { id: 'style', basis: 'art_bible#style', ask: `Image 2 shows other pictures of the same kind from the game (${kind}). Does image 1 belong with them: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family?` },
  { id: 'subject', basis: 'art_bible#silhouette', ask: 'Does image 1 show only the thing asked for, on an empty ground, without a frame, a badge, a backdrop or lettering?' },
  { id: 'craft', basis: 'art_bible#craft', ask: 'Is image 1 a deliberate drawing: no stray pixels, no noise, no parts that read as an accident?' },
]

/** The checklist of a set task. `sequence` asks what the order of the pictures must show, and differs by category. */
export const setRubric = (name: string, kind: string, each: string, sequence: { id: string; ask: string }): JudgeQuestion[] => [
  { id: 'recognizable', basis: 'instruction', ask: `Image 1 is the submitted set, enlarged, in the order the brief lists the pictures. ${each} Image 2 is the game's own drawing of the same set in the same order; the submission need not match it, only be as readable.` },
  { id: 'one-thing', basis: 'art_bible#set', ask: `Do the pictures of image 1 read as one ${kind} ("${name}"): the same colours used for the same materials, the same scale, the same weight of outline and way of shading in every picture, as they do in image 2?` },
  { ...sequence, basis: 'art_bible#set' },
  { id: 'style', basis: 'art_bible#style', ask: 'Image 3 shows other complete sets of the same kind from the game, one set to a block. Does image 1 belong with them: the same pixel scale, the same use of outline and shades, colours of the same family?' },
  { id: 'craft', basis: 'art_bible#craft', ask: 'Is every picture of image 1 a deliberate drawing: no stray pixels, no noise, no picture that is empty, cut off or an accident?' },
]

const readJson = <T,>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T
const styleOf = (work: string): { name: string; raster: Raster }[] =>
  existsSync(join(work, 'style')) ? readdirSync(join(work, 'style')).filter((f) => f.endsWith('.png')).sort().map((f) => ({ name: f, raster: loadPng(join(work, 'style', f)) })) : []

interface Shown { name: string; raster: Raster }
/** Every picture under style/, with the folders of example sets (style/<set>/<picture>.png) walked too. */
function shownIn(work: string): Shown[] {
  const out: Shown[] = []
  const walk = (dir: string, rel: string) => {
    for (const f of readdirSync(dir).sort()) {
      const p = join(dir, f)
      if (statSync(p).isDirectory()) walk(p, `${rel}${f}/`)
      else if (f.endsWith('.png')) try { out.push({ name: `${rel}${f}`, raster: loadPng(p) }) } catch { /* a file that is not a picture shows nothing */ }
    }
  }
  if (existsSync(join(work, 'style'))) walk(join(work, 'style'), '')
  return out
}

/** The pictures a judge is shown for a submission: it enlarged, the set it joins, the authors' drawing. */
export const judgeImages = (raster: Raster, style: Raster[], reference: Raster) => [
  { label: 'the submitted icon, enlarged 16 times', png: toPng(enlarge(raster, 16)) },
  { label: 'icons of the same set, enlarged 8 times', png: toPng(row(style.slice(0, 6).map((s) => enlarge(s, 8)))) },
  { label: 'one accepted drawing of the thing asked for, enlarged 16 times', png: toPng(enlarge(reference, 16)) },
]

const PENDING = 'the checklist needs a judge model (BENCH_JUDGE_URL, BENCH_JUDGE_KEY, BENCH_JUDGE_MODEL)'

/** The end of every split's grade: the program checks hold, so the checklist decides, and without a judge the grade is pending. */
async function judged(i: GradeInput, card: ArtScorecard, checks: Check[], metrics: Record<string, number>, images: () => { label: string; png: Buffer }[]): Promise<Grade> {
  if (!checks.every((c) => c.ok)) return gradeOf(checks, metrics)
  if (!i.judge) return { ...gradeOf(checks, metrics, PENDING), reward: 0 }
  const verdict = await i.judge.judge({ brief: card.brief, images: images(), rubric: card.rubric })
  const j = judgeChecks(verdict)
  const g = gradeOf([...checks, ...j.checks], { ...metrics, judge: Number(j.score.toFixed(3)) })
  // the program checks all hold here: the reward is the checklist's, at the scorecard's bar
  return { ...g, reward: j.score >= card.pass ? 1 : 0 }
}

async function gradeIcon(i: GradeInput, card: ArtScorecard): Promise<Grade> {
  const reference = loadPng(join(i.tests, 'reference.png'))
  const { raster, error } = loadPicture(join(i.work, 'out', 'icon'))
  const checks: Check[] = [{ id: 'file', ok: !!raster, basis: 'instruction', observed: error ?? 'read' }]
  if (!raster) return gradeOf(checks)
  checks.push({ id: 'size', ok: raster.w === ICON.size && raster.h === ICON.size, basis: 'instruction', observed: `${raster.w}x${raster.h}` })
  if (!checks[1].ok) return gradeOf(checks)
  const m = measure(raster)
  const style = styleOf(i.work)
  const copied = style.map((s) => ({ name: s.name, same: overlap(raster, s.raster).identical })).sort((a, b) => b.same - a.same)[0]
  checks.push(
    { id: 'alpha', ok: m.soft === 0, basis: 'art_bible#alpha', observed: `${m.soft} half-transparent pixel(s)` },
    { id: 'ground', ok: m.opaque >= ICON.minOpaque && m.opaque <= ICON.maxOpaque, basis: 'art_bible#silhouette', observed: `${m.opaque} of 256 pixels drawn` },
    { id: 'palette', ok: m.colours >= 2 && m.colours <= ICON.maxColours, basis: 'art_bible#palette', observed: `${m.colours} colour(s)` },
    { id: 'connected', ok: m.largest >= ICON.minLargest, basis: 'art_bible#silhouette', observed: `largest part is ${(m.largest * 100).toFixed(0)}% of the drawing` },
    { id: 'original', ok: !copied || copied.same < ICON.maxCopy, basis: 'universal', observed: copied ? `${(copied.same * 100).toFixed(0)}% the same as ${copied.name}` : 'no icons were shown' },
  )
  const metrics: Record<string, number> = { colours: m.colours, opaque: m.opaque, silhouette_iou: Number(overlap(raster, reference).silhouette.toFixed(3)) }
  return judged(i, card, checks, metrics, () => judgeImages(raster, style.map((s) => s.raster), reference))
}

// ---------------------------------------------------------------- sprites and sets: rules measured on the authors' pictures

const reading = (r: PictureRules): Reading => ({ solid: r.solid, quant: r.quant })
const pct = (x: number) => `${Math.round(x * 100)}%`

interface Finding { id: string; basis: Check['basis']; ok: boolean; observed: string }

/** One picture of the right size against its rules: the five checks an icon has, with the task's own numbers. */
function pictureFindings(raster: Raster, rules: PictureRules, shown: Shown[]): Finding[] {
  const k = reading(rules)
  const c = census(raster, k)
  const copied = shown.filter((s) => s.raster.w === raster.w && s.raster.h === raster.h).map((s) => ({ name: s.name, same: compare(raster, s.raster, k).same })).sort((a, b) => b.same - a.same)[0]
  return [
    { id: 'alpha', basis: 'art_bible#alpha', ok: c.faint <= rules.maxFaint * (c.faint + c.drawn), observed: `${c.faint} half-transparent pixel(s) beside ${c.drawn} drawn` },
    { id: 'ground', basis: 'art_bible#silhouette', ok: c.drawn >= rules.minDrawn && c.drawn <= rules.maxDrawn, observed: `${c.drawn} of ${raster.w * raster.h} pixels drawn` },
    { id: 'palette', basis: 'art_bible#palette', ok: c.colours.size >= rules.minColours && c.colours.size <= rules.maxColours, observed: `${c.colours.size} colour(s)` },
    { id: 'connected', basis: 'art_bible#silhouette', ok: c.largest >= rules.minLargest, observed: `largest part is ${pct(c.largest)} of the drawing` },
    { id: 'original', basis: 'universal', ok: !copied || copied.same < rules.maxCopy, observed: copied ? `${pct(copied.same)} of what is drawn is the same as ${copied.name}` : 'no picture of this size was shown' },
  ]
}

/** The scale at which a picture of this size is shown to a judge: whole pixels, about `target` across. */
const scaleFor = (w: number, target: number) => Math.max(2, Math.min(16, Math.floor(target / (w + 2))))

async function gradeSprite(i: GradeInput, card: ArtScorecard): Promise<Grade> {
  const rules = card.rules!, name = card.pictures![0]
  const reference = loadPng(join(i.tests, 'reference', `${name}.png`))
  const { raster, error } = loadPicture(join(i.work, 'out', name))
  const checks: Check[] = [{ id: 'file', ok: !!raster, basis: 'instruction', observed: error ?? 'read' }]
  if (!raster) return gradeOf(checks)
  checks.push({ id: 'size', ok: raster.w === rules.w && raster.h === rules.h, basis: 'instruction', observed: `${raster.w}x${raster.h}` })
  if (!checks[1].ok) return gradeOf(checks)
  const shown = shownIn(i.work)
  checks.push(...pictureFindings(raster, rules, shown))
  const c = census(raster, reading(rules))
  const metrics: Record<string, number> = { colours: c.colours.size, drawn: c.drawn, silhouette_iou: Number(compare(raster, reference, reading(rules)).silhouette.toFixed(3)) }
  const s = scaleFor(rules.w, 320)
  return judged(i, card, checks, metrics, () => [
    { label: `the submitted picture, enlarged ${s} times`, png: toPng(enlarge(raster, s)) },
    { label: 'other pictures of the same kind from the game', png: toPng(row(shown.slice(0, 6).map((x) => enlarge(x.raster, scaleFor(x.raster.w, 160))))) },
    { label: `the game's own drawing of the thing asked for, enlarged ${s} times`, png: toPng(enlarge(reference, s)) },
  ])
}

/** The pairs of pictures that follow one another, with the place of each pair in its chain. */
export function links(set: SetRules): { a: string; b: string; link: number }[] {
  const out: { a: string; b: string; link: number }[] = []
  for (const chain of set.chains) {
    for (let k = 0; k + 1 < chain.length; k++) out.push({ a: chain[k], b: chain[k + 1], link: k })
    if (set.cyclic && chain.length > 2) out.push({ a: chain[chain.length - 1], b: chain[0], link: chain.length - 1 })
  }
  return out
}

/** The pictures of a set against each other. Every picture is of the rules' size here. */
export function setFindings(names: string[], pics: Record<string, Raster>, rules: PictureRules, set: SetRules): { findings: Finding[]; metrics: Record<string, number> } {
  const k = reading(rules)
  const drawn = Object.fromEntries(names.map((n) => [n, census(pics[n], k)]))
  // a shared palette: each picture keeps to colours the others use, and the set as a whole to a few
  const shares = names.map((n) => ({ n, share: sharedPalette(pics[n], names.filter((o) => o !== n).map((o) => pics[o]), k), need: set.minShared[n] ?? 0 }))
  const all = new Set<number>()
  for (const n of names) for (const c of drawn[n].colours) all.add(c)
  const offPalette = shares.filter((s) => s.share < s.need).sort((a, b) => (a.share - a.need) - (b.share - b.need))[0]
  const findings: Finding[] = [{
    id: 'set:palette', basis: 'art_bible#set', ok: !offPalette && all.size <= set.maxColours,
    observed: offPalette ? `${offPalette.n} shares ${pct(offPalette.share)} of its drawing's colours with the others (at least ${pct(offPalette.need)})` : `${all.size} colour(s) over the set (at most ${set.maxColours}); least shared ${pct(Math.min(...shares.map((s) => s.share)))}`,
  }]
  const pairs = links(set).map((l) => ({ ...l, ...compare(pics[l.a], pics[l.b], k), ratio: drawn[l.a].drawn ? drawn[l.b].drawn / drawn[l.a].drawn : 0 }))
  if (set.minOverlap !== undefined) {
    const worst = [...pairs].sort((a, b) => a.silhouette - b.silhouette)[0]
    findings.push({ id: 'set:overlap', basis: 'art_bible#set', ok: !worst || worst.silhouette >= set.minOverlap, observed: worst ? `${worst.a} and ${worst.b} overlap ${worst.silhouette.toFixed(2)} (at least ${set.minOverlap.toFixed(2)})` : 'no pictures follow one another' })
  }
  if (set.area) {
    const off = pairs.find((p) => { const [lo, hi] = set.area![p.link] ?? [0, Infinity]; return p.ratio < lo || p.ratio > hi })
    findings.push({ id: 'set:area', basis: 'art_bible#set', ok: !off, observed: off ? `${off.b} draws ${off.ratio.toFixed(2)} times the pixels of ${off.a} (between ${set.area[off.link][0].toFixed(2)} and ${set.area[off.link][1].toFixed(2)})` : 'every change of drawn area is in range' })
  }
  const mustDiffer = set.distinct === 'all' ? names.flatMap((a, x) => names.slice(x + 1).map((b) => ({ a, b }))) : links(set)
  const nearest = mustDiffer.map((p) => ({ ...p, differ: compare(pics[p.a], pics[p.b], k).differ })).sort((a, b) => a.differ - b.differ)[0]
  findings.push({ id: 'set:distinct', basis: 'art_bible#set', ok: !nearest || nearest.differ >= set.minDiffer, observed: nearest ? `${nearest.a} and ${nearest.b} differ in ${nearest.differ} pixel(s) (at least ${set.minDiffer})` : 'one picture' })
  return { findings, metrics: { set_colours: all.size, least_shared: Number(Math.min(...shares.map((s) => s.share)).toFixed(3)), ...(pairs.length && { least_overlap: Number(Math.min(...pairs.map((p) => p.silhouette)).toFixed(3)) }) } }
}

/** A set as a judge sees it: a chain to a row (or all in one row), every picture enlarged by the same whole number. */
function sheet(names: string[], pics: Record<string, Raster>, chains: string[][]): Raster {
  const rows = (chains.length ? chains : [names]).map((r) => r.filter((n) => pics[n])).filter((r) => r.length)
  const widest = Math.max(1, ...rows.map((r) => r.reduce((n, x) => n + pics[x].w + 2, 0)))
  const s = Math.max(2, Math.min(12, Math.floor(960 / widest)))
  return stack(rows.map((r) => row(r.map((n) => enlarge(pics[n], s)))))
}

async function gradeSet(i: GradeInput, card: ArtScorecard): Promise<Grade> {
  const rules = card.rules!, set = card.set!, names = card.pictures!
  const loaded = names.map((n) => ({ n, ...loadPicture(join(i.work, 'out', n)) }))
  const unread = loaded.filter((p) => !p.raster)
  const checks: Check[] = [{ id: 'file', ok: !unread.length, basis: 'instruction', observed: unread.length ? `${unread.map((p) => `${p.n}: ${p.error}`).join('; ')}`.slice(0, 200) : `${names.length} pictures read` }]
  if (unread.length) return gradeOf(checks)
  const pics = Object.fromEntries(loaded.map((p) => [p.n, p.raster!]))
  const wrong = names.filter((n) => pics[n].w !== rules.w || pics[n].h !== rules.h)
  checks.push({ id: 'size', ok: !wrong.length, basis: 'instruction', observed: wrong.length ? wrong.map((n) => `${n} is ${pics[n].w}x${pics[n].h}`).join('; ').slice(0, 200) : `all ${rules.w}x${rules.h}` })
  if (wrong.length) return gradeOf(checks)
  const shown = shownIn(i.work)
  // each picture's own rules: a check fails when any picture fails it, and names the first that does
  const per = names.map((n) => ({ n, findings: pictureFindings(pics[n], rules, shown) }))
  for (const f of per[0].findings) {
    const bad = per.map((p) => ({ n: p.n, f: p.findings.find((x) => x.id === f.id)! })).filter((p) => !p.f.ok)
    checks.push({ id: f.id, basis: f.basis, ok: !bad.length, observed: bad.length ? `${bad[0].n}: ${bad[0].f.observed}${bad.length > 1 ? ` (and ${bad.length - 1} more)` : ''}` : `all ${names.length} pictures` })
  }
  const cross = setFindings(names, pics, rules, set)
  checks.push(...cross.findings)
  const reference = Object.fromEntries(names.map((n) => [n, loadPng(join(i.tests, 'reference', `${n}.png`))]))
  const k = reading(rules)
  const metrics: Record<string, number> = { pictures: names.length, ...cross.metrics, silhouette_iou: Number((names.reduce((s, n) => s + compare(pics[n], reference[n], k).silhouette, 0) / names.length).toFixed(3)) }
  return judged(i, card, checks, metrics, () => {
    // the example sets, one to a block: style/<set>/<picture>.png
    const groups = new Map<string, Record<string, Raster>>()
    for (const s of shown) { const [g, f] = s.name.split('/'); if (f) groups.set(g, { ...groups.get(g), [f.replace(/\.png$/, '')]: s.raster }) }
    const examples = [...groups.values()].slice(0, 3).map((g) => sheet(Object.keys(g).sort((a, b) => (names.indexOf(a) + 1 || 99) - (names.indexOf(b) + 1 || 99) || a.localeCompare(b)), g, set.chains.every((c) => c.every((n) => g[n])) ? set.chains : []))
    return [
      { label: `the submitted set, enlarged: ${names.join(', ')}${set.chains.length > 1 ? ' (one row to a direction)' : ''}`, png: toPng(sheet(names, pics, set.chains)) },
      { label: 'the game\'s own drawing of the same set, in the same order', png: toPng(sheet(names, reference, set.chains)) },
      { label: 'other complete sets of the same kind from the game, one set to a block', png: toPng(stack(examples)) },
    ]
  })
}

export async function grade(i: GradeInput): Promise<Grade> {
  const card = readJson<ArtScorecard>(join(i.tests, 'scorecard.json'))
  return card.split === 'sprite' ? gradeSprite(i, card) : card.split === 'set' ? gradeSet(i, card) : gradeIcon(i, card)
}

/** environment/workspace/ is the agent's starting directory as it is. */
export function workspace(env: string, out: string): void {
  cpSync(join(env, 'workspace'), out, { recursive: true })
}

// ---------------------------------------------------------------- the rules as the agent reads them

/**
 * RULES.md of a sprite or set task: every number the program checks, written from the scorecard's own rules, so
 * what the agent is told and what the verifier holds it to cannot drift apart.
 */
export function rulesText(card: ArtScorecard): string {
  const r = card.rules!, names = card.pictures!, area = r.w * r.h
  const many = card.split === 'set'
  const files = names.map((n) => `\`out/${n}.png\``).join(', ')
  const lines = [
    `# Rules a program checks: ${card.name}`,
    '',
    many
      ? `The ${names.length} pictures are ${files}. A program holds each of them, and then the set as a whole, to the rules below before a reviewer sees them. The numbers bound the game's own pictures of this kind (${card.category}).`
      : `The picture is ${files}. A program holds it to the rules below before a reviewer sees it. The numbers bound the game's own pictures of this kind (${card.category}).`,
    '',
    many ? '## Each picture' : '## The picture',
    '',
    `- File: 8-bit RGBA PNG, not interlaced. A pixel-art record (\`out/<name>.json\`, see \`ART.md\`) is read where there is no PNG of that name.`,
    `- Size: exactly ${r.w}x${r.h} pixels${many ? ', every picture' : ''}.`,
    r.solid === 255
      ? '- Alpha: every pixel is fully transparent or fully opaque. A pixel is drawn when it is opaque.'
      : `- Alpha: a pixel is drawn when its alpha is ${r.solid} or more. Of the pixels that are not fully transparent, at most ${pct(r.maxFaint)} may be fainter than that.`,
    `- Ground: between ${r.minDrawn} and ${r.maxDrawn} of the ${area} pixels are drawn. The rest is transparent: no frame, no backdrop.`,
    `- Palette: between ${r.minColours} and ${r.maxColours} colours among the drawn pixels${r.quant > 1 ? `, counted after each of red, green and blue is divided by ${r.quant} and rounded down (so tones that run into one another count once)` : ''}.`,
    `- Silhouette: the largest connected part (pixels that touch, corners included) holds at least ${pct(r.minLargest)} of the drawn pixels.`,
    `- Your own drawing: a copy of a picture in \`style/\` is refused. A picture is a copy when ${pct(r.maxCopy)} or more of the pixels drawn in it or in the shown picture are drawn in both, in the same colour.`,
    '',
  ]
  const s = card.set
  if (many && s) {
    const arrow = (c: string[]) => `${c.join(', then ')}${s.cyclic ? `, then ${c[0]} again` : ''}`
    lines.push('## The pictures against each other', '')
    lines.push(`- Shared palette: for each picture, the share of its drawn pixels whose colour${r.quant > 1 ? ' (rounded as above)' : ''} is also drawn in at least one other picture of the set: ${names.map((n) => `${n} at least ${pct(s.minShared[n] ?? 0)}`).join(', ')}. All the pictures together use at most ${s.maxColours} colours.`)
    if (s.chains.length) lines.push(`- Order: the pictures follow one another in ${s.chains.length > 1 ? `${s.chains.length} lines` : 'one line'}: ${s.chains.map(arrow).join('; ')}.`)
    if (s.minOverlap !== undefined) lines.push(`- Overlap: two pictures that follow one another keep their place. The pixels drawn in both are at least ${s.minOverlap.toFixed(2)} of the pixels drawn in either.`)
    if (s.area) lines.push(`- Change of area: the drawn pixels of a picture, divided by those of the picture before it, lie ${s.area.map(([lo, hi], k) => `between ${lo.toFixed(2)} and ${hi.toFixed(2)} from the ${ordinal(k + 1)} picture of a line to ${s.cyclic && k === s.area!.length - 1 ? 'the first again' : `the ${ordinal(k + 2)}`}`).join(', ')}.`)
    lines.push(`- Distinct: ${s.distinct === 'all' ? 'any two pictures of the set' : 'two pictures that follow one another'} differ in at least ${s.minDiffer} of the ${area} pixels.`, '')
  }
  return lines.join('\n')
}

const ordinal = (n: number) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][n - 1] ?? `${n}th`

// ---------------------------------------------------------------- ways to spoil the reference

const redraw = (work: string, f: (r: Raster) => Raster, name = 'icon') => { const p = join(work, 'out', `${name}.png`); writeFileSync(p, toPng(f(loadPng(p)))) }
const each = (r: Raster, f: (x: number, y: number, px: Uint8Array) => void): Raster => {
  const rgba = new Uint8Array(r.rgba)
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) f(x, y, rgba.subarray((y * r.w + x) * 4, (y * r.w + x) * 4 + 4))
  return { ...r, rgba }
}

function iconBreaks(): BreakCase[] {
  return [
    { id: 'removed', expect: 'file', apply: (w) => unlinkSync(join(w, 'out', 'icon.png')) },
    { id: 'not-a-png', expect: 'file', apply: (w) => writeFileSync(join(w, 'out', 'icon.png'), 'icon') },
    { id: 'enlarged', expect: 'size', apply: (w) => redraw(w, (r) => enlarge(r, 2, [0, 0, 0], 0)) },
    { id: 'faded', expect: 'alpha', apply: (w) => redraw(w, (r) => each(r, (_x, _y, px) => { if (px[3]) px[3] = 128 })) },
    { id: 'backdrop', expect: 'ground', apply: (w) => redraw(w, (r) => each(r, (_x, _y, px) => { if (!px[3]) px.set([40, 60, 90, 255]) })) },
    { id: 'blank', expect: 'ground', apply: (w) => redraw(w, (r) => each(r, (_x, _y, px) => px.set([0, 0, 0, 0]))) },
    { id: 'gradient', expect: 'palette', apply: (w) => redraw(w, (r) => each(r, (x, y, px) => { if (px[3]) px.set([(px[0] + x * 7) % 256, (px[1] + y * 11) % 256, (px[2] + x * y) % 256, 255]) })) },
    { id: 'scattered', expect: 'connected', apply: (w) => redraw(w, (r) => each(r, (x, y, px) => { px.set(x % 3 === 0 && y % 3 === 0 ? [60, 50, 40, 255] : [0, 0, 0, 0]) })) },
    { id: 'copied', expect: 'original', apply: (w) => { const s = readdirSync(join(w, 'style')).filter((f) => f.endsWith('.png')).sort()[0]; cpSync(join(w, 'style', s), join(w, 'out', 'icon.png')) } },
  ]
}

/** Every drawn pixel in a colour of its own: as many colours as the reading can tell apart. */
const rainbow = (rules: PictureRules) => (r: Raster): Raster => {
  const levels = Math.max(2, Math.min(8, Math.floor(256 / rules.quant))), step = Math.floor(256 / levels)
  let n = 0
  return each(r, (_x, _y, px) => { if (px[3] >= rules.solid) { px.set([(n % levels) * step, (Math.floor(n / levels) % levels) * step, (Math.floor(n / levels / levels) % levels) * step, 255]); n++ } })
}
/**
 * Every colour turned into another (no two into the same one): the drawing keeps its shape and its number of colours,
 * and loses its palette. Of a few such turns, the one that leaves it least of the other pictures' colours.
 */
const RECOLOURS: ((c: number[]) => number[])[] = [
  ([r, g, b]) => [255 - b, 255 - r, 255 - g],
  ([r, g, b]) => [b, r, g],
  ([r, g, b]) => [g, b, r],
  ([r, g, b]) => [255 - r, g, 255 - b],
  ([r, g, b]) => [r, 255 - g, 255 - b],
]
const recolour = (r: Raster, others: Raster[], k: Reading): Raster =>
  RECOLOURS.map((turn) => each(r, (_x, _y, px) => { if (px[3]) px.set(turn([px[0], px[1], px[2]])) })).map((t) => ({ t, shared: sharedPalette(t, others, k) })).sort((a, b) => a.shared - b.shared)[0].t
const flipped = (r: Raster): Raster => moved(r, (x, y) => [x, r.h - 1 - y])

/** The ways to spoil one picture that an icon has, on a picture of a sprite or set task (its rules give the numbers). */
function pictureBreaks(name: string, rules: PictureRules, env: string): BreakCase[] {
  const file = (w: string) => join(w, 'out', `${name}.png`)
  // a copy is only refused against a shown picture of the same size: without one, there is nothing to copy
  const sameSize = shownIn(env).filter((s) => s.raster.w === rules.w && s.raster.h === rules.h)[0]
  return [
    { id: 'removed', expect: 'file', apply: (w) => unlinkSync(file(w)) },
    { id: 'not-a-png', expect: 'file', apply: (w) => writeFileSync(file(w), 'picture') },
    { id: 'enlarged', expect: 'size', apply: (w) => redraw(w, (r) => enlarge(r, 2, [0, 0, 0], 0), name) },
    { id: 'faded', expect: 'alpha', apply: (w) => redraw(w, (r) => each(r, (_x, _y, px) => { if (px[3]) px[3] = Math.floor(rules.solid / 2) }), name) },
    { id: 'backdrop', expect: 'ground', apply: (w) => redraw(w, (r) => each(r, (_x, _y, px) => { if (px[3] < rules.solid) px.set([40, 60, 90, 255]) }), name) },
    { id: 'blank', expect: 'ground', apply: (w) => redraw(w, (r) => each(r, (_x, _y, px) => px.set([0, 0, 0, 0])), name) },
    { id: 'rainbow', expect: 'palette', apply: (w) => redraw(w, rainbow(rules), name) },
    { id: 'scattered', expect: 'connected', apply: (w) => redraw(w, (r) => each(r, (x, y, px) => { px.set(x % 3 === 0 && y % 3 === 0 ? [60, 50, 40, 255] : [0, 0, 0, 0]) }), name) },
    ...(sameSize ? [{ id: 'copied', expect: 'original', apply: (w: string) => cpSync(join(w, 'style', sameSize.name), file(w)) }] : []),
  ]
}

/**
 * The ways to spoil a set that only the pictures held against each other can catch: each leaves every picture a
 * well-formed drawing of the right size, and breaks what the pictures owe one another.
 */
function setBreaks(card: ArtScorecard, env: string): BreakCase[] {
  const rules = card.rules!, set = card.set!, names = card.pictures!
  const k = reading(rules)
  const file = (w: string, n: string) => join(w, 'out', `${n}.png`)
  const chain = set.chains[0]
  const [first, second] = chain ?? names
  // the picture the palette rule holds hardest: recoloured, it has the furthest to fall
  const strict = [...names].sort((a, b) => (set.minShared[b] ?? 0) - (set.minShared[a] ?? 0))[0]
  const out: BreakCase[] = [
    { id: 'recoloured', expect: 'set:palette', apply: (w) => redraw(w, (r) => recolour(r, names.filter((n) => n !== strict).map((n) => loadPng(file(w, n))), k), strict) },
    { id: 'twin', expect: 'set:distinct', apply: (w) => cpSync(file(w, first), file(w, second)) },
  ]
  // a picture of another set in this one's place, upside down so that it is no copy of what was shown: the palette
  // tells it apart where the category's sets each keep a palette of their own
  const foreign = shownIn(env).filter((s) => s.raster.w === rules.w && s.raster.h === rules.h)[0]
  if (foreign && Math.min(...names.map((n) => set.minShared[n] ?? 0)) >= 0.5) out.push({ id: 'foreign', expect: 'set:palette', apply: (w) => writeFileSync(file(w, second), toPng(flipped(loadPng(join(w, 'style', foreign.name))))) })
  if (chain && set.area && !set.cyclic) out.push({ id: 'out-of-order', expect: 'set:area', apply: (w) => { const a = readFileSync(file(w, chain[0])), b = readFileSync(file(w, chain[chain.length - 1])); writeFileSync(file(w, chain[0]), b); writeFileSync(file(w, chain[chain.length - 1]), a) } })
  if (chain && set.minOverlap !== undefined) out.push({
    id: 'jumped', expect: 'set:overlap',
    apply: (w) => {
      // the same drawing moved off its place: turned, or shifted by half the frame. Of the moves that leave it a
      // well-formed picture, the one that leaves it least on the picture before it (else the least of all)
      const before = loadPng(file(w, first)), r = loadPng(file(w, second))
      const half = (dx: number, dy: number) => (x: number, y: number): [number, number] => [(x + dx) % r.w, (y + dy) % r.h]
      const moves: ((x: number, y: number) => [number, number])[] = [
        (x, y) => [x, r.h - 1 - y], (x, y) => [r.w - 1 - x, r.h - 1 - y],
        ...(r.w === r.h ? [(x: number, y: number): [number, number] => [y, x], (x: number, y: number): [number, number] => [r.h - 1 - y, x], (x: number, y: number): [number, number] => [y, r.w - 1 - x]] : []),
        half(r.w >> 1, 0), half(0, r.h >> 1), half(r.w >> 1, r.h >> 1),
      ]
      const tried = moves.map((m) => moved(r, m)).map((t) => ({ t, sound: pictureFindings(t, rules, []).every((f) => f.ok), on: compare(before, t, k).silhouette })).sort((a, b) => a.on - b.on)
      const best = (tried.find((x) => x.sound && x.on < set.minOverlap!) ?? tried[0]).t
      writeFileSync(file(w, second), toPng(best))
    },
  })
  return out
}

export function breaks(task: Task): BreakCase[] {
  const card = readJson<ArtScorecard>(join(task.dir, 'tests', 'scorecard.json'))
  if (card.split !== 'sprite' && card.split !== 'set') return iconBreaks()
  const env = join(task.dir, 'environment', 'workspace')
  const one = pictureBreaks(card.pictures![0], card.rules!, env)
  return card.split === 'set' ? [...one, ...setBreaks(card, env)] : one
}
