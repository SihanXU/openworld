# The trial grounds

Asked 2026-11-18: an entry where any profession can be taken up to try its skills, and any monster and boss looked at.
Built as a run of its own from the title, as the tutorial is: the **Trial Grounds** 体验场.

## 1. What it is

- **The entry.** The title's menu has a line under *New game*: *Trial Grounds* (`ClientGame.cover.trial`; the runtime's
  `CoverDef.trial`), and a link opens it directly: `?trial=1`. It begins a new game at the world's start `trial`
  (`WorldIndex.starts`), with no slot: nothing of it is saved, and no save is touched ("The trial keeps no save.").
  *Save & back to title* or the panel's own button leave it.
- **The place.** The map `trial` (tools `src/demo/trial.ts`, content `TRIAL`): 48×38, a paved field in a kerb of
  cobbles inside a ring of pines, braziers round it, a camp at its south end (a fire, logs, a sign, three dummies). It
  lies on no cell of the overworld and has no portal; it is peaceful, so the night sends nothing. One stands at the
  camp at 10:00, level 20, 200 health, no hunger, Lumi beside as ever. The player carries the prop `trial` (1): the
  fairy's guides that a level or a point would begin (*A Road of Your Own*, *The First Skill Point*) are not begun.
- **The panel.** The game's panel `trial` (client `src/ui/trial.ts`), opened as the run begins and by a button beside
  the clock (`#trialButton`, runtime `main.ts`); time stops while it is open. Four pages:
  - **Professions**: any of the five, then the first advancement only or one of its three paths, and that path's third;
    *learn every skill* (on by default). Applying gives back every point, takes the old kit away, takes the profession
    up as a trainer would (its weapon in hand, its off-hand piece worn), sets the advancement and path, and learns the
    profession's own skills open there (`trialSkills`: its first tree, the path's, the third's) in the tree's order;
    unticked, the points to learn them are given instead. Thirty more points always, for the general branches. The
    skill bar takes the newest actives first (third, second, first); its slots can be laid out on the page (a slot,
    then a skill).
  - **Monsters**: every creature kind of the world but the bosses' bodies (`trialCreatures`), by family, each with its
    level, role (`CREATURE_ROLES`) and numbers, drawn from its sheet. Three ways to set one down: it comes at one
    (aggressive), it answers a blow (wary), or a dummy (no `ai`: it stands where it is set, takes blows and never
    answers one, for a blow makes only a mind a foe; 9999 health). One, three or five at a time, on the field a little
    ahead of where one stands; casters (`caster`) shoot.
  - **Bosses**: every boss of `BOSSES`, with its size, numbers, phases and moves. Calling one clears the one before
    and what the last fight left lying (its hazards, what was dropped; what was called beside it stays), sets it down
    in the field's north half (`TRIAL.boss`) and the traveller six cells south of it, facing it, within its
    encounter's sight: its fight begins as the panel closes. *Moves ↗* opens it in the boss studio
    (`boss-gallery.html?boss=<id>`), where each of its skills can be cast alone.
  - **Tools**: made whole (health, statuses, every skill ready), invulnerable on and off, the field cleared, the hour
    (dawn, noon, dusk, midnight; forward only, as the dev console's), back to the title.

## 2. How it is made

- The panel's acts go to the worker as `{ t: 'trial', op }` (runtime `protocol.ts`, `MenuSend.trial`) and are the
  game's own there (`ClientGame.trial`, client `src/trial.ts` `applyTrial`): the author's hand in a world of the trial's
  alone, as the boss challenge's (`boss-challenge.ts`) and the dev console's are, and nothing outside the trial grounds
  (an act anywhere else, or by one not marked `trial`, does nothing).
- Called creatures and bosses carry the tag `trial:called` (the field is cleared of them).
- The proof: `tools/test/trial.test.ts` (the start, every profession on every path to its third, the points instead,
  every creature kind in every way, every boss's fight begun, nothing outside the grounds). The wiki: 地点/体验场.

## 3. Weapon samples

Open the trial and select a profession, a weapon and a path. Apply the profession once.
With the issued piece in hand, click any sample in its row to compare it immediately.
Applying a profession again resets its skills. Swapping samples keeps skills, unspent
points, cooldowns, hit counters, offhand, inventory identity and skill bar.

| Profession | Sample 1 | Sample 2 | Sample 3 | Sample 4 | Sample 5 |
| --- | --- | --- | --- | --- | --- |
| Swordsman | Katana | Gate of Han | Chang'an Moon | Pine Wind Sheathed | Sea Horizon |
| Ranger | Passing Cloud | Vermilion String | Galestring | River of Stars | Three Peals |
| Assassin | Sparrow Tongue | Fish Gut | Swallowtail | Broken Ring | Black Awl |
| Mage | Staff | Rimecrown | Emberheart | Starweave | Celestial Orbit |
| Cleric | Wayfarer | Snow Prayer | Matins Cross | Crown of Stars | First Light |

These are working labels and art references for the Trial Grounds. The
`sample` number belongs to the panel and its trial operation only. It has no
equipment stat, upgrade cost, unlock gate or save field. A profession can
gain a campaign weapon when an encounter, craft or reward calls for it,
independently of this list. Each profession uses its base power throughout. Test pieces have independent IDs and inherit no relic or set powers
from their display names. The two hand cannons share the bow's test power and
range. A single ammunition slot serves all three. The ice and fire staves retain
their own elements. See [skill-tree.md](skill-tree.md) for the shared node rules.

`client/src/trial-weapons.ts` maps the two 5 by 5 sheets in the same order as
this table. Each inventory and hand cell is 16 by 16. The worker registers the
selected type in the trial world's private ontology. The page overlays the art
only while playing a trial. Title, tutorial and campaign use the original item
catalogue. A weapon change transforms
only the held trial item. Invalid indices and cross-profession requests are rejected
before any write. Ordinary character creation, loot, trainers and recipes stay on
the existing equipment tables. Use `tools/test/trial.test.ts` for regression checks.

## 4. Carrying and firing

Select a weapon, apply the profession once and close the trial panel. Stand in
the open part of the paved yard. Call a stationary opponent, walk within four
cells and point at it. Click or hold the primary attack, then move the pointer
across a diagonal while walking. Turn and walk during recovery.
Put the item down to check the ordinary empty-hand walk.

| Held item | First release | Expected picture and sound |
| --- | --- | --- |
| Bow samples | 144 ms | Nock, flex the limbs, pull the string, release, let the string settle. The arrow leaves the grip on the release sound. |
| River of Stars | 80 ms | Carry diagonally, level, fire one short broad flash and settle under the smoke. |
| Three Peals | 80, 136 and 192 ms | One recorded report on the first flash. Three overlapping jets. Two shorter jets flank the longer centre. One attack, one projectile and one possible hit. |
| Swordsman blades | 42 ms | A cutting arc and an extended steel ring. The impact follows at 96 ms. |
| Assassin blades | 28 ms | The short thrust ends at 61 ms with a dry, brief contact. |
| Mage staves | 112 ms | The staff points to the target. The sound follows the effective element of the bolt, including attunement. |
| Cleric crosses | 82 ms | Present the cross upright. A seal appears at contact (112 ms), only on a landed hit. Keep the original one-cell reach. |

The local figure draws a carried weapon on the walk, run and standing frames.
The shoulders, head and weapon absorb the kick independently of the feet.
Hot jets follow the barrel. The flying shot and smoke stay in world space.
Only the picture, flinch, health display and sounds use these offsets and times.
The recoil never changes position, aim, damage or cooldown.
When a small creature stands beside the armed player, its health bar rises
up to ten pixels to clear the grip. Only the bar moves. It returns to its
usual height over the next tile or when the weapon is put away.
Smite projects a seal at 112 ms. Radiant Blow calls down a pillar at 200 ms.
Scourge sends out two lashes at 112 and 262 ms. Face north in the next cell
to check that each effect clears the caster's head. None of these skills
drives the body forward or draws a sword arc. Hound calls, traps, nets and
the wings of Ten Thousand Feathers do not discharge a held weapon.

The view is in `packages/runtime/src/render/fx/weapon-layer.ts`, backed by the
pure motion, pose and ink routines in the same folder. Check
`packages/runtime/test/weapon-motion.test.ts`, `games/openworld/tools/test/weapon-shows.test.ts`
and `games/openworld/tools/test/trial.test.ts`.

## 5. Aiming and sound

Try a target four tiles east and three north. Then try the same target
from the opposite side, behind two walls meeting at a corner, and beyond
maximum range. The dotted line ends at an obstruction with an amber stop.
Pointing at the head uses the actor's base. Holding the primary button can
follow another target without releasing. With no pointer, hold two perpendicular
direction keys and press Space to fire diagonally. The last direction key still
controls walking. A single key keeps its original behaviour.

Bows, hand cannons and magical foci share the same ray with their aimed
ranger and mage skills. Each step costs one tile of Chebyshev reach. A shot
cannot cross a wall between two occupied cells, or squeeze through a corner
closed on both sides. An explicit attack blocked by a bystander does not
redirect to them. A shot into the air can hit the first body along its path.
The conscience preview uses the same ray as the actual attack. Fan shots
use parallel lanes and piercers keep their original penetration rules.
Movement abilities and self-centred effects retain their own targeting. Leap Shot
and Disengage retreat along the original facing, then fire from the landing cell
toward the pointer. A selected boss stops the shot at the first cell of its own
footprint. Confirming an attack preserves both its bearing and the intended target.

The figure, weapon and flight read one recorded displacement. A small
texture follows the missile and another stays at the muzzle for smoke.
Texture size is independent of range. Each hand
cannon plays one uninterrupted clip at release. The source is the second
discharge from the supplied three-eyed hand cannon recording, lightly
denoised and trimmed before speech. It retains its original pitch and
48 kHz stereo audio. Three Peals plays it at unity gain. River of Stars
uses the same take at 0.76 gain. The other two jets are visual only.
Compare a hit and a miss. Neither adds an impact sound to this recording.

Other weapons use edited Sound effects at 32 kHz in mono. Their impact
sounds require positive damage to the intended target. The files in
`public/assets/own/Audio/Weapons/` preload
so the first attack after a cold start uses the same timing. The normal
game mute control still applies. Ordinary blades, axes, blunt weapons,
polearms, the story lance and wands use their catalogue sound pairs.

Regression checks include `packages/engine/test/aim.test.ts` for all octants
and `games/openworld/tools/test/trial.test.ts` for player input, blocked
corners, target changes, empty lanes, bursts and directional skills.
