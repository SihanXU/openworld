"""Cutting the user's crypt sheets into pieces as the chapels' were cut (rest-chapel.py, sunwell-nave.py): taken as
painted, their red fringe peeled and stray specks dropped, only made smaller, at four pixels to the game's one (K).
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ART = Path(__file__).resolve().parent
T = 16
K = 4


def sheet(path: Path) -> np.ndarray:
    """A sheet as RGBA, what is less than half seen cleared."""
    a = np.array(Image.open(path).convert('RGBA'))
    a[a[..., 3] < 96] = 0
    return a


def peel(p: np.ndarray, rounds: int = 6) -> np.ndarray:
    """The sheets' red fringe peeled from the outside in: a pixel on the edge, red and not the piece's own (far redder
    than it is green or blue), cleared, `rounds` times over."""
    p = p.copy()
    r, g, b = (p[..., i].astype(int) for i in range(3))
    fringe = (r > 110) & (r > 1.9 * np.maximum(g, b)) & (np.maximum(g, b) < 110)
    for _ in range(rounds):
        clear = p[..., 3] == 0
        edge = ndimage.binary_dilation(clear) & ~clear
        hit = edge & fringe
        if not hit.any():
            break
        p[hit] = 0
    return p


def taken(src: np.ndarray, box: tuple[int, int, int, int], width: float, height: float | None = None, specks: float = 0.02) -> np.ndarray:
    """The piece in `box`, its fringe peeled and its stray specks dropped (what is smaller than `specks` of it), made
    `width` game pixels wide (and `height` high, if given), at K pixels to the game's one; its edge hard."""
    x0, y0, x1, y1 = box
    p = peel(src[y0:y1, x0:x1])
    lab, n = ndimage.label(p[..., 3] > 0)
    if n > 1:
        sizes = ndimage.sum(np.ones(lab.shape), lab, range(1, n + 1))
        p[~np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= sizes.max() * specks])] = 0
    ys, xs = np.nonzero(p[..., 3])
    p = p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    img = Image.fromarray(p).convert('RGBa')
    w = round(width * K)
    h = round(height * K) if height else max(1, round(img.height * w / img.width))
    a = np.array(img.resize((w, h), Image.LANCZOS).convert('RGBA'))
    a[..., 3] = np.where(a[..., 3] >= 128, 255, 0)
    return a
