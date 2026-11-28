#!/usr/bin/env python3
"""Export DWI-Header and DWI-Logo as tight PNGs with transparency (no checkerboard)."""
from __future__ import annotations

from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = Path("/home/ubuntu/.cursor/projects/workspace/assets")
HEADER_SRC = ASSETS / "3d9a86e2-6459-494a-9884-4cc52e13d9f7.jpg"
LOGO_LOCKUP_PNG = ASSETS / "44b58467-6ba0-46bf-b32e-c611a023c530.png"
LOGO_CANDIDATES = [
    ASSETS / "e1824f21-be41-4ce2-ba06-5d779c3da119.jpg",
    ASSETS / "1888e913-5927-4a07-9dc8-26c19b2ffd40.jpg",
]
LOGO_SRC = next((p for p in LOGO_CANDIDATES if p.exists()), LOGO_CANDIDATES[-1])
OUT_HEADER = ROOT / "public" / "DWI-Header.png"
OUT_LOGO = ROOT / "public" / "DWI-Logo.png"


def rgb_to_arr(im: Image.Image) -> np.ndarray:
    return np.asarray(im.convert("RGB"), dtype=np.uint8)


def chroma(rgb: np.ndarray) -> np.ndarray:
    g = rgb.mean(axis=2)
    return np.abs(rgb.astype(np.int16) - g[..., None].astype(np.int16)).max(axis=2)


def is_checker_pixel(rgb: np.ndarray) -> np.ndarray:
    """Light gray, dark gray, and black checkerboard/mat pixels."""
    g = rgb.mean(axis=2)
    c = chroma(rgb)
    light = (c < 34) & (g > 108) & (g < 252)
    mid = (c < 30) & (g >= 52) & (g <= 108)
    dark = (c < 26) & (g >= 18) & (g < 52)
    near_black = (g < 22) & (c < 22)
    return light | mid | dark | near_black | (g > 250)


def flood_checker_transparent(checker: np.ndarray, chroma_map: np.ndarray) -> np.ndarray:
    h, w = checker.shape
    exterior = np.zeros_like(checker, dtype=bool)
    q: deque[tuple[int, int]] = deque()

    def seed(r: int, c: int) -> None:
        if checker[r, c] and not exterior[r, c]:
            exterior[r, c] = True
            q.append((r, c))

    for c in range(w):
        seed(0, c)
        seed(h - 1, c)
    for r in range(h):
        seed(r, 0)
        seed(r, w - 1)

    while q:
        r, c = q.popleft()
        for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < h and 0 <= nc < w and checker[nr, nc] and not exterior[nr, nc]:
                exterior[nr, nc] = True
                q.append((nr, nc))

    interior = checker & ~exterior
    punch = interior & (chroma_map < 26)
    return exterior | punch


def soften_alpha_fringe(rgba: Image.Image) -> Image.Image:
    """Drop alpha on pixels that still look like gray matting."""
    a = np.asarray(rgba)
    rgb = a[:, :, :3].astype(np.float32)
    g = rgb.mean(axis=2)
    c = np.abs(rgb - g[..., None]).max(axis=2)
    gray_mat = (c < 28) & (g > 40) & (g < 200)
    alpha = a[:, :, 3].astype(np.float32)
    alpha[gray_mat] = np.minimum(alpha[gray_mat], 8)
    out = a.copy()
    out[:, :, 3] = alpha.astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def to_rgba(im: Image.Image, transparent_mask: np.ndarray) -> Image.Image:
    rgb = rgb_to_arr(im)
    alpha = np.where(transparent_mask, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb, alpha]), "RGBA")


def crop_opaque(rgba: Image.Image) -> Image.Image:
    a = np.asarray(rgba)
    rows = np.where((a[:, :, 3] > 12).any(axis=1))[0]
    cols = np.where((a[:, :, 3] > 12).any(axis=0))[0]
    if len(rows) == 0:
        return rgba
    return rgba.crop((cols[0], rows[0], cols[-1] + 1, rows[-1] + 1))


def process_header() -> None:
    im = Image.open(HEADER_SRC)
    rgb = rgb_to_arr(im)
    transparent = flood_checker_transparent(is_checker_pixel(rgb), chroma(rgb))
    rgba = soften_alpha_fringe(crop_opaque(to_rgba(im, transparent)))
    max_w = 720
    if rgba.width > max_w:
        nh = int(rgba.height * max_w / rgba.width)
        rgba = rgba.resize((max_w, nh), Image.Resampling.LANCZOS)
    rgba.save(OUT_HEADER, optimize=True)
    print("header", rgba.size, OUT_HEADER.stat().st_size // 1024, "KB")


def white_exterior_matte(rgb: np.ndarray) -> np.ndarray:
    g = rgb.mean(axis=2)
    c = chroma(rgb)
    matte = (g > 246) | ((g > 238) & (c < 10))
    h, w = matte.shape
    exterior = np.zeros_like(matte, dtype=bool)
    q: deque[tuple[int, int]] = deque()

    def seed(r: int, col: int) -> None:
        if matte[r, col] and not exterior[r, col]:
            exterior[r, col] = True
            q.append((r, col))

    for col in range(w):
        seed(0, col)
        seed(h - 1, col)
    for r in range(h):
        seed(r, 0)
        seed(r, w - 1)

    while q:
        r, col = q.popleft()
        for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nr, nc = r + dr, col + dc
            if 0 <= nr < h and 0 <= nc < w and matte[nr, nc] and not exterior[nr, nc]:
                exterior[nr, nc] = True
                q.append((nr, nc))

    return exterior


def split_globe_column(alpha: np.ndarray) -> int:
    """Column index separating the globe from the wordmark on the lockup PNG."""
    h, w = alpha.shape
    col = (alpha > 20).sum(axis=0).astype(np.float64)
    win = max(15, w // 80)
    kernel = np.ones(win) / win
    sm = np.convolve(col, kernel, mode="same")
    lo, hi = int(w * 0.28), int(w * 0.58)
    if hi <= lo + 10:
        return int(w * 0.42)
    return lo + int(np.argmin(sm[lo:hi]))


def process_logo_from_lockup() -> Image.Image:
    im = Image.open(LOGO_LOCKUP_PNG)
    rgb = rgb_to_arr(im)
    exterior = white_exterior_matte(rgb)
    alpha = np.where(exterior, 0, 255).astype(np.uint8)
    split = split_globe_column(alpha)
    split = min(split + 8, rgb.shape[1] - 1)
    rgba = Image.fromarray(
        np.dstack([rgb[:, :split], alpha[:, :split]]),
        "RGBA",
    )
    return soften_alpha_fringe(crop_opaque(rgba))


def process_logo_checker() -> Image.Image:
    im = Image.open(LOGO_SRC)
    rgb = rgb_to_arr(im)
    transparent = flood_checker_transparent(is_checker_pixel(rgb), chroma(rgb))
    return soften_alpha_fringe(crop_opaque(to_rgba(im, transparent)))


def process_logo() -> None:
    if LOGO_LOCKUP_PNG.exists():
        rgba = process_logo_from_lockup()
        source = LOGO_LOCKUP_PNG.name
    else:
        rgba = process_logo_checker()
        source = LOGO_SRC.name
    max_side = 840
    if max(rgba.size) > max_side:
        rgba.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
    rgba.save(OUT_LOGO, optimize=True)
    print("logo", rgba.size, "from", source, OUT_LOGO.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    process_header()
    process_logo()