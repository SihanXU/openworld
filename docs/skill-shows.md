# Skill shows

How a cast of an active skill is shown (2026-12): every skill its own show, staged by the page from one record of what
the cast did. The numbers and the rules of the skills are untouched by any of it — a show is presentation only.

Before this, the worker named effects as strings (`cast:necro`, `burst:hell:2`, `trail:shadow:3:0`) and the page drew
each with one generic picture (`render/skillfx.ts`): most skills came out as a ring and a single arrow, and a blow's
number appeared the instant the key was pressed, long before anything seemed to reach the foe.

## 1. What a show is held to

- **A skill is recognised by its show.** No two skills look alike; a path has its own language (the Necromancer's
  grave-green, hands and gates; the Sharpshooter's sight lines and single shafts of light; the Shadowdancer's shades
  and thin crossed cuts).
- **Short anticipation, the spectacle at the impact.** A wind-up is a pose and a gathering light of 80–250 ms; what is
  spent on the screen is spent where the blow lands.
- **A blow is felt when it is seen to land.** The struck one's flinch, its number, its bar and its fall wait for the
  moment the show says the blow arrives (§4).
- **Weight by rank.** A basic skill: a spark, a tap of the camera. A path's signature: a held frame, a shake (and,
  for the one blow a path ends on, a blink of dark at most: Issen's line). A third advancement's last skill: the world
  dimmed, a set piece, a long shake. Nothing basic dims the world or holds a frame.
- **On the pixel grid.** Every picture is drawn by code in a look's five tones (§2), fades by dithering, and motes are
  unrotated squares. Nothing is a blurred gradient.
- **Over any ground.** Lights are laid over the scene in their colour, never added to it: light added to a bright
  floor is a white disc that hides what was struck. A pillar is a faint body with a thin hot heart; a flash over the
  whole screen stays under a fifth.
- **No words.** A skill's name is never written across the screen.
- **Nothing hides the fight for long.** Smoke is thin from the first frame; a great thing standing (a gate) stands
  behind those it concerns, and goes within two seconds.

## 2. The kit (`packages/runtime/src/render/fx/`)

- `pixels.ts` — the pictures, drawn by code into textures the first time each is asked for: a **look** is five tones
  (`hot`, `light`, `main`, `deep`, `dark`) and a sound (`LOOKS`: necro, poison, hell, styx, shadow, hex, holy, fire,
  frost, storm, blood, steel, war, thorn, beast, wind, earth, arcane, blade, pain, penance, doom). Strips of frames:
  rings, sparks, cuts (crescents), smoke, flame, crystal spikes, sigils (`SIGILS`), marks on the ground (`decalStrip`:
  scorch, crack, pool, frost, water), a gate (`gateStrip`: the stone, and the beyond in its mouth). Small pictures
  (`ART`: arrow, knife, skull, hand, feather, chain …) are rows of digits, a digit a tone; a game adds its own with
  `defineArt(name, rows)`.
- `kit.ts` — `FxKit`, what a show is put together from, all in world pixels:
  - the screen: `shake`, `stop` (a held frame), `flash`, `dim`, `sfx`;
  - motes with weight: `spray` (speed, angle, gravity, drag, a floor to land on);
  - pictures: `ring`, `spark`, `slash`, `puff`, `flame`, `spike`, `sigil`, `decal`, `glow`, `show` (any small picture,
    moved, turned, faded), `gate`;
  - what flies: `shot` (a picture flown, with a trail, an arc, a light), `beam`, `bolt` (a forked line), `pillar`;
  - bodies: `ghost` (an afterimage), `lunge`, `recoil`, `hop`, `swing`, `fly` (one's body crossing a way: a dash, a
    leap, a stride out of somewhere dark), `tint`, `hide`, `rise` (one drawn up out of the ground).
  The kit knows the scene only through a small host (`KitHost`: a view by id, the sounds, the flash, a jolt, a swing).
  The scene steps it every animation frame.

## 3. The cast's record (engine `CastFx`, the classes module)

A cast is told once, as it resolved: `FxEvent` `{ t: 'cast', seq, skill, kind, look, who, map, x, y, dir, … }`, pushed
before anything the cast does, and filled as it resolves (`actives.ts`: `begin`, `rec`):

- `hits`: every blow, in order — whom, where they stood, which cut or shaft (`n`), who struck when not the caster;
- geometry by kind: `cells` (a burst, a cone), `at` (a target, a centre), `lines` (shafts: from, direction, length),
  `path` (the caster's legs of a dash), `moves` (others moved), `made` (what was laid or called, with ids), `on` (who
  was blessed), `radius`, `range`, `count`, `ticks`, `element`, `missile`, `pattern`, `afflict`, `status`.
- A later part of a skill is a record of its own with a `beat`: a rain's `volley` each time it falls, a doom's `fall`,
  and a talent's answer to a felling (`spread`, `soul`, `burst`, `pass`, `glory`) under the talent's id. A talent's
  answer names the blow that felled (`after`: that cast's `seq`, the blow's place in its `hits`), and is staged so
  much later: fire does not spread from a foe the fireball has not reached.

The harm a blow does is marked as that blow's: its `damage` event carries `cast` (the record's `seq`) and `hit` (its
place in `hits`); so does any effect the struck body answered with on its own cell.

Two fields of `ActiveDef` exist for the show's sake and change no number: `arrive` (ticks a summoned creature takes
before it acts: it is still rising, still stepping out) and `apart` (cells off the caster a great body is called to
stand, to either side of the facing first).

## 4. The stage, the acts, the timing (`fx/shows.ts`, `scene.ts`)

A **show** is a function of a `Stage`: the record (`s.c`), the kit (`s.kit`), where things are (`me`, `feet`, `from`,
`cell`, `mid`, `hitP`), and the one thing a show must say — **when each blow lands**: `s.land(k, ms, pow)`,
`landRest`, `landCut`. `pow` is the blow as seen (`size` 1–3: a spark; a spark, a light and a held frame; the ground
answering too), or `false` when the show draws it itself.

**Acts** are shows made from options, composed with `all(…)`: `gather` (a wind-up), `loose` (shafts along the
record's lines), `cut` (crescents), `wave` (rings out from a point, each foe struck as the ring reaches it), `blast`,
`fall` (things from the sky), `dash` (fly, leap, blink), `aura`, `raise`, `lay`, `brand`, `bless`. `DEFAULTS` holds a
show for every kind, so a skill with none of its own is still staged from its record.

The scene (`WorldScene`): as a frame arrives, each `cast` in it is staged — the game's own show for the skill's id,
else `<id>:<beat>` / `<id>:*`, else the kind's default — and the show's landings are kept by `seq:hit`. Everything a
blow brings then waits for its landing: the flinch (`struck`), the number and the log (`hooks.onFx`), the bar (the
health it had is held and let down blow by blow), the fall (a felled creature's view is kept standing until the blow
that felled it lands), and the plain mark of a hit is left out altogether (the show draws the blow). A show that
throws is dropped and its blows land at once.

**One clock.** Everything a show schedules (`s.after`, the kit's delays, every tween) and everything the scene makes
wait for a landing (`Shows.after`) runs on the tweens' clock: `FxKit.after` is a counter tween. The scene's own clock
falls behind the tweens' over a long frame, and a blow timed on one would part from its picture on the other. A held
frame (`stop`) slows that clock alone; the world goes on.

**A body hidden is counted.** `hide`, `fly` and `rise` each hide a body while they stand in for it; it is shown again
only when the last of them lets go, so acts may overlap on one body (a dash of several legs, a guard hidden until its
gate opens and then flown out of it).

## 5. A game's shows (`games/openworld/client/src/shows/`)

`ClientGame.skillShows` is a loader the page calls as its scene starts (never the worker: shows draw with Phaser). It
returns one table, a show a skill id: `index.ts` joins `general.ts`, `ranger.ts`, `assassin.ts`, `mage.ts`,
`swordsman.ts`, `cleric.ts`; `parts.ts` holds what they share (`onHits`: something done at each blow as it lands;
a bow drawn, shafts loosed at the sky, a shaft left standing in the ground, a beast run in from the side).

Two set pieces as models:

- **The Gate of the Styx** (`assassin.ts`): the world dims; cold water runs out across the ground; a great horned
  gate comes up out of it behind the caster and its doors open on a turning beyond; the cold goes out over everything
  within three cells, each soul it takes drawn back into the gate's mouth; the two guards of hell stride out as shapes
  of the dark, lit as they come clear, and the ground answers as each plants itself either side of the one who called
  them (`apart: 2`). The guards are the pack's giant samurai, a walking body with embers about it.
- **One Shot** (`ranger.ts`): the world held dark, a sight line drawn to the mark and narrowing, one shaft of gold
  light through everything on the line, the ground cracked under each struck.

To see one: the trial grounds (docs/trial.md) — any profession on any path, any creature called.
