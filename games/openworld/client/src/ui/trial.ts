import { mountWindow } from '@openworld/runtime/src/ui/components/index.ts'
/// <reference types="vite/client" />

// The trial grounds' panel (docs/trial.md), OpenWorld's own (ui/panels.ts, the key `trial`): opened as the trial run
// begins and by its button. Four pages — a profession on any path, its skills learned at once and the skill bar laid
// out; any creature set down on the field, to come at one, to answer only a blow, or to stand as a dummy; any boss; and
// the traveller made whole, the hour, the way back to the title. Its acts are the worker's (client src/trial.ts).

import type { Frame, SkillDef, Text } from '@openworld/engine'
import { thirdOf } from '@openworld/modules'
import { BOSSES, CREATURE_ROLES, PATHS, SKILLS, SKILL_PROFESSIONS } from '@openworld-game/content'
import { catalog, ontology } from '@openworld/runtime/src/game.ts'
import { assetUrl } from '@openworld/runtime/src/render/assets.ts'
import { esc, locale, tx } from '@openworld/runtime/src/ui/common.ts'
import { fillKeys, keys } from '@openworld/runtime/src/keymap.ts'
import { skillPng } from '@openworld/runtime/src/ui/skillIcons.ts'
import type { GamePanel, PanelContext } from '@openworld/runtime/src/ui/panels.ts'
import { DUMMY_HP, skillAdvancement, trialCreatures, trialSkills, type TrialMode, type TrialOp } from '../trial.ts'
import { TRIAL_WEAPONS } from '../trial-weapons.ts'
import css from './trial.css?inline'
import { useStyle } from './style.ts'

type Tab = 'profession' | 'creatures' | 'bosses' | 'tools'

const L = (en: string, zh: string): Text => ({ en, zh })
const say = (t: Text) => esc(tx(t))
const TABS: [Tab, Text][] = [['profession', L('Professions', '职业')], ['creatures', L('Monsters', '怪物')], ['bosses', L('Bosses', '首领')], ['tools', L('Tools', '工具')]]
const MODES: [TrialMode, Text, Text][] = [
  ['fight', L('Attacks', '主动攻击'), L('Comes at you on sight.', '看见你就扑上来。')],
  ['wary', L('Answers', '被打才还手'), L('Fights back once struck.', '你先动手，它才还手。')],
  ['still', L('Dummy', '木桩'), L(`Never fights back; ${DUMMY_HP} health.`, `从不还手，生命 ${DUMMY_HP}。`)],
]
const ROLE: Record<string, Text> = { swarm: L('swarm', '群怪'), fighter: L('fighter', '战士'), caster: L('caster', '远程'), brute: L('brute', '壁垒'), elite: L('elite', '精英') }
const HOURS: [number, Text][] = [[6, L('Dawn', '清晨')], [12, L('Noon', '正午')], [18, L('Dusk', '黄昏')], [0, L('Midnight', '午夜')]]
const SKILL_BY_ID = new Map(SKILLS.map((s) => [s.id, s]))
/** A line naming the skill bar's keys as the player has them now (`{key:bars}`, `{key:casts}`). */
const castKeys = (text: string, zh: boolean) => fillKeys(text, keys.map, zh ? 'zh' : 'en')

/** A creature kind as the monsters' page lists it. */
interface Kind {
  type: string
  name: Text
  family: string
  level: number
  hp: number
  atk: number
  def: number
  role?: string
  /** Its picture: the catalogue's creature sheet. */
  sheet?: { dir: string; sheet: string; cols: number; rows: number; tint?: number }
}

/** Every creature kind the world has, by family, but the bosses' bodies (they are set down whole, on their own page). */
function creatureKinds(): Kind[] {
  const types = ontology().types
  const inherited = <T>(id: string, read: (t: (typeof types)[string]) => T | undefined): T | undefined => {
    for (let at = id; at.includes('/'); at = at.slice(0, at.lastIndexOf('/'))) {
      const v = types[at] && read(types[at])
      if (v !== undefined) return v
    }
    return undefined
  }
  const prop = (id: string, key: string) => Number(inherited(id, (t) => t.props?.[key] as number | undefined) ?? 0)
  return trialCreatures(types)
    .map((id) => {
      const sprite = inherited(id, (t) => t.sprite)
      const leaf = id.split('/').pop()!
      const sheet = sprite ? catalog().creatures[`${sprite}:${leaf}`] ?? catalog().creatures[sprite] : undefined
      return { type: id, name: types[id].name ?? L(leaf, leaf), family: id.split('/')[2], level: prop(id, 'level'), hp: prop(id, 'maxHp') || prop(id, 'hp'), atk: prop(id, 'atk'), def: prop(id, 'def'), role: CREATURE_ROLES[id], sheet }
    })
    .sort((a, b) => a.family.localeCompare(b.family) || a.level - b.level || a.type.localeCompare(b.type))
}

const images = new Map<string, Promise<HTMLImageElement>>()
const image = (url: string) => {
  let p = images.get(url)
  if (!p) {
    p = new Promise((ok, no) => Object.assign(new Image(), { onload: function (this: HTMLImageElement) { ok(this) }, onerror: no, src: url }))
    images.set(url, p)
  }
  return p
}
/** A creature's picture: its sheet's first frame (facing down). */
function paintKinds(root: HTMLElement, kinds: Kind[]): void {
  const by = new Map(kinds.map((k) => [k.type, k]))
  root.querySelectorAll<HTMLElement>('[data-kind-art]').forEach((el) => {
    const a = by.get(el.dataset.kindArt!)?.sheet
    if (!a) return
    image(assetUrl(`${a.dir}/${a.sheet}`)).then((img) => {
      const w = Math.floor(img.width / a.cols), h = Math.floor(img.height / a.rows)
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
      const g = c.getContext('2d')!
      g.imageSmoothingEnabled = false
      g.drawImage(img, 0, 0, w, h, 0, 0, w, h)
      // an element's kind in its colour, as the world tints it (a multiply), its outline kept
      if (a.tint !== undefined) {
        g.globalCompositeOperation = 'multiply'
        g.fillStyle = `#${a.tint.toString(16).padStart(6, '0')}`
        g.fillRect(0, 0, w, h)
        g.globalCompositeOperation = 'destination-in'
        g.drawImage(img, 0, 0, w, h, 0, 0, w, h)
      }
      el.replaceChildren(c)
    }, () => {})
  })
}

class TrialPanel implements GamePanel {
  private tab: Tab = 'profession'
  private sig = ''
  private frame?: Frame
  /** The profession page's choice: a profession, a path (none: the first advancement only), the third, the skills learned. */
  private pick = { profession: SKILL_PROFESSIONS[0].id, path: '' as string, third: true, learn: true, sample: 1 }
  private mode: TrialMode = 'fight'
  private count = 1
  /** The skill bar's slot chosen, for the next skill clicked to go in. */
  private slot = 0
  private kinds?: Kind[]
  /** The last act's word, under the page. */
  private note = ''

  constructor(private ctx: PanelContext) {
    useStyle('trial', css)
  }

  show(f: Frame | undefined): void {
    this.frame = f
    // the page opens on the profession one has, if any
    const p = f?.player.props
    if (typeof p?.profession === 'string' && SKILL_PROFESSIONS.some((r) => r.id === p.profession)) {
      this.pick.profession = p.profession
      this.pick.sample = TRIAL_WEAPONS[p.profession]?.find((w) => w.type === f?.player.held?.type)?.sample ?? 1
      this.pick.path = typeof p.path === 'string' ? p.path : ''
      this.pick.third = Number(p.advancement ?? 1) >= 3 || !p.path
    }
    this.sig = ''
    if (f) this.render(f)
  }

  render(f: Frame): void {
    this.frame = f
    const me = f.player
    const called = f.entities.filter((e) => e.tags.includes('trial:called'))
    const sig = JSON.stringify([locale.value, this.tab, this.pick, this.mode, this.count, this.slot, this.note, me.props.profession, me.props.path, me.props.advancement, me.props.invulnerable, me.held?.type, me.skills.length, me.skillbar.map((s) => s?.id ?? null), me.actives.map((a) => a.id), called.length])
    if (sig === this.sig) return
    this.sig = sig
    const zh = locale.value === 'zh'
    const now = this.current(f)
    this.ctx.host.innerHTML = `<section class="sheet wood tr-sheet" role="dialog" aria-modal="true" aria-labelledby="tr-title">
      <header><b id="tr-title">${zh ? '体验场' : 'Trial Grounds'}</b><span class="tr-now">${esc(now)}</span><button class="x" data-close aria-label="${zh ? '关闭' : 'Close'}">✕</button></header>
      <nav class="tr-tabs ui-tabs" role="tablist">${TABS.map(([id, name]) => `<button role="tab" data-tab="${id}" aria-selected="${id === this.tab}">${say(name)}</button>`).join('')}</nav>
      <div class="tr-page">${this.page(f)}</div>
      <footer><span class="tr-note" aria-live="polite">${esc(this.note)}</span><span class="tr-help">${zh ? `场上召唤物 ${called.length} 个 · 打开面板时时间暂停` : `${called.length} called on the field · time stops while this is open`}</span></footer>
    </section>`
    mountWindow(this.ctx.host.querySelector<HTMLElement>('.sheet')!, { size: 'lg', onClose: () => this.ctx.close() })
    this.wire()
    if (this.tab === 'creatures') paintKinds(this.ctx.host, this.kinds!)
  }

  /** "Assassin · Shadowdancer · Phantom" */
  private current(f: Frame): string {
    const p = f.player.props
    const role = SKILL_PROFESSIONS.find((r) => r.id === p.profession)
    if (!role) return locale.value === 'zh' ? '尚未选择职业' : 'No profession yet'
    const path = role.paths?.find((x) => x.id === p.path)
    const third = Number(p.advancement ?? 1) >= 3 && path ? thirdOf(role, path.id)?.name : undefined
    return [tx(role.name), path && tx(path.name), third && tx(third)].filter(Boolean).join(' · ')
  }

  private page(f: Frame): string {
    if (this.tab === 'profession') return this.professionPage(f)
    if (this.tab === 'creatures') return this.creaturePage()
    if (this.tab === 'bosses') return this.bossPage()
    return this.toolPage(f)
  }

  private weaponRow(f: Frame): string {
    const zh = locale.value === 'zh'
    const { profession, sample } = this.pick
    const line = TRIAL_WEAPONS[profession]
    const live = line.some((w) => w.type === f.player.held?.type)
    const hint = live
      ? L('Click to swap. Skills and cooldowns stay.', '点击即换，保留加点、技能栏和冷却。')
      : L('Choose a weapon, then apply the profession.', '先选武器，再点「应用」切换职业。')
    const selected = line[sample - 1]
    const note = selected.picture.burst
      ? L('Three jets, one hit. Recoil leaves your feet planted.', '三管错峰喷焰，一轮普攻计一次命中。后坐不移位。')
      : selected.picture.swing === 'recoil'
        ? L('Cradle, level and fire once. Shooting talents still apply.', '斜抱手铳，抬平单发。沿用射术天赋。')
        : selected.picture.swing === 'shoot'
          ? L('One press nocks, draws and releases the arrow.', '点击一次完成搭箭、拉弦和松弦。')
          : selected.picture.swing === 'seal'
            ? L('Hold the cross upright. The seal strikes one cell ahead.', '直立捧持十字架，向前方一格施印。')
            : profession === 'mage'
              ? L('Ice and fire staves keep their element. Neutral staves can attune.', '霜冠属冰，烬心属火。其余法杖可用元素亲和。')
              : L('All five samples share the same base power.', '这五件试用武器的基础威力相同。')
    const aim = profession === 'ranger' || profession === 'mage'
      ? L('Aim at any angle. Hold to follow the pointer. Amber marks an obstruction.', '鼠标可斜瞄，按住左键随指针射击。橙色短线表示受阻。')
      : undefined
    return `<h3>${zh ? '2 · 主手试装（编号与暂名仅供选稿）' : '2 · Trial weapons (working names and numbers)'}</h3>
      <div class="tr-row tr-weapons">${line.map(({ picture: d, name, sample: n }) => {
        const label = (zh ? '试样 ' : 'Sample ') + n
        const style = `background-image:url('${esc(assetUrl(d.img))}');background-position:-${d.x * 2}px -${d.y * 2}px`
        return `<button data-sample="${n}" class="tr-card${n === sample ? ' on' : ''}" aria-pressed="${n === sample}"><i aria-hidden="true" style="${style}"></i><span><small>${label}</small><b>${say(name)}</b></span></button>`
      }).join('')}</div>
      <p class="tr-small">${say(hint)} ${say(note)}${aim ? ' ' + say(aim) : ''}</p>`
  }

  private professionPage(f: Frame): string {
    const zh = locale.value === 'zh'
    const role = SKILL_PROFESSIONS.find((r) => r.id === this.pick.profession)!
    const paths = PATHS[role.id] ?? []
    const path = paths.find((x) => x.id === this.pick.path)
    const tier = !path ? 1 : this.pick.third ? 3 : 2
    const own = trialSkills(role.id, path?.id, tier)
    const third = path && thirdOf(role, path.id)?.name
    const card = (attrs: string, on: boolean, icon: string, name: Text, doc?: Text) =>
      `<button class="tr-card${on ? ' on' : ''}" ${attrs} aria-pressed="${on}"><img src="${skillPng(icon)}" alt=""><span><b>${say(name)}</b>${doc ? `<small>${say(doc)}</small>` : ''}</span></button>`
    const bar = f.player.skillbar
    const actives = f.player.actives.map((a) => SKILL_BY_ID.get(a.id)).filter((s): s is SkillDef => !!s)
    return `<h3>${zh ? '1 · 职业' : '1 · Profession'}</h3>
      <div class="tr-row tr-roles">${SKILL_PROFESSIONS.map((r) => card(`data-role="${r.id}"`, r.id === role.id, r.icon, r.name)).join('')}</div>
      ${this.weaponRow(f)}
      <h3>${zh ? '3 · 二转分支' : '3 · Path (second advancement)'}</h3>
      <div class="tr-row tr-paths">${card('data-path=""', !path, role.icon, L('First advancement only', '只做一转'), L('The profession\'s own tree.', '只有本职业的一转技能树。'))}${paths.map((x) => card(`data-path="${x.id}"`, x.id === path?.id, x.icon ?? role.icon, x.name, x.doc)).join('')}</div>
      <div class="tr-opts">
        <label class="${path ? '' : 'off'}"><input type="checkbox" data-third ${this.pick.third ? 'checked' : ''} ${path ? '' : 'disabled'}> ${zh ? '三转' : 'Third advancement'}${third ? ` · ${say(third)}` : ''}</label>
        <label><input type="checkbox" data-learn ${this.pick.learn ? 'checked' : ''}> ${zh ? '学满本职业技能' : 'Learn every skill of it'}</label>
        <button class="primary tr-apply" data-apply>${zh ? `应用 · ${own.length} 个技能` : `Apply · ${own.length} skills`}</button>
      </div>
      <p class="tr-small">${zh ? '应用后：换上这个职业的武器和副手，等级 20，所有技能点重置；不勾"学满"就只给技能点，自己在技能树（K）里加。' : 'Applying hands over its weapon and off-hand piece at level 20, every point given back; unticked, the points are given to spend in the skill tree (K) yourself.'}</p>
      <h3>${zh ? '4 · 技能栏' : '4 · Skill bar'}</h3>
      <p class="tr-small">${esc(castKeys(zh ? '先点一格，再点技能放进去。施放：{key:bars} 切到技能栏，再按 {key:casts}。' : 'Pick a slot, then a skill. To cast, {key:bars} turns the numbers to the bar, then {key:casts}.', zh))}</p>
      <div class="tr-bar">${bar.map((s, i) => {
        const def = s && SKILL_BY_ID.get(s.id)
        return `<button class="tr-slot${i === this.slot ? ' on' : ''}" data-slot="${i}" title="${def ? say(def.name) : ''}"><i>${i + 1}</i>${def ? `<img src="${skillPng(def.icon ?? def.id)}" alt="">` : ''}</button>`
      }).join('')}</div>
      <div class="tr-actives">${actives.length ? actives.map((s) => `<button class="tr-skill${bar.some((b) => b?.id === s.id) ? ' set' : ''}" data-skill="${s.id}" title="${say(s.doc)}"><img src="${skillPng(s.icon ?? s.id)}" alt=""><span>${say(s.name)}</span>${skillAdvancement(s) > 1 ? `<em>${skillAdvancement(s) === 2 ? (zh ? '二转' : 'II') : zh ? '三转' : 'III'}</em>` : ''}</button>`).join('') : `<p class="tr-small">${zh ? '还没有学会主动技能。' : 'No active skills learned yet.'}</p>`}</div>`
  }

  private creaturePage(): string {
    const zh = locale.value === 'zh'
    this.kinds ??= creatureKinds()
    // the monsters by family, the weakest first; the beasts of the farm last
    const lowest = (fam: string) => (fam === 'animal' ? Infinity : Math.min(...this.kinds!.filter((k) => k.family === fam).map((k) => k.level)))
    const families = [...new Set(this.kinds.map((k) => k.family))].sort((a, b) => lowest(a) - lowest(b) || a.localeCompare(b))
    const types = ontology().types
    return `<div class="tr-opts">
        <span class="tr-seg">${MODES.map(([id, name, doc]) => `<button class="${id === this.mode ? 'on' : ''}" data-mode="${id}" aria-pressed="${id === this.mode}" title="${say(doc)}">${say(name)}</button>`).join('')}</span>
        <span class="tr-seg">${[1, 3, 5].map((n) => `<button class="${n === this.count ? 'on' : ''}" data-count="${n}" aria-pressed="${n === this.count}">×${n}</button>`).join('')}</span>
        <button data-clear>${zh ? '清场' : 'Clear the field'}</button>
      </div>
      <p class="tr-small">${say(MODES.find(([id]) => id === this.mode)![2])} ${zh ? '点一种怪物，就召唤到你前方的场地上。' : 'Click a kind to set it down on the field ahead of you.'}</p>
      ${families.map((fam) => `<h3>${say(types[`actor/creature/${fam}`]?.name ?? L(fam, fam))}</h3><div class="tr-grid">${this.kinds!.filter((k) => k.family === fam).map((k) => `<button class="tr-kind" data-kind="${k.type}">
          <span class="tr-art" data-kind-art="${k.type}">${esc(tx(k.name).slice(0, 1))}</span>
          <span><b>${say(k.name)}</b><small>Lv ${k.level || 1}${k.role ? ` · ${say(ROLE[k.role])}` : ''}</small><small>${zh ? '生命' : 'HP'} ${k.hp} · ${zh ? '攻' : 'ATK'} ${k.atk} · ${zh ? '防' : 'DEF'} ${k.def}</small></span>
        </button>`).join('')}</div>`).join('')}`
  }

  private bossPage(): string {
    const zh = locale.value === 'zh'
    const studio = `${import.meta.env.BASE_URL}boss-gallery.html`
    return `<p class="tr-small">${zh ? '场上同一时间只有一位首领；召唤新的会替换旧的。战斗和正式游戏里一样：看清地面的红色预警，离开标记格。' : 'One boss on the field at a time: a new one takes the old one\'s place. The fight is the game\'s own: mind the red warnings on the ground.'}</p>
      <div class="tr-bosses">${BOSSES.map((b) => `<div class="tr-boss">
        <div><b>${say(b.name)}</b><small>${b.footprint.join('×')} ${zh ? '格' : 'cells'} · ${zh ? '生命' : 'HP'} ${b.hp} · ${zh ? '攻' : 'ATK'} ${b.atk} · ${zh ? '防' : 'DEF'} ${b.defense} · ${b.encounter.phases.length} ${zh ? '个阶段' : 'phases'} · ${b.skills.length} ${zh ? '个技能' : 'skills'}</small>
        <small class="tr-moves">${[...new Set(b.skills.map((s) => tx(s.name)))].map(esc).join(' · ')}</small></div>
        <span class="tr-boss-acts"><button class="primary" data-boss="${b.id}">${zh ? '召唤' : 'Call'}</button><a href="${studio}?boss=${b.id}" target="_blank" rel="noopener">${zh ? '看招式 ↗' : 'Moves ↗'}</a></span>
      </div>`).join('')}</div>`
  }

  private toolPage(f: Frame): string {
    const zh = locale.value === 'zh'
    const god = f.player.props.invulnerable === true
    return `<div class="tr-tools">
        <button class="primary" data-heal>${zh ? '回满：生命、状态、技能冷却' : 'Made whole: health, statuses, cooldowns'}</button>
        <button class="${god ? 'on' : ''}" data-god aria-pressed="${god}">${zh ? `无敌：${god ? '开' : '关'}` : `Invulnerable: ${god ? 'on' : 'off'}`}</button>
        <button data-clear>${zh ? '清空场上召唤物' : 'Clear the field'}</button>
      </div>
      <h3>${zh ? '时间' : 'The hour'}</h3>
      <div class="tr-seg">${HOURS.map(([h, name]) => `<button data-hour="${h}">${say(name)} ${String(h).padStart(2, '0')}:00</button>`).join('')}</div>
      <p class="tr-small">${zh ? '有些怪物只在夜里出没（例如亡灵），可以把时间调到午夜再看。' : 'Some things walk only by night (the dead): set the hour to midnight to see them so.'}</p>
      <h3>${zh ? '离开' : 'Leave'}</h3>
      <p class="tr-small">${zh ? '体验场不保存任何进度，也不会影响你的存档。' : 'Nothing of the trial is saved, nor does it touch your saves.'}</p>
      <button data-leave>${zh ? '返回标题' : 'Back to the title'}</button>`
  }

  private act(op: TrialOp, note: string): void {
    this.ctx.send.trial?.(op)
    this.note = note
    this.sig = ''
    if (this.frame) this.render(this.frame)
  }

  private wire(): void {
    const host = this.ctx.host
    const zh = locale.value === 'zh'
    const on = (sel: string, fn: (el: HTMLElement) => void) => host.querySelectorAll<HTMLElement>(sel).forEach((el) => (el.onclick = () => fn(el)))
    const redraw = () => ((this.sig = ''), this.frame && this.render(this.frame))
    on('[data-close]', () => this.ctx.close())
    on('[data-tab]', (el) => ((this.tab = el.dataset.tab as Tab), (this.note = ''), redraw()))
    on('[data-role]', (el) => {
      const id = el.dataset.role!
      this.pick.profession = id
      this.pick.path = ''
      this.pick.sample = TRIAL_WEAPONS[id].find((w) => w.type === this.frame?.player.held?.type)?.sample ?? 1
      this.note = ''
      redraw()
    })
    on('[data-sample]', (el) => {
      const id = this.pick.profession, sample = Number(el.dataset.sample)
      this.pick.sample = sample
      if (TRIAL_WEAPONS[id].some((w) => w.type === this.frame?.player.held?.type)) {
        this.act({ op: 'weapon', id, sample }, '')
      } else redraw()
    })
    on('[data-path]', (el) => ((this.pick.path = el.dataset.path!), redraw()))
    host.querySelector<HTMLInputElement>('[data-third]')?.addEventListener('change', (e) => ((this.pick.third = (e.target as HTMLInputElement).checked), redraw()))
    host.querySelector<HTMLInputElement>('[data-learn]')?.addEventListener('change', (e) => ((this.pick.learn = (e.target as HTMLInputElement).checked), redraw()))
    on('[data-apply]', () => {
      const { profession, path, third, learn, sample } = this.pick
      this.act({ op: 'profession', id: profession, ...(path && { path }), tier: !path ? 1 : third ? 3 : 2, learn, sample }, learn
        ? castKeys(zh ? '已应用。按 {key:bars} 切到技能栏，按 {key:casts} 施放。' : 'Skills ready. Press {key:bars} for the bar and {key:casts} to cast.', zh)
        : zh ? '已应用。打开技能树分配点数。' : 'Open the skill tree to spend your points.')
    })
    on('[data-slot]', (el) => ((this.slot = Number(el.dataset.slot)), redraw()))
    on('[data-skill]', (el) => {
      this.ctx.send.setSkill(this.slot, el.dataset.skill!)
      this.slot = (this.slot + 1) % 6
      redraw()
    })
    on('[data-mode]', (el) => ((this.mode = el.dataset.mode as TrialMode), redraw()))
    on('[data-count]', (el) => ((this.count = Number(el.dataset.count)), redraw()))
    on('[data-kind]', (el) => {
      const kind = this.kinds?.find((k) => k.type === el.dataset.kind)
      this.act({ op: 'creature', type: el.dataset.kind!, count: this.count, mode: this.mode }, `${zh ? '已召唤' : 'Called'}：${kind ? tx(kind.name) : ''} ×${this.count}`)
    })
    on('[data-boss]', (el) => {
      const b = BOSSES.find((x) => x.id === el.dataset.boss)
      this.act({ op: 'boss', id: el.dataset.boss! }, `${zh ? '已召唤' : 'Called'}：${b ? tx(b.name) : ''}`)
      // to the fight at once
      this.ctx.close()
    })
    on('[data-clear]', () => this.act({ op: 'clear' }, zh ? '场地已清空。' : 'The field is clear.'))
    on('[data-heal]', () => this.act({ op: 'heal' }, zh ? '已回满。' : 'Made whole.'))
    on('[data-god]', () => this.act({ op: 'god', on: this.frame?.player.props.invulnerable !== true }, ''))
    on('[data-hour]', (el) => this.act({ op: 'hour', hour: Number(el.dataset.hour) }, ''))
    on('[data-leave]', () => (this.ctx.close(), this.ctx.send.newGame()))
  }
}

export function trialPanel(ctx: PanelContext): GamePanel {
  return new TrialPanel(ctx)
}
