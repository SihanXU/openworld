"""The Ossuary of the Thorn (ossuary, hollow.ts buildOssuary), the barrow's second floor, from the user's sheet and
mock-up (2026-12-05): ossuary/sheet.png (the niche of bones, the long niche of skulls, the niche of a name, the altar
slab with its thorns, the open book, a skull and bones), ossuary/ref.png, and the niche of bones and the long niche of skulls drawn again (ossuary/niches.png); the rest the sanctum's (thorn_crypt.py: its
flagstones, its walls, its columns and knights, its ring of thorns, its arch).

- The crypt (`ossuary_crypt`, Buildings/Ossuary.png, drawn as ground over the whole map), read from the map's own cells
  (public/world/maps/ossuary.json): black beyond the walls; the hall, the passages and the gallery great flagstones, the
  charnel room, the fallen passage and Oskar's cell their own cobbles (left clear); the walls the sanctum's, a cell and a
  half high; the niches as the mock-up sets them — a row of nine along the hall's north wall (bones, names, a deep one
  with a candle), along its south wall between pilasters (the user's) either side of the way south, one in every
  alcove of the charnel room —, a long niche of skulls between pilasters on the walls of the passage, the gallery,
  Oskar's cell and the charnel room; skulls fallen out; the ring of thorns round the
  roll; the lit arch of the stair down.
- The things (Fixtures/Ossuary.png, the theme `ossuary`): the roll of the Order, the open book on the altar slab; the
  hall's columns and the gallery's knights (`ossuary_pillar`, `ossuary_knight`, drawn in the depth of their row, so one
  may stand behind them). The bones drawn by the crypt's niches (their own look nothing); the gravestones of the
  Order's named dead their crosses; the candles the
  library's #02, the braziers the plain ones a size larger (client/src/catalog.ts).

    python3 games/openworld/tools/src/art/ossuary.py      (after the map is made: gen:world)
"""
from __future__ import annotations

import json

import numpy as np
from PIL import Image

from crypt_cut import ART, K, sheet
from crypt_kit import GAME, LSW
from thorn_crypt import KNIGHT, NICHE, P, PILLAR, RING, Crypt, at, pack, pilaster, raw, size

OWN = sheet(ART / 'ossuary/sheet.png')
MAP = GAME / 'public/world/maps/ossuary.json'
INDEX = GAME / 'client/src/ossuary.json'
CRYPT_OUT = 'Buildings/Ossuary.png'
PIECES_OUT = 'Fixtures/Ossuary.png'
W, H = 32, 24

# ------------------------------------------------------------------------------------------------ the pieces
# (the niche of bones and the long niche of skulls redrawn by the user the same day: ossuary/niches.png)
NEW = sheet(ART / 'ossuary/niches.png')
BONES_NICHE = raw(NEW, (129, 245, 648, 768))
SKULLS_NICHE = raw(NEW, (813, 107, 1637, 765))
NAME_NICHE = raw(OWN, (1130, 88, 1439, 463))
SLAB = raw(OWN, (46, 634, 491, 936))
BOOK = raw(OWN, (570, 641, 996, 906))
SKULL = raw(OWN, (1099, 653, 1465, 898))

# where the map's things stand (hollow.ts): the columns' feet, the knights' footprints, the niches and alcoves
PILLARS = [(11, 9), (19, 9), (11, 14), (19, 14)]
KNIGHTS = [(23, 7), (28, 7)]
GRAVES = [(9, 7), (21, 7), (10, 16), (20, 16)]  # Odo, Maren, Tomas, Fennick: their gravestones, the crosses (their own looks)
# ((12, 16) is no niche: the way south to the fallen passage)
BONES = [(x, 7) for x in range(11, 20, 2)] + [(14, 16), (16, 16), (18, 16)] + \
        [(1, 12), (1, 14), (1, 16), (3, 18), (5, 18), (2, 11), (5, 11), (2, 17), (6, 12), (6, 15)]

# ------------------------------------------------------------------------------------------------ the map's cells
rows = json.loads(MAP.read_text())['map']['rows']
flag = np.array([[c in 'F<>X' for c in r] for r in rows])
cobble = np.array([[c in 'og' for c in r] for r in rows])
# (the columns and the knights stand on the flagstones; 'X' is only theirs)
assert {(x, y) for y, r in enumerate(rows) for x, c in enumerate(r) if c == 'X'} == \
    set(PILLARS) | {(x + i, y + j) for x, y in KNIGHTS for i in (0, 1) for j in (0, 1)}
# (the niches' bays and the charnel room's alcoves are drawn as the wall they are cut in, the niche standing out of it;
# the bones on the floor beside the charnel room's east wall and in its corner stand on its floor)
bays = np.zeros_like(flag)
for x, y in [*BONES, *GRAVES]:
    if y in (7, 16) or x == 1 or y == 18:
        bays[y, x] = True
flag &= ~bays
cobble &= ~bays
floor = flag | cobble

cr = Crypt(W, H)
flag_px, floor_px = cr.up(flag), cr.up(floor)
cr.flagstones(flag_px, floor_px)
cr.walls(floor_px, fh=1.5)          # (lower than the sanctum's: the niches fill the face, as the mock-up's)
# (the charnel room's west and south alcoves are cut outward: the wall goes round them, as the mock-up's)
cr.alcoves([(1, 12), (1, 14), (1, 16), (3, 18), (5, 18)])
cobble_px = cr.up(cobble)
cr.C[cobble_px] = 0                            # (its own cobbles)
ux, uy = next((x, y) for y, r in enumerate(rows) for x, c in enumerate(r) if c == '<')
cr.C[uy * P:(uy + 1) * P, ux * P:(ux + 1) * P] = 0     # (and the stair up, as it is)

# the niches as the mock-up sets them (the bones in them and the gravestones before them the map's own things: the
# bones' looks nothing, the stones their crosses)
bones = size(BONES_NICHE, 1.08 * P)
named = size(NAME_NICHE, 0.95 * P)
skull = size(SKULL, 0.85 * P)
put = lambda img, cx, foot: cr.paste(img, *at(img, cx, foot))
# the hall's north wall: a row of nine between the two crosses, bones and names in turn, in the middle a deep niche with
# a candle in it (the library's #01, lit), standing on the floor's edge
candle = np.array(Image.open(LSW / 'Fixtures/Lights.png').convert('RGBA'))[122:165, 238:285]
deep = size(NICHE, 1.28 * P)
tall = size(BONES_NICHE, 1.2 * P)               # (as high as the face they stand in)
tall_named = size(NAME_NICHE, 1.04 * P)
step = (21.1 - 9.9) / 9
for i, kind in enumerate(['bones', 'name', 'bones', 'name', 'candle', 'bones', 'bones', 'name', 'bones']):
    cx = 9.9 + (i + 0.5) * step
    if kind == 'candle':
        put(deep, cx, 8.02)
        put(candle, cx, 7.86)
    else:
        put(tall if kind == 'bones' else tall_named, cx, 8.0)
# its south wall: a low wall between the crosses, the way south open in it; a pilaster in every other cell (either
# side of the way too) and a niche between each two — bones, a name, bones
for x0, x1 in ((10.0, 12.0), (13.0, 21.0)):
    cr.front(x0, x1, 16.0, 16.95)
post = pilaster(1.2)
for x in (11, 13, 15, 17, 19):
    put(post, x + 0.5, 16.97)
for x, img in ((14, bones), (16, named), (18, bones)):
    put(img, x + 0.5, 16.95)
# the charnel room: a niche of bones in every alcove and along its walls; over its north wall two long niches, a skull
# and bones fallen out under each
small = size(BONES_NICHE, 0.98 * P)
for x, y in [(1, 12), (1, 14), (1, 16), (2, 17), (3, 18), (5, 18), (6, 12), (6, 15)]:
    put(small, x + 0.5, y + 0.92)
for x, y, w in [(2, 11, 1.0), (5, 11, 1.15)]:
    low = size(SKULLS_NICHE, w * P)
    put(low, x + 0.5, y - 0.05)
    put(skull, x + 0.5, y + 0.8)
# (a pilaster either side of the long one over the east of its north wall, as high as that wall)
for cx in (4.4, 6.6):
    put(pilaster(1.02), cx, 11.02)
# a skull and bones on the hall's east step
put(skull, 22.5, 11.92)
# the long niches of skulls on the north walls of the passage from the stair, the gallery and Oskar's cell, on the
# floor's edge
# floor's edge, a pilaster either side of each, its capstone at the wall's top
skulls = size(SKULLS_NICHE, 1.35 * P)
for cx, foot in ((6.4, 6.98), (24.1, 3.98), (26.0, 3.98), (25.3, 16.98), (27.5, 16.98), (29.7, 16.98)):
    put(skulls, cx, foot)
post = pilaster(2.0)
for cx, foot in ((5.35, 7.02), (7.45, 7.02), (23.1, 4.02), (25.05, 4.02), (26.95, 4.02),
                 (24.25, 17.02), (26.4, 17.02), (28.6, 17.02), (30.8, 17.02)):
    put(post, cx, foot)

# the ring of thorns round the roll
ring = size(RING, 4.4 * P)
cr.decal(ring, 15.5, 11.85, 0.9)

# the arch over the stair down, its light from the sanctum's door below (the warden's fog in it)
dx, dy = next((x, y) for y, r in enumerate(rows) for x, c in enumerate(r) if c == '>')
cr.lit_arch(dx + 0.5, dy + 1.02, 1.9)

Image.fromarray(cr.C).save(LSW / CRYPT_OUT, optimize=True)
print('→', LSW / CRYPT_OUT)

# ------------------------------------------------------------------------------------------------ the things
# the roll: the open book on the altar slab, the slab two cells and a little across, its foot its row's
slab = size(SLAB, 2.2 * P)
book = size(BOOK, 1.05 * P)
altar = np.zeros((slab.shape[0] + round(0.15 * P), slab.shape[1], 4), np.uint8)
from crypt_kit import paste
paste(altar, slab, 0, altar.shape[0] - slab.shape[0])
paste(altar, book, (slab.shape[1] - book.shape[1]) // 2, altar.shape[0] - slab.shape[0] + round(0.3 * slab.shape[0]) - book.shape[0] // 2)
# the column (a cell, three high: its foot in its own cell, its shaft over the one behind) and the knight (two cells
# by two, three high), each a picture as large as its slot
pillar = size(PILLAR, 0.95 * P)
pillar_slot = np.zeros((3 * P, P, 4), np.uint8)
paste(pillar_slot, pillar, (P - pillar.shape[1]) // 2, 3 * P - pillar.shape[0] - 4)
knight = size(KNIGHT, 2.8 * P * KNIGHT.shape[1] / KNIGHT.shape[0], 2.8 * P)
knight_slot = np.zeros((3 * P, 2 * P, 4), np.uint8)
paste(knight_slot, knight, (2 * P - knight.shape[1]) // 2, 3 * P - knight.shape[0] - 2)
sheet_, pieces = pack({
    'altar': (altar, altar.shape[1] / 2, altar.shape[0]),
    'nothing': (np.zeros((4, 4, 4), np.uint8), 2, 4),
    'pillar_slot': (pillar_slot, P / 2, 3 * P),
    'knight_slot': (knight_slot, P, 3 * P),
})
Image.fromarray(sheet_).save(LSW / PIECES_OUT, optimize=True)
print('→', LSW / PIECES_OUT)


def building(slot: str, w: int, d: int, th: int) -> dict:
    """A thing drawn in its row's depth: its slot's picture, its footprint solid."""
    return {'img': f'lsw/{PIECES_OUT}', 'w': w, 'd': d, 'doors': [], 'pixelsPerTile': P,
            'slices': [{'row': d - 1, 'col': 0, 'tw': w, 'th': th, 'x': pieces[slot]['x'], 'y': 0,
                        'grid': [' ' * w] * (th - d) + ['#' * w] * d}]}


INDEX.write_text(json.dumps({
    'img': f'lsw/{PIECES_OUT}',
    'scale': 1 / K,
    'pieces': {k: v for k, v in pieces.items() if not k.endswith('_slot')},
    'crypt': {'img': f'lsw/{CRYPT_OUT}', 'w': W, 'd': H, 'doors': [], 'ground': True, 'pixelsPerTile': P,
              'slices': [{'row': H - 1, 'col': 0, 'tw': W, 'th': H, 'x': 0, 'y': 0, 'grid': ['.' * W] * H}]},
    'pillar': building('pillar_slot', 1, 1, 3),
    'knight': building('knight_slot', 2, 2, 3),
}, indent=1) + '\n')
print('→', INDEX)
