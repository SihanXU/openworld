// The art track: the agent draws a picture for the game, in the style of the pictures it is shown.
//
// A task is one of the game's own icons taken out: the agent is told what the thing is, given the icon rules
// (ART.md) and a few icons of the same set, and writes out/icon.png (or out/icon.json, the engine's pixel-art
// record). A program checks what a program can: the format, the transparent ground, the palette, one connected
// silhouette, and that it is not a copy of an icon it was shown. A vision-language model then answers a short
// checklist against the authors' icon and the set (is it the thing, is it of the set). The reward needs both;
// without a judge the grade is pending, and its program checks still stand.

import { cpSync, existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { enlarge, loadPicture, loadPng, measure, overlap, row, toPng, type Raster } from '../image.ts'
import { judgeChecks, type JudgeQuestion } from '../judge.ts'
import { gradeOf, type Check, type Grade, type Task } from '../task.ts'
import type { BreakCase, GradeInput } from '../harness.ts'

/** The icon rules a program holds a picture to (ART.md says them to the agent; the numbers bound the game's own icons). */
export const ICON = { size: 16, minOpaque: 24, maxOpaque: 224, maxColours: 12, minLargest: 0.85, maxCopy: 0.9 }

export interface ArtScorecard {
  type: string
  name: string
  brief: string
  rubric: JudgeQuestion[]
  /** The share of the checklist a submission must pass. */
  pass: number
}

export const artRubric = (name: string): JudgeQuestion[] => [
  { id: 'recognizable', basis: 'instruction', ask: `Image 1 is the submitted icon, enlarged. Would a player recognise it as "${name}"? Image 3 is one accepted drawing of it; the submission need not match it, only be as readable.` },
  { id: 'style', basis: 'art_bible#style', ask: 'Image 2 shows icons of the set this one joins. Does image 1 belong with them: the same pixel scale, the same use of a darker outline and one or two shades per material, colours of the same muted family?' },
  { id: 'silhouette', basis: 'art_bible#silhouette', ask: 'Is image 1 one object with a clear outer shape on an empty ground, without a frame, a badge, a backdrop or lettering?' },
  { id: 'craft', basis: 'art_bible#craft', ask: 'Is image 1 a deliberate drawing: no stray pixels, no noise, no parts that read as an accident?' },
]

const readJson = <T,>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T
const styleOf = (work: string): { name: string; raster: Raster }[] =>
  existsSync(join(work, 'style')) ? readdirSync(join(work, 'style')).filter((f) => f.endsWith('.png')).sort().map((f) => ({ name: f, raster: loadPng(join(work, 'style', f)) })) : []

/** The pictures a judge is shown for a submission: it enlarged, the set it joins, the authors' drawing. */
export const judgeImages = (raster: Raster, style: Raster[], reference: Raster) => [
  { label: 'the submitted icon, enlarged 16 times', png: toPng(enlarge(raster, 16)) },
  { label: 'icons of the same set, enlarged 8 times', png: toPng(row(style.slice(0, 6).map((s) => enlarge(s, 8)))) },
  { label: 'one accepted drawing of the thing asked for, enlarged 16 times', png: toPng(enlarge(reference, 16)) },
]

export async function grade(i: GradeInput): Promise<Grade> {
  const card = readJson<ArtScorecard>(join(i.tests, 'scorecard.json'))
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
  if (!checks.every((c) => c.ok)) return gradeOf(checks, metrics)
  if (!i.judge) return { ...gradeOf(checks, metrics, 'the checklist needs a judge model (BENCH_JUDGE_URL, BENCH_JUDGE_KEY, BENCH_JUDGE_MODEL)'), reward: 0 }
  const verdict = await i.judge.judge({ brief: card.brief, images: judgeImages(raster, style.map((s) => s.raster), reference), rubric: card.rubric })
  const j = judgeChecks(verdict)
  const g = gradeOf([...checks, ...j.checks], { ...metrics, judge: Number(j.score.toFixed(3)) })
  // the program checks all hold here: the reward is the checklist's, at the scorecard's bar
  return { ...g, reward: j.score >= card.pass ? 1 : 0 }
}

/** environment/workspace/ is the agent's starting directory as it is. */
export function workspace(env: string, out: string): void {
  cpSync(join(env, 'workspace'), out, { recursive: true })
}

// ---------------------------------------------------------------- ways to spoil the reference

const redraw = (work: string, f: (r: Raster) => Raster) => { const p = join(work, 'out', 'icon.png'); writeFileSync(p, toPng(f(loadPng(p)))) }
const each = (r: Raster, f: (x: number, y: number, px: Uint8Array) => void): Raster => {
  const rgba = new Uint8Array(r.rgba)
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) f(x, y, rgba.subarray((y * r.w + x) * 4, (y * r.w + x) * 4 + 4))
  return { ...r, rgba }
}

export function breaks(_task: Task): BreakCase[] {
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
