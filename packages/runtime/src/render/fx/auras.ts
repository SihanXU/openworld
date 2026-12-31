// The auras (docs/skill-shows.md §8): what lies on someone for a while and is no status — a ward, a buff of a skill, a
// veil, a mark set on a foe — drawn on them for as long as the frame says it stays (EntitySnap.auras, filled by a
// module's frame hook). A cast's show is the moment it is laid; the aura is its standing. A game gives its own by the
// skill's id (ClientGame.skillAuras); one with none is drawn by its kind's here, in the skill's colours.

import type Phaser from 'phaser'
import { AIR, GROUND, standing, type FxKit, type P } from './kit.ts'

/** An aura standing on one: what it is, and what a show of it draws with. Everything it starts ends with it. */
export class AuraStage {
  private ends: (() => void)[] = []
  private kept: Phaser.GameObjects.Image[] = []
  private began: number
  private over = false

  constructor(
    readonly kit: FxKit,
    /** The one it lies on. */
    readonly who: string,
    /** `ward`, `buff`, `mark`, `veil`, `haste`, `rally`, `guard`, `aim`, `envenom`. */
    readonly kind: string,
    readonly look: string,
    /** The skill it is of, when it is one's. */
    readonly skill?: string,
  ) {
    this.began = kit.scene.time.now
  }

  /** The one it lies on, as drawn now: its feet, its body's middle. */
  get feet(): P {
    return this.kit.feet(this.who)
  }
  get chest(): P {
    return this.kit.chest(this.who)
  }
  /** Whether the one it lies on is drawn at all (a body out of the view, or gone, has no place). */
  get seen(): boolean {
    return !!this.kit.host.viewOf(this.who)
  }

  /** Again and again while it stays, so far apart (and once as it begins, unless `late`). */
  every(ms: number, fn: () => void, late = false): void {
    const run = () => void (!this.over && this.seen && fn())
    const timer = this.kit.scene.time.addEvent({ delay: ms, loop: true, callback: run })
    this.ends.push(() => timer.remove())
    if (!late) run()
  }

  /** Every drawn frame while it stays: `t`, milliseconds since it began. */
  frame(fn: (t: number) => void): void {
    const scene = this.kit.scene
    const run = () => void (!this.over && this.seen && fn(scene.time.now - this.began))
    scene.events.on('update', run)
    this.ends.push(() => scene.events.off('update', run))
    run()
  }

  /** One of the small pictures (pixels.ts art) kept while it stays: faded out as it ends. */
  image(art: string, look = this.look, depth = AIR): Phaser.GameObjects.Image {
    const p = this.chest
    const img = this.kit.scene.add.image(p.x, p.y, this.kit.art(art, look)).setDepth(depth).setAlpha(0)
    this.kit.scene.tweens.add({ targets: img, alpha: 1, duration: 160 })
    this.kept.push(img)
    return img
  }

  /** Done as it ends. */
  onEnd(fn: () => void): void {
    this.ends.push(fn)
  }

  end(): void {
    if (this.over) return
    this.over = true
    for (const fn of this.ends) fn()
    for (const img of this.kept) {
      this.kit.scene.tweens.killTweensOf(img)
      this.kit.scene.tweens.add({ targets: img, alpha: 0, duration: 180, onComplete: () => img.destroy() })
    }
  }
}

/** How an aura is drawn: everything it sets going through the stage ends with the aura. */
export type AuraShow = (a: AuraStage) => void

const rnd = (a: number, b: number) => a + Math.random() * (b - a)

/** Things kept turning round a body: before it on the near side, behind it on the far. */
export const orbit = (a: AuraStage, art: string, n: number, o: { look?: string; r?: number; period?: number; lift?: number; tilt?: boolean } = {}): void => {
  const imgs = Array.from({ length: n }, () => a.image(art, o.look))
  a.frame((t) => {
    const m = a.chest
    imgs.forEach((img, i) => {
      const ang = (t / (o.period ?? 1600)) * Math.PI * 2 + (i / n) * Math.PI * 2
      const far = Math.sin(ang) < 0
      img.setPosition(Math.round(m.x + Math.cos(ang) * (o.r ?? 10)), Math.round(m.y + (o.lift ?? 0) + Math.sin(ang) * (o.r ?? 10) * 0.45)).setDepth(far ? standing(a.feet.y) - 2 : AIR)
      if (o.tilt) img.setAngle((ang * 180) / Math.PI + 90)
    })
  })
}

/** A sign kept over a head, bobbing. */
export const overhead = (a: AuraStage, art: string, o: { look?: string; up?: number; bob?: number } = {}): void => {
  const img = a.image(art, o.look)
  a.frame((t) => {
    const m = a.chest
    img.setPosition(Math.round(m.x), Math.round(m.y - (o.up ?? 17) + Math.sin(t / 260) * (o.bob ?? 1.5)))
  })
}

/** Motes let go from the feet, rising: the plain sign of a strength laid on. */
export const rising = (a: AuraStage, o: { look?: string; every?: number; n?: number } = {}): void =>
  a.every(o.every ?? 380, () => {
    const f = a.feet
    a.kit.spray(f.x, f.y - 2, { look: o.look ?? a.look, n: o.n ?? 1, angle: [-Math.PI * 0.75, -Math.PI * 0.25], speed: [10, 24], gravity: -34, life: [420, 760], spread: 7 })
  })

/** Each kind's own, for an aura the game has none for. */
export const AURA_DEFAULTS: Record<string, AuraShow> = {
  // a ward: two lights turning round the warded, a faint ring kept on the ground under it
  ward: (a) => {
    orbit(a, 'orb', 2, { r: 10, period: 1800 })
    a.every(700, () => a.kit.ring(a.feet.x, a.feet.y, { look: a.look, r: 9, ms: 700 }))
  },
  buff: (a) => rising(a),
  // a mark: its sign over the marked one's head
  mark: (a) => overhead(a, 'reticle'),
  // a veil: smoke at the heel of a body the scene draws half seen while it stays
  veil: (a) => a.every(320, () => a.kit.puff(a.feet.x + rnd(-4, 4), a.feet.y - 3, { look: 'shadow', r: 4, rise: 7, ms: 520, alpha: 0.7, tones: [3, 4, 5] })),
  // quickness: shades of the body left a step behind (seen only as it moves)
  haste: (a) => a.every(90, () => a.kit.ghost(a.who, { look: 'wind', ms: 220, alpha: 0.3 }), true),
  rally: (a) => rising(a, { look: 'war', every: 300 }),
  guard: (a) => orbit(a, 'shield', 1, { look: 'steel', r: 9, period: 1400 }),
  aim: (a) => overhead(a, 'eye', { look: 'wind', up: 20 }),
  envenom: (a) => a.every(460, () => a.kit.spray(a.chest.x + rnd(-3, 3), a.chest.y + 3, { look: 'poison', n: 1, speed: [0, 5], gravity: 90, life: [300, 460] })),
}

/** The auras now standing, by whom they lie on. */
export class Auras {
  private on = new Map<string, Map<string, AuraStage>>()

  constructor(private kit: FxKit, private own: () => Record<string, AuraShow> | undefined) {}

  /** The auras the frame tells on one (`<kind>[:<look>[:<skill>]]`): those new begin, those no longer told end. */
  sync(who: string, keys: string[] | undefined): void {
    const mine = this.on.get(who)
    if (!keys?.length && !mine) return
    const now = new Set(keys ?? [])
    if (mine)
      for (const [key, stage] of mine)
        if (!now.has(key)) {
          stage.end()
          mine.delete(key)
        }
    for (const key of now) {
      if (mine?.has(key)) continue
      const [kind, look, skill] = key.split(':')
      const show = (skill ? this.own()?.[skill] : undefined) ?? this.own()?.[kind] ?? AURA_DEFAULTS[kind]
      if (!show) continue
      const stage = new AuraStage(this.kit, who, kind, look || 'arcane', skill || undefined)
      try {
        show(stage)
      } catch (err) {
        // an aura that fails costs its picture only
        console.warn(`[aura] ${key}: ${String(err)}`)
        stage.end()
      }
      ;(this.on.get(who) ?? this.on.set(who, new Map()).get(who)!).set(key, stage)
    }
    if (mine && !mine.size) this.on.delete(who)
  }

  /** One no longer drawn: its auras end. */
  drop(who: string): void {
    for (const stage of this.on.get(who)?.values() ?? []) stage.end()
    this.on.delete(who)
  }

  clear(): void {
    for (const who of [...this.on.keys()]) this.drop(who)
  }

  /** How many stand (a test's). */
  get size(): number {
    let n = 0
    for (const m of this.on.values()) n += m.size
    return n
  }
}

export { GROUND }
