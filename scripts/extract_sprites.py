#!/usr/bin/env python3
"""
Extract transparent PNG sprites from the 4 Dogpile-proportioned Adventure-Time Felidae
sheets and compute pixel-accurate non-overlapping convex polygon compound colliders
for Matter.js (Marching Squares -> RDP -> Ear-Clipping -> Hertel-Mehlhorn merging).
"""

from collections import deque
import json
import math
import os
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BRAIN_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/3025d946-8efb-4c1d-8b4e-5fb4d0c3bbfa"

SPRITES_DIR = os.path.join(ROOT, "public", "sprites")
DEBUG_OUT = os.path.join(ROOT, "tools", "test", "shots", "sprites_debug.png")
COLLIDERS_TS = os.path.join(ROOT, "src", "data", "spriteColliders.ts")

SHEETS = [
    {
        "path": os.path.join(BRAIN_DIR, "nekopile_dogpile_s1_1797261665900.jpg"),
        "layout": "2x2",
        "names": ["cat_0", "cat_1", "cat_2", "cat_3"],
    },
    {
        "path": os.path.join(BRAIN_DIR, "nekopile_dogpile_s2_1797261669702.jpg"),
        "layout": "2x2",
        "names": ["cat_4", "cat_5", "cat_6", "cat_7"],
    },
    {
        "path": os.path.join(BRAIN_DIR, "nekopile_dogpile_s3_1797261670340.jpg"),
        "layout": "2x2",
        "names": ["cat_8", "cat_9", "cat_10", "cat_11"],
    },
    {
        "path": os.path.join(BRAIN_DIR, "nekopile_dogpile_s4_1797261669364.jpg"),
        "layout": "1x2",
        "names": ["cat_12", "hairball"],
    },
]

Pt = tuple[float, float]


def is_near_white(r: int, g: int, b: int) -> bool:
    mx = max(r, g, b)
    mn = min(r, g, b)
    return mn > 232 and (mx - mn) < 24


def find_quiet_split(
    img: Image.Image,
    axis: str,
    x0: int,
    y0: int,
    x1: int,
    y1: int,
    lo_frac: float = 0.36,
    hi_frac: float = 0.64,
) -> int:
    px = img.load()
    if axis == "y":
        lo = y0 + int((y1 - y0) * lo_frac)
        hi = y0 + int((y1 - y0) * hi_frac)
        scores: list[tuple[int, int]] = []
        for y in range(lo, hi):
            ink = 0
            for x in range(x0, x1, 2):
                r, g, b = px[x, y][:3]
                if not is_near_white(r, g, b):
                    ink += 1
            scores.append((y, ink))
    else:
        lo = x0 + int((x1 - x0) * lo_frac)
        hi = x0 + int((x1 - x0) * hi_frac)
        scores = []
        for x in range(lo, hi):
            ink = 0
            for y in range(y0, y1, 2):
                r, g, b = px[x, y][:3]
                if not is_near_white(r, g, b):
                    ink += 1
            scores.append((x, ink))

    if not scores:
        return (y0 + y1) // 2 if axis == "y" else (x0 + x1) // 2

    best_band: tuple[int, int] | None = None
    cur_start: int | None = None
    cur_end = 0
    for pos, ink in scores:
        if ink == 0:
            if cur_start is None:
                cur_start = pos
            cur_end = pos
        else:
            if cur_start is not None:
                if best_band is None or (cur_end - cur_start) > (best_band[1] - best_band[0]):
                    best_band = (cur_start, cur_end)
                cur_start = None
    if cur_start is not None:
        if best_band is None or (cur_end - cur_start) > (best_band[1] - best_band[0]):
            best_band = (cur_start, cur_end)
    if best_band is not None:
        return (best_band[0] + best_band[1]) // 2

    return min(scores, key=lambda t: t[1])[0]


def split_by_islands(img: Image.Image, expected_count: int) -> list[Image.Image]:
    """Separate close sprites cleanly without straight-cut clipping."""
    w, h = img.size
    px = img.load()
    visited = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            r, g, b = px[x, y][:3]
            if is_near_white(r, g, b) and not visited[y * w + x]:
                visited[y * w + x] = 1
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            r, g, b = px[x, y][:3]
            if is_near_white(r, g, b) and not visited[y * w + x]:
                visited[y * w + x] = 1
                q.append((x, y))
    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    r, g, b = px[nx, ny][:3]
                    if is_near_white(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    islands: list[tuple[float, float, list[tuple[int, int]]]] = []
    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if visited[idx]:
                continue
            r, g, b = px[x, y][:3]
            if is_near_white(r, g, b):
                visited[idx] = 1
                continue
            pts: list[tuple[int, int]] = []
            visited[idx] = 1
            iq = deque([(x, y)])
            sum_x = 0
            sum_y = 0
            while iq:
                cx, cy = iq.popleft()
                pts.append((cx, cy))
                sum_x += cx
                sum_y += cy
                for nx in range(max(0, cx - 2), min(w, cx + 3)):
                    for ny in range(max(0, cy - 2), min(h, cy + 3)):
                        nidx = ny * w + nx
                        if not visited[nidx]:
                            rr, gg, bb = px[nx, ny][:3]
                            if not is_near_white(rr, gg, bb):
                                visited[nidx] = 1
                                iq.append((nx, ny))
            if len(pts) > w * h * 0.004:
                islands.append((sum_x / len(pts), sum_y / len(pts), pts))

    if len(islands) != expected_count:
        return []

    if expected_count <= 3:
        islands.sort(key=lambda item: item[0])
    else:
        islands.sort(key=lambda item: (0 if item[1] < h * 0.5 else 1, item[0]))

    out: list[Image.Image] = []
    for _, _, pts in islands:
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        x0 = max(0, min(xs) - 8)
        y0 = max(0, min(ys) - 8)
        x1 = min(w, max(xs) + 9)
        y1 = min(h, max(ys) + 9)
        canvas = Image.new("RGB", (x1 - x0, y1 - y0), (255, 255, 255))
        cpx = canvas.load()
        for px_x, px_y in pts:
            cpx[px_x - x0, px_y - y0] = px[px_x, px_y]
        out.append(canvas)
    return out


def split_sheet(img: Image.Image, layout: str) -> list[Image.Image]:
    w, h = img.size
    if layout == "1x2":
        sx = find_quiet_split(img, "x", 0, 0, w, h)
        return [img.crop((0, 0, sx, h)), img.crop((sx, 0, w, h))]
    if layout == "3x1":
        sy1 = find_quiet_split(img, "y", 0, 0, w, h, 0.22, 0.44)
        sy2 = find_quiet_split(img, "y", 0, 0, w, h, 0.56, 0.78)
        return [img.crop((0, 0, w, sy1)), img.crop((0, sy1, w, sy2)), img.crop((0, sy2, w, h))]
    if layout == "1x3":
        parts = split_by_islands(img, 3)
        if parts:
            return parts
        sx1 = find_quiet_split(img, "x", 0, 0, w, h, 0.22, 0.44)
        sx2 = find_quiet_split(img, "x", 0, 0, w, h, 0.56, 0.78)
        return [img.crop((0, 0, sx1, h)), img.crop((sx1, 0, sx2, h)), img.crop((sx2, 0, w, h))]
    sy = find_quiet_split(img, "y", 0, 0, w, h)
    sx_top = find_quiet_split(img, "x", 0, 0, w, sy)
    sx_bot = find_quiet_split(img, "x", 0, sy, w, h)
    return [
        img.crop((0, 0, sx_top, sy)),
        img.crop((sx_top, 0, w, sy)),
        img.crop((0, sy, sx_bot, h)),
        img.crop((sx_bot, sy, w, h)),
    ]


def cutout_transparent(crop: Image.Image, punch_donut_hole: bool = False) -> Image.Image:
    rgba = crop.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    # 1. BFS flood fill from outer border on near-white background pixels
    bg = bytearray(w * h)
    q = deque()

    def push(x: int, y: int) -> None:
        idx = y * w + x
        if bg[idx]:
            return
        r, g, b, _ = px[x, y]
        if is_near_white(r, g, b):
            bg[idx] = 1
            q.append((x, y))

    for x in range(w):
        push(x, 0)
        push(x, h - 1)
    for y in range(h):
        push(0, y)
        push(w - 1, y)

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not bg[idx]:
                    r, g, b, _ = px[nx, ny]
                    if is_near_white(r, g, b):
                        bg[idx] = 1
                        q.append((nx, ny))

    # 2. For donut cat (cat_3), also punch out largest internal white hole
    if punch_donut_hole:
        visited = bytearray(bg)
        best_comp: list[int] = []
        for y in range(int(h * 0.2), int(h * 0.85)):
            for x in range(int(w * 0.2), int(w * 0.85)):
                idx = y * w + x
                if visited[idx]:
                    continue
                r, g, b, _ = px[x, y]
                if not is_near_white(r, g, b):
                    continue
                comp = [idx]
                visited[idx] = 1
                hq = deque([(x, y)])
                while hq:
                    cx, cy = hq.popleft()
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            nidx = ny * w + nx
                            if not visited[nidx]:
                                rr, gg, bb, _ = px[nx, ny]
                                if is_near_white(rr, gg, bb):
                                    visited[nidx] = 1
                                    comp.append(nidx)
                                    hq.append((nx, ny))
                if len(comp) > len(best_comp):
                    best_comp = comp
        if len(best_comp) > 400:
            for idx in best_comp:
                bg[idx] = 1

    # 3. Apply transparency + 1px anti-aliased dark-ink fringe cleanup
    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if bg[idx]:
                px[x, y] = (0, 0, 0, 0)
                continue
            adj_bg = False
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h and bg[ny * w + nx]:
                    adj_bg = True
                    break
            if adj_bg:
                r, g, b, _ = px[x, y]
                lum = (r + g + b) / 3.0
                sat = max(r, g, b) - min(r, g, b)
                if sat < 26 and lum > 110:
                    alpha = max(0, min(255, int((244 - lum) * 2.1)))
                    px[x, y] = (24, 24, 28, alpha)

    # 4. Tight-crop to opaque bbox + 4px padding
    bbox = rgba.getbbox()
    if bbox:
        x0, y0, x1, y1 = bbox
        x0 = max(0, x0 - 4)
        y0 = max(0, y0 - 4)
        x1 = min(w, x1 + 4)
        y1 = min(h, y1 + 4)
        rgba = rgba.crop((x0, y0, x1, y1))

    # 5. Resize proportionally so longest side = 256
    cw, ch = rgba.size
    scale = 256.0 / max(cw, ch)
    nw = max(16, int(round(cw * scale)))
    nh = max(16, int(round(ch * scale)))
    return rgba.resize((nw, nh), Image.Resampling.LANCZOS)


# --- Geometry helpers for exact Marching Squares + Convex Polygon Decomposition ---

def cross(o: Pt, a: Pt, b: Pt) -> float:
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])


def signed_area(poly: list[Pt]) -> float:
    area = 0.0
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        area += x1 * y2 - x2 * y1
    return 0.5 * area


def convex_hull(pts: list[Pt]) -> list[Pt]:
    unique = sorted(set(pts))
    if len(unique) <= 2:
        return unique
    lower: list[Pt] = []
    for p in unique:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    upper: list[Pt] = []
    for p in reversed(unique):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def morph_open_largest(solid: list[list[bool]]) -> list[list[bool]]:
    """Strip 1px whiskers/specks and retain only the largest 4-connected body."""
    gh = len(solid)
    gw = len(solid[0])
    # 1-pass 4-connected erosion
    eroded = [[False] * gw for _ in range(gh)]
    for y in range(1, gh - 1):
        for x in range(1, gw - 1):
            if (
                solid[y][x]
                and solid[y - 1][x]
                and solid[y + 1][x]
                and solid[y][x - 1]
                and solid[y][x + 1]
            ):
                eroded[y][x] = True
    # 1-pass 4-connected dilation
    opened = [[False] * gw for _ in range(gh)]
    for y in range(gh):
        for x in range(gw):
            if eroded[y][x]:
                opened[y][x] = True
                if y > 0:
                    opened[y - 1][x] = True
                if y + 1 < gh:
                    opened[y + 1][x] = True
                if x > 0:
                    opened[y][x - 1] = True
                if x + 1 < gw:
                    opened[y][x + 1] = True

    # Keep largest 4-connected foreground component
    seen = [[False] * gw for _ in range(gh)]
    best_comp: list[tuple[int, int]] = []
    for y in range(gh):
        for x in range(gw):
            if opened[y][x] and not seen[y][x]:
                comp: list[tuple[int, int]] = []
                seen[y][x] = True
                q = deque([(x, y)])
                while q:
                    cx, cy = q.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < gw and 0 <= ny < gh and opened[ny][nx] and not seen[ny][nx]:
                            seen[ny][nx] = True
                            q.append((nx, ny))
                if len(comp) > len(best_comp):
                    best_comp = comp

    clean = [[False] * gw for _ in range(gh)]
    for x, y in best_comp:
        clean[y][x] = True
    return clean if best_comp else solid


def marching_squares_outer_loop(mask: list[list[bool]]) -> list[Pt]:
    """Trace closed silhouette loop via Marching Squares (padded so contour stays closed)."""
    gh = len(mask)
    gw = len(mask[0])
    ph = gh + 2
    pw = gw + 2
    pad = [[False] * pw for _ in range(ph)]
    for y in range(gh):
        for x in range(gw):
            pad[y + 1][x + 1] = mask[y][x]

    # Doubled integer keys avoid floating precision mismatches
    adj: dict[tuple[int, int], list[tuple[int, int]]] = {}

    def add_seg(ax: float, ay: float, bx: float, by: float) -> None:
        ka = (int(round(ax * 2)), int(round(ay * 2)))
        kb = (int(round(bx * 2)), int(round(by * 2)))
        if ka == kb:
            return
        adj.setdefault(ka, []).append(kb)
        adj.setdefault(kb, []).append(ka)

    for y in range(ph - 1):
        for x in range(pw - 1):
            tl = pad[y][x]
            tr = pad[y][x + 1]
            br = pad[y + 1][x + 1]
            bl = pad[y + 1][x]
            state = (8 if tl else 0) | (4 if tr else 0) | (2 if br else 0) | (1 if bl else 0)
            if state == 0 or state == 15:
                continue
            top = (x + 0.5, y)
            right = (x + 1.0, y + 0.5)
            bottom = (x + 0.5, y + 1.0)
            left = (x, y + 0.5)

            if state in (1, 14):
                add_seg(*left, *bottom)
            elif state in (2, 13):
                add_seg(*bottom, *right)
            elif state in (3, 12):
                add_seg(*left, *right)
            elif state in (4, 11):
                add_seg(*top, *right)
            elif state == 5:
                # Saddle TL + BR (connect solid-center style)
                add_seg(*top, *right)
                add_seg(*left, *bottom)
            elif state in (6, 9):
                add_seg(*top, *bottom)
            elif state in (7, 8):
                add_seg(*left, *top)
            elif state == 10:
                add_seg(*left, *top)
                add_seg(*bottom, *right)

    used_edges: set[tuple[tuple[int, int], tuple[int, int]]] = set()
    best_loop: list[Pt] = []

    def edge_key(u: tuple[int, int], v: tuple[int, int]) -> tuple[tuple[int, int], tuple[int, int]]:
        return (u, v) if u < v else (v, u)

    for start in adj:
        for nxt in adj[start]:
            ek = edge_key(start, nxt)
            if ek in used_edges:
                continue
            loop_keys: list[tuple[int, int]] = [start]
            used_edges.add(ek)
            prev = start
            cur = nxt
            while cur != start:
                loop_keys.append(cur)
                candidates = [nb for nb in adj.get(cur, []) if edge_key(cur, nb) not in used_edges]
                if not candidates:
                    break
                # Pick first unvisited neighbor (prefer non-backtracking)
                pick = candidates[0] if len(candidates) == 1 or candidates[0] != prev else candidates[1]
                used_edges.add(edge_key(cur, pick))
                prev, cur = cur, pick
            if cur == start and len(loop_keys) > len(best_loop):
                # Shift back from 1-px pad offset to mask grid coordinates [0..gw, 0..gh]
                best_loop = [(kx / 2.0 - 0.5, ky / 2.0 - 0.5) for kx, ky in loop_keys]

    return best_loop


def point_seg_dist(p: Pt, a: Pt, b: Pt) -> float:
    dx = b[0] - a[0]
    dy = b[1] - a[1]
    l2 = dx * dx + dy * dy
    if l2 <= 1e-9:
        return math.hypot(p[0] - a[0], p[1] - a[1])
    t = max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2))
    return math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))


def rdp_open(pts: list[Pt], eps: float) -> list[Pt]:
    if len(pts) <= 2:
        return pts
    a, b = pts[0], pts[-1]
    max_d = -1.0
    max_i = 0
    for i in range(1, len(pts) - 1):
        d = point_seg_dist(pts[i], a, b)
        if d > max_d:
            max_d = d
            max_i = i
    if max_d > eps:
        left = rdp_open(pts[: max_i + 1], eps)
        right = rdp_open(pts[max_i:], eps)
        return left[:-1] + right
    return [a, b]


def rdp_closed(loop: list[Pt], eps: float) -> list[Pt]:
    n = len(loop)
    if n <= 4:
        return loop
    # Split at antipodal pair (i0=0, furthest from i0)
    p0 = loop[0]
    far_i = max(range(1, n), key=lambda i: (loop[i][0] - p0[0]) ** 2 + (loop[i][1] - p0[1]) ** 2)
    arc1 = loop[: far_i + 1]
    arc2 = loop[far_i:] + [loop[0]]
    s1 = rdp_open(arc1, eps)
    s2 = rdp_open(arc2, eps)
    out = s1[:-1] + s2[:-1]
    # Remove near-collinear / duplicate vertices
    cleaned: list[Pt] = []
    for p in out:
        if not cleaned or math.hypot(p[0] - cleaned[-1][0], p[1] - cleaned[-1][1]) > 0.4:
            cleaned.append(p)
    if len(cleaned) >= 2 and math.hypot(cleaned[0][0] - cleaned[-1][0], cleaned[0][1] - cleaned[-1][1]) <= 0.4:
        cleaned.pop()
    changed = True
    while changed and len(cleaned) > 3:
        changed = False
        m = len(cleaned)
        for i in range(m):
            a = cleaned[(i - 1) % m]
            b = cleaned[i]
            c = cleaned[(i + 1) % m]
            if abs(cross(a, b, c)) < 0.5:
                cleaned.pop(i)
                changed = True
                break
    return cleaned


def point_in_tri(p: Pt, a: Pt, b: Pt, c: Pt) -> bool:
    c1 = cross(a, b, p)
    c2 = cross(b, c, p)
    c3 = cross(c, a, p)
    return c1 >= -1e-6 and c2 >= -1e-6 and c3 >= -1e-6


def ear_clip(poly: list[Pt]) -> list[list[Pt]] | None:
    """Triangulate a simple polygon (with positive signed_area in Y-down space)."""
    verts = list(poly)
    if signed_area(verts) < 0:
        verts.reverse()
    tris: list[list[Pt]] = []
    guard = 0
    while len(verts) > 3:
        n = len(verts)
        ear_found = False
        for i in range(n):
            a = verts[(i - 1) % n]
            b = verts[i]
            c = verts[(i + 1) % n]
            if cross(a, b, c) <= 1e-6:
                continue
            contains_other = False
            for j in range(n):
                if j == (i - 1) % n or j == i or j == (i + 1) % n:
                    continue
                if point_in_tri(verts[j], a, b, c):
                    contains_other = True
                    break
            if not contains_other:
                tris.append([a, b, c])
                verts.pop(i)
                ear_found = True
                break
        if not ear_found:
            return None
        guard += 1
        if guard > 500:
            return None
    if len(verts) == 3 and abs(signed_area(verts)) > 1e-4:
        tris.append(verts)
    return tris


def is_strictly_convex(poly: list[Pt]) -> bool:
    n = len(poly)
    if n < 3:
        return False
    for i in range(n):
        if cross(poly[i], poly[(i + 1) % n], poly[(i + 2) % n]) <= 1e-4:
            return False
    return True


def hertel_mehlhorn(tris: list[list[Pt]], max_verts: int = 7) -> list[list[Pt]]:
    """Greedily merge adjacent triangles/convex polys while staying strictly convex."""
    polys = [list(p) for p in tris if abs(signed_area(p)) > 1e-3]

    def pt_key(p: Pt) -> tuple[int, int]:
        return (int(round(p[0] * 1000)), int(round(p[1] * 1000)))

    merged_any = True
    while merged_any:
        merged_any = False
        n = len(polys)
        for i in range(n):
            if merged_any:
                break
            pi = polys[i]
            li = len(pi)
            for j in range(i + 1, n):
                pj = polys[j]
                if li + len(pj) - 2 > max_verts:
                    continue
                # Find shared edge in opposite directions: pi[a]->pi[a+1] == pj[b+1]->pj[b]
                shared = None
                for a in range(li):
                    ua = pt_key(pi[a])
                    va = pt_key(pi[(a + 1) % li])
                    for b in range(len(pj)):
                        ub = pt_key(pj[b])
                        vb = pt_key(pj[(b + 1) % len(pj)])
                        if ua == vb and va == ub:
                            shared = (a, b)
                            break
                    if shared:
                        break
                if not shared:
                    continue
                a, b = shared
                cand: list[Pt] = []
                for k in range(li - 1):
                    cand.append(pi[(a + 1 + k) % li])
                for k in range(len(pj) - 1):
                    cand.append(pj[(b + 1 + k) % len(pj)])
                # Remove collinear diagonal endpoints if cross == 0, then verify strict convexity
                if signed_area(cand) < 0:
                    cand.reverse()
                m_clean: list[Pt] = []
                for idx_c in range(len(cand)):
                    p_prev = cand[(idx_c - 1) % len(cand)]
                    p_cur = cand[idx_c]
                    p_nxt = cand[(idx_c + 1) % len(cand)]
                    if abs(cross(p_prev, p_cur, p_nxt)) > 1e-3:
                        m_clean.append(p_cur)
                if len(m_clean) >= 3 and len(m_clean) <= max_verts and is_strictly_convex(m_clean):
                    polys[i] = m_clean
                    polys.pop(j)
                    merged_any = True
                    break
    return polys


def donut_ring_polygons(mask: list[list[bool]]) -> list[list[Pt]]:
    """Decompose hollow donut ring (cat_3) into 10 convex ring-trapezoids leaving center open."""
    gh = len(mask)
    gw = len(mask[0])
    # Flood fill outside empty space to find enclosed internal white hole
    outside = [[False] * gw for _ in range(gh)]
    q = deque()
    for x in range(gw):
        for y in (0, gh - 1):
            if not mask[y][x] and not outside[y][x]:
                outside[y][x] = True
                q.append((x, y))
    for y in range(gh):
        for x in (0, gw - 1):
            if not mask[y][x] and not outside[y][x]:
                outside[y][x] = True
                q.append((x, y))
    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < gw and 0 <= ny < gh and not mask[ny][nx] and not outside[ny][nx]:
                outside[ny][nx] = True
                q.append((nx, ny))

    hole_pts: list[tuple[int, int]] = [
        (x, y) for y in range(gh) for x in range(gw) if not mask[y][x] and not outside[y][x]
    ]
    if not hole_pts:
        return []
    cx = sum(p[0] for p in hole_pts) / len(hole_pts) + 0.5
    cy = sum(p[1] for p in hole_pts) / len(hole_pts) + 0.5

    n_sectors = 10
    ray_radii: list[tuple[float, float]] = []
    max_dist = math.hypot(gw, gh)
    for k in range(n_sectors):
        base_ang = (2.0 * math.pi * k) / n_sectors
        r_in_vals: list[float] = []
        r_out_vals: list[float] = []
        for da in (-0.10, 0.0, 0.10):
            ang = base_ang + da
            dx = math.cos(ang)
            dy = math.sin(ang)
            ri = None
            ro = None
            r = 1.0
            while r < max_dist:
                rx = int(cx + dx * r)
                ry = int(cy + dy * r)
                if 0 <= rx < gw and 0 <= ry < gh:
                    if mask[ry][rx]:
                        if ri is None:
                            ri = r
                        ro = r
                else:
                    break
                r += 0.25
            if ri is not None and ro is not None and ro - ri >= 2.0:
                r_in_vals.append(ri)
                r_out_vals.append(ro)
        if not r_in_vals:
            ray_radii.append((12.0, 42.0))
        else:
            ray_radii.append((max(r_in_vals), sum(r_out_vals) / len(r_out_vals) * 0.35 + max(r_out_vals) * 0.65))

    polys: list[list[Pt]] = []
    for k in range(n_sectors):
        k2 = (k + 1) % n_sectors
        a1 = (2.0 * math.pi * k) / n_sectors
        a2 = (2.0 * math.pi * k2) / n_sectors
        r_in1, r_out1 = ray_radii[k]
        r_in2, r_out2 = ray_radii[k2]
        p_in1 = (cx + math.cos(a1) * r_in1, cy + math.sin(a1) * r_in1)
        p_out1 = (cx + math.cos(a1) * r_out1, cy + math.sin(a1) * r_out1)
        p_out2 = (cx + math.cos(a2) * r_out2, cy + math.sin(a2) * r_out2)
        p_in2 = (cx + math.cos(a2) * r_in2, cy + math.sin(a2) * r_in2)
        quad = [p_in1, p_out1, p_out2, p_in2]
        if signed_area(quad) < 0:
            quad.reverse()
        if is_strictly_convex(quad):
            polys.append(quad)
        else:
            t1 = [p_in1, p_out1, p_out2]
            t2 = [p_in1, p_out2, p_in2]
            for t in (t1, t2):
                if signed_area(t) < 0:
                    t.reverse()
                if abs(signed_area(t)) > 4.0 and is_strictly_convex(t):
                    polys.append(t)
    return polys


def fit_convex_polygons(sprite: Image.Image, is_donut: bool = False) -> list[list[list[float]]]:
    w, h = sprite.size
    grid = 128
    scale = grid / max(w, h)
    gw = max(16, int(round(w * scale)))
    gh = max(16, int(round(h * scale)))
    small = sprite.resize((gw, gh), Image.Resampling.BILINEAR)
    spx = small.load()

    raw_solid = [[spx[x, y][3] > 128 for x in range(gw)] for y in range(gh)]
    mask = morph_open_largest(raw_solid)

    raw_polys: list[list[Pt]] = []
    if is_donut:
        raw_polys = donut_ring_polygons(mask)

    if not raw_polys:
        loop = marching_squares_outer_loop(mask)
        if len(loop) >= 3:
            eps = 2.0
            best_polys: list[list[Pt]] = []
            for _attempt in range(10):
                simp = rdp_closed(loop, eps)
                while len(simp) > 22 and eps < 6.0:
                    eps += 0.45
                    simp = rdp_closed(loop, eps)
                if len(simp) < 8:
                    simp = rdp_closed(loop, 1.35)
                if signed_area(simp) < 0:
                    simp.reverse()
                tris = ear_clip(simp)
                if tris:
                    cand = hertel_mehlhorn(tris, max_verts=8)
                    if not best_polys or len(cand) < len(best_polys):
                        best_polys = cand
                    if len(cand) <= 14:
                        raw_polys = cand
                        break
                eps += 0.55

            if not raw_polys:
                raw_polys = best_polys if best_polys else [convex_hull(loop)]
        else:
            raw_polys = [[(0.0, 0.0), (gw, 0.0), (gw, gh), (0.0, gh)]]

    # Filter slivers, enforce positive signed area + strictly convex parts
    final_polys: list[list[Pt]] = []
    for p in raw_polys:
        if len(p) < 3:
            continue
        pp = list(p)
        if signed_area(pp) < 0:
            pp.reverse()
        if abs(signed_area(pp)) < 10.0:
            continue
        if not is_strictly_convex(pp):
            pp = convex_hull(pp)
            if signed_area(pp) < 0:
                pp.reverse()
            if len(pp) < 3 or abs(signed_area(pp)) < 10.0:
                continue
        final_polys.append(pp)

    if not final_polys:
        final_polys = [[(0.0, 0.0), (gw, 0.0), (gw, gh), (0.0, gh)]]

    # Normalize each vertex around [-0.5, +0.5] relative to sprite center
    norm_polys: list[list[list[float]]] = []
    for p in final_polys:
        norm_polys.append(
            [[round(pt[0] / gw - 0.5, 4), round(pt[1] / gh - 0.5, 4)] for pt in p]
        )
    return norm_polys


def sort_key(name: str) -> tuple[int, int]:
    if name.startswith("cat_"):
        return (0, int(name.split("_")[1]))
    return (1, 0)


def main() -> None:
    os.makedirs(SPRITES_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(DEBUG_OUT), exist_ok=True)

    colliders_raw: dict[str, dict] = {}
    extracted_raw: list[tuple[str, Image.Image]] = []

    for sheet in SHEETS:
        img = Image.open(sheet["path"]).convert("RGB")
        parts = split_sheet(img, sheet["layout"])
        for name, crop in zip(sheet["names"], parts):
            sprite = cutout_transparent(crop, punch_donut_hole=(name == "cat_3"))
            out_path = os.path.join(SPRITES_DIR, f"{name}.png")
            sprite.save(out_path, format="PNG", optimize=True)
            polys = fit_convex_polygons(sprite, is_donut=(name == "cat_3"))
            w, h = sprite.size
            colliders_raw[name] = {"w": w, "h": h, "polys": polys}
            extracted_raw.append((name, sprite))

    extracted = sorted(extracted_raw, key=lambda item: sort_key(item[0]))
    colliders = {name: colliders_raw[name] for name, _ in extracted}
    for name, sp in extracted:
        w, h = sp.size
        pcount = len(colliders[name]["polys"])
        vcount = sum(len(p) for p in colliders[name]["polys"])
        print(f"Extracted {name}: {w}x{h}, {pcount} convex polys ({vcount} verts)")

    ts_lines = [
        "// Auto-generated by scripts/extract_sprites.py — exact pixel-contour convex polygon colliders",
        "export type NormPoint = [number, number]",
        "",
        "export interface SpriteColliderSpec {",
        "  w: number",
        "  h: number",
        "  polys: NormPoint[][]",
        "}",
        "",
        f"export const SPRITE_COLLIDERS: Record<string, SpriteColliderSpec> = {json.dumps(colliders, indent=2)}",
        "",
    ]
    with open(COLLIDERS_TS, "w", encoding="utf-8") as f:
        f.write("\n".join(ts_lines))

    # Build debug contact sheet on brown dirt pit background with exact polygon overlay
    cols = 4
    rows = (len(extracted) + cols - 1) // cols
    cell = 220
    debug = Image.new("RGBA", (cols * cell, rows * cell), (184, 124, 75, 255))
    draw = ImageDraw.Draw(debug, "RGBA")

    for i, (name, sp) in enumerate(extracted):
        gx = (i % cols) * cell
        gy = (i // cols) * cell
        draw.rectangle([gx + 4, gy + 4, gx + cell - 4, gy + cell - 4], outline=(24, 24, 28, 255), width=2)
        sw, sh = sp.size
        sc = (cell - 34) / max(sw, sh)
        dw = int(round(sw * sc))
        dh = int(round(sh * sc))
        sp_small = sp.resize((dw, dh), Image.Resampling.LANCZOS)
        ox = gx + (cell - dw) // 2
        oy = gy + (cell - dh) // 2
        debug.alpha_composite(sp_small, (ox, oy))

        cx_mid = ox + dw / 2.0
        cy_mid = oy + dh / 2.0
        for poly in colliders[name]["polys"]:
            pts = [(cx_mid + nx * dw, cy_mid + ny * dh) for nx, ny in poly]
            draw.polygon(pts, fill=(255, 50, 90, 65), outline=(255, 235, 70, 230))
        draw.text((gx + 10, gy + 8), f"{name} ({len(colliders[name]['polys'])}p)", fill=(255, 255, 255, 255))

    debug.save(DEBUG_OUT, format="PNG")
    print("Saved debug sheet:", DEBUG_OUT)


if __name__ == "__main__":
    main()
