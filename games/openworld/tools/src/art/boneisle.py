"""The Isle of Bones (boneisle, chapter4.ts buildBoneIsle) from the user's sheet and mock-up (2026-12-31): boneisle/sheet.png
(the niche of skulls, the rose, the bell-cote, the door, the ruined arch, the leaning cross, the gravestone with its nail,
the boardwalk), boneisle/ref.png; boneisle/shore.png is the island's bare ground as the game draws it, for its shoreline.
Taken as painted at four pixels to the game's one (crypt_cut.py); what the sheet has not, cut from the mock-up.

- The ground (`boneisle_ground`, Buildings/Boneisle.png, laid as ground over the whole map): the mud, the grass, the flags
  and the boardwalk in the mock-up's greys, their cells the map's own. The water and its foam are left clear: they are
  the game's, their colour not changed (the user's word), and move as elsewhere.
- What stands (`boneisle_chapel`, `boneisle_arch`; Buildings/BoneisleChapel.png): the chapel of bones on the old one's
  footprint, the arch.
- The things (Fixtures/Boneisle.png, the theme `boneisle`): gravestone, cross, the bones, the fog in the arch.

    python3 games/openworld/tools/src/art/boneisle.py      (after the map is made: gen:world)
"""
from __future__ import annotations

import json

import numpy as np
from PIL import Image
from scipy import ndimage

from crypt_cut import ART, K, sheet
from crypt_kit import GAME, LSW, hsh, paste
from thorn_crypt import P, pack, raw, size

MAP = GAME / 'public/world/maps/boneisle.json'
INDEX = GAME / 'client/src/boneisle.json'
GROUND_OUT = 'Buildings/Boneisle.png'
STAND_OUT = 'Buildings/BoneisleChapel.png'
PIECES_OUT = 'Fixtures/Boneisle.png'
W, H = 40, 32

SHEET = sheet(ART / 'boneisle/sheet.png')
NICHE = raw(SHEET, (100, 74, 330, 486))
ROSE = raw(SHEET, (436, 170, 704, 440))
BELL = raw(SHEET, (810, 114, 1066, 470))
DOOR = raw(SHEET, (1158, 62, 1458, 502))
ARCH = raw(SHEET, (70, 540, 384, 970))
CROSS = raw(SHEET, (470, 608, 690, 928))
GRAVE = raw(SHEET, (780, 648, 976, 906))
WALK = raw(SHEET, (1040, 682, 1510, 914))
REF = np.array(Image.open(ART / 'boneisle/ref.png').convert('RGB'))
RC = REF.shape[1] / W              # the mock-up's pixels to a cell
UPS = P / RC

data = json.loads(MAP.read_text())
rows = data['map']['rows']
cell = np.array([list(r) for r in rows])
rng = np.random.default_rng(5)
px = lambda c: round(c * P)
noise = lambda s, n=1.0: (lambda a: a / a.std() * n)(ndimage.gaussian_filter(rng.normal(0, 1, (H * P, W * P)), s))


def bigger(a: np.ndarray, w: int, h: int) -> np.ndarray:
    """A piece of the mock-up made w by h, its edges kept crisp."""
    from PIL import ImageFilter
    img = Image.fromarray(a).resize((w, h), Image.LANCZOS)
    return np.array(img.filter(ImageFilter.UnsharpMask(1.6, 90, 2)))


def keyed(box: tuple[int, int, int, int]) -> np.ndarray:
    """A thing cut from the mock-up's grass or mud: what differs from the ground round it, its hollows with it."""
    x0, y0, x1, y1 = box
    p = REF[y0:y1, x0:x1]
    big = bigger(p, round(p.shape[1] * UPS), round(p.shape[0] * UPS))
    ring = np.concatenate([p[0], p[-1], p[:, 0], p[:, -1]])
    far = np.abs(big.astype(float) - np.median(ring, 0)).max(-1) > 42
    keep = ndimage.binary_fill_holes(ndimage.binary_closing(far, iterations=2))
    lab, n = ndimage.label(keep)
    sizes = ndimage.sum(keep, lab, range(1, n + 1))
    keep = np.isin(lab, [i + 1 for i, v in enumerate(sizes) if v > sizes.max() * 0.04])
    a = np.dstack([big, np.where(keep, 255, 0).astype(np.uint8)])
    ys, xs = np.nonzero(keep)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


# ------------------------------------------------------------------------------------------------ the ground
SHORE = np.array(Image.open(ART / 'boneisle/shore.png').convert('RGB')).astype(int)
is_ = lambda *cs: np.any([(SHORE == c).all(-1) for c in cs], 0)
up = lambda m, k=K: np.repeat(np.repeat(m, k, 0), k, 1)
cells = lambda cs: up(np.isin(cell, list(cs)), P)
land = ~up(is_((113, 221, 238), (121, 184, 206), (255, 255, 255)))
mud1 = is_((124, 94, 66), (104, 78, 56))
green1 = ~mud1
# (the edge of the grass: the game's, its steps rounded and its blades cut finer)
soft = ndimage.gaussian_filter(up(green1).astype(float), 5) + ndimage.gaussian_filter(rng.normal(0, 1, (H * P, W * P)), (5, 1.4)) * 0.9
green = soft > 0.5
C = np.zeros((H * P, W * P, 4), np.uint8)

GRASS, MUD = np.array([117, 131, 108], float), np.array([67, 61, 62], float)
g = GRASS + noise(28, 2.2)[..., None] + noise(1.0, 1.3)[..., None]
# the mud: flat wet strokes, lighter and darker, as the mock-up lays it
stroke = noise((3, 13))
stroke2 = noise((2, 7))
m = MUD + np.where(stroke > 0.9, 9, np.where(stroke < -1.0, -7, 0))[..., None] + np.where(stroke2 > 1.5, 6, 0)[..., None] + noise(1.0, 1.4)[..., None]
col = np.where(green[..., None], g, m)
# a shade on the mud under the grass's edge
edge = ~green & ndimage.binary_dilation(green, iterations=4)
col[edge] -= 9
# the bank: broken earth along the water, its lip dark, its foot in shade; the grass hangs over it
dist = ndimage.distance_transform_edt(np.pad(land, 1, mode='edge'))[1:-1, 1:-1]
ragged = 17 + noise((1.5, 3), 2.6) + noise(9, 3)
bank = land & (dist < ragged)
earth = np.array([88, 69, 62], float) + noise((3, 6), 7)[..., None] + noise(1, 2)[..., None]
col[bank] = earth[bank]
col[land & (dist < 5)] -= 22
lip = land & ~bank & (dist < ragged + 3)
col[lip] = [80, 92, 72]
top = bank & (dist > ragged - 4)
col[top] -= 20
C[land, :3] = col[land].clip(0, 255).astype(np.uint8)
C[land, 3] = 255


def decal(cx: float, cy: float, box: tuple[int, int, int, int], flip: bool = False) -> None:
    """A tuft, a flower or a pool of the mock-up's laid on the ground at (cx, cy) of the mock-up: what differs from the
    ground round it, over ours."""
    x0, y0, x1, y1 = box
    p = REF[y0:y1, x0:x1].astype(float)
    ring = np.concatenate([p[0], p[-1], p[:, 0], p[:, -1]])
    d = np.abs(p - np.median(ring, 0)).max(-1)
    a = ((d - 12) / 18).clip(0, 1)
    w, h = round(p.shape[1] * UPS), round(p.shape[0] * UPS)
    big = bigger(p.astype(np.uint8), w, h).astype(float)
    a = np.array(Image.fromarray((a * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)) / 255.0
    if flip:
        big, a = big[:, ::-1], a[:, ::-1]
    X, Y = round(cx * UPS - w / 2), round(cy * UPS - h / 2)
    r = C[Y:Y + h, X:X + w]
    a = (a * (r[..., 3] > 0))[..., None]
    r[..., :3] = (r[..., :3] * (1 - a) + big * a).clip(0, 255).astype(np.uint8)


FLOWERS = [(453, 361, 488, 389), (477, 500, 513, 528)]
BIG, TUFTS = (567, 531, 608, 555), [(418, 482, 444, 497), (388, 513, 424, 539)]
MTUFT = [(230, 389, 257, 412), (955, 289, 982, 311)]
for i, (x, y) in enumerate([(440, 329), (470, 375), (536, 282), (495, 514), (900, 452), (934, 425), (1090, 517), (857, 560), (356, 652), (514, 688), (640, 757), (727, 718)]):
    decal(x, y, FLOWERS[i % 2], i % 3 == 0)
for i, (x, y) in enumerate([(507, 334), (860, 357), (864, 405), (468, 660), (586, 540), (780, 755), (1047, 543)]):
    decal(x, y, BIG, i % 2 == 0)
for i, (x, y) in enumerate([(406, 527), (471, 543), (430, 490), (880, 502), (828, 516), (948, 462), (936, 578), (567, 700), (650, 702), (592, 665), (778, 703), (686, 758)]):
    decal(x, y, TUFTS[i % 2], i % 3 == 0)
for i, (x, y) in enumerate([(243, 400), (233, 487), (840, 253), (968, 299), (1073, 347), (982, 708), (1054, 785), (945, 889), (670, 866), (577, 952)]):
    decal(x, y, MTUFT[i % 2], i % 3 == 0)
for box in ((243, 335, 321, 371), (873, 267, 931, 296), (450, 862, 509, 891), (861, 858, 916, 886)):
    decal((box[0] + box[2]) / 2, (box[1] + box[3]) / 2, box)

# the flags: each cell the mock-up's own stones there, or a clean one's where something lies over it
CLEAN = [(17, 16), (14, 16), (15, 17), (20, 17), (22, 17), (24, 18), (26, 17), (21, 18)]
COVERED = {(11, 17), (12, 17), (28, 17), (28, 18), (29, 17), (29, 18), (30, 18), (31, 16), (31, 17), (31, 18), (32, 16), (32, 17), (32, 18), (33, 16), (34, 16), (34, 15), (33, 17), (9, 16), (10, 16), (18, 14), (19, 14), (20, 14), (6, 15), (6, 17), (5, 16)}
flag = np.zeros((H * P, W * P), bool)
walks = [(x, y) for y in range(H) for x in range(W) if cell[y, x] == 'k']
for x, y in walks:
    sx, sy = CLEAN[int(hsh(x, y, 31) * len(CLEAN))] if (x, y) in COVERED else (x, y)
    x0, y0 = round(sx * RC), round(sy * RC)
    C[y * P:(y + 1) * P, x * P:(x + 1) * P, :3] = bigger(REF[y0:y0 + 35, x0:x0 + 35], P, P)
    C[y * P:(y + 1) * P, x * P:(x + 1) * P, 3] = 255
    flag[y * P:(y + 1) * P, x * P:(x + 1) * P] = True
# their outer edge: a dark joint, and the grass or the mud grown a little over it
inner = ndimage.distance_transform_edt(np.pad(flag, 1))[1:-1, 1:-1]
C[flag & (inner <= 3), :3] = [66, 64, 60]
over = flag & (inner < 2.5 + noise((2, 2), 2.4)) & land
near = ndimage.distance_transform_edt(flag, return_indices=True, return_distances=False)
C[over, :3] = (C[near[0][over], near[1][over], :3] * 0.9).astype(np.uint8)

# the boardwalk: the user's, one bay (post to post) after another, its posts down to the water
ws = 2 * P / (860 - 707)
walk = size(WALK, WALK.shape[1] * ws)
bay0, bay1 = round((1145 - 1050) * ws), round((1280 - 1050) * ws)
bay = walk[:, bay0:bay1]
lng = np.concatenate([walk[:, bay0 - 60:bay0], *[bay] * 5], 1)[:, :6 * P]
wy = 16 * P - round((707 - 690) * ws)
end = np.ones(lng.shape[:2], bool)
end[:17 * P - wy, 5 * P:] = False     # (the flags' corner at its end)
piece = lng.copy()
piece[~end] = 0
piece[18 * P - wy + 6:, 6 * P - 12:] = 0     # (the next bay's post, cut short)
paste(C, piece, 0, wy)
C[16 * P:17 * P, 5 * P - 3:5 * P, :3] = 14
C[17 * P:17 * P + 3, 5 * P:6 * P, :3] = 14
C[17 * P:18 * P, 6 * P - 3:6 * P, :3] = 14


def shade(cx: float, cy: float, rx: float, ry: float, a: float) -> None:
    """A soft shadow on the ground (cells)."""
    x0, y0, x1, y1 = px(cx - rx - 0.5), px(cy - ry - 0.5), px(cx + rx + 0.5), px(cy + ry + 0.5)
    r = C[y0:y1, x0:x1]
    yy, xx = np.mgrid[y0:y0 + r.shape[0], x0:x0 + r.shape[1]] / P
    d = np.maximum(np.abs(xx - cx) - rx, 0) ** 2 + np.maximum(np.abs(yy - cy) - ry, 0) ** 2
    k = (1 - a * (1 - np.sqrt(d) / 0.45).clip(0, 1))[..., None]
    r[..., :3] = (r[..., :3] * np.where(r[..., 3:] > 0, k, 1)).astype(np.uint8)


shade(19.6, 11.6, 3.45, 2.4, 0.36)
shade(33.4, 15.7, 0.35, 0.3, 0.4)
shade(35.6, 15.7, 0.35, 0.3, 0.4)
for e in data['entities']:
    x, y = e['place'].get('x'), e['place'].get('y')
    if e['type'] == 'fixture/sacred/gravestone':
        shade(x + 0.55, y + 0.86, 0.35, 0.02, 0.3)
Image.fromarray(C).save(LSW / GROUND_OUT, optimize=True)
print('→', LSW / GROUND_OUT)

# ------------------------------------------------------------------------------------------------ the chapel
QX, QY = 545, 45                   # (places read off the mock-up at four times, from here)
bx0, by1 = 58, 1800                # its sides' and its foot's there
crop = REF[QY:QY + 460, QX:QX + 280]
cs = 7 * P / ((1062 - 58) / 4)     # the chapel seven cells wide
big = bigger(crop, round(280 * cs), round(460 * cs))
q = cs / 4
yy, xx = np.mgrid[0:big.shape[0], 0:big.shape[1]] / q
side_ = np.where(yy < 1192, 64, np.where(yy < 1732, 77, 58)), np.where(yy < 1192, 1057, np.where(yy < 1732, 1046, 1062))
keep = (xx >= side_[0]) & (xx <= side_[1]) & (yy <= by1)
# (over the water the sky of it: what is teal from the top down, to the roof's outline)
teal = (big[..., 2].astype(int) > big[..., 0] + 12) & (big[..., 1].astype(int) > big[..., 0] + 6) | (big.min(-1) > 120) & (yy < 90) & (np.abs(xx - 562) > 60)
lab, _ = ndimage.label(teal | ~keep)
keep &= ~(np.isin(lab, np.unique(lab[0])) & (lab > 0) & (yy < 420))
body = np.dstack([big, np.where(keep, 255, 0).astype(np.uint8)])[:round(by1 * q), round(bx0 * q):round(bx0 * q) + 7 * P]
rx = lambda x: (x - bx0) * q
ry = lambda y: y * q


def lay(img: np.ndarray, x0: float, y0: float, x1: float, y1: float) -> None:
    """One of the sheet's over the mock-up's same (its place at four times the mock-up)."""
    a = size(img, rx(x1) - rx(x0), ry(y1) - ry(y0))
    paste(body, a, round(rx(x0)), round(ry(y0)))


lamp = [body[round(ry(1435)):round(ry(1575)), round(rx(a)):round(rx(b))].copy() for a, b in ((368, 448), (680, 760))]
for x0 in (142, 750):
    lay(NICHE, x0, 1146, x0 + 236, 1676)
lay(ROSE, 440, 990, 678, 1226)
lay(BELL, 440, 636, 682, 978)
lay(DOOR, 370, 1176, 752, 1792)
for l, x in zip(lamp, (368, 680)):
    lit = (l[..., 0] > 150) & (l[..., 0].astype(int) - l[..., 2] > 70)
    keep = ndimage.binary_dilation(ndimage.binary_closing(lit, iterations=3), iterations=5)
    lit_ = l.copy()
    lit_[~keep] = 0
    paste(body, lit_, round(rx(x)), round(ry(1435)))

# ------------------------------------------------------------------------------------------------ the arch
# (its legs a course and a half longer than the sheet's, as the mock-up's stand)
A = ARCH
c0, c1 = 822 - 548, 898 - 548
A = np.concatenate([A[:c1], A[c0:c1], A[c1:]], 0)
arch = size(A, 3 * P)


def strip(img: np.ndarray, tw: int, cx: float, foot: float) -> np.ndarray:
    """A picture on whole cells, `tw` wide, its middle at `cx` and its foot `foot` above the last row's bottom (cells)."""
    th = -(-(img.shape[0] + px(foot)) // P)
    out = np.zeros((th * P, tw * P, 4), np.uint8)
    paste(out, img, px(cx) - img.shape[1] // 2, th * P - px(foot) - img.shape[0])
    return out


parts = {'chapel': (strip(body, 7, 3.5, 0), 6, ['#######'] * 5 + ['###D###'], [[3, 5]]),
         'arch': (strip(arch, 3, 1.5, 0), 1, ['# #'], [])}
out = np.zeros((max(p[0].shape[0] for p in parts.values()), sum(p[0].shape[1] for p in parts.values()), 4), np.uint8)
buildings, x = {}, 0
for name, (img, d, grid, doors) in parts.items():
    th, tw = img.shape[0] // P, img.shape[1] // P
    out[:img.shape[0], x:x + img.shape[1]] = img
    buildings[name] = {'img': f'lsw/{STAND_OUT}', 'w': tw, 'd': d, 'doors': doors, 'pixelsPerTile': P,
                       'slices': [{'row': d - 1, 'col': 0, 'tw': tw, 'th': th, 'x': x, 'y': 0, 'grid': [' ' * tw] * (th - d) + grid}]}
    x += img.shape[1]
Image.fromarray(out).save(LSW / STAND_OUT, optimize=True)
print('→', LSW / STAND_OUT)

# ------------------------------------------------------------------------------------------------ the fog
solid = arch[..., 3] > 0
run = lambda a, ax: np.maximum.accumulate(a, ax)
hole = ~solid & run(solid, 1) & run(solid[:, ::-1], 1)[:, ::-1] & run(solid, 0)
lab, _ = ndimage.label(hole)
hole = lab == np.bincount(lab[lab > 0]).argmax()
hy, hx = np.nonzero(hole)
rh, rw = hy.max() - hy.min() + 1, hx.max() - hx.min() + 1
mist = bigger(REF[437:560, 1186:1240], rw, rh)
fog = np.zeros((*arch.shape[:2], 4), np.uint8)
fog[hy, hx, :3] = mist[hy - hy.min(), hx - hx.min()]
fog[hy, hx, 3] = 238
# (and a little of it on the flags before the arch, over the two cells that lead through)
sy, sx = np.mgrid[0:2 * P, 0:2 * P] / P
v = (1 - np.hypot((sx - 1) / 0.75, (sy - 0.1) / 1.75)).clip(0, 1) * (0.8 + 0.35 * noise((3, 12))[:2 * P, :2 * P])
spill = np.zeros((2 * P, 2 * P, 4), np.uint8)
spill[..., :3] = [176, 190, 198]
spill[..., 3] = (v * 190).clip(0, 150).astype(np.uint8)

# ------------------------------------------------------------------------------------------------ the things
stand = lambda img, up_=0.0: (img, img.shape[1] / 2, img.shape[0] + round(up_ * P))
# (the dead lie clear of the stones beside them: east of theirs, west of theirs, or in the middle of their cell)
BONES_1 = keyed((478, 385, 560, 428))
BONES_1 = size(BONES_1, BONES_1.shape[1] * 0.84)
BONES_2 = np.ascontiguousarray(BONES_1[:, ::-1])
lying = lambda img, dx: (img, img.shape[1] / 2 - dx * P, img.shape[0] + round(0.16 * P))
sheet_, pieces = pack({
    'gravestone': stand(size(GRAVE, 1.0 * P), 0.08),
    'cross': stand(size(CROSS, 1.2 * P), 0.02),
    'bones_e': lying(BONES_1, 0.32),
    'bones_w': lying(BONES_2, -0.42),
    'bones': lying(BONES_2, 0.0),
    'fog': (fog, arch.shape[1] / 2, arch.shape[0] + P),
    'spill': (spill, P, 2 * P),
})
Image.fromarray(sheet_).save(LSW / PIECES_OUT, optimize=True)
print('→', LSW / PIECES_OUT)
LIE = {(13, 11): 'bones_e', (27, 10): 'bones_e', (25, 20): 'bones_e', (11, 12): 'bones_w', (28, 13): 'bones'}
placed = {}
for e in data['entities']:
    x, y = e['place'].get('x'), e['place'].get('y')
    if e['type'] == 'fixture/fog':
        placed[e['id']] = [x, y, 'fog' if y == 16 else 'spill']
    elif e['type'] == 'fixture/remains/bones':
        placed[e['id']] = [x, y, LIE[x, y]]
assert len(placed) == 7
INDEX.write_text(json.dumps({
    'img': f'lsw/{PIECES_OUT}', 'scale': 1 / K, 'pieces': pieces,
    'ground': {'img': f'lsw/{GROUND_OUT}', 'w': W, 'd': H, 'doors': [], 'ground': True, 'pixelsPerTile': P,
               'slices': [{'row': H - 1, 'col': 0, 'tw': W, 'th': H, 'x': 0, 'y': 0, 'grid': [' ' * W] * H}]},
    **buildings, 'placed': placed,
}, indent=1) + '\n')
print('→', INDEX)
