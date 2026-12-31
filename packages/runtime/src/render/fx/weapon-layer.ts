// Presentation adapter. The body frame stays authoritative for depth, walking,
// tints and skill effects. Only its picture is replaced while a weapon is held.
import type Phaser from 'phaser'
import type { Look } from '@openworld/engine'
import type { ItemSpriteDef } from '../../assets/types.ts'
import { keyRgb, shade, type RGB } from '../../assets/figure/color.ts'
import { launchPoint, paintPose, stepDown, type Colours, type Point } from './weapon-pose.ts'
import { weaponSounds, type SoundCue } from './weapon-sound.ts'
import { displacement, motion, type BasicAction, type Motion } from './weapon-motion.ts'
import { jets, paintAttack, smoke, strokeCentre } from './weapon-ink.ts'

type Sprite = Phaser.GameObjects.Sprite
type Sound = (name: string, volume: number, rate: number) => void
type Pose = { dir: string; timing: Motion; t: number; item?: ItemSpriteDef }
const css = (rgb: RGB) => 'rgb(' + rgb.join(',') + ')'
function colours(look: Look): Colours {
  const skin = keyRgb(look, 'skin')
  const cloth = keyRgb(look, look.parts.armour ? 'armour.1' : 'outfit.1')
  return { skin: css(skin), shade: css(shade(skin, -1)), cloth: css(cloth), cuff: css(shade(cloth, -1)) }
}

export class WeaponLayer {
  private body?: Sprite
  private layer?: Phaser.GameObjects.Image
  private frame?: Phaser.Textures.CanvasTexture
  private ink?: Colours
  private figure = ''
  private last = ''
  private kind = ''
  private key = ''
  private item?: ItemSpriteDef
  private pose?: Pose
  private lowered = false
  private serial = 0
  private effects = new Set<() => void>()

  constructor(private scene: Phaser.Scene, private sound: Sound) {}

  reset(): void {
    this.unequip()
    for (const dispose of this.effects) dispose()
    if (this.frame) this.scene.textures.remove(this.frame.key)
    this.frame = undefined
  }

  unequip(): void {
    if (this.body?.active) this.body.setVisible(true)
    this.layer?.destroy()
    this.layer = this.body = this.item = this.pose = undefined
    this.lowered = false
    this.last = this.key = ''
  }

  equip(body: Sprite, look: Look, key: string, item: ItemSpriteDef): void {
    if (this.key === key && this.body === body && this.figure === body.texture.key) return
    this.unequip()
    this.key = key
    this.item = item
    this.body = body
    this.kind = look.body
    this.ink = colours(look)
    this.figure = body.texture.key
    const scene = this.scene
    this.frame ??= scene.textures.createCanvas('held:figure', 104, 96)!
    this.layer = scene.add.image(0, 0, this.frame.key).setOrigin(0.5, 60 / 96)
    const root = body.parentContainer
    root.addAt(this.layer, root.getIndex(body) + 1)
  }

  /** A one-tile creature's health bar crosses the raised hand beside it.
   * Keep the bar above the grip on either side, tapering over one tile as
   * the figures part. Use the drawn feet so facing and attacks don't bump it. */
  barLift(x: number, y: number, height: number): number {
    const root = this.body?.parentContainer
    if (!root?.visible || height >= 26) return 0
    const gap = Math.max(Math.abs(Math.abs(x - root.x) - 16), Math.abs(y - root.y))
    return gap >= 16 ? 0 : Math.round(Math.min(10, 26 - height) * (1 - gap / 16))
  }

  draw(dir: string): void {
    const b = this.body, img = this.layer, item = this.pose?.item ?? this.item, tex = this.frame
    if (!b?.active || !img?.active || !item || !tex) return
    const pose = this.pose
    // The skill's own sprite takes over during a melee sweep or a staff cast.
    const show = !this.lowered && !b.isCropped && b.angle === 0
    img.setVisible(show)
    b.setVisible(!show)
    if (!show) return
    img.setPosition(b.x, b.y).setScale(b.scaleX, b.scaleY).setAlpha(b.alpha)
    if (b.isTinted) img.setTint(b.tintTopLeft).setTintMode(b.tintMode)
    else if (img.isTinted) img.clearTint()
    const row = Math.floor(b.frame.cutY / 36)
    const signature = (pose?.dir ?? dir) + ':' + row + ':' + (pose ? Math.floor(pose.t / 8) : -1)
    if (signature === this.last) return
    this.last = signature
    const d = item.hand ?? item
    const image = this.scene.textures.get(d.img).getSourceImage() as CanvasImageSource
    const g = tex.getContext()
    g.clearRect(0, 0, tex.width, tex.height)
    g.save()
    g.translate(52, 60)
    paintPose(g, { figure: b.frame.source.image as CanvasImageSource, row, body: this.kind, colours: this.ink!,
      dir: pose?.dir ?? dir, item, sheet: image, timing: pose?.timing, elapsed: pose?.t })
    if (pose?.timing.kind === 'recoil') {
      g.translate(0, stepDown(row))
      jets(g, launchPoint(this.kind, pose.dir, 'recoil', pose.timing.offset), pose.dir, pose.timing, pose.t)
    }
    g.restore()
    tex.refresh()
  }

  /** A skill has its own hits and missile timing. Supply only the hand motion. */
  skill(d: ItemSpriteDef, dir: string, offset?: Point): boolean {
    if (!this.item || !this.body?.active) return false
    if (d.swing === 'sweep' || d.swing === 'point') {
      const layer = this.layer
      this.lowered = true
      this.scene.tweens.addCounter({ duration: d.swing === 'sweep' ? 242 : 315, onComplete: () => {
        if (this.layer === layer) this.lowered = false
      } })
      return false
    }
    if (!d.swing) return false
    const timing = motion(d.swing, 1, d.burst)
    timing.offset = offset
    this.play(dir, timing, undefined, undefined, timing.kind === 'seal' ? 0 : timing.release, undefined, d)
    return true
  }

  strike(action: BasicAction, tint?: string, target?: { x: number; y: number }): void {
    this.play(action.dir, action.timing, action, tint, 0, target)
  }

  /** An ordinary blow whose stroke and mark a show draws: the hand and its sounds, the impact heard as the show lands it. */
  wield({ dir, timing, damage, cue }: BasicAction, contact = timing.contact): void {
    this.play(dir, timing, undefined, undefined, 0, undefined, undefined, weaponSounds({ ...timing, contact }, !!damage, cue.fx.split(':')[1]))
  }

  /** A moving stamp or a stationary cloud. Bounds are independent of range,
   * including the long diagonals of a marksman with map-wide reach. */
  private stamp(depth: number) {
    const scene = this.scene
    const size = 112
    const tex = scene.textures.createCanvas('held:stroke:' + ++this.serial, size, size)!
    const img = scene.add.image(0, 0, tex.key).setVisible(false).setDepth(depth)
    return {
      paint(x: number, y: number, draw: (g: CanvasRenderingContext2D) => void) {
        if (!img.active) return
        img.setPosition(x, y).setVisible(true)
        const g = tex.getContext()
        g.clearRect(0, 0, size, size)
        g.save()
        g.translate(size / 2, size / 2)
        draw(g)
        g.restore()
        tex.refresh()
      },
      destroy() {
        img.destroy()
        scene.textures.remove(tex.key)
      },
    }
  }

  private play(dir: string, timing: Motion, action: BasicAction | undefined, tint: string | undefined, from: number, target?: { x: number; y: number }, item?: ItemSpriteDef, heard?: SoundCue[]): void {
    const body = this.body
    if (!body?.active) return
    const scene = this.scene
    const root = body.parentContainer
    const pose = this.pose = { dir, timing, t: from, item }
    this.last = ''
    const [dx, dy] = action ? displacement(action) : [0, 0]
    const start = launchPoint(this.kind, dir, timing.kind, timing.offset)
    const fired = timing.kind === 'recoil'
    const landing = !!action?.damage
    const end: Point = [dx * 16, dy * 16 - 10]
    // The travelling pixels and smoke occupy their own short-lived world layer.
    // No camera, actor container, simulation coordinate or collision box moves.
    const depth = timing.kind === 'seal' && dir === 'up' ? root.depth - 0.1 : 1e6
    const cloud = fired ? this.stamp(depth) : undefined
    const stroke = action ? this.stamp(depth) : undefined
    let origin: Point | undefined
    const duration = Math.max(timing.rest, fired ? timing.release + 705 : timing.contact + 255)
    const sounds = heard ?? (action || fired ? weaponSounds(timing, landing, action?.cue.fx.split(':')[1]) : [])
    let next = 0
    const step = (ms: number) => {
      if (pose === this.pose) {
        pose.t = ms
        if (ms >= timing.rest) this.pose = undefined
      }
      while (next < sounds.length && ms >= sounds[next].at) {
        const cue = sounds[next++]
        this.sound(cue.name, cue.gain, cue.rate)
      }
      if (ms < timing.release) return
      if (!stroke && !cloud) return
      if (!origin) {
        if (!root.active) return
        origin = [Math.round(root.x), Math.round(root.y)]
        start[1] += stepDown(Math.floor(body.frame.cutY / 36))
        // A target stays in its struck cell when the player runs on.
        if (target) {
          end[0] = Math.round(target.x) - origin[0]
          end[1] = Math.round(target.y) - origin[1]
        }
      }
      const [sx, sy] = origin
      cloud?.paint(sx + start[0], sy + start[1], g => smoke(g, [0, 0], dir, timing, ms))
      if (stroke) {
        const [x, y] = strokeCentre(start, end, timing, ms)
        stroke.paint(sx + x, sy + y, g => {
          g.translate(-x, -y)
          paintAttack(g, start, end, dir, timing, ms, landing, tint)
        })
      }
    }
    const dispose = (cancel = true) => {
      if (!this.effects.delete(dispose)) return
      if (cancel) tween.stop()
      stroke?.destroy()
      cloud?.destroy()
      if (this.pose === pose) this.pose = undefined
    }
    const tween = scene.tweens.addCounter({ from, to: duration, duration: duration - from,
      onUpdate: tw => step(tw.getValue() ?? duration), onComplete: () => dispose(false) })
    this.effects.add(dispose)
    step(from)
  }
}
