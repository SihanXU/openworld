// The asset catalogue contract: how the renderer finds every sprite in the Ninja Adventure
// pack (CC0, by Pixel-boy & AAA). Paths are relative to the pack root
// ("assets/ninja-adventure/Ninja Adventure - Asset Pack/"); the copy script mirrors every
// referenced file to games/openworld/public/assets/na/<same path>, and the editor copies a pack
// file a project takes to its assets/na/. A path that begins with `lsw/` or `own/` is the game's
// own art instead, under its assets/ (`own/`: what the editor imports).

import type { Dir, Mood } from '@openworld/engine'
import type { ReliefPalette } from './relief.ts'

/** Contact point of a bed or seat, in pixels relative to the foot of its tile. */
export interface FurniturePose {
  pose: 'lie' | 'sit'
  x: number
  y: number
  /** Fraction of the standing frame visible above the bedding or seat. */
  reveal?: number
  scale?: number
  facing?: Dir
  /** The seat is seen from behind (a pew facing an altar to the north): the one on it is drawn behind it, its back hiding them. */
  behind?: boolean
}

/** A rectangle in an image, in pixels, plus the anchor that sits on the entity's tile. */
export interface SpriteDef {
  img: string
  x: number
  y: number
  w: number
  h: number
  /**
   * Anchor inside the rect (pixels from the rect's top-left) that is placed at the
   * BOTTOM-CENTRE of the tile the thing occupies. A 16x16 tile-sized sprite: ax=8, ay=16.
   * A 32x32 round tree whose trunk base sits in the tile: e.g. ax=16, ay=30.
   */
  ax: number
  ay: number
  /** Animation: `frames` frames laid out horizontally every `step` px (default w). */
  frames?: number
  step?: number
  fps?: number
}

/**
 * How a weapon is seen in the striker's hand for a moment (scene.ts swingWeapon): `sweep`, swept in an arc across the
 * way they face, its picture's point up (a sword); `shoot`, raised, drawn and loosed, its picture pointing up-left (a
 * bow); `point`, raised overhead and brought down to point, its head glinting (a staff). A `recoil` picture
 * points right, with its grip at (3, 8) in the 16-pixel square. A seal is held upright.
 * None: the blow alone shows.
 */
export type Swing = 'sweep' | 'shoot' | 'point' | 'recoil' | 'seal'

/** An item's icon, and a weapon's swing. */
export interface ItemSpriteDef extends SpriteDef {
  swing?: Swing
  /** Sound pair for a weapon using the catalogue's standard swing or bolt. */
  voice?: { release: string; impact: string; after: number; rate?: number }
  /** Limb colours from shaded to lit. String and arrow move independently. */
  bow?: [string, string, string]
  /** At rest, a short blade hangs lower and a long one trails the hip. */
  carry?: 'knife' | 'blade' | 'staff'
  /** Muzzle flashes in a single recoil animation. Never extra attacks. */
  burst?: number
  /**
   * The weapon as it is seen in the hand, where its icon is not drawn the way its swing asks (an icon lies on the
   * diagonal; a sweep turns a picture whose point is up). None: the icon is swung.
   */
  hand?: SpriteDef
}

/** The body slots in the order of the frames of the catalogue's `ui.equipSlots` strip (a second ring is a ring). */
export const EQUIP_SLOT_FRAMES: readonly string[] = ['ear', 'head', 'neck', 'shoulders', 'body', 'hands', 'ring', 'waist', 'weapon', 'feet', 'arm']

/**
 * A multi-tile structure stamped onto the map (houses, big decorations). The image covers
 * `tw` x `th` tiles; `grid` has one string per tile row with one char per tile:
 *   '#' solid (blocks movement)   '.' free (drawn, walkable — e.g. roof overhang shadow)
 *   'D' the door (walkable; the engine puts a portal here)   ' ' nothing (transparent)
 */
export interface PrefabDef {
  img: string
  x: number
  y: number
  tw: number
  th: number
  grid: string[]
  /** Source image pixels per tile (the world still uses 16 pixels per tile). */
  pixelsPerTile?: number
  /** Terrain id the solid cells get in the engine (default 'wall'). */
  terrain?: string
  /** Drawn as ground (under whoever stands on it: a pool one wades into), not as a wall in front of them. */
  ground?: boolean
  /**
   * The grid row it is drawn at the depth of, if not its last solid one: a strip of a building (one footprint row of it,
   * the picture over it as tall as what is seen of the row) whose row may be walked under (an arcade, a gateway).
   */
  base?: number
  /** Drawn in front of whoever stands in its base row (an arcade, a gateway one walks under), not behind them. */
  front?: boolean
  /**
   * A strip of a building drawn as one picture: the building, and where the strip is laid from where the building is
   * (in cells). Its strips are one building: they fade together over whoever is behind it.
   */
  part?: { of: string; dx: number; dy: number }
}

/** A named animation strip, with its original frame size and cadence. */
export interface ActorClipDef {
  sheet: string
  frames: number
  frameWidth: number
  frameHeight: number
  frameMs: number
  loop: boolean
}

/** Sheets with the pack's standard actor layout, or named animation strips. */
export interface ActorDef {
  /** Folder under Actor/ e.g. 'Character/Villager', 'Monster/Slime'. */
  dir: string // full folder path from the pack root, e.g. "Actor/Character/Villager"
  /** Sprite sheet file inside dir (e.g. 'SpriteSheet.png' or 'Slime.png'). */
  sheet: string
  /** 38x38 portrait, if the pack has one. */
  faceset?: string
  /** The portrait's moods (tools/src/art/faces.ts): a strip of the faceset and then each of `moods`. */
  faces?: { strip: string; moods: Mood[] }
  /** Columns = directions down, up, left, right; rows = frames. Character sheets: rows 0-3 walk, 4 attack, 5 jump?, 6 special — document what you find. */
  cols: number
  rows: number
  /** Nonstandard action atlases may keep transparent space below their feet. */
  anchorY?: number
  /** Horizontal foot pivot from the original frame's left edge; default is its centre. */
  anchorX?: number
  /** Separate, untrimmed animation sheets inside dir. The base sheet supplies the rest pose. */
  clips?: Record<string, ActorClipDef>
  /** The row a person stands in when not walking (a figure's sheet: the walk's four rows, then this one); default 0. */
  idleRow?: number
  /** World-space scale of the original pixel atlas, independent of camera zoom. */
  scale?: number
  /** Optional tint (0xRRGGBB) to recolour a monster for an element variant. */
  tint?: number
  tone?: number
  /** What rises off it while it stands: motes in a look's colours (render/fx/pixels.ts LOOKS) — a thing of hell, of light. */
  aura?: string
}

export interface FxDef {
  img: string
  /** frame size and count (frames laid out horizontally unless `vertical`). */
  fw: number
  fh: number
  frames: number
  fps: number
  vertical?: boolean
  /** Draw additively (fire, sparks, magic). */
  add?: boolean
  scale?: number
  /** Ground contact inside a generated effect; default is its center. */
  originY?: number
  /** Instantaneous directional beam, stretched over the encounter's locked line at release. */
  beam?: boolean
}

/** A look a terrain takes at one cell (Catalog.terrainObjectLooks). */
export interface TerrainLook {
  terrain: string
  sprite?: SpriteDef
  scale?: number
  /** Other cells' terrains this look holds for: "x,y" → terrain. */
  when?: Record<string, string>
}

/** A fixture's look in a theme (Catalog.fixtureThemes). */
export interface ThemeLook {
  sprite: SpriteDef
  lit?: SpriteDef
  /** its picture facing west */
  left?: SpriteDef
  scale?: number
}

export interface Catalog {
  /** Registered source rectangles assembled once into a single ordinary sprite texture. */
  composites?: Record<string, { width: number; height: number; parts: { sprite: SpriteDef; x: number; y: number }[] }>
  /**
   * Ground terrains drawn by the renderer's blob autotiler: the top-left tile (col,row)
   * of a 47-tile blob block laid out like TilesetFloor.png cols 0-9 rows 7-11
   * (10x4 block + a 5-tile 5th row). `img` is the tileset file. `edgeOn`: the terrains its
   * edge pieces are drawn against (what their outside pixels show, grass for a block on grass);
   * beside anything else the block runs on as itself. Without it, an edge against every other ground.
   * `over`: its edge pieces are open outside, and the block is laid over the ground beside it — the commonest of its
   * neighbours' grounds that lie below it (`layer`), drawn under it; `over` names the ground when none does. `layer`:
   * where it lies among the laid grounds — it runs on under any ground of a higher layer (that one's edge is drawn
   * over it) and any block with no layer (water, a road); without one it lies over every laid ground.
   * `fills`: how many other whole tiles the block keeps in its fifth row's first cells, picked by position.
   */
  blobs: Record<string, { img: string; col: number; row: number; w?: number; h?: number; edgeOn?: string[]; over?: string; layer?: number; fills?: number }>
  /** Plain ground tiles (variants chosen per position): terrain -> list of [img, col, row]. */
  plain: Record<string, [string, number, number][]>
  /** Small decals scattered on plain ground for variety (flowers, pebbles, leaves). */
  decals: Record<string, SpriteDef[]>
  /**
   * Terrain-driven objects: a terrain id whose tiles each render one of these sprites on top
   * of the ground (tree, pine, bush, rock, stump, charred_tree, drygrass tufts, flowers…).
   * The renderer picks a variant per position.
   */
  terrainObjects: Record<string, SpriteDef[]>
  /**
   * Sprite replacements for named terrain at individual map cells (map → "x,y" → its look). A cell may list several:
   * the first whose `terrain` is the cell's and whose `when` holds (each "x,y" listed has that terrain now) is drawn;
   * one with no `sprite` draws nothing there. None holding, the terrain's own object is drawn.
   */
  terrainObjectLooks?: Record<string, Record<string, TerrainLook | TerrainLook[]>>
  /**
   * A cell's ground drawn as another terrain's (map → "x,y" → its look) while it is `terrain` and `when` holds: a tree
   * fallen across a river is a way over it (bridge), its trunk drawn standing in the water (the river drawn under it).
   */
  groundLooks?: Record<string, Record<string, { terrain: string; as: string; when?: Record<string, string> }>>
  /** Map-specific gaps in terrain decoration, applied only while the named terrain is present. */
  terrainObjectGaps?: Record<string, { terrain: string; cells: [number, number][] }>
  /**
   * Terrains whose objects sit a little off the grid, never in rows (tall grass, a wood's trees). A terrain's
   * `<id>_inner` objects, where it has them, are drawn where all four of its sides are the same terrain: a wood's heart,
   * a range's high peaks.
   */
  looseObjects?: string[]
  /** Buildings and cliffs stamped by the map author: the look of the terrain under them. */
  prefabs: Record<string, PrefabDef>
  /**
   * Room wall frames for interiors, drawn nine-slice style: a square block of `size` x `size`
   * tiles at (col,row) in `img` whose outer ring is the wall (corners = 1 tile, edges repeat
   * their middle tile(s)); the inside is transparent (floor shows through).
   */
  rooms: Record<string, { img: string; col: number; row: number; size: number }>
  /**
   * The rock of the relief (MapData.heights; assets/relief.ts paints its faces, rims and stairs) by the region a map
   * lies in, `*` for any other. None: the runtime's slate.
   */
  relief?: Record<string, ReliefPalette>
  /** Fixture sprite keys used by the ontology ('fixture:chest', …) -> states. */
  /**
   * Fixtures by sprite key. `variants`: looks picked per thing (by its id); `ground`: drawn flat
   * on the ground, under whatever stands there; `loose`: set a little off the grid, never in rows.
   */
  fixtures: Record<string, { base: SpriteDef; open?: SpriteDef; /** open with nothing in it (`open` is with things in) */ emptied?: SpriteDef; lit?: SpriteDef; variants?: SpriteDef[]; /** each variant's own `lit`, in its order */ litVariants?: SpriteDef[]; ground?: boolean; loose?: boolean; /** Reuse an authored prop at the world's tile scale. */ scale?: number; /** its picture turned east or west (a fence running north-south) */ across?: SpriteDef; /** its picture seen from behind, facing north (a bench south of a table) */ back?: SpriteDef }>
  /** Item sprite keys used by the ontology ('item:sword', …) -> 16x16 icon; a weapon's, how it is seen as it strikes (`swing`). */
  items: Record<string, ItemSpriteDef>
  /** A prop's picture at its authored placement, with optional frames for open and filled containers. */
  placedSprites?: Record<string, { map: string; x: number; y: number; sprite: SpriteDef; open?: SpriteDef; filled?: SpriteDef; scale?: number; /** its look while it bears a status (the first it bears, in this order) */ statuses?: Record<string, SpriteDef> }>
  /**
   * Fixtures drawn by the theme of the map they stand on (assets/themes.ts): a map's theme is the first rule whose
   * `match` (a regular expression) matches its id; a theme of several, space separated, is the one the map's id picks.
   * A fixture with a look for it (by its sprite key) is drawn with it, `lit` while it is lit, `left` while it faces west
   * (a chair turned to the table on its west); one with none as it is. A theme's looks in a list are sets (a table and
   * its chairs): the map picks one, the same place in every list, so a room's table and chairs match.
   */
  fixtureThemes?: { rules: { match: string; theme: string }[]; looks: Record<string, Record<string, ThemeLook | ThemeLook[]>> }
  /** Posture contact points keyed by authored entity ID or fixture sprite. */
  furniturePoses?: Record<string, FurniturePose>
  /** Optional icons for slots and loose items, keyed by sprite with type and itemIconKey overrides. */
  itemIcons?: Record<string, SpriteDef>
  /** Character looks for NPCs and the player: key -> sheet. */
  characters: Record<string, ActorDef>
  /** NPC role ('farmer', 'guard', …, and 'player') -> character keys that suit it (variety). */
  roles: Record<string, string[]>
  /** Creature sprite keys used by the ontology ('creature:slime', …) + variant -> sheet. */
  creatures: Record<string, ActorDef>
  /** VFX names used by rules ('steam', 'fire_burst', …) + status overlays ('ovl:burning', …). */
  fx: Record<string, FxDef>
  /**
   * UI: dialogue box, faceset box, etc. Some keys the runtime looks for: `<tag>Mark`, a sign drawn over the head of
   * anyone with that tag (a trainer's crossed blades: `trainerMark`); `equipSlots`, a strip of the empty body slots'
   * silhouettes, a frame each (every `step` px, default `w`) in the order of EQUIP_SLOT_FRAMES (none: a glyph each);
   * `cursorHand` and `emoteDots`, the pointer over what the hand (E) picks up or handles and over someone to talk
   * to (none: the arrow).
   */
  ui: Record<string, SpriteDef>
  /**
   * The music (docs/music.md): cues by name — a map's mood (MapData.music), and the names the runtime asks for itself:
   * `title`, `battle`, `boss` (`boss:<kind>` for one kind, `boss:<kind>:<phase>` for its later phases), and `outdoor`,
   * `indoor`, `dark` for a map that names no mood. A cue is a file, or a MusicCue. Paths relative to the pack root.
   */
  music: Record<string, string | MusicCue>
  /** Maps where ordinary fights keep the place music playing. */
  noBattleMusic?: string[]
  /** Maps where the ambience omits nighttime cricket chirps. */
  noCrickets?: string[]
  /** Each music file's measured loudness (integrated LUFS, `npm run loudness`): every piece is played as loud as the rest. */
  loudness?: Record<string, number>
  sfx: Record<string, string>
  /** Sound effect keys to load before the first frame for time-critical cues. */
  preloadSfx?: readonly string[]
  /**
   * People with a portrait of their own (docs/character-art.md), by person id: the dialogue shows it in place of the bust their look
   * composes. None: everyone's portrait is their look's.
   */
  portraits?: Record<string, PortraitSet>
  /**
   * The character sheet's backgrounds (docs/ui.md): what stands behind the figure in the bag, by how far the story has
   * come — the last of the list whose `when` the world's facts hold (`Frame.facts`); one with no `when` is there from
   * the start. None: the niche's plain ground.
   */
  sheetBackgrounds?: SheetBackground[]
}

/** A picture behind the figure in the character sheet: upright, about three wide to five high, the figure's ground at its foot (it covers the niche, held at the foot). */
export interface SheetBackground {
  /** The picture, relative to the pack root (`lsw/Ui/Sheet/<name>.png`). */
  img: string
  /** The fact that brings it: shown once the world holds it. None: from the start. */
  when?: string
}

/**
 * A person's own portrait: a square bust per mood, transparent (`<dir>/<mood>.webp`, `neutral` always), drawn so every picture of the set
 * lines up to the pixel; where the set has them, each mood's blink (`<mood>-blink.webp`) and its mouth open in a word (`<mood>-talk.webp`).
 */
export interface PortraitSet {
  /** The folder under the game's assets (`lsw/Portraits/<person>`). */
  dir: string
  /** The moods it has a picture for; any other is shown as `neutral`. */
  moods: Mood[]
  /** Every mood of `moods` has its blink. */
  blink?: boolean
  /** Every mood of `moods` has its open mouth. */
  talk?: boolean
  /** Every mood of `moods` has a wider picture for a panel of the game's own (`<mood>-panel.webp`: the figure with what spreads beside it, a fairy's wings). */
  panel?: boolean
  /**
   * The panel picture also in layers, so a game's panel can move it: `<mood>-panel-body.webp` (the figure without what
   * spreads beside it), `<mood>-panel-blink.webp` (the closed eyes alone, to lay over the body) and the wings alone,
   * `panel-wings-left.webp` and `panel-wings-right.webp` (behind; the same in every mood).
   */
  panelLayers?: boolean
}

/** When in the day and the weather a cue may have a version of its own for (MusicCue.at). */
export type MusicMoment = 'dawn' | 'day' | 'dusk' | 'night' | 'rain' | 'storm' | 'snow' | 'fog'

/**
 * A piece of the music system: what it plays and how. Pieces with `rest` play once and leave silence after them, the
 * ambience alone (the wilds' music in Breath of the Wild, Minecraft); without, they follow one another without end.
 */
export interface MusicCue {
  /** The pieces, played in a shuffled order that never plays the same one twice running. */
  tracks?: string[]
  /** The cue to use when none of this cue's versions matches the moment. */
  like?: string
  /** Seconds of silence after each piece, [least, most]. */
  rest?: [number, number]
  /** How loud against the others, 0–1 (default 1). */
  volume?: number
  /** Seconds to crossfade into an ordinary fight (defaults to the director's fight fade). */
  fightFade?: number
  /** Crossfade in when this place cue is selected, even if the previous piece is still playing. */
  enterImmediately?: boolean
  /** Select versions by time of day only, including through the fallback cue. */
  ignoreWeather?: boolean
  /** Its versions by the hour and the weather: the cue played instead (the weather's first, then the hour's). */
  at?: Partial<Record<MusicMoment, string>>
}

/** The structure sheets (the project's own art, in the game's assets/lsw/): walls, floors and stairs are drawn from them by their neighbours. */
export const LSW_WALL = 'lsw/Structures/wall.png'
export const LSW_FLOOR = 'lsw/Structures/floor.png'
export const LSW_STAIRS = 'lsw/Structures/stairs.png'
