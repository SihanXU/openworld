# Give minor monsters elemental strengths and weaknesses

I want the choice of element to matter when I face different creatures. Some should take extra damage and others should be immune.

## What is wanted

Right now an element on a blow only triggers what the element itself does (a burn, a chill, a shock). The harm of the blow is the same whatever it hits, and the engine's per-element resistances are consulted only by those reactions.

Wanted: a strike that carries an element should have its whole harm weighed against the struck entity's resistance to that element, and the damage frame should report whether the hit found a weakness, was resisted, or did nothing. Each minor monster kind should also get resistances derived from what it is (its own element and its nature tags), so that, for example, a wolf is weak to fire, a frost wolf is immune to ice, and a storm wisp takes nothing from lightning.

## Expected behaviour

**Engine**
- When `hurt` answers an `impulse/strike` (as well as `impulse/element`) whose params carry a non-empty string `element`, that element is used for the whole blow, unless the effect gives its own `element`. The target's resistance to it applies to the harm.
- Resistance is a share taken away: 0 changes nothing, a positive value below 100 takes that share off (resisted), 100 or more takes all of it (immune), a negative value adds harm (weak). A weakness of −50 means ×1.5 harm.
- The `damage` frame gains an optional `affinity` field: `'weak'` (resistance below 0), `'resisted'` (above 0 and below 100), `'immune'` (100 or more). With no resistance, `affinity` is absent.
- An immune target pushes a `damage` frame with `amount` 0 and `affinity: 'immune'` instead of passing silently, and loses no health. This happens only if the blow had harm to remove (a zero-power blow shows nothing).
- Example: on a 200 hp target with def 0, a power-20 blunt blow with fire on a wolf loses 1.5× what the same blow without an element does, with `affinity: 'weak'`. With ice it loses less, marked `'resisted'`. Lightning on a storm wisp loses 0, marked `'immune'`. A plain blow carries no `affinity`.
- A fire wand used through the player controls reaches this: against a wolf it produces a positive damage frame marked `'weak'`; against a fire slime it produces an `'immune'` frame.

**Content**
- A kind's resistances come from its own element and its tags, with tags inherited down the type tree, never from a list of kinds. Each is a resistance prop on the kind (`resFire`, `resWater`, `resIce`, `resLightning`, `resWind`, `resEarth`).
- Every kind is immune (100) to its own element.
- Elemental natures (tag → affinities):
  - `fiery`: weak to water
  - `icy`: weak to fire
  - `charged`: weak to earth
  - `watery`: weak to lightning
  - `stone`: weak to water
- Other natures:
  - weak to fire: `flammable`, `rotting`, `robed`
  - `bone`: weak to earth
  - `spectral`: weak to wind
  - `dragon`: weak to ice
  - `construct`: resistance 50 to lightning (takes half)
  - `furry`: resistance 25 to ice (a quarter less)
- Where natures overlap, the strongest resistance and the worst weakness apply together (a frost wolf is immune to ice and as weak to fire as any beast). A weakness is −50, an immunity 100.
- Only the minor kinds in `CREATURE_ROLES` get these. Bosses are untouched.
- Every element is the weakness of at least one minor kind. The green slime has no resistances or weaknesses at all. No minor kind has more than two immunities or more than two weaknesses. Every tag named in the affinity table is worn by some type in the ontology.
- The `element/actor` reaction must no longer weigh its own harm (water on fiery was ×1.2, lightning on a construct ×0.5); the resistances carry it, so a weakness counts once. Water on a fire slime does ×1.5 of a plain hit and lightning on a stone golem ×0.5, never doubled. Only kinds marked `elemental-affinity` use the new reaction factors; unmarked fiery/construct things, and the dragon's prior water reaction, keep their previous behaviour.

**HUD and wiki**
- A weak hit's floater number is larger and ends in `!`; a resisted one is smaller and dimmer; an immune one shows the word "Immune" / "免疫". Wind and earth get their own colours.
- The wiki monster infobox gains Weak to / Resists / Immune to rows (弱点 / 抗性 / 免疫) read from the data (e.g. 霜狼: weak to fire, +50% harm; immune to ice). The monster table gains a 弱点 column. The elements page gets a section with the natures' table.
- Document the design in docs/creatures.md §15.

## Requirements

- Strikes carrying an element apply that element to the whole blow and consult the target's resistance, as above.
- The `damage` fx frame carries `affinity` as specified; an immune hit still emits a frame with amount 0 (only when the blow had harm to take away).
- Resistances for minor kinds are computed from element and tags (inherited), not from a per-kind list, and merged as strongest resistance plus worst weakness.
- Only kinds in `CREATURE_ROLES` receive them; bosses and non-minor kinds are unchanged.
- The `hurt` primitive's description (ModSpec text) mentions that the element a strike carries meets the host's resistance.
- Existing behaviour for unmarked fiery/construct kinds and the dragon's water reaction is preserved.
- A fireproof draught's resistance now also reduces fire blows (not only the burn); this is intended and should be noted.
- Type check passes.

## Interface

- `@openworld-game/content` (new file `games/openworld/content/src/affinities.ts`, re-exported from the content index):
  - `export const IMMUNE = 100`
  - `export const WEAK = -50`
  - `export const TAG_AFFINITY: Record<string, Partial<Record<string, number>>>` — nature tag → element → resistance value (positive resists, 100 immune, negative weak).
  - `export function affinityOf(types: Record<string, TypeDef>, kind: string): Record<string, number>` — returns the `res<Element>` props for a kind (only non-zero ones), from its element and inherited tags.
- Engine (`packages/engine/src/types.ts`): the `damage` `FxEvent` gains `affinity?: 'weak' | 'resisted' | 'immune'`.
- Runtime string `immune` (en "Immune", zh "免疫") in the UI strings.
- No other new names are required by the tests. `ELEMENTS` and `CREATURE_ROLES` are used from the existing content exports.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
