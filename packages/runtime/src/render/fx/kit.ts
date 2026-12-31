// The effects' kit (docs/skill-shows.md §2): what a skill's show is put together from. Motes with weight, rings, sparks,
// cuts, smoke and flame, things that fly and what they trail, beams and bolts, pillars of light, circles and marks on the
// ground, and the screen's own part — a shake, a held frame, a flash, the world dimmed under a great cast. Every piece
// is drawn on the pixel grid in a look's five tones (pixels.ts); a show (shows.ts, a game's own) says which, where and when.

import Phaser from 'phaser'
import { T } from '../../assets/ground.ts'
import { art, circleStrip, decalStrip, dot, flameStrip, gateStrip, gustStrip, inkStrip, lookOf, puffStrip, ringStrip, shaftStrip, sigilStrip, slashStrip, sparkStrip, spikeStrip, strokeStrip, tone, wakeStrip, type DecalKind, type Look } from './pixels.ts'

/** One drawn by the scene, as an effect needs it: its root at its feet, its body, what an effect may lay on it. */
export interface FxView {
  root: Phaser.GameObjects.Container
  body: Phaser.GameObjects.Sprite
  shadow?: Phaser.GameObjects.Ellipse
  /** How far an effect sets its body down from where it stands this moment (under 0: lifted); the scene adds it as it draws. */
  lift?: number
}

/** What the scene lends the kit. */
export interface KitHost {
  scene: Phaser.Scene
  viewOf(id?: string): FxView | undefined
  sfx(name: string, volume?: number, rate?: number): void
  /** The scene's own flash over everything. */
  flash(): Phaser.GameObjects.Rectangle | undefined
  /** The body's own lunge and recoil (a jolt the scene draws). */
  jolt(id: string, dx: number, dy: number, lunge: boolean): void
  /** One seen wielding what it holds, the way it faces (the scene's own swing of a weapon). */
  swing(id: string, dir: string, weapon?: string, offset?: [number, number]): void
}

export interface P {
  x: number
  y: number
}

/** Over the ground, under what stands (depth.ts: decals −50, what lies flat −45, a floor −44). */
export const GROUND = -43
/** With the other effects, over everything that stands. */
export const AIR = 1e6
/** Among what stands, at a foot's height: drawn behind what stands nearer, before what stands farther. */
export const standing = (footY: number) => footY + 1.5

export interface MoteOpts {
  n?: number
  look?: string
  /** The tones a mote goes through as it ages (default hot, light, main, deep). */
  ramp?: number[]
  /** Pixels a second, from–to. */
  speed?: [number, number]
  /** The way they fly, radians from–to (default all round). */
  angle?: [number, number]
  /** Flattened as on the ground (a burst seen from above): their way's rise and fall halved. */
  flat?: boolean
  /** Pulled down (pixels a second squared; under 0 they rise). */
  gravity?: number
  drag?: number
  /** Milliseconds, from–to. */
  life?: [number, number]
  size?: [number, number]
  /** They start scattered this far from the point. */
  spread?: number
  add?: boolean
  depth?: number
  delay?: number
  /** The ground under them: they stop falling there (a height in pixels below the point they began). */
  floor?: number
}

interface Mote {
  img: Phaser.GameObjects.Image
  x: number
  y: number
  vx: number
  vy: number
  g: number
  drag: number
  life: number
  age: number
  size: number
  ramp: number[]
  floor?: number
  wait: number
}

export interface ShotOpts {
  /** One of the small pictures (pixels.ts art), or nothing: motes alone. */
  art?: string
  look?: string
  ms?: number
  ease?: string
  /** Lobbed: how high it rises on the way. */
  arc?: number
  /** What it leaves behind as it flies: motes of its look. */
  trail?: boolean | number
  spin?: number
  scale?: number
  depth?: number
  delay?: number
  onArrive?: () => void
  /** A light carried with it. */
  glow?: number
  /** A line of its own speed drawn out behind it, so many pixels long (a shaft loosed hard). */
  streak?: number
}

export class FxKit {
  private motes: Mote[] = []
  private pool: Phaser.GameObjects.Image[] = []
  private frozenUntil = 0
  private flashUntil = 0
  /** Bodies the kit has hidden, each with the alpha it had and how many are still hiding it. */
  private hidden = new WeakMap<object, { alpha: number; n: number }>()
  private flashTween?: Phaser.Tweens.Tween
  private dimmer?: Phaser.GameObjects.Rectangle
  private dimTween?: Phaser.Tweens.Tween
  private thaw?: ReturnType<typeof setTimeout>

  constructor(readonly host: KitHost) {}

  get scene(): Phaser.Scene {
    return this.host.scene
  }

  look(name?: string): Look {
    return lookOf(name)
  }

  /** One of the small pictures (pixels.ts art) in a look's colours: its texture. */
  art(name: string, look?: string): string {
    return art(this.scene, name, look ?? 'arcane').key
  }

  // ---------------------------------------------------------------- where things are

  /** A cell's middle. */
  cell(cx: number, cy: number): P {
    return { x: cx * T + T / 2, y: cy * T + T / 2 }
  }
  /** Where one stands, as drawn now: its feet; else the middle of the bottom of a cell. */
  feet(id: string | undefined, cx = 0, cy = 0): P {
    const v = this.host.viewOf(id)
    return v ? { x: v.root.x, y: v.root.y - 1 } : { x: cx * T + T / 2, y: cy * T + T - 2 }
  }
  /** One's middle (the chest of a body, the heart of a small thing). */
  chest(id: string | undefined, cx = 0, cy = 0): P {
    const f = this.feet(id, cx, cy)
    return { x: f.x, y: f.y - 9 }
  }

  // ---------------------------------------------------------------- time

  /**
   * Do it in so many milliseconds (now, when none). Counted on the tweens' clock, the one every picture here moves by: the
   * scene's own clock falls behind it over a long frame, and a blow timed on one would part from its picture on the other.
   */
  after(ms: number, fn: () => void): void {
    if (ms <= 0) fn()
    else this.scene.tweens.addCounter({ from: 0, to: 1, duration: ms, onComplete: fn })
  }

  // ---------------------------------------------------------------- the screen

  /** The ground shakes: 1 a tap, 3 a heavy blow, 5 the end of the world. */
  shake(power: number, ms = 90 + power * 40): void {
    this.scene.cameras.main.shake(ms, 0.0012 * power, true)
  }

  /** A frame held: everything drawn stops for a moment (the world itself goes on). */
  stop(ms: number): void {
    const s = this.scene
    const until = performance.now() + ms
    if (until <= this.frozenUntil) return
    this.frozenUntil = until
    s.tweens.timeScale = 0.02
    clearTimeout(this.thaw)
    this.thaw = setTimeout(() => (s.tweens.timeScale = 1), ms)
  }

  /** A flash over everything (the scene's own sheet, borrowed: left as it was found). */
  flash(color = 0xffffff, alpha = 0.4, ms = 180): void {
    const f = this.host.flash()
    if (!f) return
    const now = performance.now()
    const a = now < this.flashUntil ? Math.max(f.alpha, alpha) : alpha
    this.flashUntil = now + ms
    this.flashTween?.stop()
    f.setFillStyle(color, 1).setAlpha(a)
    this.flashTween = this.scene.tweens.add({ targets: f, alpha: 0, duration: ms, ease: 'Quad.easeOut', onComplete: () => f.setFillStyle(0xf4f8ff, 0) })
  }

  /** The world dimmed under what is cast: in, held, out. */
  dim(alpha = 0.45, hold = 600, color = 0x04050c): void {
    const s = this.scene
    if (!this.dimmer) this.dimmer = s.add.rectangle(-4000, -4000, 8000, 8000, color, 1).setOrigin(0, 0).setScrollFactor(0).setDepth(AIR - 20).setAlpha(0)
    this.dimmer.setFillStyle(color, 1)
    this.dimTween?.stop()
    this.dimTween = s.tweens.chain({ targets: this.dimmer, tweens: [{ alpha, duration: 140, ease: 'Quad.easeOut' }, { alpha, duration: hold }, { alpha: 0, duration: 380, ease: 'Quad.easeIn' }] }) as unknown as Phaser.Tweens.Tween
  }

  sfx(name: string, volume = 0.3, rate = 1): void {
    this.host.sfx(name, volume, rate)
  }

  // ---------------------------------------------------------------- motes

  /** The motes moved on (the scene, every animation frame). */
  step(dt: number): void {
    if (performance.now() < this.frozenUntil) return
    const s = Math.min(50, dt) / 1000
    for (let i = this.motes.length - 1; i >= 0; i--) {
      const m = this.motes[i]
      if (m.wait > 0) {
        m.wait -= dt
        if (m.wait <= 0) m.img.setVisible(true)
        continue
      }
      m.age += dt
      if (m.age >= m.life) {
        m.img.setVisible(false)
        this.pool.push(m.img)
        this.motes.splice(i, 1)
        continue
      }
      m.vy += m.g * s
      const d = Math.max(0, 1 - m.drag * s)
      m.vx *= d
      m.vy *= d
      m.x += m.vx * s
      m.y += m.vy * s
      if (m.floor !== undefined && m.y > m.floor) (m.y = m.floor), (m.vy = -m.vy * 0.35), (m.vx *= 0.5)
      const k = m.age / m.life
      const z = Math.max(1, Math.round(m.size * (1 - k * 0.6)))
      m.img.setPosition(Math.round(m.x), Math.round(m.y)).setDisplaySize(z, z).setTint(m.ramp[Math.min(m.ramp.length - 1, Math.floor(k * m.ramp.length))])
    }
  }

  /** Motes thrown from a point: sparks, embers, shards, drops — by their speed, weight and how long they last. */
  spray(x: number, y: number, o: MoteOpts = {}): void {
    const l = lookOf(o.look)
    const ramp = (o.ramp ?? [1, 2, 3, 4]).map((t) => (t > 5 ? t : tone(l, t)))
    const key = dot(this.scene)
    const [a0, a1] = o.angle ?? [0, Math.PI * 2]
    const [s0, s1] = o.speed ?? [20, 60]
    const [l0, l1] = o.life ?? [250, 450]
    const [z0, z1] = o.size ?? [1, 2]
    for (let i = 0; i < (o.n ?? 8); i++) {
      const a = a0 + Math.random() * (a1 - a0)
      const v = s0 + Math.random() * (s1 - s0)
      const r = Math.random() * (o.spread ?? 0)
      const ra = Math.random() * Math.PI * 2
      const img = (this.pool.pop() ?? this.scene.add.image(0, 0, key)).setDepth(o.depth ?? AIR).setBlendMode(o.add ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL).setAlpha(1)
      const m: Mote = {
        img,
        x: x + Math.cos(ra) * r,
        y: y + Math.sin(ra) * r * (o.flat ? 0.5 : 1),
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v * (o.flat ? 0.5 : 1),
        g: o.gravity ?? 0,
        drag: o.drag ?? 1.5,
        life: l0 + Math.random() * (l1 - l0),
        age: 0,
        size: z0 + Math.random() * (z1 - z0),
        ramp,
        ...(o.floor !== undefined && { floor: y + o.floor }),
        wait: o.delay ?? 0,
      }
      img.setPosition(Math.round(m.x), Math.round(m.y)).setDisplaySize(m.size, m.size).setTint(ramp[0]).setVisible(m.wait <= 0)
      this.motes.push(m)
    }
  }

  // ---------------------------------------------------------------- strips

  /** A strip of frames played once where it is put, then gone. */
  play(s: { key: string; frames: number }, x: number, y: number, o: { ms?: number; depth?: number; angle?: number; add?: boolean; alpha?: number; flipX?: boolean; flipY?: boolean; scale?: number; originY?: number; delay?: number; hold?: number; fade?: number; reverse?: boolean } = {}): Phaser.GameObjects.Image {
    const img = this.scene.add.image(Math.round(x), Math.round(y), s.key, o.reverse ? s.frames - 1 : 0).setDepth(o.depth ?? AIR).setAlpha(o.delay ? 0 : o.alpha ?? 1)
    if (o.angle) img.setAngle(o.angle)
    if (o.add) img.setBlendMode(Phaser.BlendModes.ADD)
    if (o.flipX) img.setFlipX(true)
    if (o.flipY) img.setFlipY(true)
    if (o.scale) img.setScale(o.scale)
    if (o.originY !== undefined) img.setOrigin(0.5, o.originY)
    const at = { f: 0 }
    this.scene.tweens.add({
      targets: at,
      f: s.frames - 0.001,
      delay: o.delay ?? 0,
      duration: o.ms ?? s.frames * 45,
      onStart: () => img.setAlpha(o.alpha ?? 1),
      onUpdate: () => img.setFrame(o.reverse ? s.frames - 1 - Math.floor(at.f) : Math.floor(at.f)),
      onComplete: () => {
        if (!o.hold) return img.destroy()
        this.scene.tweens.add({ targets: img, alpha: 0, delay: o.hold, duration: o.fade ?? 200, onComplete: () => img.destroy() })
      },
    })
    return img
  }

  /** A ring thrown out to `r` pixels: on the ground (flattened, under what stands) unless `air`. */
  ring(x: number, y: number, o: { r?: number; look?: string; ms?: number; air?: boolean; delay?: number; add?: boolean; inward?: boolean } = {}): void {
    const r = Math.max(4, Math.round(o.r ?? 14))
    this.play(ringStrip(this.scene, o.look ?? 'arcane', r, !o.air), x, y, { ms: o.ms ?? 260 + r * 4, depth: o.air ? AIR : GROUND, delay: o.delay, add: o.add, reverse: o.inward })
  }

  /**
   * One of the small pictures shown a while where it is put, then gone: it may drift, turn and grow as it stays (a wing
   * unfolded at a back, a shaft stuck in the ground, a sign over a head).
   */
  show(name: string, x: number, y: number, o: { look?: string; ms?: number; fade?: number; delay?: number; angle?: number; turn?: number; scale?: number; grow?: number; dx?: number; dy?: number; flipX?: boolean; flipY?: boolean; depth?: number; ease?: string; alpha?: number; originX?: number; originY?: number; add?: boolean } = {}): Phaser.GameObjects.Image {
    const img = this.scene.add.image(Math.round(x), Math.round(y), this.art(name, o.look)).setDepth(o.depth ?? AIR).setAngle(o.angle ?? 0).setScale(o.scale ?? 1).setAlpha(o.delay ? 0 : o.alpha ?? 1)
    if (o.flipX) img.setFlipX(true)
    if (o.flipY) img.setFlipY(true)
    if (o.add) img.setBlendMode(Phaser.BlendModes.ADD)
    if (o.originX !== undefined || o.originY !== undefined) img.setOrigin(o.originX ?? 0.5, o.originY ?? 0.5)
    const ms = o.ms ?? 400, fade = o.fade ?? 160
    this.scene.tweens.add({ targets: img, x: img.x + (o.dx ?? 0), y: img.y + (o.dy ?? 0), angle: (o.angle ?? 0) + (o.turn ?? 0), scale: (o.scale ?? 1) * (o.grow ?? 1), delay: o.delay ?? 0, duration: ms, ease: o.ease ?? 'Quad.easeOut', onStart: () => img.setAlpha(o.alpha ?? 1) })
    this.scene.tweens.add({ targets: img, alpha: 0, delay: (o.delay ?? 0) + ms - fade, duration: fade, onComplete: () => img.destroy() })
    return img
  }

  /** A blow landing: a star opening into dashes, motes after it. */
  spark(x: number, y: number, o: { look?: string; size?: number; n?: number; delay?: number } = {}): void {
    this.after(o.delay ?? 0, () => {
      this.play(sparkStrip(this.scene, o.look ?? 'steel', o.size ?? 15), x, y, { ms: 200 })
      if (o.n !== 0) this.spray(x, y, { look: o.look ?? 'steel', n: o.n ?? 6, speed: [40, 110], life: [140, 300], drag: 3 })
    })
  }

  /** A cut swept across a way: `dir` its facing in degrees (0 right, 90 down), `r` its reach. */
  slash(x: number, y: number, o: { dir?: number; r?: number; span?: number; look?: string; ms?: number; flip?: boolean; delay?: number; depth?: number; add?: boolean } = {}): void {
    const s = slashStrip(this.scene, o.look ?? 'blade', Math.round(o.r ?? 14), o.span ?? 150)
    this.play(s, x, y, { ms: o.ms ?? 190, angle: o.dir ?? 0, flipY: o.flip, delay: o.delay, depth: o.depth, add: o.add })
  }

  /** Smoke or dust: so many clumps round a point, drifting up. */
  puff(x: number, y: number, o: { look?: string; r?: number; n?: number; spread?: number; rise?: number; tones?: [number, number, number]; ms?: number; depth?: number; delay?: number; alpha?: number } = {}): void {
    const s = puffStrip(this.scene, o.look ?? 'earth', o.r ?? 6, o.tones)
    for (let i = 0; i < (o.n ?? 1); i++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * (o.spread ?? 0)
      const img = this.play(s, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, { ms: (o.ms ?? 420) * (0.8 + Math.random() * 0.4), depth: o.depth, delay: (o.delay ?? 0) + i * 18, alpha: o.alpha, flipX: Math.random() < 0.5 })
      this.scene.tweens.add({ targets: img, y: img.y - (o.rise ?? 6), delay: (o.delay ?? 0) + i * 18, duration: o.ms ?? 420, ease: 'Quad.easeOut' })
    }
  }

  /** Flames standing on a spot a while. */
  flame(x: number, y: number, o: { look?: string; h?: number; ms?: number; n?: number; spread?: number; depth?: number; delay?: number } = {}): void {
    const s = flameStrip(this.scene, o.look ?? 'fire', o.h ?? 14)
    for (let i = 0; i < (o.n ?? 1); i++) {
      const fx = x + (Math.random() - 0.5) * 2 * (o.spread ?? 0), fy = y + (Math.random() - 0.5) * (o.spread ?? 0) * 0.6
      const img = this.scene.add.image(Math.round(fx), Math.round(fy), s.key, 0).setOrigin(0.5, 1).setDepth(o.depth ?? standing(fy)).setAlpha(0)
      const at = { f: Math.random() * s.frames }
      const life = (o.ms ?? 500) * (0.8 + Math.random() * 0.4)
      this.scene.tweens.add({ targets: at, f: at.f + (life / 70), delay: (o.delay ?? 0) + i * 25, duration: life, onStart: () => img.setAlpha(1), onUpdate: () => img.setFrame(Math.floor(at.f) % s.frames), onComplete: () => img.destroy() })
      this.scene.tweens.add({ targets: img, scaleY: 0.3, scaleX: 0.6, delay: (o.delay ?? 0) + i * 25 + life * 0.7, duration: life * 0.3 })
    }
  }

  /** A crystal thrust up out of the ground where one would stand, then shattered. */
  spike(x: number, y: number, o: { look?: string; h?: number; w?: number; hold?: number; delay?: number; flipX?: boolean } = {}): void {
    const s = spikeStrip(this.scene, o.look ?? 'frost', o.h ?? 22, o.w ?? 11)
    this.after(o.delay ?? 0, () => {
      const img = this.play(s, x, y, { ms: 150, originY: 1, depth: standing(y), hold: o.hold ?? 260, fade: 90, flipX: o.flipX })
      this.after(150 + (o.hold ?? 260), () => this.spray(img.x, img.y - (o.h ?? 22) / 2, { look: o.look ?? 'frost', n: 7, speed: [30, 90], gravity: 240, life: [260, 480], size: [1, 3], ramp: [1, 2, 3, 4], floor: (o.h ?? 22) / 2 }))
    })
  }

  /** A circle on the ground: it comes up, turns while it lasts, and goes. */
  sigil(x: number, y: number, o: { pattern?: string; r?: number; look?: string; ms?: number; delay?: number; add?: boolean; alpha?: number } = {}): void {
    const s = sigilStrip(this.scene, o.look ?? 'arcane', o.pattern ?? 'summon', Math.round(o.r ?? 20))
    const img = this.scene.add.image(Math.round(x), Math.round(y), s.key, 0).setDepth(GROUND + 0.2).setAlpha(0)
    if (o.add) img.setBlendMode(Phaser.BlendModes.ADD)
    const life = o.ms ?? 900
    const at = { f: 0 }
    this.scene.tweens.add({ targets: at, f: life / 90, delay: o.delay ?? 0, duration: life, onUpdate: () => img.setFrame(Math.floor(at.f) % s.frames), onComplete: () => img.destroy() })
    this.scene.tweens.chain({ targets: img, tweens: [{ alpha: o.alpha ?? 1, delay: o.delay ?? 0, duration: 90 }, { alpha: o.alpha ?? 1, duration: Math.max(0, life - 330) }, { alpha: 0, duration: 240 }] })
  }

  /**
   * A gate standing on a spot a while: it comes up out of the ground shut, opens (a slit of light widening between its
   * posts), stands with the beyond turning in its mouth, shuts and goes down again. Its foot is at (x, y): what comes
   * through it stands before it. `beyond` is the look of what shows in its mouth (the gate's own when none). It tells
   * when it stands open and when it begins to shut, from now.
   */
  gate(x: number, y: number, o: { look?: string; beyond?: string; w?: number; h?: number; ms?: number; delay?: number; rise?: number } = {}): { open: number; shut: number } {
    const w = o.w ?? 27, h = o.h ?? 36
    const look = o.look ?? 'hell'
    const stone = gateStrip(this.scene, look, w, h, 'frame')
    const past = gateStrip(this.scene, o.beyond ?? look, w, h, 'beyond')
    const gx = Math.round(x), gy = Math.round(y)
    const back = this.scene.add.image(gx, gy, past.key, 0).setOrigin(0.5, 1).setDepth(standing(y) - 3.2).setVisible(false)
    const front = this.scene.add.image(gx, gy, stone.key, 0).setOrigin(0.5, 1).setDepth(standing(y) - 3).setVisible(false)
    const life = o.ms ?? 1400
    const up = o.rise ?? 260, opening = 240, shutting = 200
    const at = { k: 0, f: 0 }
    // so much of it out of the ground: shown from its top down, set that much lower
    const stand = () => {
      const shown = Math.max(1, Math.round(h * at.k))
      for (const img of [back, front]) img.setCrop(0, 0, w, shown).setY(gy + (h - shown))
    }
    const turn = () => {
      back.setFrame(Math.min(past.frames - 1, Math.floor(at.f)))
      front.setFrame(Math.floor(performance.now() / 110) % stone.frames)
    }
    this.scene.tweens.chain({
      targets: at,
      tweens: [
        { k: 1, delay: o.delay ?? 0, duration: up, ease: 'Cubic.easeOut', onStart: () => (stand(), back.setVisible(true), front.setVisible(true)), onUpdate: stand },
        { f: past.open - 0.01, duration: opening, onStart: () => (back.setCrop(), front.setCrop(), back.setY(gy), front.setY(gy)), onUpdate: turn },
        { f: past.open + life / 90, duration: life, onUpdate: () => (back.setFrame(past.open + (Math.floor(at.f - past.open) % (past.frames - past.open))), front.setFrame(Math.floor(performance.now() / 110) % stone.frames)) },
        { f: 0, duration: shutting, onStart: () => (at.f = past.open - 0.01), onUpdate: () => back.setFrame(Math.max(0, Math.min(past.open - 1, Math.floor(at.f)))) },
        { k: 0, duration: 240, ease: 'Cubic.easeIn', onUpdate: stand },
      ],
      onComplete: () => (back.destroy(), front.destroy()),
    })
    const t0 = (o.delay ?? 0) + up
    this.after(t0 + opening * 0.5, () => this.glow(x, y - h * 0.4, { look: o.beyond ?? look, r: w * 0.9, ms: life + opening * 0.5, alpha: 0.42, grow: 1.15, depth: standing(y) - 2.9 }))
    return { open: t0 + opening, shut: t0 + opening + life }
  }

  /** A mark left on the ground a while: a scorch, cracks, frost, a pool. */
  decal(x: number, y: number, o: { kind?: DecalKind; look?: string; r?: number; ms?: number; delay?: number; alpha?: number; angle?: number } = {}): void {
    const s = decalStrip(this.scene, o.look ?? 'earth', o.kind ?? 'scorch', Math.round(o.r ?? 12))
    const img = this.scene.add.image(Math.round(x), Math.round(y), s.key, 0).setDepth(GROUND - 0.5).setAlpha(0).setAngle(o.angle ?? 0)
    this.scene.tweens.chain({ targets: img, tweens: [{ alpha: o.alpha ?? 1, delay: o.delay ?? 0, duration: 60 }, { alpha: o.alpha ?? 1, duration: o.ms ?? 1400 }, { alpha: 0, duration: 700 }], onComplete: () => img.destroy() })
  }

  // ---------------------------------------------------------------- the hands' own forms (docs/skill-shows.md §6)

  /** A brush's stroke swept across a way (pixels.ts inkStrip): `dir` its facing in degrees (0 right, 90 down), `r` its reach. */
  ink(x: number, y: number, o: { dir?: number; r?: number; span?: number; look?: string; ms?: number; flip?: boolean; delay?: number; depth?: number } = {}): void {
    const s = inkStrip(this.scene, o.look ?? 'ink', Math.round(o.r ?? 22), o.span ?? 160)
    this.play(s, x, y, { ms: o.ms ?? 330, angle: o.dir ?? 0, flipY: o.flip, delay: o.delay, depth: o.depth })
  }

  /** A brush drawn straight from one point to another (strokeStrip): a thrust's line, a dash's. */
  stroke(from: P, to: P, o: { look?: string; w?: number; ms?: number; delay?: number; depth?: number } = {}): void {
    const len = Math.max(8, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / 4) * 4)
    const s = strokeStrip(this.scene, o.look ?? 'ink', len, o.w ?? 7)
    this.play(s, from.x, from.y, { ms: o.ms ?? 320, angle: (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI, delay: o.delay, depth: o.depth }).setOrigin(0, 0.5)
  }

  /**
   * A hair's line through a point — a cut seen the moment after it is made: it runs across at once, stands so long,
   * then parts (its two lips drawn away from each other) and is gone. `dir` in degrees, `len` from end to end.
   */
  cut(x: number, y: number, o: { dir?: number; len?: number; look?: string; hold?: number; delay?: number; depth?: number } = {}): void {
    const s = this.scene
    const l = lookOf(o.look ?? 'ink')
    const len = o.len ?? 40
    const a = ((o.dir ?? 0) * Math.PI) / 180
    const nx = -Math.sin(a), ny = Math.cos(a)
    const depth = o.depth ?? AIR
    const lips = [-1, 1].map((side) => s.add.rectangle(Math.round(x) + nx * side, Math.round(y) + ny * side, len, 1, l.dark, 0.85).setAngle(o.dir ?? 0).setDepth(depth).setScale(0, 1))
    const heart = s.add.rectangle(Math.round(x), Math.round(y), len, 1, l.hot, 1).setAngle(o.dir ?? 0).setDepth(depth + 0.1).setScale(0, 1)
    const hold = o.hold ?? 140
    s.tweens.add({ targets: [...lips, heart], scaleX: 1, delay: o.delay ?? 0, duration: 45, ease: 'Quad.easeOut' })
    this.after((o.delay ?? 0) + 45 + hold, () => {
      heart.setFillStyle(l.main, 1)
      s.tweens.add({ targets: heart, alpha: 0, scaleX: 1.15, duration: 110, onComplete: () => heart.destroy() })
      lips.forEach((lip, i) => s.tweens.add({ targets: lip, x: lip.x + nx * (i ? 3 : -3), y: lip.y + ny * (i ? 3 : -3), alpha: 0, duration: 190, ease: 'Quad.easeOut', onComplete: () => lip.destroy() }))
    })
  }

  /**
   * A spell's circle (circleStrip): its line runs round in `draw` ms, it turns while it lasts, and it goes out hot,
   * letters rising off its rim. On the ground unless `upright`: then it stands in the air (before a hand, over a head).
   */
  circle(x: number, y: number, o: { pattern?: string; r?: number; look?: string; ms?: number; draw?: number; delay?: number; upright?: boolean; alpha?: number; depth?: number; letters?: number } = {}): void {
    const r = Math.round(o.r ?? 26)
    const look = o.look ?? 'arcane'
    const s = circleStrip(this.scene, look, o.pattern ?? 'arcane', r, !o.upright)
    const img = this.scene.add.image(Math.round(x), Math.round(y), s.key, 0).setDepth(o.depth ?? (o.upright ? AIR : GROUND + 0.2)).setAlpha(0)
    const life = o.ms ?? 700, draw = o.draw ?? 170
    const at = { f: 0 }
    const loop = s.frames - s.draw
    this.scene.tweens.chain({
      targets: at,
      tweens: [
        { f: s.draw - 0.01, delay: o.delay ?? 0, duration: draw, onStart: () => img.setAlpha(o.alpha ?? 1), onUpdate: () => img.setFrame(Math.floor(at.f)) },
        { f: s.draw + life / 75, duration: life, onUpdate: () => img.setFrame(s.draw + (Math.floor(at.f - s.draw) % loop)) },
      ],
      onComplete: () => {
        img.setTint(lookOf(look).hot).setTintMode(Phaser.TintModes.FILL)
        this.scene.tweens.add({ targets: img, alpha: 0, scale: 1.14, duration: 190, ease: 'Quad.easeOut', onComplete: () => img.destroy() })
      },
    })
    // letters let go of its rim while it stands
    const ry = o.upright ? r : r * 0.5
    for (let i = 0; i < (o.letters ?? Math.round(r / 6)); i++) {
      const a = Math.random() * Math.PI * 2
      this.show('rune', x + Math.cos(a) * r * 0.9, y + Math.sin(a) * ry * 0.9, { look, ms: 420 + Math.random() * 260, dy: -(10 + Math.random() * 12), delay: (o.delay ?? 0) + draw + Math.random() * Math.max(60, life - 300), fade: 200, scale: 0.6, depth: AIR - 1 })
    }
  }

  /**
   * Light let down from above onto a spot (shaftStrip): it opens, stands `ms`, and closes; its foot a pool of light
   * (unless `pool` is false), motes rising in it. Drawn behind who stands on the spot unless a depth is given: it lights
   * them, it does not hide them.
   */
  shaft(x: number, y: number, o: { look?: string; w?: number; h?: number; ms?: number; delay?: number; depth?: number; motes?: number; pool?: boolean } = {}): void {
    const look = o.look ?? 'grace'
    const w = Math.round(o.w ?? 22), h = Math.round(o.h ?? 120)
    const s = shaftStrip(this.scene, look, w, h)
    const img = this.scene.add.image(Math.round(x), Math.round(y), s.key, 0).setOrigin(0.5, 1).setDepth(o.depth ?? standing(y) - 0.4).setAlpha(0)
    const life = o.ms ?? 360
    const at = { f: 0 }
    this.scene.tweens.chain({
      targets: at,
      tweens: [
        { f: s.open - 0.01, delay: o.delay ?? 0, duration: 100, onStart: () => img.setAlpha(1), onUpdate: () => img.setFrame(Math.floor(at.f)) },
        { f: s.open + life / 60, duration: life, onUpdate: () => img.setFrame(s.open + (Math.floor(at.f - s.open) % s.hold)) },
        { f: s.frames - 0.01, duration: 150, onStart: () => (at.f = s.open + s.hold), onUpdate: () => img.setFrame(Math.min(s.frames - 1, Math.floor(at.f))) },
      ],
      onComplete: () => img.destroy(),
    })
    this.after(o.delay ?? 0, () => {
      if (o.pool !== false) this.glow(x, y - 2, { look, r: Math.min(30, w * 1.5), ms: life + 250, alpha: 0.55, grow: 1.25, depth: GROUND + 0.4 })
      this.spray(x, y - 2, { look, n: o.motes ?? Math.round(w / 2.5), speed: [8, 30], angle: [-Math.PI * 0.6, -Math.PI * 0.4], gravity: -30, life: [life * 0.7, life + 300], spread: w * 0.45, ramp: [1, 2, 2, 3] })
    })
  }

  /** A gust seen (gustStrip): a line of wind run out a way and curled over, `len` long; `dir` in degrees. */
  gust(x: number, y: number, o: { dir?: number; len?: number; look?: string; ms?: number; delay?: number; flip?: boolean; depth?: number } = {}): void {
    const s = gustStrip(this.scene, o.look ?? 'wind', Math.round(o.len ?? 30))
    this.play(s, x, y, { ms: o.ms ?? 300, angle: o.dir ?? 0, flipY: o.flip, delay: o.delay, depth: o.depth })
  }

  /** The air broken across a flight's way: a ring seen edge on, thrown open and gone. `dir` the way of the flight, degrees. */
  sonic(x: number, y: number, o: { dir?: number; r?: number; look?: string; delay?: number; ms?: number } = {}): void {
    const r = Math.max(4, Math.round(o.r ?? 8))
    this.play(ringStrip(this.scene, o.look ?? 'wind', r, false), x, y, { ms: o.ms ?? 220, delay: o.delay, angle: o.dir ?? 0 }).setScale(0.38, 1)
  }

  /** A light in a colour, swelling and gone (laid over what is under it, never added: over bright ground that is a white disc). */
  glow(x: number, y: number, o: { look?: string; color?: number; r?: number; ms?: number; alpha?: number; depth?: number; delay?: number; grow?: number } = {}): Phaser.GameObjects.Image {
    const r = o.r ?? 20
    const g = this.scene.add.image(x, y, 'glow').setTint(o.color ?? lookOf(o.look).main).setScale(r / 32).setDepth(o.depth ?? AIR).setAlpha(o.delay ? 0 : o.alpha ?? 0.9)
    this.scene.tweens.add({ targets: g, scale: (r / 32) * (o.grow ?? 1.6), alpha: { from: o.alpha ?? 0.9, to: 0 }, delay: o.delay ?? 0, duration: o.ms ?? 260, ease: 'Quad.easeOut', onComplete: () => g.destroy() })
    return g
  }

  // ---------------------------------------------------------------- what flies

  /** Something flown from one point to another: its picture turned the way it goes, a trail after it, what happens as it lands. */
  shot(from: P, to: P, o: ShotOpts = {}): void {
    const s = this.scene
    const dx = to.x - from.x, dy = to.y - from.y
    const len = Math.hypot(dx, dy)
    const ms = o.ms ?? Math.max(60, len * 0.9)
    const a = art(s, o.art ?? 'orb', o.look ?? 'arcane')
    const img = s.add.image(from.x, from.y, a.key).setDepth(o.depth ?? AIR).setAngle((Math.atan2(dy, dx) * 180) / Math.PI).setAlpha(o.delay ? 0 : 1)
    if (o.scale) img.setScale(o.scale)
    const light = o.glow ? s.add.image(from.x, from.y, 'glow').setTint(lookOf(o.look).main).setScale(o.glow / 32).setDepth((o.depth ?? AIR) - 1).setAlpha(o.delay ? 0 : 0.8) : undefined
    const shadow = o.arc ? s.add.ellipse(from.x, from.y + 6, 7, 3, 0x10191c, 0.3).setDepth(GROUND + 0.5) : undefined
    // (its wake: a tongue of air with the look's deep along its sides — light alone is lost over pale ground)
    const tail = o.streak ? [s.add.image(from.x, from.y, wakeStrip(s, o.look ?? 'arcane', Math.max(8, Math.round(o.streak / 4) * 4), o.streak >= 20 ? 5 : 3).key).setOrigin(1, 0.5).setDepth((o.depth ?? AIR) - 0.5).setAngle(img.angle).setScale(0, 1).setVisible(!o.delay)] : undefined
    const at = { k: 0 }
    let last = { x: from.x, y: from.y }
    s.tweens.add({
      targets: at,
      k: 1,
      delay: o.delay ?? 0,
      duration: ms,
      ease: o.ease ?? 'Linear',
      onStart: () => (img.setAlpha(1), light?.setAlpha(0.8), tail?.forEach((r) => r.setVisible(true))),
      onUpdate: () => {
        const x = from.x + dx * at.k, y = from.y + dy * at.k - (o.arc ? Math.sin(at.k * Math.PI) * o.arc : 0)
        if (o.arc) img.setAngle((Math.atan2(y - last.y, x - last.x) * 180) / Math.PI)
        if (o.spin) img.setAngle(img.angle + o.spin)
        img.setPosition(Math.round(x), Math.round(y))
        // (its line no longer than the way it has come)
        tail?.forEach((r) => r.setPosition(Math.round(x), Math.round(y)).setAngle(img.angle).setScale(Math.min(1, (len * at.k) / Math.max(1, o.streak ?? 1)), 1))
        light?.setPosition(x, y)
        shadow?.setPosition(from.x + dx * at.k, from.y + dy * at.k + 6)
        if (o.trail) {
          // motes laid along the way gone since the last frame, so a fast one leaves no gaps
          const gone = Math.hypot(x - last.x, y - last.y)
          const every = typeof o.trail === 'number' ? o.trail : 3
          for (let d = 0; d < gone; d += every) this.spray(last.x + ((x - last.x) * d) / Math.max(1, gone), last.y + ((y - last.y) * d) / Math.max(1, gone), { look: o.look, n: 1, speed: [0, 8], life: [120, 240], size: [1, 2], depth: (o.depth ?? AIR) - 1 })
        }
        last = { x, y }
      },
      onComplete: () => {
        img.destroy()
        light?.destroy()
        shadow?.destroy()
        tail?.forEach((r) => r.destroy())
        o.onArrive?.()
      },
    })
  }

  /** A beam from one point to another: it opens at once, holds, and thins to nothing. */
  beam(from: P, to: P, o: { look?: string; w?: number; ms?: number; delay?: number; depth?: number } = {}): void {
    const s = this.scene
    const l = lookOf(o.look)
    const len = Math.hypot(to.x - from.x, to.y - from.y)
    const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI
    const w = o.w ?? 6
    // (a hair of a line is the look's own colour alone; a thin one, that with a hot heart; a wide one, all its tones)
    const tones: (readonly [number, number, number])[] = w <= 1 ? [[l.main, 1, 1]] : w <= 2 ? [[l.main, 1, 1], [l.hot, 0.5, 1]] : [[l.deep, 1.6, 0.5], [l.main, 1, 1], [l.light, 0.6, 1], [l.hot, 0.28, 1]]
    const parts = tones.map(([c, k, a]) => s.add.rectangle(from.x, from.y, len, Math.max(1, Math.round(w * k)), c, a).setOrigin(0, 0.5).setAngle(angle).setDepth(o.depth ?? AIR).setScale(1, 0))
    const ms = o.ms ?? 260
    s.tweens.chain({ targets: parts, tweens: [{ scaleY: 1.25, delay: o.delay ?? 0, duration: 40, ease: 'Quad.easeOut' }, { scaleY: 1, duration: ms * 0.3 }, { scaleY: 0, duration: ms * 0.7, ease: 'Quad.easeIn' }], onComplete: () => parts.forEach((p) => p.destroy()) })
    this.after((o.delay ?? 0) + 30, () => {
      for (let d = 0; d < len; d += 9) this.spray(from.x + ((to.x - from.x) * d) / len, from.y + ((to.y - from.y) * d) / len, { look: o.look, n: 1, speed: [10, 40], life: [200, 420], size: [1, 2] })
    })
  }

  /** Lightning from one point to another: a broken line redrawn as it flickers, forks off it, a light at each end. */
  bolt(from: P, to: P, o: { look?: string; forks?: number; ms?: number; delay?: number; w?: number; jag?: number } = {}): void {
    const s = this.scene
    const l = lookOf(o.look ?? 'storm')
    const g = s.add.graphics().setDepth(AIR)
    const len = Math.hypot(to.x - from.x, to.y - from.y)
    const nx = -(to.y - from.y) / Math.max(1, len), ny = (to.x - from.x) / Math.max(1, len)
    const jag = o.jag ?? Math.min(7, 2 + len / 14)
    const dots = (a: P, b: P, c: number, w: number) => {
      // a line laid down in whole pixels
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)))
      g.fillStyle(c, 1)
      for (let i = 0; i <= n; i++) g.fillRect(Math.round(a.x + ((b.x - a.x) * i) / n - w / 2), Math.round(a.y + ((b.y - a.y) * i) / n - w / 2), w, w)
    }
    const draw = (fade: number) => {
      g.clear()
      const steps = Math.max(2, Math.round(len / 8))
      const pts: P[] = []
      for (let i = 0; i <= steps; i++) {
        const k = i / steps
        const off = i === 0 || i === steps ? 0 : (Math.random() - 0.5) * 2 * jag
        pts.push({ x: from.x + (to.x - from.x) * k + nx * off, y: from.y + (to.y - from.y) * k + ny * off })
      }
      const w = o.w ?? 2
      for (let i = 0; i < steps; i++) dots(pts[i], pts[i + 1], fade > 1 ? l.deep : l.main, w + 2)
      for (let i = 0; i < steps; i++) dots(pts[i], pts[i + 1], fade > 1 ? l.main : l.hot, w)
      for (let f = 0; f < (o.forks ?? 2); f++) {
        const at = pts[1 + Math.floor(Math.random() * Math.max(1, steps - 1))]
        const a = Math.atan2(to.y - from.y, to.x - from.x) + (Math.random() < 0.5 ? 1 : -1) * (0.5 + Math.random() * 0.6)
        const fl = 6 + Math.random() * 10
        const mid = { x: at.x + Math.cos(a) * fl * 0.5 + (Math.random() - 0.5) * 3, y: at.y + Math.sin(a) * fl * 0.5 + (Math.random() - 0.5) * 3 }
        const end = { x: at.x + Math.cos(a) * fl, y: at.y + Math.sin(a) * fl }
        dots(at, mid, l.light, 1)
        dots(mid, end, l.main, 1)
      }
    }
    const beats = [0, 45, 90, 150]
    this.after(o.delay ?? 0, () => {
      beats.forEach((b, i) => this.after(b, () => draw(i)))
      this.after(o.ms ?? 210, () => g.destroy())
      this.glow(to.x, to.y, { look: o.look ?? 'storm', r: 16, ms: 200, alpha: 0.8 })
    })
  }

  /** A pillar of light come down on a spot: its head arriving, the column standing a moment, narrowing to a thread. */
  pillar(x: number, y: number, o: { look?: string; w?: number; h?: number; ms?: number; delay?: number; from?: 'sky' | 'ground' } = {}): void {
    const s = this.scene
    const l = lookOf(o.look ?? 'holy')
    const w = o.w ?? 10, h = o.h ?? 120
    const up = o.from === 'ground'
    // in the look's own colours over whatever is under it (light added to bright ground is a white bar): a faint wide
    // body, a brighter middle, a thin hot heart
    const parts = ([[l.main, 1, 0.26], [l.light, 0.46, 0.5], [l.hot, 0.16, 0.92]] as const).map(([c, k, a]) => s.add.rectangle(Math.round(x), y, Math.max(1, Math.round(w * k)), h, c, a).setOrigin(0.5, 1).setDepth(AIR).setScale(1, 0))
    const ms = o.ms ?? 320
    s.tweens.chain({ targets: parts, tweens: [{ scaleY: 1, scaleX: 1.3, delay: o.delay ?? 0, duration: up ? 90 : 50, ease: 'Quad.easeOut' }, { scaleX: 1, duration: ms * 0.35 }, { scaleX: 0, duration: ms * 0.65, ease: 'Quad.easeIn' }], onComplete: () => parts.forEach((p) => p.destroy()) })
    this.after(o.delay ?? 0, () => {
      this.glow(x, y - 4, { look: o.look ?? 'holy', r: w * 2.4, ms: ms, alpha: 0.9 })
      this.spray(x, y, { look: o.look ?? 'holy', n: 8, speed: [20, 70], angle: [-Math.PI, 0], gravity: -40, life: [300, 600], spread: w * 0.5 })
    })
  }

  // ---------------------------------------------------------------- bodies

  /** One drawn again as a shade of itself where it stood, fading (an afterimage). */
  ghost(id: string | undefined, o: { color?: number; look?: string; alpha?: number; ms?: number; at?: P; dx?: number; dy?: number; delay?: number; scale?: number } = {}): void {
    const v = this.host.viewOf(id)
    if (!v) return
    const b = v.body
    const x = (o.at?.x ?? v.root.x) + b.x, y = (o.at?.y ?? v.root.y) + b.y
    const g = this.scene.add.image(x, y, b.texture.key, b.frame.name).setOrigin(b.originX, b.originY).setScale(b.scaleX * (o.scale ?? 1), b.scaleY * (o.scale ?? 1)).setFlipX(b.flipX).setTint(o.color ?? lookOf(o.look).main).setTintMode(Phaser.TintModes.FILL).setAlpha(o.delay ? 0 : o.alpha ?? 0.6).setDepth(standing(y) - 0.5)
    this.scene.tweens.add({ targets: g, alpha: { from: o.alpha ?? 0.6, to: 0 }, x: x + (o.dx ?? 0), y: y + (o.dy ?? 0), delay: o.delay ?? 0, duration: o.ms ?? 320, ease: 'Quad.easeOut', onComplete: () => g.destroy() })
  }

  /** One's body thrown a way and back (a lunge into a blow), or driven back and let settle (a recoil). */
  lunge(id: string | undefined, dx: number, dy: number): void {
    if (id) this.host.jolt(id, dx, dy, true)
  }
  recoil(id: string | undefined, dx: number, dy: number): void {
    if (id) this.host.jolt(id, dx, dy, false)
  }

  /** One's body lifted off the ground and set down again (a hop, a leap's arc): `h` pixels up over `ms`. */
  hop(id: string | undefined, h = 6, ms = 220, delay = 0): void {
    const v = this.host.viewOf(id)
    if (!v) return
    const at = { k: 0 }
    this.scene.tweens.add({ targets: at, k: 1, delay, duration: ms, onUpdate: () => (v.lift = -Math.sin(at.k * Math.PI) * h), onComplete: () => (v.lift = 0) })
  }

  /** One seen wielding its weapon the way it faces. */
  swing(id: string | undefined, dir: string, weapon?: string, offset?: [number, number]): void {
    if (id) this.host.swing(id, dir, weapon, offset)
  }

  /**
   * One's body flown from a point to where it stands now (a dash, a leap: the world has already set it there): hidden
   * where it stands, a likeness of it crossing the way — lifted `arc` pixels at the middle — then itself again.
   */
  fly(id: string | undefined, from: P, o: { ms?: number; arc?: number; ease?: string; delay?: number; trail?: string; shade?: string; steps?: number; onLand?: () => void } = {}): void {
    const v = this.host.viewOf(id)
    if (!v) return void this.after((o.delay ?? 0) + (o.ms ?? 120), () => o.onLand?.())
    const b = v.body
    const to = { x: v.root.x, y: v.root.y }
    const reveal = this.conceal(v)
    const img = this.scene.add.image(from.x + b.x, from.y + b.y, b.texture.key, b.frame.name).setOrigin(b.originX, b.originY).setScale(b.scaleX, b.scaleY).setFlipX(b.flipX).setDepth(standing(from.y))
    if (b.isTinted) img.setTint(b.tintTopLeft).setTintMode(b.tintMode)
    // out of somewhere dark (`shade`): a shape of the look's dark till it is most of the way, lit as it comes clear
    const sh = o.shade ? lookOf(o.shade) : undefined
    if (sh) img.setTint(sh.dark).setTintMode(Phaser.TintModes.FILL)
    if (o.delay) img.setVisible(false)
    const at = { k: 0 }
    let last = 0
    this.scene.tweens.add({
      targets: at,
      k: 1,
      delay: o.delay ?? 0,
      duration: o.ms ?? 120,
      ease: o.ease ?? 'Quad.easeOut',
      onStart: () => img.setVisible(true),
      onUpdate: () => {
        const x = from.x + (to.x - from.x) * at.k, y = from.y + (to.y - from.y) * at.k
        // one arc over the way, or so many strides of it
        const lift = o.steps ? Math.abs(Math.sin(at.k * Math.PI * o.steps)) : Math.sin(at.k * Math.PI)
        img.setPosition(Math.round(x + b.x), Math.round(y + b.y - lift * (o.arc ?? 0))).setDepth(standing(y))
        if (sh && at.k > 0.5 && img.isTinted) {
          img.clearTint()
          if (b.isTinted) img.setTint(b.tintTopLeft).setTintMode(b.tintMode)
        }
        // shades of itself left along the way
        if (o.trail && at.k - last > 0.22) {
          last = at.k
          const g = this.scene.add.image(img.x, img.y, b.texture.key, b.frame.name).setOrigin(b.originX, b.originY).setScale(b.scaleX, b.scaleY).setFlipX(b.flipX).setTint(lookOf(o.trail).main).setTintMode(Phaser.TintModes.FILL).setAlpha(0.55).setDepth(standing(y) - 0.5)
          this.scene.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() })
        }
      },
      onComplete: () => {
        img.destroy()
        reveal()
        o.onLand?.()
      },
    })
  }

  /** One's body lit for a moment in a colour. */
  tint(id: string | undefined, color: number, ms = 90): void {
    const v = this.host.viewOf(id)
    if (!v) return
    v.body.setTint(color).setTintMode(Phaser.TintModes.FILL)
    this.after(ms, () => v.body.clearTint())
  }

  /**
   * One's body taken out of sight; what it returns shows it again. Several may hide the same body at once (a wait, then
   * a flight): it is seen again, as it was, only when the last lets go.
   */
  private conceal(v: FxView): () => void {
    const h = this.hidden.get(v.root) ?? { alpha: v.root.alpha, n: 0 }
    h.n++
    this.hidden.set(v.root, h)
    v.root.setAlpha(0)
    let done = false
    return () => {
      if (done) return
      done = true
      if (--h.n > 0) return
      this.hidden.delete(v.root)
      if (v.root.active) v.root.setAlpha(h.alpha)
    }
  }

  /** One hidden a while, then shown (what a show brings on itself: a summon's rising). */
  hide(id: string | undefined, ms: number): void {
    const v = this.host.viewOf(id)
    if (!v) return
    this.after(ms, this.conceal(v))
  }

  /**
   * One rising out of the ground where it stands: hidden, then drawn up from its feet (its body shown from the bottom,
   * lit in the look's light), dust and motes thrown up round it.
   */
  rise(id: string | undefined, o: { look?: string; ms?: number; delay?: number; tint?: boolean } = {}): void {
    const v = this.host.viewOf(id)
    if (!v) return
    const l = lookOf(o.look)
    const b = v.body
    const ms = o.ms ?? 420
    const reveal = this.conceal(v)
    this.after(o.delay ?? 0, () => {
      reveal()
      if (!b.active) return
      const h = b.frame.height, w = b.frame.width
      const at = { k: 0 }
      if (o.tint !== false) b.setTint(l.light).setTintMode(Phaser.TintModes.FILL)
      this.scene.tweens.add({
        targets: at,
        k: 1,
        duration: ms,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          if (!b.active) return
          // shown from its top down to so far, and set that much lower: it comes up out of the ground
          const shown = Math.max(1, Math.round(h * at.k))
          b.setCrop(0, 0, w, shown)
          v.lift = (h - shown) * b.scaleY
        },
        onComplete: () => {
          if (!b.active) return
          b.setCrop()
          v.lift = 0
          b.clearTint()
        },
      })
    })
  }
}
