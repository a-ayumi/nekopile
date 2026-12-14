#!/usr/bin/env python3
"""
Extract transparent PNG sprites from the 4 generated Adventure-Time Felidae sheets
and fit exact normalized compound-circle colliders for Matter.js.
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
        "path": os.path.join(BRAIN_DIR, "nekopile_extreme_wide_1797209147757.jpg"),
        "layout": "3x1",
        "names": ["cat_1", "cat_5", "cat_7"],
    },
    {
        "path": os.path.join(BRAIN_DIR, "nekopile_extreme_tall_1797209160142.jpg"),
        "layout": "1x3",
        "names": ["cat_4", "cat_6", "cat_11"],
    },
    {
        "path": os.path.join(BRAIN_DIR, "nekopile_extreme_geo_1797209160013.jpg"),
        "layout": "2x2",
        "names": ["cat_0", "cat_2", "cat_3", "cat_8"],
    },
    {
        "path": os.path.join(BRAIN_DIR, "nekopile_extreme_boss_1797209162118.jpg"),
        "layout": "2x2",
        "names": ["cat_9", "cat_10", "cat_12", "hairball"],
    },
]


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

    # Pick center of widest contiguous zero-ink band if available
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
    """Separate diagonally close sprites cleanly without straight-cut clipping."""
    w, h = img.size
    px = img.load()
    visited = bytearray(w * h)
    # First flood outer white background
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

    # Find connected foreground islands
    islands: list[tuple[float, list[tuple[int, int]]]] = []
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
            while iq:
                cx, cy = iq.popleft()
                pts.append((cx, cy))
                sum_x += cx
                for nx in range(max(0, cx - 2), min(w, cx + 3)):
                    for ny in range(max(0, cy - 2), min(h, cy + 3)):
                        nidx = ny * w + nx
                        if not visited[nidx]:
                            rr, gg, bb = px[nx, ny][:3]
                            if not is_near_white(rr, gg, bb):
                                visited[nidx] = 1
                                iq.append((nx, ny))
            if len(pts) > w * h * 0.004:
                islands.append((sum_x / len(pts), pts))

    islands.sort(key=lambda item: item[0])
    if len(islands) != expected_count:
        sx1 = find_quiet_split(img, "x", 0, 0, w, h, 0.22, 0.44)
        sx2 = find_quiet_split(img, "x", 0, 0, w, h, 0.56, 0.78)
        return [img.crop((0, 0, sx1, h)), img.crop((sx1, 0, sx2, h)), img.crop((sx2, 0, w, h))]

    out: list[Image.Image] = []
    for _, pts in islands:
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
        return split_by_islands(img, 3)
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

    # 2. For donut cat (cat_3), also punch out largest internal white hole!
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
                    # Blend RGB cleanly toward black ink to avoid pale halo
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


def fit_compound_circles(sprite: Image.Image, max_circles: int = 14) -> list[dict]:
    w, h = sprite.size
    grid = 80
    scale = grid / max(w, h)
    gw = max(12, int(round(w * scale)))
    gh = max(12, int(round(h * scale)))
    small = sprite.resize((gw, gh), Image.Resampling.BILINEAR)
    spx = small.load()

    solid = [[spx[x, y][3] > 110 for x in range(gw)] for y in range(gh)]
    total_solid = sum(1 for y in range(gh) for x in range(gw) if solid[y][x])
    if total_solid == 0:
        return [{"nx": 0.0, "ny": 0.0, "nr": 0.4}]

    # Distance from each solid pixel to nearest non-solid boundary pixel (or outside border)
    dist = [[0.0] * gw for _ in range(gh)]
    outside: list[tuple[int, int]] = []
    for y in range(gh):
        for x in range(gw):
            if solid[y][x]:
                continue
            adj = False
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1),
                           (x - 1, y - 1), (x + 1, y - 1), (x - 1, y + 1), (x + 1, y + 1)):
                if 0 <= nx < gw and 0 <= ny < gh and solid[ny][nx]:
                    adj = True
                    break
            if adj:
                outside.append((x, y))
    for x in range(-1, gw + 1):
        outside.append((x, -1))
        outside.append((x, gh))
    for y in range(gh):
        outside.append((-1, y))
        outside.append((gw, y))

    for y in range(gh):
        for x in range(gw):
            if not solid[y][x]:
                continue
            best = 1e9
            for ox, oy in outside:
                d2 = (x - ox) ** 2 + (y - oy) ** 2
                if d2 < best:
                    best = d2
            dist[y][x] = math.sqrt(best)

    covered = [[False] * gw for _ in range(gh)]
    circles: list[dict] = []
    min_r = 1.25

    for _ in range(max_circles):
        best_score = -1.0
        best_pos = None
        for y in range(gh):
            for x in range(gw):
                if not solid[y][x] or covered[y][x]:
                    continue
                r = dist[y][x]
                if r < min_r:
                    continue
                rr = r * 1.05
                rr2 = rr * rr
                new_cov = 0
                for yy in range(max(0, int(y - rr)), min(gh, int(y + rr) + 1)):
                    for xx in range(max(0, int(x - rr)), min(gw, int(x + rr) + 1)):
                        if solid[yy][xx] and not covered[yy][xx] and (xx - x) ** 2 + (yy - y) ** 2 <= rr2:
                            new_cov += 1
                # Prioritize covering uncovered solid limbs/corners cleanly
                score = new_cov + r * 0.75
                if score > best_score:
                    best_score = score
                    best_pos = (x, y, r)

        if not best_pos:
            break
        cx, cy, cr = best_pos
        phys_r = max(min_r, cr * 0.96)
        circles.append({
            "nx": round((cx + 0.5) / gw - 0.5, 4),
            "ny": round((cy + 0.5) / gh - 0.5, 4),
            "nr": round(phys_r / max(gw, gh), 4),
        })
        mark_r2 = (cr * 1.14) ** 2
        for yy in range(gh):
            for xx in range(gw):
                if solid[yy][xx] and (xx - cx) ** 2 + (yy - cy) ** 2 <= mark_r2:
                    covered[yy][xx] = True

        uncovered = sum(1 for y in range(gh) for x in range(gw) if solid[y][x] and not covered[y][x])
        if uncovered / total_solid < 0.035 and len(circles) >= 3:
            break

    # Foot-anchor pass: ensure slender legs at bottom left/right stand solidly on floor
    for x_lo, x_hi in ((0, gw // 2), (gw // 2, gw)):
        lowest = None
        for y in range(gh - 1, int(gh * 0.65), -1):
            for x in range(x_lo, x_hi):
                if solid[y][x] and not covered[y][x] and dist[y][x] >= 1.1:
                    # Check it is genuinely outside existing circles
                    far_enough = True
                    for c in circles:
                        cx0 = (c["nx"] + 0.5) * gw - 0.5
                        cy0 = (c["ny"] + 0.5) * gh - 0.5
                        cr0 = c["nr"] * max(gw, gh)
                        if math.hypot(x - cx0, y - cy0) < cr0 + 1.8:
                            far_enough = False
                            break
                    if far_enough:
                        lowest = (x, y, max(1.8, dist[y][x]))
                        break
            if lowest:
                break
        if lowest:
            fx, fy, fr = lowest
            circles.append({
                "nx": round((fx + 0.5) / gw - 0.5, 4),
                "ny": round((fy + 0.5) / gh - 0.5, 4),
                "nr": round(fr / max(gw, gh), 4),
            })

    if not circles:
        circles.append({"nx": 0.0, "ny": 0.0, "nr": 0.42})
    return circles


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
            circles = fit_compound_circles(sprite)
            w, h = sprite.size
            colliders_raw[name] = {"w": w, "h": h, "circles": circles}
            extracted_raw.append((name, sprite))

    extracted = sorted(extracted_raw, key=lambda item: sort_key(item[0]))
    colliders = {name: colliders_raw[name] for name, _ in extracted}
    for name, sp in extracted:
        w, h = sp.size
        print(f"Extracted {name}: {w}x{h}, {len(colliders[name]['circles'])} collider circles")

    # Write TypeScript collider table
    ts_lines = [
        "// Auto-generated by scripts/extract_sprites.py — exact normalized compound circle colliders",
        "export interface ColliderCircle {",
        "  nx: number",
        "  ny: number",
        "  nr: number",
        "}",
        "",
        "export interface SpriteColliderSpec {",
        "  w: number",
        "  h: number",
        "  circles: ColliderCircle[]",
        "}",
        "",
        f"export const SPRITE_COLLIDERS: Record<string, SpriteColliderSpec> = {json.dumps(colliders, indent=2)}",
        "",
    ]
    with open(COLLIDERS_TS, "w", encoding="utf-8") as f:
        f.write("\n".join(ts_lines))

    # Build debug contact sheet on brown dirt pit background with collider overlay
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

        # Overlay collider circles in translucent red
        max_d = max(dw, dh)
        cx_mid = ox + dw / 2
        cy_mid = oy + dh / 2
        for c in colliders[name]["circles"]:
            ccx = cx_mid + c["nx"] * dw
            ccy = cy_mid + c["ny"] * dh
            ccr = c["nr"] * max_d
            draw.ellipse([ccx - ccr, ccy - ccr, ccx + ccr, ccy + ccr], fill=(255, 50, 80, 65), outline=(255, 230, 80, 220), width=2)
        draw.text((gx + 10, gy + 8), name, fill=(255, 255, 255, 255))

    debug.save(DEBUG_OUT, format="PNG")
    print("Saved debug sheet:", DEBUG_OUT)


if __name__ == "__main__":
    main()
