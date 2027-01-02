"""The barrow's crypts under Thornwood Hollow drawn from the user's sanctum sheet (sanctum/sheet.png, 2026-12-05): what the
Warden's Sanctum (sanctum.py) and the Ossuary of the Thorn (ossuary.py) share — the user's pieces cut from that sheet,
the great flagstones and their kerb, the walls (faces of coursed stone on their plinth where the floor lies south of
them, capstones round every floor). A crypt is one picture laid as ground over its whole map, at four pixels to the
game's one (crypt_cut.py), black beyond its walls.
"""
from __future__ import annotations

import numpy as np
from PIL import Image
from scipy import ndimage

from crypt_cut import ART, K, T, sheet
from crypt_kit import hsh

SAN = sheet(ART / 'sanctum/sheet.png')
P = T * K                         # a cell, in the picture's pixels
U = P // 2                        # a capstone


def raw(src: np.ndarray, box: tuple[int, int, int, int]) -> np.ndarray:
    """A piece of a sheet as painted, cropped to what is seen (not yet sized)."""
    x0, y0, x1, y1 = box
    p = src[y0:y1, x0:x1].copy()
    ys, xs = np.nonzero(p[..., 3])
    return p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def size(a: np.ndarray, w: float, h: float | None = None) -> np.ndarray:
    """A picture made w by h pixels of the crypt's (h kept to its shape if not given), its edge hard."""
    h = h if h is not None else w * a.shape[0] / a.shape[1]
    img = Image.fromarray(a).convert('RGBa').resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS).convert('RGBA')
    out = np.array(img)
    out[..., 3] = np.where(out[..., 3] >= 128, 255, 0)
    return out


def at(img: np.ndarray, cx: float, foot: float) -> tuple[int, int]:
    """Where a picture goes (its top-left) for its middle at `cx` and its foot at `foot` (cells)."""
    return round(cx * P - img.shape[1] / 2), round(foot * P) - img.shape[0]


# ------------------------------------------------------------------------------------------------ the sanctum's pieces
KNIGHT = raw(SAN, (305, 8, 482, 307))
NICHE = raw(SAN, (653, 8, 882, 307))
PILLAR = raw(SAN, (1083, 24, 1200, 298))
TOMB = raw(SAN, (236, 345, 552, 585))
RING = raw(SAN, (1004, 758, 1282, 1018))
GARLAND = raw(SAN, (237, 849, 553, 963))
BRANCH = raw(SAN, (710, 775, 815, 1009))
# the wall's run: its capstones (each a block of its own), the coursed stone between its pilasters, its plinth
CAPS = [SAN[350:405, x0:x1] for x0, x1 in ((631, 689), (689, 750), (845, 902))]
BRICK = SAN[409:518, 684:852]
PLINTH = SAN[524:568, 640:895]
SK = P / BRICK.shape[0]           # the run as large as its coursed stone is a cell high
PL = size(PLINTH, PLINTH.shape[1] * SK, PLINTH.shape[0] * SK)


# a pilaster for a wall between its niches (the user's, 2026-12-05, ossuary/pilaster.png: a capstone over a shaft of
# coursed stone on a block), made of the sanctum's own: its capstone, the shaft of its wall run's pilaster, a capstone
# for its foot
SHAFT = SAN[408:512, 632:681]


def pilaster(h: float, w: float = 0.6) -> np.ndarray:
    """A pilaster `h` cells high and `w` wide: its capstone, its shaft laid course on course, its foot."""
    W, sw, H = round(w * P), round(0.5 * P), round(h * P)
    cap = size(CAPS[0], W, round(0.48 * P))
    base = size(CAPS[2], W, round(0.32 * P))
    shaft = size(SHAFT, sw, sw * SHAFT.shape[0] / SHAFT.shape[1])
    shaft[..., :3] = np.minimum(shaft[..., :3].astype(int) * 112 // 100, 255).astype(np.uint8)
    from crypt_kit import paste
    out = np.zeros((H, W, 4), np.uint8)
    y = cap.shape[0] - 2
    while y < H - base.shape[0]:
        paste(out, np.ascontiguousarray(shaft[:min(shaft.shape[0], H - base.shape[0] - y + 2)]), (W - sw) // 2, y)
        y += shaft.shape[0] - 1
    paste(out, base, 0, H - base.shape[0])
    paste(out, cap, 0, 0)
    return out


class Crypt:
    """A crypt's picture, W by H cells, black to begin with."""

    def __init__(self, w: int, h: int) -> None:
        self.W, self.H = w, h
        self.C = np.zeros((h * P, w * P, 4), np.uint8)
        self.C[..., 3] = 255
        self.yy, self.xx = np.mgrid[0:h * P, 0:w * P]

    def up(self, cells: np.ndarray) -> np.ndarray:
        """A mask of cells as the picture's pixels."""
        return np.repeat(np.repeat(cells, P, 0), P, 1)

    def tiled(self, tex: np.ndarray) -> np.ndarray:
        """A texture laid over the whole picture from its top-left."""
        return np.tile(tex, (self.H * P // tex.shape[0] + 1, self.W * P // tex.shape[1] + 1, 1))[:self.H * P, :self.W * P]

    def flagstones(self, flag_px: np.ndarray, floor_px: np.ndarray) -> None:
        """Great flagstones of the mock-ups' warm grey over `flag_px`: half-cell units joined into slabs one to three
        units long, each its own shade and mottle, a dark joint round it, its top and west edges lit, its foot
        shadowed; a crack across a few; moss in a few joints. Along their edge with the walls (not with another floor,
        `floor_px`) a kerb: a step of stone a few pixels in, lit on its top, its edge inked, a second line inside it."""
        C, H, W = self.C, self.H, self.W
        BASE = np.array([104, 101, 88], float)
        UW, UH = W * 2, H * 2
        slab = -np.ones((UH, UW), int)
        n = 0
        for uy in range(UH):
            for ux in range(UW):
                if slab[uy, ux] >= 0:
                    continue
                r = hsh(ux, uy, 900)
                w, h = (3, 2) if r < 0.22 else (2, 2) if r < 0.6 else (3, 1) if r < 0.72 else (2, 1) if r < 0.86 else (1, 2) if r < 0.95 else (1, 1)
                while w > 1 and (ux + w > UW or (slab[uy, ux:ux + w] >= 0).any()):
                    w -= 1
                while h > 1 and (uy + h > UH or (slab[uy:uy + h, ux:ux + w] >= 0).any()):
                    h -= 1
                slab[uy:uy + h, ux:ux + w] = n
                n += 1
        sid = np.repeat(np.repeat(slab, U, 0), U, 1)
        shade = np.array([0.94 + 0.1 * hsh(i, 3, 901) for i in range(n)])
        warm = np.array([hsh(i, 5, 902) - 0.5 for i in range(n)])
        rng = np.random.default_rng(7)
        mottle = ndimage.gaussian_filter(rng.normal(0, 1, (H * P, W * P)), 3) * 9 + ndimage.gaussian_filter(rng.normal(0, 1, (H * P, W * P)), 0.7) * 3
        fl = BASE[None, None] * shade[sid][..., None] + mottle[..., None]
        fl[..., 0] += warm[sid] * 6
        fl[..., 2] -= warm[sid] * 4
        # (the joints: where the slab beside differs)
        right = np.zeros_like(sid, bool); right[:, :-1] = sid[:, :-1] != sid[:, 1:]
        below = np.zeros_like(sid, bool); below[:-1] = sid[:-1] != sid[1:]
        joint = ndimage.binary_dilation(right | below, structure=np.ones((2, 2)))
        lit = ndimage.binary_dilation(np.roll(right, 2, 1) | np.roll(below, 2, 0), structure=np.ones((1, 1))) & ~joint
        dark = (np.roll(right, -1, 1) | np.roll(below, -1, 0)) & ~joint
        fl[lit] += 10
        fl[dark] -= 9
        fl[joint] = [74, 72, 62]
        # (a few cracks: a wandering dark line across a slab)
        for i in range(n):
            if hsh(i, 7, 903) > 0.1:
                continue
            ys, xs = np.nonzero(slab == i)
            x, y = (xs.min() + hsh(i, 8, 904) * (xs.max() - xs.min() + 1)) * U, ys.min() * U + 3.0
            for _ in range((ys.max() - ys.min() + 1) * U - 6):
                x += (hsh(i, int(y), 905) - 0.5) * 1.6
                xi, yi = int(x), int(y)
                if 0 <= yi < H * P and 0 <= xi < W * P and sid[yi, xi] == i:
                    fl[yi, xi] = fl[yi, xi] * 0.62
                y += 1
        # (moss in some joints)
        moss = joint & (ndimage.gaussian_filter(rng.normal(0, 1, (H * P, W * P)), 6) > 0.12)
        fl[moss] = [72, 82, 52]
        C[flag_px, :3] = fl[flag_px].clip(0, 255).astype(np.uint8)
        C[flag_px, 3] = 255
        near = ndimage.distance_transform_edt(floor_px)
        on = lambda lo, hi: flag_px & (near > lo) & (near <= hi)
        step = on(-1, 10)
        C[step, :3] = (np.array([122, 118, 101]) + mottle[step][:, None] * 0.6).clip(0, 255).astype(np.uint8)
        C[on(10, 12), :3] = [58, 56, 48]
        C[on(12, 13), :3] = [126, 122, 105]
        C[on(18, 20), :3] = [80, 78, 67]
        C[on(20, 21), :3] = [118, 114, 98]

    def walls(self, floor_px: np.ndarray, fh: float = 2) -> np.ndarray:
        """The walls round `floor_px`: wall up to `fh` cells above the floor (a whole or a half: the capstones' rows) (the north walls, seen from the south) a face
        of the user's coursed stone on his plinth, deeper toward its top — save where the floor lies just north of it
        too, there its top; every half-cell of wall next to the floor or a face (round the corners too) a capstone,
        the user's blocks in turn; an ink line where a face meets the black or a capstone. Returns the faces."""
        C, xx = self.C, self.xx
        wall_px = ~floor_px
        fp = round(fh * P)
        face = np.zeros_like(floor_px)
        for k in range(1, fp + 1):
            face[:-k] |= floor_px[k:]
        top = np.zeros_like(floor_px)
        for k in range(1, U + 1):
            top[k:] |= floor_px[:-k]
        face &= wall_px & ~top
        bt = self.tiled(size(BRICK, BRICK.shape[1] * SK, P))
        foot = np.zeros_like(face)
        plinth_row = np.zeros(face.shape, int)       # (how far up the plinth each pixel is)
        for k in range(1, PL.shape[0] + 1):
            m_ = np.zeros_like(face); m_[:-k] = floor_px[k:]
            foot |= m_
            plinth_row[m_ & (plinth_row == 0)] = k
        foot &= face
        fc = bt[..., :3].astype(float)
        depth = np.zeros(face.shape)
        for k in range(1, fp + 1):
            m_ = np.zeros_like(face); m_[:-k] = floor_px[k:]
            depth[m_ & (depth == 0)] = k
        fc *= (1.0 - 0.16 * (depth / fp))[..., None]
        C[face, :3] = fc[face].clip(0, 255).astype(np.uint8)
        C[face, 3] = 255
        for k in range(1, PL.shape[0] + 1):
            sel = foot & (plinth_row == k)
            C[sel, :3] = PL[PL.shape[0] - k][xx[sel] % PL.shape[1], :3]
        cap = ndimage.maximum_filter(floor_px | face, size=2 * U + 1) & wall_px & ~face
        blocks = [size(c, U, U) for c in CAPS]
        for by in range(self.H * 2):
            for bx in range(self.W * 2):
                if cap[by * U + U // 2, bx * U + U // 2]:
                    b = blocks[int(hsh(bx, by, 910) * len(blocks))]
                    C[by * U:(by + 1) * U, bx * U:(bx + 1) * U] = b
                    C[by * U:(by + 1) * U, bx * U:(bx + 1) * U, 3] = 255
        edge = face & ndimage.binary_dilation(~face & ~floor_px, iterations=2)
        C[edge, :3] = [34, 33, 30]
        return face

    def alcoves(self, cells: list[tuple[int, int]]) -> None:
        """The wall carried round alcoves cut outward through it: the coursed stone behind each cell, and on every
        half-cell about it still black a capstone, so the wall goes round it unbroken (after `walls`)."""
        bt = self.tiled(size(BRICK, BRICK.shape[1] * SK, P))
        blocks = [size(c, U, U) for c in CAPS]
        for x, y in cells:
            self.C[y * P:(y + 1) * P, x * P:(x + 1) * P, :3] = bt[y * P:(y + 1) * P, x * P:(x + 1) * P, :3]
        for x, y in cells:
            for by in range(2 * y - 1, 2 * y + 3):
                for bx in range(2 * x - 1, 2 * x + 3):
                    at_ = slice(by * U, (by + 1) * U), slice(bx * U, (bx + 1) * U)
                    if not self.C[at_][..., :3].any():
                        self.C[at_] = blocks[int(hsh(bx, by, 910) * len(blocks))]
                        self.C[at_][..., 3] = 255

    def front(self, x0: float, x1: float, top: float, foot: float) -> None:
        """A low wall's front between x0 and x1 (cells), from `top` to its `foot`: the coursed stone on its plinth."""
        ys, xs = slice(round(top * P), round(foot * P)), slice(round(x0 * P), round(x1 * P))
        bt = self.tiled(size(BRICK, BRICK.shape[1] * SK, P))
        self.C[ys, xs, :3] = (bt[ys, xs, :3].astype(float) * 0.9).astype(np.uint8)
        self.C[ys, xs, 3] = 255
        y0 = round(foot * P) - PL.shape[0]
        for k in range(PL.shape[0]):
            row = PL[k][np.arange(xs.start, xs.stop) % PL.shape[1]]
            self.C[y0 + k, xs] = row
            self.C[y0 + k, xs, 3] = 255

    def paste(self, img: np.ndarray, x: int, y: int) -> None:
        """A picture laid over the crypt's at (x, y), where it is seen."""
        from crypt_kit import paste
        paste(self.C, img, x, y)

    def decal(self, img: np.ndarray, cx: float, cy: float, alpha: float = 0.9) -> None:
        """A picture cut in the floor, its middle at (cx, cy) cells, a little worn."""
        x0, y0 = round(cx * P - img.shape[1] / 2), round(cy * P - img.shape[0] / 2)
        sub = self.C[y0:y0 + img.shape[0], x0:x0 + img.shape[1]]
        al = img[..., 3:4] / 255.0 * alpha
        sub[..., :3] = (sub[..., :3] * (1 - al) + img[..., :3] * al).astype(np.uint8)

    def lit_arch(self, cx: float, foot: float, width: float) -> None:
        """The sanctum's niche as an arch over a stair, the day's light in it from the floor above."""
        arch = size(NICHE, width * P)
        inside = ndimage.binary_fill_holes(arch[..., 3] > 0) & (arch[..., :3].astype(int).sum(-1) < 250)
        inside = ndimage.binary_opening(inside, iterations=2)
        ys, _ = np.nonzero(inside)
        t = ((np.arange(arch.shape[0]) - ys.min()) / max(1, ys.max() - ys.min())).clip(0, 1)
        light = np.array([248, 240, 214])[None] * (1 - t[:, None]) + np.array([196, 186, 160])[None] * t[:, None]
        arch[inside, :3] = light[np.nonzero(inside)[0]].astype(np.uint8)
        self.paste(arch, *at(arch, cx, foot))


def pack(pieces: dict[str, tuple[np.ndarray, float, float]]) -> tuple[np.ndarray, dict]:
    """Pieces side by side on one sheet, each with its anchor (ax, ay: where its cell's foot's middle falls)."""
    width = sum(p.shape[1] + 4 for p, _, _ in pieces.values())
    height = max(p.shape[0] for p, _, _ in pieces.values())
    out = np.zeros((height, width, 4), np.uint8)
    index, x = {}, 0
    for name, (img, ax, ay) in pieces.items():
        out[:img.shape[0], x:x + img.shape[1]] = img
        index[name] = {'x': x, 'y': 0, 'w': img.shape[1], 'h': img.shape[0], 'ax': round(float(ax), 1), 'ay': round(float(ay), 1)}
        x += img.shape[1] + 4
    return out, index
