"""Longsleep Barrow (barrow, hollow.ts buildBarrow), the first of the three floors, from the user's pieces and mock-up
(2026-12-31): barrow/chain.png, mat.png, boulder.png, gate.png (the inner door, rusted), stones.png, barrow/ref.png; the
rest the floors' below (thorn_crypt.py: flagstones, walls, columns, the knight; the ossuary's niche of bones).

- The crypt (`barrow_crypt`, Buildings/Barrow.png, drawn as ground over the whole map), read from the map's own cells
  (public/world/maps/barrow.json): black beyond the walls; the halls great flagstones in the Order's dressed walls, a
  cell high; a niche of bones in every alcove; the fallen passage and the two cells cobbled, the cells' walls rough
  fieldstone; in Lina's cell the chain, the mat, the inner door standing open against the passage's wall; stones where
  the roof came down; the framed stair down in the east cell; a little moss (the boulder's
  own); Pell's chalk drawing in the way in.
- The things (Fixtures/Barrow.png, the theme `barrow`): the boulder (the ossuary's too), the
  stones that lie about (`barrow_stones`), the column and the knight in their rows' depth.

    python3 games/openworld/tools/src/art/barrow.py      (after the map is made: gen:world)
"""
from __future__ import annotations

import json

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

from crypt_cut import ART, K, sheet
from crypt_kit import GAME, LSW, hsh, paste
from thorn_crypt import CAPS, KNIGHT, P, PILLAR, U, Crypt, at, pack, raw, size

MAP = GAME / 'public/world/maps/barrow.json'
INDEX = GAME / 'client/src/barrow.json'
CRYPT_OUT = 'Buildings/Barrow.png'
PIECES_OUT = 'Fixtures/Barrow.png'
W, H = 30, 24


def own(name: str) -> np.ndarray:
    a = sheet(ART / f'barrow/{name}.png')
    return raw(a, (0, 0, a.shape[1], a.shape[0]))


CHAIN, MAT, BOULDER, GATE, STONES = (own(n) for n in ('chain', 'mat', 'boulder', 'gate', 'stones'))
BONES_NICHE = raw(sheet(ART / 'ossuary/niches.png'), (129, 245, 648, 768))

# where the map's things stand (hollow.ts)
PILLARS = [(11, 5), (18, 5), (11, 7), (18, 7), (12, 10), (17, 10), (12, 14), (17, 14)]
KNIGHT_AT = (14, 19)
SIDES = [(7, 5), (7, 7), (22, 5), (22, 7), (2, 11), (2, 13)]       # (alcoves in the side walls)
NORTH = [(4, 9), (6, 9)]
SOUTH = [(4, 15), (6, 15), (8, 15)]

# ------------------------------------------------------------------------------------------------ the map's cells
rows = json.loads(MAP.read_text())['map']['rows']
flag = np.array([[c in 'FX' for c in r] for r in rows])
cobble = np.array([[c in 'og>' for c in r] for r in rows])
assert {(x, y) for y, r in enumerate(rows) for x, c in enumerate(r) if c == 'X'} == \
    set(PILLARS) | {(KNIGHT_AT[0] + i, KNIGHT_AT[1] + j) for i in (0, 1) for j in (0, 1)}
for x, y in [*SIDES, *NORTH, *SOUTH]:
    assert flag[y, x]
    flag[y, x] = False
rough = cobble.copy()
rough[:16] = False                 # (the two cells: below the fallen passage)
floor = flag | cobble

# ------------------------------------------------------------------------------------------------ rough stone
# (drawn at two of the picture's pixels to one, as large as the pixels of the user's own pieces)
S = 2
GH, GW = H * P // S, W * P // S


def stones(w: float, h: float, jitter: float, round_: float, seed: int, mortar: float) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Stones laid over the whole picture in uneven courses, about w by h: each pixel's stone, how far it is from that
    stone's edge (none in the mortar), and its light: brighter toward the stone's top and west."""
    yy, xx = np.mgrid[0:GH, 0:GW].astype(float)
    r0, c0 = (yy / h).astype(int), (xx / w).astype(int)
    d1, d2 = np.full((GH, GW), 1e9), np.full((GH, GW), 1e9)
    sid, light = np.zeros((GH, GW), int), np.zeros((GH, GW))
    for dr in (-1, 0, 1):
        for dc in (-2, -1, 0, 1, 2):
            r, c = r0 + dr, c0 + dc
            cx = (c + 0.5 + 0.5 * (r & 1) + jitter * (hsh(c, r, seed) - 0.5)) * w
            cy = (r + 0.5 + jitter * 0.7 * (hsh(c, r, seed + 1) - 0.5)) * h
            dx, dy = (xx - cx) / w, (yy - cy) / h
            d = (np.abs(dx) ** round_ + np.abs(dy) ** round_) ** (1 / round_)
            near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d))
            d1 = np.where(near, d, d1)
            sid = np.where(near, (r + 9) * 4096 + c + 9, sid)
            light = np.where(near, -dy - 0.45 * dx, light)
    depth = (d2 - d1) * min(w, h)
    return sid, np.where(depth > mortar, depth, 0), light


def shaded(sid: np.ndarray, depth: np.ndarray, light: np.ndarray, tones: list[tuple[int, int, int]], joint: tuple[int, int, int], vary: float, seed: int) -> np.ndarray:
    """The stones in a few tones, each stone its own shade; an inked mortar; as large as the crypt's picture."""
    pal = np.array(tones)
    v = 0.42 + 0.75 * light + vary * (hsh(sid, sid * 0 + 3, seed) - 0.5)
    yy, xx = np.mgrid[0:GH, 0:GW]
    v += 0.16 * (hsh(xx // 2, yy // 2, seed + 5) - 0.5)
    v -= np.where(depth < 2.6, 0.12, 0)
    out = pal[(v * len(pal)).astype(int).clip(0, len(pal) - 1)]
    out[depth == 0] = joint
    return np.repeat(np.repeat(out, S, 0), S, 1).astype(np.uint8)


WALLSTONE = shaded(*stones(15, 11.5, 0.6, 2.4, 31, 1.5),
                   [(56, 57, 47), (72, 73, 60), (88, 89, 73), (104, 104, 86), (121, 120, 100), (139, 137, 116)], (29, 29, 25), 0.35, 41)
COBBLES = shaded(*stones(15, 9.5, 0.5, 3.2, 51, 1.3),
                 [(72, 58, 52), (79, 63, 56), (87, 69, 60), (95, 76, 65), (104, 84, 71)], (54, 44, 42), 0.75, 61)

# ------------------------------------------------------------------------------------------------ the crypt
cr = Crypt(W, H)
flag_px, floor_px, cobble_px, rough_px = cr.up(flag), cr.up(floor), cr.up(cobble), cr.up(rough)
cr.flagstones(flag_px, floor_px)
face = cr.walls(floor_px, fh=1)
# (the brick runs on between the alcoves of one side, the wall carried round them all)
cr.alcoves([(7, 5), (7, 6), (7, 7), (22, 5), (22, 6), (22, 7), (2, 11), (2, 12), (2, 13)])

# the cobbles, in the walls' shade along their north and sides
cob = COBBLES.astype(float)
shade = np.zeros(floor_px.shape)
for k in range(1, 15):
    up_ = np.zeros_like(floor_px); up_[k:] = ~floor_px[:-k]
    shade[up_ & (shade == 0)] = 0.34 * (1 - k / 15)
edge = ndimage.distance_transform_edt(floor_px)
shade = np.maximum(shade, np.where(edge < 7, 0.2, 0))
cob *= (1 - shade)[..., None]
cr.C[cobble_px, :3] = cob[cobble_px].astype(np.uint8)

# the two cells' walls: fieldstone round them half a cell thick and at their north faces' foot; the dressed capstones
# kept along the top of the north faces
half = lambda m: m[U // 2::U, U // 2::U]
fl2, face2, rough2 = half(floor_px), half(face), half(rough_px)
rface2 = np.zeros_like(face2)
for k in (1, 2):
    rface2[:-k] |= rough2[k:]
rface2 &= face2
near_rough = ndimage.binary_dilation(rough2 | rface2, structure=np.ones((3, 3)))
near_flag = ndimage.binary_dilation(half(flag_px), structure=np.ones((3, 3)))
cap2 = near_rough & ~fl2 & ~face2
top2 = np.zeros_like(cap2)
top2[:-1] = ndimage.binary_dilation(rface2, structure=np.ones((1, 3)))[1:] & ~ndimage.binary_dilation(rface2, structure=np.ones((1, 3)))[:-1]
side = np.repeat(np.repeat(cap2 & ~top2 & ~near_flag, U, 0), U, 1)
rface = np.repeat(np.repeat(rface2, U, 0), U, 1)
cr.C[side, :3] = WALLSTONE[side]
cr.C[rface, :3] = (WALLSTONE[rface] * 0.82).astype(np.uint8)
# (inked where the fieldstone ends against the black, the floor or the capstones)
stone_px = side | rface
ink = stone_px & ndimage.binary_dilation(~stone_px, structure=np.ones((3, 3)), iterations=2)
cr.C[ink, :3] = [30, 29, 26]

put = lambda img, cx, foot: cr.paste(img, *at(img, cx, foot))
niche, wide = size(BONES_NICHE, 1.06 * P), size(BONES_NICHE, 1.2 * P)
for x, y in SIDES:
    put(niche, x + 0.5, y + 0.96)
for x, y in NORTH:
    put(wide, x + 0.5, y + 1.0)
for x, y in SOUTH:                 # (up into the wall's capstones, clear of the cell's wall below)
    put(wide, x + 0.5, y + 0.52)

# Lina's cell: the chain hung on its north wall, the mat in its nook, the inner door open against the passage's wall
put(size(CHAIN, 0.36 * P), 5.2, 17.4)
put(size(MAT, 1.45 * P), 3.6, 20.35)
put(size(GATE, 0.86 * P), 9.0, 17.62)

# the fallen passage: stones on its broken floor, and a few in the cells
def rubble(cx: float, cy: float, w: float, flip: bool = False) -> None:
    s = size(STONES, w * P)
    put(np.ascontiguousarray(s[:, ::-1]) if flip else s, cx, cy)


for cx, cy, w, f in ((19.2, 12.5, 0.6, False), (20.4, 13.75, 0.5, True), (23.4, 10.8, 0.5, False), (23.6, 11.95, 0.75, True),
                     (25.0, 12.85, 0.7, False), (24.2, 13.8, 0.8, False), (26.4, 13.7, 0.75, True), (25.3, 14.75, 0.7, False),
                     (26.7, 14.8, 0.45, True), (5.0, 21.7, 0.45, True), (7.9, 18.9, 0.45, False), (22.2, 20.4, 0.5, True)):
    rubble(cx, cy, w, f)

# the stair down: a frame of the walls' capstones round a pit, its steps going down into the dark
sx, sy = next((x, y) for y, r in enumerate(rows) for x, c in enumerate(r) if c == '>')
fw, fh_, b = round(1.6 * P), round(1.65 * P), round(0.25 * P)
well = np.zeros((fh_, fw, 4), np.uint8)
well[..., :3], well[..., 3] = [12, 12, 12], 255
n = 5
for i in range(n):                 # (the nearest step, at the north, lit most)
    y0 = b + 4 + round(i * (fh_ - 2 * b - 4) / n)
    y1 = b + 4 + round((i + 1) * (fh_ - 2 * b - 4) / n)
    t = 1 - i / n
    well[y0:y1, b:fw - b, :3] = (np.array([96, 94, 80]) * t).astype(np.uint8)
    well[y0:y0 + 3, b:fw - b, :3] = (np.array([134, 130, 110]) * t).astype(np.uint8)
    well[y1 - 6:y1, b:fw - b, :3] = (np.array([40, 39, 34]) * t).astype(np.uint8)
well[b:b + 4, b:fw - b, :3] = 14
for horizontal, length in ((True, fw), (False, fh_)):
    m = round(length / (0.4 * P))
    for i in range(m):
        a0, a1 = round(i * length / m), round((i + 1) * length / m)
        c = CAPS[int(hsh(i, int(horizontal), 77) * len(CAPS))]
        blk = size(c, a1 - a0, b) if horizontal else size(c, b, a1 - a0)
        for far in (False, True):
            if horizontal:
                paste(well, blk, a0, fh_ - b if far else 0)
            else:
                paste(well, blk, fw - b if far else 0, a0)
put(well, sx + 0.5, sy + 0.98)

# a little moss, the boulder's own, on the floors by the walls and on the brick
b_ = size(BOULDER, 1.12 * P)
m_ = size(BOULDER, 1.9 * P)
r_, g_, bl = (m_[..., i].astype(int) for i in range(3))
lab, _ = ndimage.label(ndimage.binary_dilation((m_[..., 3] > 0) & (g_ > bl + 45), iterations=1))
tufts = []
for sl in ndimage.find_objects(lab):
    t_ = m_[sl].copy()
    t_[~((t_[..., 1].astype(int) > t_[..., 2].astype(int) + 30))] = 0
    if (t_[..., 3] > 0).sum() > 40:
        tufts.append(t_)
for i, (cx, cy) in enumerate(((13.3, 1.9), (15.7, 1.2), (9.6, 3.5), (19.4, 3.45), (12.2, 3.6), (8.4, 8.8), (21.5, 8.7), (13.4, 7.2),
                              (19.7, 6.5), (3.5, 12.6), (8.3, 11.6), (7.2, 14.7), (8.6, 9.5), (10.6, 10.6), (19.6, 10.5), (15.2, 16.0),
                              (16.7, 14.9), (12.0, 19.9), (17.6, 20.7), (13.2, 21.8), (5.9, 16.6), (24.2, 16.6), (19.5, 11.4))):
    put(tufts[i % len(tufts)], cx, cy)

# Pell's drawing at the way in (drawn here: what lies on the ground is drawn under a crypt's picture)
def chalk() -> np.ndarray:
    """Pell's drawing (chapter1.ts): a door shut with a hand's mark on it, before it two small people and between them
    what stands behind the door, crowned with bones; in chalk, worn."""
    img = Image.new('L', (44, 54))
    d = ImageDraw.Draw(img)
    d.arc((12, 0, 31, 24), 180, 360, fill=255, width=2)
    d.line((12, 12, 12, 28), fill=255, width=2)
    d.line((30, 12, 30, 28), fill=255, width=2)
    d.line((10, 28, 33, 28), fill=255, width=1)
    d.rectangle((19, 15, 23, 19), fill=255)                      # the hand: its palm, its fingers
    for x in (18, 20, 22, 24):
        d.line((x, 11 if x in (20, 22) else 12, x, 15), fill=255)
    d.line((25, 18, 27, 16), fill=255)
    d.line([(16, 36), (16, 31), (19, 34), (21, 30), (23, 34), (26, 31), (26, 36), (16, 36)], fill=255)      # the crown
    d.ellipse((17, 37, 25, 44), outline=255)
    d.point([(20, 40), (22, 40)], fill=255)
    d.line([(17, 53), (18, 45), (24, 45), (25, 53)], fill=255)
    for x in (6, 36):                                            # the two
        d.ellipse((x - 2, 38, x + 2, 42), outline=255)
        d.line((x, 43, x, 48), fill=255)
        d.line((x - 4, 46, x, 44, x + 4, 46), fill=255)
        d.line([(x - 3, 53), (x, 48), (x + 3, 53)], fill=255)
    m = np.array(img) > 0
    yy, xx = np.mgrid[0:54, 0:44]
    m &= hsh(xx, yy, 71) > 0.1
    out = np.zeros((54, 44, 4), np.uint8)
    out[m, :3] = (np.array([216, 213, 196])[None] * (0.84 + 0.16 * hsh(xx, yy, 72)[m])[:, None]).astype(np.uint8)
    out[m, 3] = 255
    return np.repeat(np.repeat(out, S, 0), S, 1)


put(chalk(), 14.5, 3.4)

Image.fromarray(cr.C).save(LSW / CRYPT_OUT, optimize=True)
print('→', LSW / CRYPT_OUT)


# ------------------------------------------------------------------------------------------------ the things
pillar = size(PILLAR, 0.8 * P)
pillar_slot = np.zeros((3 * P, P, 4), np.uint8)
paste(pillar_slot, pillar, (P - pillar.shape[1]) // 2, 3 * P - pillar.shape[0] - 4)
knight = size(KNIGHT, 2.8 * P * KNIGHT.shape[1] / KNIGHT.shape[0], 2.8 * P)
knight_slot = np.zeros((3 * P, 2 * P, 4), np.uint8)
paste(knight_slot, knight, (2 * P - knight.shape[1]) // 2, 3 * P - knight.shape[0] - 2)
few = size(STONES, 0.8 * P)
stones_slot = np.zeros((P, P, 4), np.uint8)
paste(stones_slot, few, (P - few.shape[1]) // 2, (P - few.shape[0]) // 2)
sheet_, pieces = pack({
    'boulder': (b_, b_.shape[1] / 2, b_.shape[0] - 2),
    'nothing': (np.zeros((4, 4, 4), np.uint8), 2, 4),
    'pillar_slot': (pillar_slot, P / 2, 3 * P),
    'knight_slot': (knight_slot, P, 3 * P),
    'stones_slot': (stones_slot, P / 2, P),
})
Image.fromarray(sheet_).save(LSW / PIECES_OUT, optimize=True)
print('→', LSW / PIECES_OUT)


def building(slot: str, w: int, d: int, th: int, ground: bool = False) -> dict:
    """A thing drawn in its row's depth, its footprint solid; or lying on the ground, walked over."""
    return {'img': f'lsw/{PIECES_OUT}', 'w': w, 'd': d, 'doors': [], 'pixelsPerTile': P, **({'ground': True} if ground else {}),
            'slices': [{'row': d - 1, 'col': 0, 'tw': w, 'th': th, 'x': pieces[slot]['x'], 'y': 0,
                        'grid': [' ' * w] * (th - d) + [('.' if ground else '#') * w] * d}]}


INDEX.write_text(json.dumps({
    'img': f'lsw/{PIECES_OUT}',
    'scale': 1 / K,
    'pieces': {k: v for k, v in pieces.items() if not k.endswith('_slot')},
    'crypt': {'img': f'lsw/{CRYPT_OUT}', 'w': W, 'd': H, 'doors': [], 'ground': True, 'pixelsPerTile': P,
              'slices': [{'row': H - 1, 'col': 0, 'tw': W, 'th': H, 'x': 0, 'y': 0, 'grid': ['.' * W] * H}]},
    'pillar': building('pillar_slot', 1, 1, 3),
    'knight': building('knight_slot', 2, 2, 3),
    'stones': building('stones_slot', 1, 1, 1, True),
}, indent=1) + '\n')
print('→', INDEX)
