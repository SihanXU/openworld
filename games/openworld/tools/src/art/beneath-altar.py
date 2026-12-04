"""Beneath the Altar (beneathaltar, chapter5.ts buildBeneathAltar), the Witnesses' vault under Whiteveil's church, from the
user's sheet and mock-up (2026-12-04): beneath-altar/sheet.png, beneath-altar/ref.png. In the crypts' series' manner
(crypt_kit.py, boneisle-reliquary.py): the user's pictures taken as painted at four pixels to the game's one
(crypt_cut.py), the candelabra the Most Holy Hall's; the floor the map's own marble, as it was.

- The vault (`beneath_vault`, Buildings/BeneathAltar.png, drawn as ground over the whole map): the north wall an arcade of
  the user's blind pointed arches between pillars, three narrower behind the altar; the rock of the Heights round the
  rest, heaped boulders from the user's sheet; the floor's curb of long marble stones along its edge, its corners the
  user's; a double line cut in the floor inside it, a square at each corner; the round sign of the three arches cut in
  the middle of the floor, faint; the dark red rug under the altar, a gold line round it; the two short pillars of the
  door in the south wall.
- The things (Fixtures/BeneathAltar.png): the altar with the Lance standing in it under its ring of light; the white-robed,
  lying and kneeling, each turned either way (the type's own variants: they lie only here); the dead beneath the altar
  where the White-Robed's robes are; the Most Holy Hall's candelabrum.

    python3 games/openworld/tools/src/art/beneath-altar.py
"""
from __future__ import annotations

import json

import numpy as np
from PIL import Image

from crypt_cut import ART, K, T, sheet, taken
from crypt_kit import GAME, LSW, column, hsh, paste, rgb

OWN = sheet(ART / 'beneath-altar/sheet.png')
POSES = sheet(ART / 'beneath-altar/kneeling.png')
MAP = GAME / 'public/world/maps/beneathaltar.json'
INDEX = GAME / 'client/src/beneath-altar.json'
VAULT_OUT = 'Buildings/BeneathAltar.png'
PIECES_OUT = 'Fixtures/BeneathAltar.png'
P = T * K
W = H = 30                       # the map (cells)
MID = 15.0                       # its middle: the altar, the door, the sign


def holy(piece: str, width: float) -> np.ndarray:
    j = json.loads((GAME / 'client/src/holyhall-nave.json').read_text())
    img = np.array(Image.open(LSW.parent / j['img']).convert('RGBA'))
    p = j['pieces'][piece]
    return taken(img, (p['x'], p['y'], p['x'] + p['w'], p['y'] + p['h']), width)


def unglow(path, box: tuple[int, int, int, int]) -> np.ndarray:
    """A piece drawn on black in a glow (beneath-altar/arcade.png): its stone (what is light) filled whole, and its ink
    round it, the flat dark line between the stone and the glow, taken with it; the glow and the black cleared."""
    from scipy import ndimage
    x0, y0, x1, y1 = box
    a = np.array(Image.open(path).convert('RGBA'))[y0:y1, x0:x1].copy()
    lum = a[..., :3].astype(float) @ np.array([0.299, 0.587, 0.114])
    stone = ndimage.binary_closing(lum > 170, iterations=2)
    lab, n = ndimage.label(stone)
    sizes = ndimage.sum(np.ones(lab.shape), lab, range(1, n + 1))
    stone = ndimage.binary_fill_holes(lab == np.argmax(sizes) + 1)
    # (the ink: as wide as the sheet draws it, eleven of its pixels)
    keep = ndimage.binary_dilation(stone, iterations=11)
    a[..., 3] = np.where(keep, 255, 0)
    return a


def resize(a: np.ndarray, w: float, h: float) -> np.ndarray:
    """A picture made w by h game pixels (at K), its edge hard."""
    img = Image.fromarray(a).convert('RGBa').resize((round(w * K), round(h * K)), Image.LANCZOS).convert('RGBA')
    out = np.array(img)
    out[..., 3] = np.where(out[..., 3] >= 128, 255, 0)
    return out


# ------------------------------------------------------------------------------------------------ the pictures
LANCE = taken(OWN, (534, 69, 580, 390), 4.6)
ALTAR = taken(OWN, (48, 124, 347, 357), 48)
RING = taken(OWN, (823, 161, 957, 294), 12)
KNEEL = taken(OWN, (471, 466, 621, 681), 14)
LYING = taken(OWN, (70, 535, 329, 641), 20)
DEAD = taken(OWN, (810, 559, 988, 645), 25)
# the arcade's bay and pillar (2026-12-04, beneath-altar/arcade.png, drawn on black in a glow)
ARCADE = ART / 'beneath-altar/arcade.png'
BAY_SRC = unglow(ARCADE, (190, 120, 920, 920))
PILLAR_CUT = unglow(ARCADE, (1120, 130, 1360, 920))
PILLAR_SRC = taken(PILLAR_CUT, (0, 0, PILLAR_CUT.shape[1], PILLAR_CUT.shape[0]), 9)
DOORPOST = taken(PILLAR_CUT, (0, 0, PILLAR_CUT.shape[1], PILLAR_CUT.shape[0]), 7)
SLENDER = taken(PILLAR_CUT, (0, 0, PILLAR_CUT.shape[1], PILLAR_CUT.shape[0]), 5.5)


def col(piece: np.ndarray, height: int) -> np.ndarray:
    """The pillar made `height` tall (K pixels): its capital and base as drawn (their share of the sheet's pillar), its
    shaft between stretched."""
    h = piece.shape[0]
    return column(piece, height, cap=round(h * 0.2), base=round(h * 0.22))


# the kneeling white-robed turned eight ways (beneath-altar/kneeling.png): facing north-west, north, north-east; west,
# east; south-west, south, south-east — as tall as the sheet's own kneeling one
KNEEL_H = KNEEL.shape[0] / K
TURNS = {
    'nw': (152, 67, 331, 359), 'n': (536, 66, 716, 359), 'ne': (920, 67, 1100, 359),
    'w': (152, 471, 329, 760), 'e': (926, 472, 1102, 760),
    'sw': (152, 884, 329, 1174), 's': (535, 882, 716, 1178), 'se': (925, 884, 1102, 1174),
}
TURNED = {k: taken(POSES, b, KNEEL_H * (b[2] - b[0]) / (b[3] - b[1])) for k, b in TURNS.items()}
ROCKS = taken(OWN, (726, 851, 1052, 979), 66)
SIGN = taken(OWN, (42, 1098, 341, 1403), 112, height=100)
CORNER = taken(OWN, (801, 1148, 1005, 1323), 14)
BAR = taken(OWN, (390, 1224, 697, 1276), 24, height=4)
CANDELABRUM = holy('candelabrum_w', 14)

# ------------------------------------------------------------------------------------------------ the vault
V = np.zeros((H * P, W * P, 4), np.uint8)
yy, xx = np.mgrid[0:H * P, 0:W * P] / P          # each pixel's place in cells
WALL_TOP, WALL_FOOT = 0.75, 4.0                  # the north wall's face (cells)
LEFT, RIGHT, BOTTOM = 1.85, 28.15, 28.0          # the floor's edges
DOOR_L, DOOR_R = 13.6, 16.4                      # the door's gap in the south rock

# the rock: heaped boulders round the floor and over the wall, rows of the user's rocks laid from the back forward, each
# row shifted and turned by chance, over the dark between them
rim = (xx < LEFT) | (xx > RIGHT) | (yy < WALL_TOP + 0.2) | ((yy > BOTTOM) & ~((xx >= 14) & (xx < 16)))
V[rim, :3] = rgb('#0e0d10').astype(np.uint8)
V[rim, 3] = 255
rock_layer = np.zeros_like(V)
rw, rh = ROCKS.shape[1], ROCKS.shape[0]
for r, top in enumerate(np.arange(-0.9, H, 0.8)):
    x = -int(hsh(r, 1, 50) * rw)
    n = 0
    while x < W * P:
        piece = ROCKS if hsh(r, n, 51) < 0.5 else ROCKS[:, ::-1]
        paste(rock_layer, piece, x, round(top * P))
        x += rw - round(rw * (0.08 + 0.1 * hsh(r, n, 52)))
        n += 1
# (the rock darker than the sheet draws it, as the mock-up's, and darker again away from the floor)
away = np.minimum.reduce([np.clip(LEFT - xx, 0, None), np.clip(xx - RIGHT, 0, None), np.clip(yy - BOTTOM, 0, None)])
away = np.where(yy < WALL_TOP + 0.2, np.clip(WALL_TOP + 0.2 - yy, 0, None), away)
shade = (0.62 - 0.12 * np.clip(away, 0, 2))[..., None]
rocky = rim & (rock_layer[..., 3] > 0)
V[rocky, :3] = (rock_layer[rocky, :3] * shade[rocky]).clip(0, 255).astype(np.uint8)
V[rocky, 3] = 255

# the north wall: the user's bay of a blind pointed arch, made to fill between pillars; three narrower behind the altar
posts = [2.15, 5.2, 8.25, 11.3, 18.7, 21.75, 24.8, 27.85]
bays = list(zip(posts[:3], posts[1:4])) + [(11.3 + i * 7.4 / 3, 11.3 + (i + 1) * 7.4 / 3) for i in range(3)] + list(zip(posts[4:7], posts[5:]))
face_h = (WALL_FOOT - WALL_TOP) * T
for a, b in bays:
    bay = taken(BAY_SRC, (0, 0, BAY_SRC.shape[1], BAY_SRC.shape[0]), (b - a) * T + 2, height=face_h)
    paste(V, bay, round(a * P), round(WALL_TOP * P))
pillar = col(PILLAR_SRC, round(face_h * K) + 2 * K)
for m in posts:
    paste(V, pillar, round(m * P - pillar.shape[1] / 2), round(WALL_FOOT * P) - pillar.shape[0])
# (slender ones between the three behind the altar, where their frames meet)
slender = col(SLENDER, round(face_h * K) + K)
for m in (11.3 + 7.4 / 3, 11.3 + 2 * 7.4 / 3):
    paste(V, slender, round(m * P - slender.shape[1] / 2), round(WALL_FOOT * P) - slender.shape[0])

# the floor's curb: the user's long marble stones along its west, east and south edges; their corner at each end
bar_v = np.ascontiguousarray(np.rot90(BAR))
for y in np.arange(WALL_FOOT, BOTTOM, bar_v.shape[0] / P):
    paste(V, bar_v, round(LEFT * P), round(y * P))
    paste(V, bar_v, round(RIGHT * P) - bar_v.shape[1], round(y * P))
for x0, x1 in ((LEFT, DOOR_L), (DOOR_R, RIGHT)):
    for x in np.arange(x0, x1, BAR.shape[1] / P):
        w = min(BAR.shape[1], round((x1 - x) * P))
        paste(V, BAR[:, :w], round(x * P), round(BOTTOM * P) - BAR.shape[0])
# (the corner: its stones' square where the west and south runs meet, turned for each corner)
bl = np.ascontiguousarray(CORNER[:, ::-1])
for img, x, y in ((bl, LEFT * P, BOTTOM * P - bl.shape[0]), (CORNER, RIGHT * P - CORNER.shape[1], BOTTOM * P - CORNER.shape[0])):
    paste(V, img, round(x), round(y))

# the double line cut in the floor inside the curb, and a square at each of its corners
CUT = np.array([176, 164, 152, 150], np.uint8)
inset = 0.5
fx0, fx1, fy0, fy1 = LEFT + inset, RIGHT - inset, WALL_FOOT + 0.42, BOTTOM - inset
line = np.zeros(V.shape[:2], bool)
for d in (0.0, 0.14):
    xa, xb, ya, yb = fx0 + d, fx1 - d, fy0 + d, fy1 - d
    t = 1 / P * K * 0.9
    line |= (np.abs(xx - xa) < t) & (yy > ya) & (yy < yb)
    line |= (np.abs(xx - xb) < t) & (yy > ya) & (yy < yb)
    line |= (np.abs(yy - ya) < t) & (xx > xa) & (xx < xb)
    line |= (np.abs(yy - yb) < t) & (xx > xa) & (xx < xb) & ~((xx > DOOR_L - 0.1) & (xx < DOOR_R + 0.1))
for cx, cy in ((fx0 - 0.22, fy0 - 0.22), (fx1 + 0.22, fy0 - 0.22), (fx0 - 0.22, fy1 + 0.22), (fx1 + 0.22, fy1 + 0.22)):
    sq = np.maximum(np.abs(xx - cx), np.abs(yy - cy))
    line |= (sq < 0.13) & (sq > 0.13 - 1.6 / T)
free = V[..., 3] == 0
V[line & free] = CUT

# the sign of the three arches cut in the middle of the floor, faint: the user's sign as a cut, its own light and dark
# kept faintly in the floor's
sy0, sx0 = round(16.9 * P - SIGN.shape[0] / 2), round(MID * P - SIGN.shape[1] / 2)
s = SIGN.astype(float)
lum = s[..., :3] @ np.array([0.299, 0.587, 0.114]) / 255
cut = np.zeros_like(SIGN)
cut[..., :3] = (rgb('#b7aa9d')[None, None] * (0.86 + 0.28 * lum[..., None])).clip(0, 255).astype(np.uint8)
cut[..., 3] = np.where(SIGN[..., 3] > 0, 120, 0)
region = V[sy0:sy0 + cut.shape[0], sx0:sx0 + cut.shape[1]]
m = (cut[..., 3] > 0) & (region[..., 3] == 0)
region[m] = cut[m]

# the rug under the altar: old dark red, a gold line round it inside a darker border, its weave and its wear (drawn at two
# pixels of K to its grain, as the runners are)
G = 2
RX0, RX1, RY0, RY1 = 12.2, 17.8, 4.9, 8.1
gy, gx = np.mgrid[round(RY0 * P / G):round(RY1 * P / G), round(RX0 * P / G):round(RX1 * P / G)]
rug = rgb('#682f37')[None, None] * (0.93 + 0.12 * hsh(gx // 4, gy // 4, 60)[..., None])
rug = rug * np.where(gy % 2 == 0, 0.96, 1.0)[..., None]
U = P / G
e = np.minimum.reduce([gx - gx.min(), gx.max() - gx, gy - gy.min(), gy.max() - gy])
rug = np.where((e < 0.12 * U)[..., None], rgb('#4a1f27'), rug)
GOLD = rgb('#b47b4f')
for d in (0.2, 0.3):
    rug = np.where((np.abs(e - d * U) < 0.7)[..., None], rug * 0.3 + GOLD * 0.7, rug)
# a small knot of gold in each corner of the inner line
for cx, cy in ((gx.min(), gy.min()), (gx.max(), gy.min()), (gx.min(), gy.max()), (gx.max(), gy.max())):
    dd = np.maximum(np.abs(gx - cx), np.abs(gy - cy))
    knot = (np.abs(np.abs(gx - cx) - np.abs(gy - cy)) < 0.8) & (dd > 0.32 * U) & (dd < 0.55 * U)
    rug = np.where(knot[..., None], rug * 0.3 + GOLD * 0.7, rug)
rug_img = np.zeros(gx.shape + (4,), np.uint8)
rug_img[..., :3] = rug.clip(0, 255).astype(np.uint8)
rug_img[..., 3] = 255
rug_img = np.repeat(np.repeat(rug_img, G, 0), G, 1)
paste(V, rug_img, round(RX0 * P), round(RY0 * P))

# the door's two short pillars in the south rock, and the steps down between them
for m in (13.8, 16.2):
    post = col(DOORPOST, round(1.25 * P))
    paste(V, post, round(m * P - post.shape[1] / 2), round(28.55 * P) - post.shape[0])
Image.fromarray(V).save(LSW / VAULT_OUT, optimize=True)
print('→', LSW / VAULT_OUT, V.shape[1], 'x', V.shape[0])

# ------------------------------------------------------------------------------------------------ the things
# the altar with the Lance standing in it and its ring of light over it, one picture, its foot on the altar's row
AH = round((6.0 - 1.85) * P)
altar = np.zeros((AH, ALTAR.shape[1], 4), np.uint8)
foot = AH
paste(altar, ALTAR, 0, foot - ALTAR.shape[0])
paste(altar, LANCE, (ALTAR.shape[1] - LANCE.shape[1]) // 2, foot - round(1.45 * P) - LANCE.shape[0])
paste(altar, RING, (ALTAR.shape[1] - RING.shape[1]) // 2, foot - round(3.7 * P) - RING.shape[0] // 2)
cell = lambda c: round(c * P)
flip = lambda a: np.ascontiguousarray(a[:, ::-1])
PIECES = {
    # the altar (two cells wide, its cell the west one): its middle the vault's
    'altar': (altar, altar.shape[1] / 2 - cell(0.5), AH),
    'candelabrum': (CANDELABRUM, CANDELABRUM.shape[1] / 2, CANDELABRUM.shape[0]),
    'lying_w': (LYING, LYING.shape[1] / 2, LYING.shape[0] + cell(0.25) - cell(0.5)),
    'lying_e': (flip(LYING), LYING.shape[1] / 2, LYING.shape[0] + cell(0.25) - cell(0.5)),
    'kneeling_w': (KNEEL, KNEEL.shape[1] / 2, KNEEL.shape[0] - cell(0.08)),
    'kneeling_e': (flip(KNEEL), KNEEL.shape[1] / 2, KNEEL.shape[0] - cell(0.08)),
    'dead': (DEAD, DEAD.shape[1] / 2, DEAD.shape[0] + cell(0.2) - cell(0.5)),
    **{f'kneel_{k}': (img, img.shape[1] / 2, img.shape[0] - cell(0.08)) for k, img in TURNED.items()},
}
width = sum(p.shape[1] + 4 for p, _, _ in PIECES.values())
height = max(p.shape[0] for p, _, _ in PIECES.values())
sheet_ = np.zeros((height, width, 4), np.uint8)
pieces, x = {}, 0
for name, (img, ax, ay) in PIECES.items():
    sheet_[:img.shape[0], x:x + img.shape[1]] = img
    pieces[name] = {'x': x, 'y': 0, 'w': img.shape[1], 'h': img.shape[0], 'ax': round(float(ax), 1), 'ay': round(float(ay), 1)}
    x += img.shape[1] + 4
Image.fromarray(sheet_).save(LSW / PIECES_OUT, optimize=True)
print('→', LSW / PIECES_OUT)

# the kneeling white-robed turned by their ids (the map's file): each toward the middle of the vault, a quarter of them
# a turn either side of it, and a third left as the sheet's own kneeling one (the type's look)
ORDER = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne']     # by the angle on the map, y down
placed = {}
for e in json.loads(MAP.read_text())['entities']:
    if e['type'] != 'fixture/remains/robed/kneeling':
        continue
    x, y = e['place']['x'], e['place']['y']
    if hsh(x, y, 70) < 0.3:
        continue
    k = round(np.arctan2(16.0 - (y + 0.5), MID - (x + 0.5)) / (np.pi / 4)) % 8
    r = hsh(x, y, 71)
    k = (k + (1 if r < 0.12 else -1 if r < 0.25 else 0)) % 8
    placed[e['id']] = [x, y, f'kneel_{ORDER[k]}']

INDEX.write_text(json.dumps({
    'img': f'lsw/{PIECES_OUT}',
    'scale': 1 / K,
    'pieces': pieces,
    'vault': {'img': f'lsw/{VAULT_OUT}', 'w': W, 'd': H, 'doors': [], 'ground': True, 'pixelsPerTile': P,
              'slices': [{'row': H - 1, 'col': 0, 'tw': W, 'th': H, 'x': 0, 'y': 0, 'grid': ['.' * W] * H}]},
    # the ring of light over the Lance (cells), where the map's own light answers it
    'ring': [MID, 6.0 - 3.7],
    'placed': placed,
}, indent=1) + '\n')
print('→', INDEX)
