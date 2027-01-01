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
  `defineArt(name, rows)`. A strip is written as one block of pixels and its frames laid out in rows no wider than
  2048: a large picture's first showing must not hold a frame.
- `kit.ts` — `FxKit`, what a show is put together from, all in world pixels:
  - the screen: `shake`, `stop` (a held frame), `flash`, `dim`, `sfx`;
  - motes with weight: `spray` (speed, angle, gravity, drag, a floor to land on);
  - pictures: `ring`, `spark`, `slash`, `puff`, `flame`, `spike`, `sigil`, `decal`, `glow`, `show` (any small picture,
    moved, turned, faded), `gate`;
  - the hands' own forms (§6): `ink`, `stroke`, `cut`, `circle`, `shaft`, `gust`, `sonic`;
  - what flies: `shot` (a picture flown, with a trail, an arc, a light, a wake of its own speed: `streak`), `beam`,
    `bolt` (a forked line), `pillar`;
  - bodies: `ghost` (an afterimage), `lunge`, `recoil`, `hop`, `swing`, `fly` (one's body crossing a way: a dash, a
    leap, a stride out of somewhere dark), `tint`, `hide`, `rise` (one drawn up out of the ground).
  The kit knows the scene only through a small host (`KitHost`: a view by id, the sounds, the flash, a jolt, a swing).
  The scene steps it every animation frame.

## 3. The cast's record (engine `CastFx`, the classes module)

A cast is told once, as it resolved: `FxEvent` `{ t: 'cast', seq, skill, kind, look, who, map, x, y, dir, … }`, pushed
before anything the cast does, and filled as it resolves (`actives.ts`: `begin`, `rec`):

- `hits`: every blow, in order — whom, where they stood, which cut or shaft (`n`), who struck when not the caster;
- geometry by kind: `cells` (a burst, a cone), `at` (a target, a centre), `lines` (shafts: from, direction, length),
  `path` (the caster's legs of a dash), `moves` (others moved), `made` (what was laid or called, with ids: a summon's
  body, a field's hazards — a show may keep one out of sight until what was thrown has landed), `on` (who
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

What the kinds added on 2026-12-25 tell (docs/advancement.md §6): a blow that drives or draws the struck is a `move` of
that one (`moves`: from where to where); what a cast drinks back or gives its own is a `heal` effect marked with the
cast (`cast`, and `hit` for a blow drunk back), and those a rider mends are in `on`; a hazard a blast leaves is in
`made`; a rain's volley says how it falls (`pattern` `beam`: `lines` from where the caster stands now, the way it
faces now; `roll`: the centre a cell further along `dir`; `follow`: `at` the foe it keeps over); a `pierce` gone and
come back and a `slam` of several waves number their passes (`n`); a doom with a `radius` tells the cells its fall
covers; a `sacrifice` names each one given up in `on`, and the blows of its burst by `n`.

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

A cast nothing stages (`Shows.has`: no show of the game's, no default for its kind — an ordinary blow in a game with
no show for it, §7) is seen plainly, as it ever was: its swing or missile, the mark of its hit, at once. What a staged
cast mends is drawn in its own hand and colours, as its blow lands (`Shows.mend`, the hand's `mend`), in place of the
plain mark of a mending.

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
`swordsman.ts`, `cleric.ts`, each profession's staged in its hand (`hands.ts`, §6); `parts.ts` holds what they share
(`onHits`: something done at each blow as it lands; shafts loosed at the sky, a shaft left standing in the ground, a
beast run in from the side). A picture a profession needs and no other does is defined in its own file (`defineArt`).

Two set pieces as models:

- **The Gate of the Styx** (`assassin.ts`): the world dims; cold water runs out across the ground; a great horned
  gate comes up out of it behind the caster and its doors open on a turning beyond; the cold goes out over everything
  within three cells, each soul it takes drawn back into the gate's mouth; the two guards of hell stride out as shapes
  of the dark, lit as they come clear, and the ground answers as each plants itself either side of the one who called
  them (`apart: 2`). The guards are the pack's giant samurai, a walking body with embers about it.
- **One Shot** (`ranger.ts`): the world held dark, a sight line drawn to the mark and narrowing, one shaft of gold
  light through everything on the line, the ground cracked under each struck.

To see one: the trial grounds (docs/trial.md) — any profession on any path, any creature called. See it from every
facing: cast away from who looks (up the screen), a body covers the cell ahead of it and whoever stands there, so a
blow at arm's length is judged from the side and from the front.

## 6. A profession's hand

A colour is not an identity. Five professions drawing the same ring, star and glow in five palettes are one profession
five times. Each profession has a **hand**: forms that are its own and no other's, a way things move, a rhythm, what
is left on the ground, and a place on the scale from black to white. A cast must be told for its profession from one
frame of it, in grey.

| | form | motion | rhythm | leaves | value |
|---|---|---|---|---|---|
| **Swordsman** | a brush's stroke of ink; a hair of light through what is cut | the body is the effect: it lunges, crosses, is elsewhere; strokes sweep across | at once, then a held frame | a cut in the floor, steel thrown off | black ink, a white edge |
| **Ranger** | the bow, the shaft, feathers, leaves, a curl of wind | along the lane: things fly and are seen to fly | draw, flight, the thud | shafts standing in the ground, feathers settling, dust | wood and leaf, white fletching |
| **Mage** | a circle drawn with letters; the element's own matter (flame, crystal, the forked line) | on the spot: a circle draws itself, then what it called erupts | a channel of 150–400 ms, then the burst | scorch, frost, letters going up | the element at full strength over a violet line |
| **Assassin** | the dark: a body gone to shade, smoke, two hairs crossed | gone and come again; the cut is seen a beat after it is made | a blink, a beat of nothing, the cut | a stain, a pool, a shade thinning | near black, a violet edge, a little red |
| **Cleric** | light let down: a shaft, a halo, wings, a star of four points, ground made holy | from above, downward; then outward along the ground | the call, the descent, a long afterglow | holy ground, motes going up, feathers of light | white and gold with an amber side |

**Whose forms are whose.** A form in one row is not used in another:

- crescents of a cut (`ink`, `slash`), straight strokes (`stroke`) and the hair of a cut after a crescent: the
  swordsman's. An assassin's cuts are straight hairs only (`cut`, crossed), never a crescent; a cleric's weapon lands
  as a star.
- circles with letters (`circle`), and rings thrown out on the ground as a shock: the mage's. (Two paths of the
  assassin keep a circle of their own kind, drawn dark: the Necromancer's ring of the dead, the Demonhunter's hex.)
- light from above (`shaft`, `pillar`), `halo`, `pinion`, the `hallow` mark: the cleric's. A Stormcaller's lightning
  comes from above as a forked line (`bolt`), never as a column.
- the bow, a flown shaft's own line of speed (`streak`), the air broken across it (`sonic`), `gust`, feathers and
  leaves: the ranger's.
- a body tinted dark, its shade left behind (`ghost` in the dark), dark smoke, `stain`: the assassin's. A swordsman
  crossing ground leaves a stroke of ink along the way, not shades of itself.
- `glow` is a light under something else, small and brief, never the effect.

**The hook** (`fx/shows.ts` `Hand`, `inHand`; the game's `shows/hands.ts`). A profession's whole table is staged in
its hand (`index.ts`), which replaces four things wherever its shows use the common acts:

- `tell` — what `gather` draws as a cast begins: the hand to the hilt and a glint (swordsman); the bow come up and
  drawn, wind curled in (ranger); a circle drawn under the feet in the element's figure (mage); the body gone dark,
  its shade a step behind, smoke at the heel (assassin); a halo and light let down on the caster (cleric);
- `mark` — what a blow lands with (`Stage.pow`, so every `s.land`): a stroke of ink and a hair of light (`inkCut`); a
  shaft standing in the struck, feathers, splinters; the element's matter (`matter`); two hairs crossed, then what
  falls (`crossCut`), or a path's sign rising (a skull, a drop, a rune); a star of four points and a thread of light;
- `slash` — the crescent of the act `cut`: a swordsman's is a brush's stroke, a size larger;
- `shot` — the flight of the act `loose`: a ranger's shaft draws its speed out behind it; a mage's missile comes out
  of a circle stood in the air before the hand;
- `mend` — what a cast's mending is seen as on the mended one (a blow drunk back, a rider's good): in place of motes
  risen in the cast's colours.

A path within a profession is told by its look, inside the hand: the Sacrificer's ink is blood (`gore`), the
Spellblade's is the element on the edge; the Avenger's light is black flame (`penance`), the Inquisitor's the last
days (`doom`); the Necromancer's blows raise a skull, the Demonhunter's a rune.

**The forms** (`pixels.ts`, `kit.ts`): `ink` (a crescent of ink: set down, pressed, lifted; black body, white rim,
bristles running dry, drops flung off), `stroke` (the same drawn straight), `cut` (a hair's line that stands and then
parts), `circle` (rings, letters lit by turns, a figure turning; drawn round from its top; flat or `upright`),
`shaft` (light let down: opens, stands with brightness running down it, closes), `gust`, `sonic`, a shot's `streak`;
marks on the ground `scar`, `stain`, `hallow`; pictures `bow`, `bowdrawn`, `pinion`, `glint`, `plume`, `petal`,
`dagger`; looks `ink`, `gore`, `umbra`, `wood`, `grace`.

**Size.** A basic skill's picture is two to three tiles across; a path's signature four to six; a last skill fills
the view. A picture one tile across is a hit mark, not a skill.

## 7. An ordinary blow

The blow seen most is the plain one, and until 2026-12-25 it was the same for everyone: a white crescent, a star. An
ordinary blow of one who has a profession, or of a creature a skill called, is now told as a cast too
(`actives.ts` `attackShown`, from the combat slot's `struck`): kind `attack`, skill `attack:<profession>` — or
`attack:<kind>` for a called creature (`attack:skeleton`, `attack:hound`) —, its `look` the element the weapon carries,
else the colours of the striker's path (its third's once advanced so far: `Ontology.professions[…].looks`), else the
profession's. A swing tells the cell ahead (`cells`), a bolt its shaft (`lines`, `range`, `missile`); `hits` is empty
on a whiff and holds each one struck on a sweep. The engine's own `swing:` / `bolt:` effect is kept in the frame, marked
with the cast: a game with no show for the key is drawn from it exactly as before.

A game's show for the key takes the whole picture: the scene then draws neither the plain swing, the missile nor the
mark of the hit, and what the blow brings waits for the show's landing as with any cast. Such a show is held to more
than a skill's is, because it is seen three times a second:

- it swings the body itself (`kit.swing`) and makes its own sound; it draws its stroke on a whiff too;
- a melee blow lands within about 90 ms; a missile flies at 0.5 px/ms or faster and lands as it arrives;
- few particles, no flash of the screen, no held frame but a short one on a finisher, a shake of 0.6 at most, nothing
  left on the ground past about 400 ms;
- it reads in all four facings, and tells the profession — and the path — in grey.

Where the striker is seen with the weapon in the hand (`fx/weapon-layer.ts`, the player's own figure), the two share the
blow: the hand draws, swings and recovers on its own clock (`fx/weapon-motion.ts`) with its recorded sounds
(`fx/weapon-sound.ts`), and the show draws the stroke, the flight and the mark. The show begins `lead` into the motion,
its `kit.swing` and `kit.sfx` go unheard, and the impact sounds as the show lands it. A hand cannon's blow is wholly the
weapon's (its jets, its smoke): no show is staged for it. An aimed line carries its `offset`: a show asks the stage's
`dv` and `deg` (or `parts.ts` `wayOf` for one line of several), never the facing alone, and swings by `Stage.swing`.

Each profession's is its hand at its smallest (`shows/<profession>.ts`, the key `attack:<profession>`): the swordsman
three strokes of ink in a row, the third the long one; the ranger the string's snap, the streak, the shaft standing in
the struck; the mage a ring flicked open at the staff's tip and the element's own matter, each element a flight of its
own; the assassin two dark hairs crossed by alternate hands, the body flickering to shade; the cleric a short arc from
above, a four-pointed glint and a hair of light let down on the struck. The called creatures have their own
(`attack:skeleton`, `attack:hell_guard`, `attack:phantom`, `attack:hound`, `attack:wolf`, `attack:disciple`,
`attack:seraph`).

Proof: `tools/test/advancement.test.ts` ("an ordinary blow is told as a cast of its own").

## 8. Auras

A show ends; what the skill laid on someone does not. A ward of twenty seconds, an enchanted blade, a mark on the
prey, a body gone to shade: before 2026-12-25 none of them was drawn once the cast's own show was over, so nobody could
see at a glance who was shielded, who was hidden, who was marked.

**What is told.** The classes module adds to every body in the frame what lies on it now and is no status
(`actives.ts` `aurasOf`, `EntitySnap.auras`, a list of keys in a fixed order):

| key | what lies on it |
|---|---|
| `ward:<look>:<skill>` | a ward a skill laid (`CombatState.wardOf`: the skill and its look) |
| `buff:<look>:<skill>` | a buff of a skill; a party's buff on each companion near too |
| `mark:<look>:<skill>` | on the one a skill marked, for as long as the mark holds |
| `veil` | hidden by a skill (the body is drawn at 0.45) |
| `haste`, `rally`, `guard`, `aim`, `envenom` | the plain boons of the first skills |

Nothing is stored for it: the keys are read from the combat state each frame, so a save, a map change or a dormant map
never leaves an aura behind.

**How it is drawn** (`fx/auras.ts`). `Auras.sync(who, keys)` starts an `AuraStage` when a key first appears on a body
and ends it when the key is gone, the body leaves the view or the map changes. An aura is a function of its stage,
as a show is: `every(ms, fn)` for what comes again and again, `frame(fn)` for what follows the body each frame,
`image(art)` for a picture held, `onEnd` for what its end leaves. It is looked up as a show is: the game's own by
skill id, then the game's by kind, then `AURA_DEFAULTS[kind]`.

An aura is held to less than a show and to more: it is seen for twenty seconds, on someone the player is still
steering, so

- it never covers the body or what the body faces; it sits at the feet, over the head, or passes behind;
- a handful of pixels at a time, nothing that flashes the screen, nothing that makes a sound;
- it tells the profession in grey as its hand does (§6): the swordsman's is on the edge, the ranger's on the eye and the
  wind, the mage's is lettered, the assassin's is the body itself, the cleric's comes from above;
- two on one body must both read: each keeps to its own place (feet, orbit, overhead).

A game's auras are `ClientGame.skillAuras` (this game's `client/src/shows/auras.ts`).

Proof: `tools/test/actives.test.ts` ("what lies on one for a while is told to the page").
