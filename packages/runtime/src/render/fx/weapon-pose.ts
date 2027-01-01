// Integer-pixel poses for the 24x36 map figure. A frame is composed on the
// player's own transparent layer. The existing walk, footwear and shadow stay put.
import type { ItemSpriteDef, SpriteDef } from '../../assets/types.ts'
import { facing, kick, type Motion } from './weapon-motion.ts'

type Ctx = CanvasRenderingContext2D
export type Point = [number, number]
export interface Colours { skin: string; shade: string; cloth: string; cuff: string }
export interface HeldPose {
  figure: CanvasImageSource
  row: number
  body: string
  dir: string
  colours: Colours
  item: ItemSpriteDef
  sheet: CanvasImageSource
  timing?: Motion
  elapsed?: number
}

const ink = '#251e26'
const round = Math.round
const clamp = (x: number) => Math.max(0, Math.min(x, 1))
const palm = (body: string) => body === 'woman' ? -13 : body === 'man' ? -10 : -8
export const stepDown = (row: number) => [1, 3, 6, 8].includes(row) ? 1 : 0

/** Coordinates relative to the actor's foot. The forward arm of a foreshortened
 * figure is offset so a shot to the north can be seen beside the head. */
export function launchPoint(body: string, dir: string, kind: Motion['kind'], offset?: Point): Point {
  const y = palm(body)
  if (kind === 'point' || kind === 'blade' || kind === 'knife') {
    const [dx, dy] = facing(dir, offset)
    const distance = kind === 'knife' ? 11 : 17
    return [round(dx * distance) + (dir === 'up' ? dx ? Math.sign(dx) * 5 : -6 : 0), round(dy * distance) + y - 3]
  }
  if (kind !== 'seal' && offset && offset[0] && offset[1]) {
    const [dx, dy] = facing(dir, offset)
    const distance = kind === 'shoot' ? 17 : 16
    return [round(dx * distance) + Math.sign(dx) * clearance(dx, dy), y - 5 + round(dy * distance) + drop(dy)]
  }
  if (kind === 'seal') return dir === 'up' ? [-7, y - 15] : dir === 'down' ? [0, y - 2] : [dir === 'left' ? -10 : 10, y - 8]
  if (kind === 'shoot') return dir === 'up' ? [-7, y - 13] : dir === 'down' ? [1, y + 6] : [dir === 'left' ? -17 : 17, y - 5]
  return dir === 'up' ? [-7, y - 16] : dir === 'down' ? [1, y + 6] : [dir === 'left' ? -16 : 16, y - 5]
}

// Keep a steep upward barrel beside the head. The shoulder and the muzzle
// share the same shift, so posing and the first travelling pixel meet.
function clearance(dx: number, dy: number): number {
  return dy < 0 ? round(7 * Math.abs(dy) * (1 - 0.18 * Math.abs(dx))) : 0
}
const drop = (dy: number) => round(3 * clamp(-dy))

// Rotate the completed pixel stamp rather than each individual line. This
// avoids antialiased gaps between adjacent one-pixel columns at 45 degrees.
let stamp: CanvasRenderingContext2D | undefined
export function turn(g: Ctx, radians: number, paint: (ctx: Ctx) => void): void {
  g.save()
  g.imageSmoothingEnabled = false
  g.rotate(radians)
  if (Math.abs(Math.sin(radians * 2)) < 0.0001 || typeof document === 'undefined') paint(g)
  else {
    if (!stamp) {
      const c = document.createElement('canvas')
      c.width = c.height = 96
      stamp = c.getContext('2d')!
      stamp.imageSmoothingEnabled = false
    }
    stamp.clearRect(0, 0, 96, 96)
    stamp.save()
    stamp.translate(48, 48)
    paint(stamp)
    stamp.restore()
    g.drawImage(stamp.canvas, -48, -48)
  }
  g.restore()
}

export function rect(g: Ctx, colour: string, x: number, y: number, w = 1, h = 1): void {
  g.fillStyle = colour
  g.fillRect(round(x), round(y), w, h)
}

export function line(g: Ctx, colour: string, x: number, y: number, x1: number, y1: number, size = 1): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x), Math.abs(y1 - y))))
  for (let i = 0; i <= n; i++) rect(g, colour, x + (x1 - x) * i / n - (size >> 1), y + (y1 - y) * i / n - (size >> 1), size, size)
}

function fist(g: Ctx, c: Colours, x: number, y: number): void {
  rect(g, ink, x - 2, y - 1, 4, 3)
  rect(g, c.shade, x - 1, y - 1, 3, 2)
  rect(g, c.skin, x - 1, y - 1, 2, 1)
}

function arm(g: Ctx, c: Colours, from: Point, elbow: Point, to: Point): void {
  for (const [colour, size] of [[ink, 4], [c.cuff, 3], [c.cloth, 1]] as const) {
    line(g, colour, ...from, ...elbow, size)
    line(g, colour, ...elbow, ...to, size)
  }
}

// Raised sleeves replace the swinging arms. Keep the waist and legs of the
// actual stride. A kick moves the shoulders first, the head a pixel less.
function figure(g: Ctx, p: HeldPose, x: number, y: number, lift: number): void {
  const col = p.dir === 'up' ? 1 : p.dir === 'down' ? 0 : 3
  const hand = palm(p.body)
  const base = hand + 2
  const bob = stepDown(p.row)
  const strip = (row: number, lo: number, hi: number, left = -12, right = 12, dx = 0, dy = 0) => {
    g.drawImage(p.figure, col * 24 + 12 + left, row * 36 + 35 + lo, right - left, hi - lo, left + dx, lo + dy, right - left, hi - lo)
  }
  const split = hand - 6
  const leg = base + bob
  strip(p.row, leg, 1)
  const shoulder = split + bob + y + lift
  const headX = x - Math.sign(x) * (Math.abs(x) > 1 ? 1 : 0)
  strip(4, -35, split, -12, 12, headX, bob + y + lift)
  const narrow = p.body === 'man' ? 5 : 4
  const left = col === 3 ? -4 : -narrow
  // Draw the waist attached to the legs even when facing toward/away in recoil.
  for (let i = shoulder; i < leg; i++) {
    const k = (i - shoulder) / (leg - shoulder)
    const src = split + Math.floor((base - split) * k)
    const dx = round(x * Math.min(1, (1 - k) * 2))
    strip(4, src, src + 1, left, narrow, dx, i - src)
  }
}

function art(g: Ctx, sheet: CanvasImageSource, d: SpriteDef, x: number, y: number): void {
  g.drawImage(sheet, d.x, d.y, d.w, d.h, x, y, d.w, d.h)
}

// A straight stock has a pixel-stepped rise in the carry pose. Sample whole
// source columns, so the three dark bore lines survive even at one-to-one.
function gun(g: Ctx, p: HeldPose, t: number, aim: number, dx: number, dy: number, force: number, y: number): void {
  const d = p.item.hand ?? p.item
  const up = p.dir === 'up', down = p.dir === 'down', front = up || down
  const c = p.colours
  const mx = round((up ? -2 : down ? -5 : 0) * (1 - aim) + (up ? -7 : down ? 1 : 4) * aim) + dx
  const my = y + round((front ? 2 : 1) * (1 - aim) - (up ? 4 : down ? 3 : 5) * aim) + dy
  const shoulder: Point = [dx + (front ? -4 : -3), y - 5 + dy]
  const angle = round(7 * (1 - aim) + 2 * force)
  const raised = front && aim >= 0.65
  const hold: Point = raised ? [mx + (up ? 3 : -2), my + (up ? -5 : 5)] : [mx + 7, my - round(7 * angle / 11) + 1]
  const grip: Point = [mx, my + 1]
  arm(g, c, [dx + (front ? 4 : 2), y - 5 + dy], [front ? 4 : mx + 3, my + 2], hold)
  arm(g, c, shoulder, [dx - 3, my + 1], grip)
  if (raised) {
    g.save()
    g.translate(mx, my)
    g.rotate(up ? -Math.PI / 2 : Math.PI / 2)
    if (up) art(g, p.sheet, d, -3, -8)
    else {
      g.drawImage(p.sheet, d.x, d.y, 16, 16, -3, -8, 12, 16)
      for (const i of p.item.burst === 3 ? [-2, 0, 2] : [0]) {
        rect(g, '#d4ad57', 7, i - 1, 3, 2)
        rect(g, '#231c2c', 8, i - 1, 2)
      }
    }
    g.restore()
  } else {
    for (let i = 0; i < 16; i++) {
      const yy = my - round((i - 3) * angle / 11) - 8
      g.drawImage(p.sheet, d.x + i, d.y, 1, 16, mx + i - 3, yy, 1, 16)
    }
  }
  fist(g, c, ...grip)
  fist(g, c, hold[0], hold[1] + 1)
  if (p.timing && t >= 0 && t < p.timing.release && p.timing.release - t < 38) {
    rect(g, '#feae44', mx + 2, my - 2)
    rect(g, '#ffebac', mx + 3, my - 2)
  }
}

// A recurved limb, a moving nock and a rigid shaft. Draw the two halves of
// the string to one point. Its small forward overshoot lasts only a few frames.
function bow(g: Ctx, p: HeldPose, t: number, aim: number, y: number): void {
  const up = p.dir === 'up', down = p.dir === 'down', front = up || down
  const c = p.colours
  const dt = t - (p.timing?.release ?? 0)
  const pull = aim * (dt < 0 ? clamp((t - 28) / 98) : dt < 26 ? -0.23 : dt < 48 ? 0.12 : 0)
  const x = round((up ? -9 : 10) * (1 - aim) + (up ? -7 : down ? 1 : 13) * aim)
  const h = y + round((up ? -9 : down ? 2 : -4) * aim) - (p.body === 'woman' ? 0 : round(2 * (1 - aim)))
  const length = (p.body === 'boy' || p.body === 'girl' ? 8 : 10) - round(Math.max(0, pull) * 2)
  const reach = 3 + round(pull)
  const string = -3 - round(pull * 7)
  const raised = front && aim >= 0.5
  const back: Point = raised ? [x - 1, h + (up ? -1 : 1) * string] : [x + string, h]
  arm(g, c, [up ? -4 : front ? 4 : 2, y - 5], [up ? -6 : front ? 5 : x - 3, h + 1], [x, h])
  if (aim > 0.25) arm(g, c, [-3, y - 5], [up ? -6 : Math.min(-3, back[0] - 3), back[1] + 1], back)
  g.save()
  g.translate(x, h)
  if (raised) g.rotate(up ? -Math.PI / 2 : Math.PI / 2)
  const [shadow, wood, tip] = p.item.bow ?? ['#704332', '#ac754c', '#e7b473']
  if (t >= 0 && dt < 0 && aim > 0.2) {
    rect(g, '#553732', string, -1, 14, 2)
    rect(g, '#e4bc79', string, -1, 14)
    rect(g, '#dad2b5', string, -2, 2, 3)
    rect(g, '#565167', string + 12, -2, 3, 4)
    rect(g, '#e2e3ee', string + 12, -2, 2, 2)
    rect(g, '#b7bacc', string + 15, -1, 1, 2)
  }
  for (const sign of [-1, 1]) {
    const n = length * sign
    line(g, '#e0ccab', -reach, n, string, 0)
    const half = (colour: string, size: number) => {
      line(g, colour, 0, 0, 1, sign * 3, size)
      line(g, colour, 1, sign * 3, -1, n - sign * 3, size)
      line(g, colour, -1, n - sign * 3, -reach, n, size)
    }
    half(ink, 3)
    half(shadow, 2)
    half(wood, 1)
    rect(g, tip, -reach - 1, n, 3)
    rect(g, '#d4ab58', 0, sign * 3, 2)
  }
  g.restore()
  fist(g, c, x, h + 1)
  if (aim > 0.25) fist(g, c, back[0], back[1] + 1)
  else if (!up) {
    arm(g, c, [-4, y - 5], [-5, y - 2], [-4, y])
    fist(g, c, -4, y)
  }
}

function seal(g: Ctx, p: HeldPose, aim: number, y: number): void {
  const d = p.item.hand ?? p.item, c = p.colours
  const up = p.dir === 'up', down = p.dir === 'down'
  const x = up ? -6 - round(aim) : down ? 0 : 5 + round(5 * aim)
  const h = y + (down ? 4 : 3) - round((up ? 5 : 2) * aim)
  const hold: Point = [x, h - 1]
  arm(g, c, [3, y - 5], [down ? 5 : 3, y], hold)
  arm(g, c, [-3, y - 5], [up || down ? -5 : -2, y - 1], hold)
  art(g, p.sheet, d, x - 8, h - 13)
  fist(g, c, x - 1, h - 2)
  fist(g, c, x + 1, h)
  if (aim > 0.56) {
    const y0 = h - 8
    rect(g, '#ffe98e', x - 3, y0, 6)
    rect(g, '#fffae1', x - 1, y0 - 3, 1, 8)
    rect(g, '#fffce2', x - 2, y0 - 1, 3, 2)
  }
}

function carry(g: Ctx, p: HeldPose, y: number): void {
  const d = p.item.hand ?? p.item
  const back = p.dir === 'up', front = p.dir === 'down'
  const staff = p.item.carry === 'staff', knife = p.item.carry === 'knife'
  const reach = p.body === 'man' ? 7 : 6
  const left = staff ? back : front
  const side = left ? -1 : 1
  const armSide = front || back ? side : 1
  // Only the free hand swings. Reusing the unarmed arm from the walk frame
  // would leave a second wrist behind the hilt on the long strides.
  const phase = p.row === 4 ? 0 : [0, 1, 0, -1][(p.row >= 5 ? p.row - 5 : p.row) % 4]
  const swing = front || back ? 0 : phase * (p.row >= 5 ? 3 : 2)
  const hx = side * (front || back || staff || knife ? reach : 4)
  const h = y - (staff ? 0 : 1)
  const free: Point = [-armSide * (reach - 1) + swing, y - Math.abs(phase)]
  arm(g, p.colours, [-armSide * 3, y - 5], [free[0], y - 3], free)
  fist(g, p.colours, ...free)
  arm(g, p.colours, [armSide * 3, y - 5], [armSide * (reach - 2), h - 2], [hx, h])
  if (staff) {
    art(g, p.sheet, d, hx - Math.floor((d.w - 1) / 2), h + 6 - d.h)
  } else {
    const sign = back || (knife && !front) ? 1 : -1
    for (let j = 0; j < 16; j++) {
      const n = 13 - j
      g.save()
      g.translate(hx + sign * n, h + round(n * (knife ? 0.54 : 0.29)))
      g.rotate(Math.PI * 0.5 * sign)
      g.drawImage(p.sheet, d.x, d.y + j, 16, 1, -8, 0, 16, 1)
      g.restore()
    }
  }
  fist(g, p.colours, hx, h)
}

/** A staff points along the ray, a knife thrusts and a long blade cuts
 * through it. Only the arms and weapon turn around the planted shoulders. */
function present(g: Ctx, p: HeldPose, h: number, t: number, aim: number, dx: number, dy: number): void {
  const m = p.timing!, c = p.colours, d = p.item.hand ?? p.item
  const slash = m.kind === 'blade', staff = m.kind === 'point'
  const dt = t - m.contact
  const arc = slash ? -1.17 + 2.34 * clamp((dt + 65) / 130) : 0
  const a = Math.atan2(dy, dx) + arc
  const push = staff ? 5 : slash ? 6 : 4 + 4 * (1 - clamp(Math.abs(dt) / 64))
  const x = round((p.dir === 'up' ? dx ? 5 : -6 : 0) + Math.cos(a) * push * aim + (p.dir === 'up' ? 0 : 5) * (1 - aim))
  const y = h - 3 + round(Math.sin(a) * push * aim)
  arm(g, c, [-3, h - 5], [-5, h - 2], [-4, h])
  fist(g, c, -4, h)
  arm(g, c, [p.dir === 'up' ? -3 : 3, h - 5], [round(x / 2), h - 1], [x, y])
  g.save()
  g.translate(x, y)
  g.rotate((a + Math.PI / 2) * aim)
  art(g, p.sheet, d, -Math.floor(d.w / 2), 3 - d.h)
  g.restore()
  fist(g, c, x, y)
}

/** Paint relative to the feet. Callers own the canvas and its scale. */
export function paintPose(g: Ctx, p: HeldPose): void {
  const { dir, item, timing } = p
  const t = p.elapsed ?? -1
  const force = timing?.kind === 'recoil' ? kick(t, timing) : 0
  const raise = timing?.kind === 'shoot' ? 54 : timing?.kind === 'knife' ? 38 : timing?.kind === 'point' ? 104 : 66
  const aim = timing ? Math.min(clamp(t / raise), clamp((timing.rest - t) / 92)) : 0
  const [vx, vy] = facing(dir, timing?.offset)
  const dx = Math.abs(vx)
  const oblique = !!(dx && vy && (timing?.kind === 'recoil' || timing?.kind === 'shoot'))
  const x = -round(dx * 2 * force), y = -round(vy * 2 * force)
  const h = palm(p.body) + stepDown(p.row)
  g.save()
  g.imageSmoothingEnabled = false
  if (vx < 0) g.scale(-1, 1)
  const draw = () => {
    if (oblique) {
      const side = { ...p, dir: 'right' }
      g.save()
      const sideShift = round(clearance(dx, vy) * aim)
      const raised = h - 5 + round(drop(vy) * aim)
      if (sideShift >= 3) arm(g, p.colours, [2, h - 4], [4, h - 1], [sideShift, raised])
      g.translate(sideShift, raised)
      turn(g, Math.atan2(vy, dx) * aim, ctx => {
        if (item.swing === 'recoil') gun(ctx, side, t, aim, -round(3 * force), 0, force, 5)
        else bow(ctx, side, t, aim, 5)
      })
      g.restore()
    } else if (item.swing === 'recoil') gun(g, p, t, aim, x - (x < 0 ? round(force) : 0), y, force, h)
    else if (item.swing === 'shoot') bow(g, p, t, aim, h)
    else if (item.swing === 'seal') seal(g, p, aim, h)
    else if (timing) present(g, p, h, t, aim, dx, vy)
    else carry(g, p, h)
  }
  // Look along an oblique shot with the side frame whenever enough of
  // the arm is visible. The hair must not cover the string or the stock.
  const profile = dir === 'up' && timing?.kind !== 'seal' && !!timing?.offset && dx >= 0.56 && aim > 0.25
  const behind = dir === 'up' && !profile
  if (behind) draw()
  figure(g, profile ? { ...p, dir: 'right' } : p, x, y, -round(force * 0.55))
  if (!behind) draw()
  g.restore()
}
