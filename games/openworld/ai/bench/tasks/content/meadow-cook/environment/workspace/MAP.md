# Map rules

A place of this game is a map: a grid of cells, each of one terrain, with objects standing on cells. You write one as a JSON file, `out/map.json`, in the form the game's own map workshop takes. `examples/` holds maps of this world in that form.

## The file

```json
{
 "map": {
  "id": "the_map_id", "name": {"en": "Its name"}, "kind": "interior",
  "width": 7, "height": 5,
  "rows": ["XXXXXXX", "XfffffX", "XfffffX", "XfffffX", "XXXDXXX"],
  "portals": [], "zone": "peaceful", "light": "indoor"
 },
 "entities": [
  {"id": "the_map_id~1", "type": "fixture/furniture/bed", "place": {"on": "tile", "map": "the_map_id", "x": 1, "y": 1}}
 ]
}
```

- `map.id`, `map.kind`: strings. `map.name`: a string, or `{"en": "...", "zh": "..."}`.
- `map.width`, `map.height`: whole numbers. `map.rows`: `height` strings of `width` characters, the top row first; each character is a terrain (the table below). `x` counts from 0 at the left, `y` from 0 at the top.
- `map.portals`: leave it `[]`. The game links the map to the world itself: it enters at the first open cell (below) and puts the way back beside it.
- Optional: `map.zone` (`peaceful` or `combat`), `map.light` (`outdoor`, `indoor` or `dark`), `map.music` (a string), `map.region` (a string).
- `entities`: the objects. Each has a `type` from `objects.tsv` and a `place` `{"on": "tile", "map": <the map id>, "x": ..., "y": ...}` on a cell of the map. It may have an `id` and a `name`. It may not carry state of its own (`props`, `statuses`, `npc`, `held`, `contents`, `frozenBy`): a map places ordinary kinds of thing.
- Limits: the game's own trial of a new map takes one of 5 to 32 cells a side with at most 64 objects. A larger map (to 128 cells a side and 512 objects) is walked by the benchmark in the same way. Your task's instruction gives the bounds for your map.

## Terrain characters

Any character not in this table is refused. "Open" means the player can stand on a cell of it when nothing on the cell blocks.

| character | terrain | name | open |
|---|---|---|---|
| `0` | `ow_sea` | sea | no |
| `1` | `ow_plain` | plains | yes |
| `2` | `ow_forest` | forest | yes |
| `3` | `ow_hills` | hills | yes |
| `4` | `ow_mountain` | mountains | no |
| `5` | `ow_snow` | snowfield | yes |
| `6` | `ow_road` | road | yes |
| `7` | `ow_river` | river | no |
| `8` | `ow_steppe` | steppe | yes |
| `9` | `ow_badlands` | badlands | yes |
| `.` | `grass` | grass | yes |
| `,` | `drygrass` | dry grass | yes |
| `*` | `flowers` | flowers | yes |
| `:` | `dirt` | dirt | yes |
| `=` | `path` | dirt road | yes |
| `#` | `cobble` | cobblestones | yes |
| `s` | `sand` | sand | yes |
| `n` | `snow` | snow | yes |
| `i` | `ice` | ice | yes |
| `~` | `water` | water | no |
| `W` | `deepwater` | deep water | no |
| `T` | `tree` | tree | no |
| `P` | `pine` | pine tree | no |
| `b` | `bush` | bush | yes |
| `%` | `thornhedge` | thorn hedge | no |
| `R` | `rock` | rock | no |
| `X` | `wall` | stone wall | no |
| `H` | `woodwall` | wooden wall | no |
| `r` | `roof` | roof | no |
| `f` | `floor_wood` | wooden floor | yes |
| `F` | `floor_stone` | stone floor | yes |
| `c` | `carpet` | carpet | yes |
| `D` | `door` | door | yes |
| `>` | `stairs_down` | stairs down | yes |
| `<` | `stairs_up` | stairs up | yes |
| `o` | `cave_floor` | cave floor | yes |
| `O` | `cave_wall` | cave wall | no |
| `L` | `lava` | lava | no |
| `a` | `ash` | ash | yes |
| `t` | `charred_tree` | charred tree | no |
| `K` | `burnt_wall` | burnt wall | no |
| `Y` | `canvaswall` | canvas wall | no |
| `Z` | `thatchwall` | thatch wall | no |
| `S` | `snowwall` | snow-block wall | no |
| `A` | `ow_fields` | fields | yes |
| `C` | `ow_dust` | dust plain | yes |
| `E` | `ow_salt` | salt flat | yes |
| `G` | `ow_marsh` | marsh | yes |
| `I` | `ow_deadwood` | dead wood | yes |
| `J` | `ow_highland` | white highland | yes |
| `N` | `ow_city` | city ground | yes |
| `Q` | `ow_bridge` | bridge | yes |
| `u` | `stump` | stump | yes |
| `g` | `gravel` | gravel | yes |
| `B` | `bridge` | wooden bridge | yes |
| `m` | `farmland` | farmland | yes |
| `M` | `mud` | mud | yes |
| `h` | `spring` | healing spring | yes |
| `V` | `void` | void | no |
| `p` | `paving` | paving | yes |
| `w` | `flagstone` | flagstones | yes |
| `U` | `rampart` | wall-walk | yes |
| `z` | `plaza` | plaza | yes |
| `k` | `flags` | flagstone street | yes |
| `e` | `flowerbed` | flower bed | no |
| `l` | `lattice` | lattice tiles | yes |
| `q` | `marble` | marble floor | yes |
| `d` | `parquet` | parquet | yes |
| `y` | `carpet_royal` | crimson carpet | yes |
| `j` | `runner` | blue runner | yes |
| `v` | `salt` | salt crust | yes |

The terrains named `ow_...` are the world map's, and `void` is the nothing outside a building's walls.

## Objects

`objects.tsv` lists every type that may be placed, one to a line: its id, its name, whether it blocks the cell it stands on (`blocks`), and, for the few that have them, its footprint in cells (width x depth: it covers that many cells across, centred on its own, and that many upward from its own) and how far a hand reaches it from (`reach`, in cells; 1 where nothing is given: from the next cell, diagonals included; 0: only from its own cell). A type that is not in the list is refused. `world.json` is the world's whole ontology (every type and terrain with all its properties) and the terrain characters, for when the short list is not enough.

## What a program checks

- `file`: `out/map.json` is JSON of the shape above.
- `known`: every character of the rows is in the terrain table, and every object's type is in `objects.tsv`.
- `size`: the sides and the number of objects are within the bounds of your instruction.
- `navigation`: the game's own trial of a new map passes (for a map over 32 cells a side or 64 objects, which that trial does not take, the benchmark does the same walk with the game's engine). The trial installs the map and enters it at the first open cell in reading order (the top row first, each row from the left), not counting the outermost ring of cells. From there it walks in the four directions over every open cell it can get to. Solid terrain blocks, an object that blocks makes its cell closed, and so does a creature or a person. The trial passes when a second open cell can be walked to (the way back), and every object is on a walked cell or within reach of one. If the map has `bridge` cells, every open cell inside the outer ring and every bridge cell must be walked too.
- `features`: every minimum your instruction states holds (objects of a type count with the types under it).
- `layout`: every layout rule your instruction states holds. The rules are numbers measured on the authors' own maps of the kind: each of those maps keeps them, and a walled box with the required objects set down in a row does not. Their terms:
  - An *open* cell is one of a terrain marked open in the table above, whatever stands on it. A *closed* cell is any other cell, and so is everything outside the map.
  - An object *blocks* when `objects.tsv` says so.
  - A *doorway* is an open cell with closed cells on two opposite sides (left and right, or above and below).
  - Shares of the objects count every entry of `entities`. A map's *shorter side* is the smaller of its width and height. The three-by-three grid is laid over the whole map: an object at `x`, `y` is in column `floor(3x / width)` and row `floor(3y / height)`.
- `original`: the map is not a copy of a map in `examples/` (a copy: the same size, 90% or more of the cells the same terrain, and half or more of the example's objects still in their cells).

You can run these checks on your map at any time:

```sh
cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app
```

The numbers of your task (the bounds, the minimums, the layout rules) are in `brief.json` as well.

## What a reviewer looks for

When every program check passes, a reviewer is shown a plan of your map (each cell a flat colour for its terrain, a mark on every object) beside a plan of the authors' own map of the place, and answers:

- place: the map reads as the place named in your instruction. It need not match the authors' map, only be as believable.
- layout: the layout is deliberate (rooms, paths, banks, clusters with clear shapes), not random scatter or noise.
- placement: objects stand where they make sense (furniture inside rooms, things of one kind together), not strewn evenly or lined up to make up a number.
- craft: the place is finished, about as rich as the authors': closed edges (walls round an interior, natural borders outdoors), no large empty area without a purpose, no stray cells.
