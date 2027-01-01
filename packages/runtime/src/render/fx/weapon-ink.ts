// Tiny unfiltered stamps in world pixels. Smoke grows, loses its hot colour
// and rises in world space regardless of the shooter's facing or next step.
import { facing, kick, type Motion } from './weapon-motion.ts'
import { line, rect, turn, type Point } from './weapon-pose.ts'

type Ctx = CanvasRenderingContext2D
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const round = Math.round
const ivory = '#fff6c7', gold = '#f5bf54', brass = '#a96232'
const sparks = [[13, -8], [19, 3], [7, 8], [22, -3], [10, -4], [14, 6], [21, -9]]
const clouds = [[4, -1, 6, 0], [8, 3, 5, 38], [6, -5, 4, 72], [14, -2, 5, 88], [1, 0, 3, 132]]
const flame = [
  '....r......y......',
  '.r..oyr...oo......',
  '..royyyooyo...r...',
  'ooywiwyyyoorro....',
  'iwiiiiiwyyoyyyyyrr',
  'yywiiiwwyoyorr....',
  '..oywyyoor........',
  '...ooyoor..r......',
  '..rr..yo..........',
]
const heat: Record<string, string> = { r: '#b04829', o: '#e47830', y: '#ffbe45', w: '#ffe68e', i: '#fffce3' }

// Short stagger, long enough burning tails to read all three jets together.
// The central jet reaches farther. Dark gaps between the tips preserve each bore.
function jet(g: Ctx, age: number, index: number): void {
  const side = [-1, 1, 0][index]
  const fade = clamp((age + 56 * index - 148) / 56)
  const span = [17, 15, 22][index] * (0.56 + 0.44 * clamp(age / 14)) * (1 - fade)
  const flicker = Math.floor(age / 24) + index * 3
  for (let i = 0; i < span; i++) {
    const u = i / span
    const y = side * round(i * 0.34) + (i > 8 && (i + flicker) % 9 < 3 ? side || -1 : 0)
    const spur = (i + flicker) % 7
    const thick = Math.max(0, round((1 - fade) * (u < 0.15 ? 1 : u < 0.56 ? 2 : u < 0.74 ? 1 : 0)))
    if (spur < 3 && thick && i > 2) {
      const sign = side || (i < 8 ? -1 : 1)
      rect(g, heat.r, i, y + sign * (thick + 1))
      if (spur === 1) rect(g, heat.o, i, y + sign * (thick + 2))
    }
    if (u > 0.78 && spur === 2) continue
    rect(g, u > 0.8 ? heat.o : heat.r, i, y - thick, 1, 2 * thick + 1)
    if (thick) rect(g, heat.y, i, y - thick + 1, 1, 2 * thick - 1)
    if (u < 0.7) rect(g, u < 0.46 && age < 150 ? heat.i : heat.w, i, y)
    if (u > 0.24 && u < 0.5 && age < 80) rect(g, heat.w, i, y + 1)
  }
}

function flash(g: Ctx, age: number, index: number, burst: boolean): void {
  if (age < 0 || age >= 210) return
  if (burst) jet(g, age, index)
  else if (age < 74) {
    const l = (age < 13 ? 0.68 : age < 39 ? 1 : age < 56 ? 0.63 : 0.32) * (index === 1 ? 0.8 : 1)
    for (let i = 0; i < flame.length; i++) {
      const y = (i - 4) * (index % 2 ? -1 : 1)
      for (let x = 0; x < flame[i].length; x++) {
        const col = heat[flame[i][x]]
        if (col) rect(g, col, x * l, y * (0.3 + l * 0.7))
      }
    }
  }
  // A broken pressure front spreads outward for a few frames at ignition.
  // It carries no extra projectile or damage event.
  if (age < 58 && (!burst || index === 2)) {
    const size = round((burst ? 8 : 6) * clamp(age / 22)) + 3
    for (const dir of [-1, 1]) {
      rect(g, age < 29 ? ivory : gold, size - 2, dir * (size - 1), 2)
      rect(g, age < 29 ? '#ffde86' : brass, size, dir * (size - 2))
      if (age < 38) rect(g, heat.o, size + 1, dir * size)
    }
  }
  const u = age / 210
  for (let j = 0; j < sparks.length; j++) {
    const [x, y] = sparks[(j + index) % sparks.length]
    if (u < 0.08 || u > 1 - (j % 3) * 0.18) continue
    const d = (1 - (1 - u) ** 2) * (burst ? 1.23 : 1)
    if (!burst || j % 2 === index % 2) rect(g, u > 0.6 ? '#b45832' : j % 2 ? gold : ivory, x * d, y * d, u < 0.45 ? 2 : 1)
  }
}

function cloud(g: Ctx, x: number, y: number, radius: number, alpha: number, phase: number): void {
  const r = Math.max(1, round(radius))
  g.save()
  g.globalAlpha *= alpha
  for (let i = -r; i <= r; i++) {
    const w = round(Math.sqrt(r * r - i * i) * 0.91)
    if (!w) continue
    const dx = (i + phase) % 4 === 0 ? 1 : 0
    rect(g, i > r * 0.45 ? '#706366' : i > 0 ? '#9a8e88' : '#c6bbb0', x - w + dx, y + i, w * 2)
    if (i < -r * 0.3) rect(g, '#e2d7bc', x - w + dx, y + i, w)
  }
  g.restore()
}

/** The shot travels in the viewing direction, the cloud always drifts up. */
export function smoke(g: Ctx, start: Point, dir: string, timing: Motion, t: number): void {
  const [dx, dy] = facing(dir, timing.offset)
  const age = t - timing.release
  if (age < 0) return
  const burst = timing.beats.length > 1
  for (const [i, [forward, side, r, wait]] of clouds.entries()) {
    const u = (age - wait - 21) / (burst ? 530 : 420)
    if (u <= 0 || u >= 1) continue
    const dist = forward * (1 - (1 - u) ** 3) * (burst ? 1.27 : 1) + 1
    const spread = side * u * (burst ? 1.8 : 1)
    const x = start[0] + dx * dist - dy * spread + 5 * u * u
    const y = start[1] + dy * dist + dx * spread - (10 + i) * u * u
    const density = burst ? 0.12 + 0.72 * clamp((age - 153) / 55) : 0.84
    cloud(g, x, y, r * (0.39 + 0.96 * u) * (burst ? 1.3 : 1), density * (1 - u * u), i)
  }
}

/** The hot jets stay on the gun. The separate world layer keeps only the smoke. */
export function jets(g: Ctx, start: Point, dir: string, timing: Motion, t: number): void {
  if (t < timing.release) return
  const [dx, dy] = facing(dir, timing.offset)
  const burst = timing.beats.length > 1
  g.save()
  g.translate(...start)
  turn(g, Math.atan2(dy, dx), g => {
    for (const [i, beat] of timing.beats.entries()) {
      g.save()
      const recoil = kick(t, timing)
      const bore = burst ? [-2, 2, 0][i] : 0
      if (t >= beat && t - timing.release < (burst ? 185 : 45)) {
        line(g, '#fff3a0', -round((dx ? 3 : 2) * recoil) - 1, bore - dx * round(2 * recoil), 1, bore, burst ? 1 : 2)
      }
      g.translate(0, bore)
      flash(g, t - beat, i, burst)
      g.restore()
    }
  })
  g.restore()
}

/** An upright seal, with a longer lower limb. Its highlights break into
 * motes instead of leaving a weapon arc, projectile or healing symbol. */
function stamp(g: Ctx, x: number, y: number, age: number): void {
  const u = clamp(age / 238)
  const arm = round(6 * clamp((age + 8) / 52))
  const stem = round(15 * clamp((age + 20) / 48))
  g.save()
  g.globalAlpha = 1 - clamp((u - 0.46) * 1.85)
  const cy = y - 2 - round(u * u * 3)
  for (const [colour, w] of [[brass, 5], [gold, 3], [ivory, 1]] as const) {
    const b = w >> 1
    rect(g, colour, x - b, cy - 5 - b, w, stem + b * 2)
    if (arm) rect(g, colour, x - arm - b, cy - b, 2 * (arm + b) + 1, w)
  }
  for (const side of [-1, 1]) {
    rect(g, gold, x + side * (arm - 1), cy - 2, 1, 5)
    rect(g, ivory, x + side * (arm - 1), cy - 1, 1, 3)
    const r = 8 + round(5 * u)
    line(g, gold, x + side * r, cy, x + side * (r - 3), cy - 3)
    line(g, gold, x + side * r, cy, x + side * (r - 3), cy + 3)
    rect(g, ivory, x + side * r, cy)
  }
  rect(g, '#ffffed', x - 1, cy - 1, 3, 3)
  g.restore()
  for (let i = 0; i < 6; i++) {
    if (u < 0.14 || u > 0.96 - (i % 3) * 0.06) continue
    const px = x + (i % 2 ? -1 : 1) * (3 + (i % 3) * 3 + 3 * u)
    const py = y + ((5 * i) % 11) - 2 - u * (10 + i)
    rect(g, i % 3 ? ivory : gold, px, py, 1, i % 3 || u > 0.7 ? 1 : 3)
  }
}

/** Follow the missile in a small texture, even across a whole map. Melee
 * stays at the hand, while a ranged hit finishes on the target. */
export function strokeCentre(start: Point, end: Point, timing: Motion, t: number): Point {
  if (timing.kind === 'blade' || timing.kind === 'knife') return [0, 0]
  const u = clamp((t - timing.release) / (timing.contact - timing.release))
  return [round(start[0] + (end[0] - start[0]) * u), round(start[1] + (end[1] - start[1]) * u)]
}

/** Local coordinates relative to the position at release. The gun's jets
 * and smoke have their own layers at the hand and the release point. */
export function paintAttack(g: Ctx, start: Point, end: Point, dir: string, timing: Motion, t: number, hit: boolean, tint?: string): void {
  const age = t - timing.contact
  if (t < timing.release) return
  const [dx, dy] = facing(dir, timing.offset)
  const gap = (end[0] - start[0]) * dx + (end[1] - start[1]) * dy
  const blade = timing.kind === 'blade', knife = timing.kind === 'knife'
  if (blade || knife) {
    const fade = clamp(1 - Math.abs(age - 12) / 90)
    if (fade > 0) {
      g.save()
      g.globalAlpha = fade * 0.86
      if (blade) {
        const a = Math.atan2(dy, dx) + clamp((age + 65) / 130) * 2.34 - 1.17
        for (let i = 0; i <= 19; i++) {
          const angle = a - (dx < 0 || (dx === 0 && dy < 0) ? -1 : 1) * i / 15
          const r = 16 - i * i / 108
          rect(g, i < 8 ? '#fff5ce' : '#d0dee0', r * Math.cos(angle), -13 + r * Math.sin(angle), i < 14 ? 2 : 1)
        }
      } else if (age < 46) {
        line(g, '#f1e5c0', dx * 8, dy * 8 - 13, dx * 17, dy * 17 - 13)
      }
      g.restore()
    }
  } else if (age < 0 && gap > 0) {
    const u = clamp((t - timing.release) / (timing.contact - timing.release))
    const [x, y] = strokeCentre(start, end, timing, t)
    g.save()
    g.translate(x, y)
    turn(g, Math.atan2(end[1] - start[1], end[0] - start[0]), g => {
      if (timing.kind === 'shoot') {
        rect(g, '#50302b', -15, 0, 14)
        rect(g, '#e7c47e', -15, -1, 14)
        rect(g, '#f0e2ce', -15, -2, 3, 3)
        rect(g, '#58415c', -3, -2, 3, 4)
        rect(g, tint ?? '#f4efdc', -3, -2, 2, 2)
        rect(g, tint ?? '#b8b7c5', 0, -1, 1, 2)
      } else if (timing.kind === 'recoil') {
        rect(g, '#f6b360', -Math.min(10, round(u * gap)), 0, Math.min(10, round(u * gap)))
        rect(g, '#473239', -2, -1, 3, 3)
        rect(g, tint ?? ivory, -3, -1, 3)
      } else if (timing.kind === 'point') {
        const colour = tint ?? '#ad90ed'
        rect(g, colour, -6, -1, 9, 3)
        rect(g, colour, -2, -3, 4, 7)
        rect(g, '#fffce0', -2, -1, 4, 3)
        rect(g, colour, -8, -2, 2)
        rect(g, colour, -10, 2, 2)
      } else {
        rect(g, gold, -1, -3, 2, 6)
        rect(g, ivory, 0, -2, 1, 4)
      }
    })
    g.restore()
  }
  if (!hit || age < 0 || age > 250) return
  // Facing north, adjacent bodies overlap. Let the seal rise above the near head.
  if (timing.kind === 'seal') return stamp(g, end[0], end[1] - (dir === 'up' && !timing.offset ? 10 : 0), age)
  const u = age / 180
  if (u > 1) return
  const [x, y] = end
  if (age < 60) {
    rect(g, ivory, x - 1, y - 4, 2, 8)
    rect(g, tint ?? gold, x - 4, y - 1, 8, 2)
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4
    const r = 2 + (5 + i % 4 * 2) * (1 - (1 - u) ** 2)
    const px = x + Math.cos(a) * r + dx * u * 4
    const py = y + Math.sin(a) * r + 8 * u * u - 2
    if (u < 1 - 0.1 * (i % 3)) rect(g, i % 2 ? '#764934' : tint ?? ivory, px, py, u < 0.45 ? 2 : 1)
  }
}
