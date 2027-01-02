"""The Catacombs of the Witnesses (catacombs, chapter5.ts buildCatacombs), under Whiteveil's church, from the user's sheet
and mock-up (2026-12-31): catacombs/sheet.png (the niches: the arched one, the wide one, Cassian's with its plate, the
oldest; the sarcophagus, the bones in their robe, the sign of the lance, the wall, the balustrade, the pilaster, the gilt
line), catacombs/arch.png (the fog's arch), catacombs/ref.png; what they have not, the church's above: its swags.
In the crypts' series' manner: taken as painted at four pixels to the game's one (crypt_cut.py).

- The crypt (`catacombs_crypt`, Buildings/Catacombs.png, drawn as ground over the whole map): black beyond the walls; the
  floor of pale tiles; the north wall four cells high, its swags over the row of arched niches, the arch in its middle;
  a niche for every one of the map's on the other sides; the two blocks of stone between the galleries, each drawn no
  higher than the two rows its walls stand on, so the tomb in it lies open to the eye; the gilt lines, the sign, the stair.
- The things (Fixtures/Catacombs.png, the theme `catacombs`): the sarcophagus, the oldest niche, the bones,
  the candles (the library's #11 in the galleries, #07 by the oldest niche), the fog cut to the arch's opening.

    python3 games/openworld/tools/src/art/catacombs.py      (after the map is made: gen:world)
"""
from __future__ import annotations

import json

import numpy as np
from PIL import Image
from scipy import ndimage

from crypt_cut import ART, K, sheet
from crypt_kit import GAME, LSW, column, hsh, paste
from thorn_crypt import P, at, pack, raw, size

MAP = GAME / 'public/world/maps/catacombs.json'
INDEX = GAME / 'client/src/catacombs.json'
CRYPT_OUT = 'Buildings/Catacombs.png'
PIECES_OUT = 'Fixtures/Catacombs.png'
W, H = 30, 25
INK = np.array([62, 45, 58], np.uint8)

SHEET = sheet(ART / 'catacombs/sheet.png')
ARCHED = raw(SHEET, (120, 58, 288, 282))
WIDE = raw(SHEET, (468, 114, 688, 274))
CASSIAN = raw(SHEET, (848, 114, 1069, 274))
OLDEST = raw(SHEET, (1177, 58, 1479, 273))
SARCOPHAGUS = raw(SHEET, (41, 453, 367, 598))
BONES = raw(SHEET, (457, 459, 698, 587))
SIGN = raw(SHEET, (1225, 373, 1431, 658))
PILASTER = raw(SHEET, (917, 742, 1000, 967))
# (the gilt line's knot: its south-west quarter turned over, the lines that leave it on the sheet left off)
_Q = SHEET[930:950, 1203:1221]
KNOT = np.concatenate([_Q, _Q[:, ::-1]], 1)
KNOT = raw(np.concatenate([KNOT[::-1], KNOT], 0), (0, 0, 36, 40))
ARCH = raw(sheet(ART / 'catacombs/arch.png'), (290, 50, 993, 1136))
CHURCH = sheet(ART / 'whiteveil-church/sheet.png')
SWAG = raw(CHURCH, (1125, 63, 1480, 318))
CANDLES = raw(sheet(ART / 'holyhall-nave/windows.png'), (78, 873, 216, 1027))
CANDELABRUM = raw(sheet(ART / 'rest-chapel/sheet.png'), (1193, 144, 1323, 402))
flip = lambda a: np.ascontiguousarray(a[:, ::-1])

# the wall's parts: its coping between two joints, three courses of its brick, its plinth
WS = 0.6
COPING = size(SHEET[764:795, 103:301], 198 * WS, 0.32 * P)
BRICK = size(SHEET[829:928, 66:346], 280 * WS, 99 * WS)
PLINTH = size(SHEET[931:958, 104:300], 196 * WS, 27 * WS)
TOP = size(np.ascontiguousarray(np.rot90(SHEET[765:780, 103:301])), 0.32 * P, 198 * WS)

# ------------------------------------------------------------------------------------------------ the map
data = json.loads(MAP.read_text())
rows = data['map']['rows']
things = [(e['id'], e['type'], e['place'].get('x'), e['place'].get('y')) for e in data['entities']]
niches = {(x, y) for _, t, x, y in things if t == 'fixture/sacred/niche'}

C = np.zeros((H * P, W * P, 4), np.uint8)
C[..., 3] = 255
px = lambda c: round(c * P)


def fill(tex: np.ndarray, x0: float, x1: float, y0: float, y1: float, light: float = 1.0) -> None:
    """A texture laid over a box (cells) from its top-left."""
    h, w = px(y1) - px(y0), px(x1) - px(x0)
    t = np.tile(tex[..., :3], (h // tex.shape[0] + 1, w // tex.shape[1] + 1, 1))[:h, :w]
    C[px(y0):px(y1), px(x0):px(x1), :3] = (t * light).clip(0, 255).astype(np.uint8)


def ink(x0: float, x1: float, y0: float, y1: float, t: int = 3) -> None:
    """A box's outline, inside it."""
    a, b, c, d = px(x0), px(x1), px(y0), px(y1)
    for ys, xs in ((slice(c, c + t), slice(a, b)), (slice(d - t, d), slice(a, b)), (slice(c, d), slice(a, a + t)), (slice(c, d), slice(b - t, b))):
        C[ys, xs, :3] = INK


def dark(x0: float, x1: float, y0: float, y1: float, a: float) -> None:
    """A shadow under an edge, gone at its foot."""
    r = C[px(y0):px(y1), px(x0):px(x1), :3]
    t = np.linspace(1 - a, 1, r.shape[0])[:, None, None]
    r[:] = (r * t).astype(np.uint8)


put = lambda img, cx, foot: paste(C, img, *at(img, cx, foot))
B = 0.32                           # a coping's breadth


def coping(x0: float, x1: float, y: float) -> None:
    fill(COPING, x0, x1, y, y + B)
    ink(x0, x1, y, y + B, 2)


def side(x: float, y0: float, y1: float) -> None:
    fill(TOP, x, x + B, y0, y1)
    ink(x, x + B, y0, y1, 2)


# ------------------------------------------------------------------------------------------------ the floor
# pale tiles, three quarters of a cell each, faintly veined, their joints a cold grey
TILE = 48
yy, xx = np.mgrid[0:H * P, 0:W * P]
ix, iy = xx // TILE, yy // TILE
rng = np.random.default_rng(11)
soft = ndimage.gaussian_filter(rng.normal(0, 1, (H * P, W * P)), 5) * 5
vein = np.abs(ndimage.gaussian_filter(rng.normal(0, 1, (H * P, W * P)), (4, 9)))
tile = np.array([229, 218, 222], float)[None, None] * (0.975 + 0.05 * hsh(ix, iy, 21))[..., None] + soft[..., None] * 4
tile = np.where((vein < vein.mean() * 0.05)[..., None], tile - 9, tile)
mx, my = xx % TILE, yy % TILE
tile[(mx < 2) | (my < 2)] = [196, 183, 193]
tile[((mx == 2) | (my == 2)) & (mx >= 2) & (my >= 2)] = [240, 231, 233]
floor = np.zeros((H, W), bool)
floor[7:21, 3:27] = True
floor[21:24, 13:17] = True
assert all((c in 'F<q') <= bool(floor[y, x]) for y, r in enumerate(rows) for x, c in enumerate(r))
fpx = np.repeat(np.repeat(floor, P, 0), P, 1)
C[fpx, :3] = tile.clip(0, 255).astype(np.uint8)[fpx]

# ------------------------------------------------------------------------------------------------ the gilt lines, the sign
BAR = SHEET[921:936, 1300:1301, :3].astype(float)
GILT = np.array([BAR[round(i)] for i in np.linspace(1, 13, 7)]).reshape(7, 3)
knot = size(KNOT, 0.34 * P)


def gilt(x0: float, y0: float, x1: float, y1: float) -> None:
    """A gilt line set in the floor, from one place to another (cells), straight."""
    if y0 == y1:
        C[px(y0) - 3:px(y0) + 4, px(x0):px(x1), :3] = GILT[:, None].astype(np.uint8)
    else:
        C[px(y0):px(y1), px(x0) - 3:px(x0) + 4, :3] = GILT[None].astype(np.uint8)


def knots(*spots: tuple[float, float]) -> None:
    for x, y in spots:
        paste(C, knot, px(x) - knot.shape[1] // 2, px(y) - knot.shape[0] // 2)


for m in (lambda x: x, lambda x: 30 - x):
    for (x0, y0, x1, y1) in ((3.25, 8.3, 13.3, 8.3), (4.45, 10.0, 4.45, 18.35), (4.45, 18.35, 13.3, 18.35), (3.1, 19.75, 13.35, 19.75), (13.35, 19.75, 13.35, 23.65)):
        a, b = sorted((m(x0), m(x1)))
        gilt(a, y0, b, y1)
gilt(13.35, 23.65, 16.65, 23.65)
for m in (lambda x: x, lambda x: 30 - x):
    knots(*((m(x), y) for x, y in ((3.25, 8.3), (13.3, 8.3), (4.45, 10.05), (4.45, 18.35), (13.3, 18.35), (13.35, 19.75), (13.35, 23.65))))
sign = size(SIGN, 2.5 * P)
paste(C, sign, px(15) - sign.shape[1] // 2, px(13.95) - sign.shape[0] // 2)

# ------------------------------------------------------------------------------------------------ the walls round it
FACE = 4.2                         # the north wall's face, from here to the floor's edge at 8
fill(BRICK, 3, 27, FACE, 8, 0.93)
dark(3, 27, FACE, FACE + 0.35, 0.3)
coping(2.75, 27.25, FACE - B)
fill(PLINTH, 3, 27, 8 - PLINTH.shape[0] / P, 8)
ink(3, 27, 8 - PLINTH.shape[0] / P, 8, 2)
dark(3, 27, 8, 8.28, 0.28)
swag = size(SWAG, 3.07 * P)
for s in range(4):
    for x in (3.35 + (s + 0.5) * 2.475, 30 - 3.35 - (s + 0.5) * 2.475):
        paste(C, swag, px(x) - swag.shape[1] // 2, px(FACE + 0.08))
# a niche for each of the map's on this side, eleven either side of the arch
arched = size(ARCHED, 0.93 * P)
north = sorted(x for x, y in niches if y == 7)
assert len(north) == 22
for i in range(11):
    cx = 3.53 + i * 0.945
    for x in (cx, 30 - cx):
        put(arched, x, 7.84)
post = column(size(PILASTER, 0.56 * P), px(8.08) - px(FACE - B - 0.04), cap=round(0.36 * P), base=round(0.36 * P))
for cx in (2.76, 27.24):
    put(post, cx, 8.08)

# the other sides: their copings; the niches in their brick
for x in (3 - B, 27):
    side(x, 8.08, 21.02)
for x0, x1 in ((3 - B, 13), (17, 27 + B)):
    coping(x0, x1, 21)
for x in (13 - B, 17):
    side(x, 21.0, 24.02)
coping(13 - B, 17 + B, 24)
for x in (3, 26):
    fill(BRICK, x, x + 1, 10, 18, 0.9)
    ink(x, x + 1, 10, 18, 2)
    dark(x, x + 1, 18, 18.2, 0.25)
for x0, x1 in ((3, 12), (18, 27)):
    fill(BRICK, x0, x1, 20.08, 21, 0.9)
    ink(x0, x1, 20.08, 21, 2)
wide, cassian = size(WIDE, 0.97 * P, 0.86 * P), size(CASSIAN, 0.97 * P, 0.86 * P)
for x, y in niches:
    if y != 7:
        put(wide, x + 0.5, y + 0.96)
put(cassian, 3.5, 13.96)

# ------------------------------------------------------------------------------------------------ the two blocks of stone
BAL = SHEET[793:942, 431:743]
BH = 1.7 * P
bs = BH / BAL.shape[0]
pier = size(BAL[:, 0:58], 58 * bs, BH)
laurel = size(BAL[:, 58:255], 197 * bs, BH)
plain_src = np.concatenate([BAL[:, 58:82], *[BAL[:, 78:90], BAL[:, 78:90][:, ::-1]] * 2, BAL[:, 231:255]], 1)


def block(x0: int, door: str) -> None:
    """A block seven cells by eight from (x0, 10), its tomb within, the tomb's door two cells wide on its `door` side."""
    x1 = x0 + 7
    # its north wall: its coping, its face over the tomb's head
    fill(BRICK, x0 + B, x1 - B, 10 + B, 12, 0.88)
    dark(x0 + B, x1 - B, 10 + B, 10.6, 0.25)
    # its side walls: the inner face, in the shade; the coping along the outside
    for s, wx in (('west', x0), ('east', x1 - 1)):
        inner = (wx + B, wx + 1) if s == 'west' else (wx, wx + 1 - B)
        runs = ((12, 13), (15, 16)) if s == door else ((12, 16),)
        for a, b in runs:
            fill(BRICK, *inner, a, b, 0.78)
            ink(*inner, a if a == 15 else a - 0.03, b, 2)
        ox = wx if s == 'west' else wx + 1 - B
        for a, b in (((10, 13), (15, 16.1)) if s == door else ((10, 16.1),)):
            side(ox, a, b)
        if s == door:             # the wall's end at the door: its foot, and the coping over the other
            fill(PLINTH, wx, wx + 1, 13 - PLINTH.shape[0] / P, 13)
            ink(wx, wx + 1, 13 - PLINTH.shape[0] / P, 13, 2)
            dark(wx, wx + 1, 13, 13.2, 0.25)
            coping(wx, wx + 1, 15)
    ink(x0 + 1, x1 - 1, 11.96, 12.0, 2)
    dark(x0 + 1, x1 - 1, 12, 12.22, 0.25)
    coping(x0, x1, 10)
    # its south wall: the coping, the balustrade's front under it — the laurels between two plain panels
    coping(x0, x1, 16)
    X0, X1, foot = px(x0), px(x1), px(18)
    y = foot - pier.shape[0]
    room = (X1 - X0 - laurel.shape[1] - 4 * pier.shape[1]) // 2
    plain = size(plain_src, room + 4, BH)
    lx = (X0 + X1 - laurel.shape[1]) // 2
    paste(C, laurel, lx, y)
    paste(C, plain, X0 + pier.shape[1] - 2, y)
    paste(C, flip(plain), X1 - pier.shape[1] - plain.shape[1] + 2, y)
    for x in (X0, lx - pier.shape[1], lx + laurel.shape[1], X1 - pier.shape[1]):
        paste(C, pier, x, y)
    dark(x0, x1, 18, 18.25, 0.28)
    knots((x0 + 0.02, 10.16), (x1 - 0.02, 10.16))


block(6, 'west')
block(17, 'east')

# ------------------------------------------------------------------------------------------------ the arch and its fog
arch = size(ARCH, 3.0 * P)
ax, ay = at(arch, 15.0, 8.06)
solid = arch[..., 3] > 0
left = np.maximum.accumulate(solid, 1)
right = np.maximum.accumulate(solid[:, ::-1], 1)[:, ::-1]
above = np.maximum.accumulate(solid, 0)
hole = ~solid & left & right & above
lab, _ = ndimage.label(hole)
hole = lab == np.bincount(lab[lab > 0]).argmax()
hy, hx = np.nonzero(hole)
# the way on behind it, dark, a little lighter at its foot
t = ((hy - hy.min()) / (hy.max() - hy.min()))[:, None]
C[ay + hy, ax + hx, :3] = (np.array([22, 17, 26]) * (1 - t) + np.array([70, 58, 72]) * t).astype(np.uint8)
paste(C, arch, ax, ay)
mist = np.array(Image.fromarray(SHEET[455:655, 930:988, :3]).resize((hx.max() - hx.min() + 1, hy.max() - hy.min() + 1), Image.LANCZOS))
fog = np.zeros((arch.shape[0], arch.shape[1], 4), np.uint8)
fog[hy, hx, :3] = mist[hy - hy.min(), hx - hx.min()]
fog[hy, hx, 3] = 236
mid = px(15) - ax                  # (its two cells' halves)
fogs = {'fog_w': (fog[:, :mid], mid - P / 2, px(8) - ay), 'fog_e': (fog[:, mid:], P / 2, px(8) - ay)}

# the stair up, four white steps rising east
sw, sh = px(1.0) // 4 * 4, px(0.95)
stair = np.zeros((sh, sw, 4), np.uint8)
for i in range(4):
    a, b, top = i * sw // 4, (i + 1) * sw // 4, round((3 - i) * sh * 0.22)
    stair[top:, a:b, 3] = 255
    stair[top:, a:b, :3] = [203, 188, 194]
    stair[top:top + round(0.17 * P), a:b, :3] = [247, 238, 236]
    stair[top + round(0.17 * P):top + round(0.17 * P) + 2, a:b, :3] = [160, 142, 154]
    stair[top:, a:a + 2, :3] = INK
    stair[top:top + 2, a:b, :3] = INK
stair[-3:, :, :3] = INK
stair[:, -3:, :3] = INK
sx, sy = next((x, y) for y, r in enumerate(rows) for x, c in enumerate(r) if c == '<')
put(stair, sx + 0.5, sy + 0.95)

Image.fromarray(C).save(LSW / CRYPT_OUT, optimize=True)
print('→', LSW / CRYPT_OUT)

# ------------------------------------------------------------------------------------------------ the things
stand = lambda img, up=0.0: (img, img.shape[1] / 2, img.shape[0] + round(up * P))
sheet_, pieces = pack({
    'sarcophagus': stand(size(SARCOPHAGUS, 2.8 * P)),
    'oldest': stand(size(OLDEST, 2.75 * P)),
    'bones': stand(size(BONES, 1.3 * P), 0.12),
    'candles': stand(size(CANDLES, 0.95 * P), 0.06),
    'candelabrum': stand(size(CANDELABRUM, 0.85 * P), 0.02),
    'nothing': (np.zeros((4, 4, 4), np.uint8), 2, 4),
    **fogs,
})
Image.fromarray(sheet_).save(LSW / PIECES_OUT, optimize=True)
print('→', LSW / PIECES_OUT)

# drawn where they stand, by their ids: the oldest niche, the candles by it, the fog's halves
placed = {}
for i, t, x, y in things:
    if t == 'fixture/fog':
        placed[i] = [x, y, 'fog_w' if x == 14 else 'fog_e']
    elif i == 'catacombs.second':
        placed[i] = [x, y, 'oldest']
    elif t == 'fixture/light/candles' and y == 12:
        placed[i] = [x, y, 'candelabrum']
assert len(placed) == 5
INDEX.write_text(json.dumps({
    'img': f'lsw/{PIECES_OUT}',
    'scale': 1 / K,
    'pieces': pieces,
    'crypt': {'img': f'lsw/{CRYPT_OUT}', 'w': W, 'd': H, 'doors': [], 'ground': True, 'pixelsPerTile': P,
              'slices': [{'row': H - 1, 'col': 0, 'tw': W, 'th': H, 'x': 0, 'y': 0, 'grid': ['.' * W] * H}]},
    'placed': placed,
}, indent=1) + '\n')
print('→', INDEX)
