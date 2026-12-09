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
        "path": os.path.join(BRAIN_DIR, "nekopile_doodle_sheet1_1796836442118.jpg"),
        "layout": "2x2",
        "names": ["cat_0", "cat_1", "cat_2", "cat_3"],
    },
    {
        "path": os.path.join(BRAIN_DIR, "nekopile_doodle_sheet2_1796836454447.jpg"),
        "layout": "2x2",
        "names": ["cat_4", "cat_5", "cat_6", "cat_7"],
    },
    {
        "path": os.path.join(BRAIN_DIR, "nekopile_doodle_sheet3_1796836448332.jpg"),
        "layout": "2x2",
        "names": ["cat_8", "cat_9", "cat_10", "cat_11"],
    },
    {
        "path": os.path.join(BRAIN_DIR, "nekopile_doodle_sheet4_1796836458291.jpg"),
        "layout": "1x2",
        "names": ["cat_12", "hairball"],
    },
]


def is_near_white(r: int, g: int, b: int) -> bool:
    mx = max(r, g, b)
    mn = min(r, g, b)
    return mn > 232 and (mx - mn) < 24


def find_quiet_split(img: Image.Image, axis: str, x0: int, y0: int, x1: int, y1: int) -> int:
    px = img.load()
    if axis == "y":
        lo = y0 + int((y1 - y0) * 0.36)
        hi = y0 + int((y1 - y0) * 0.64)
        best_y = (y0 + y1) // 2
        best_score = 10**9
        for y in range(lo, hi):
            ink = 0
            for x in range(x0, x1, 2):
                r, g, b = px[x, y][:3]
                if not is_near_white(r, g, b):
                    ink += 1
            if ink < best_score:
                best_score = ink
                best_y = y
        return best_y
    else:
        lo = x0 + int((x1 - x0) * 0.36)
        hi = x0 + int((x1 - x0) * 0.64)
        best_x = (x0 + x1) // 2
        best_score = 10**9
        for x in range(lo, hi):
            ink = 0
            for y in range(y0, y1, 2):
                r, g, b = px[x, y][:3]
                if not is_near_white(r, g, b):
                    ink += 1
            if ink < best_score:
                best_score = ink
                best_x = x
        return best_x


def split_sheet(img: Image.Image, layout: str) -> list[Image.Image]:
    w, h = img.size
    if layout == "1x2":
        sx = find_quiet_split(img, "x", 0, 0, w, h)
        return [img.crop((0, 0, sx, h)), img.crop((sx, 0, w, h))]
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


def fit_compound_circles(sprite: Image.Image, max_circles: int = 8) -> list[dict]:
    w, h = sprite.size
    grid = 64
    scale = grid / max(w, h)
    gw = max(12, int(round(w * scale)))
    gh = max(12, int(round(h * scale)))
    small = sprite.resize((gw, gh), Image.Resampling.BILINEAR)
    spx = small.load()

    solid = [[spx[x, y][3] > 110 for x in range(gw)] for y in range(gh)]
    total_solid = sum(1 for y in range(gh) for x in range(gw) if solid[y][x])
    if total_solid == 0:
        return [{"nx": 0.0, "ny": 0.0, "nr": 0.4}]

    # Distance from each solid pixel to nearest non-solid pixel (or outside border)
    dist = [[0.0] * gw for _ in range(gh)]
    outside = [(x, y) for y in range(gh) for x in range(gw) if not solid[y][x]]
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
    min_r = 1.9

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
        mark_r2 = (cr * 1.04) ** 2
        for yy in range(gh):
            for xx in range(gw):
                if solid[yy][xx] and (xx - cx) ** 2 + (yy - cy) ** 2 <= mark_r2:
                    covered[yy][xx] = True

        uncovered = sum(1 for y in range(gh) for x in range(gw) if solid[y][x] and not covered[y][x])
        if uncovered / total_solid < 0.055 and len(circles) >= 2:
            break

    # Foot-anchor pass: ensure slender legs at bottom left/right stand solidly on floor
    for x_lo, x_hi in ((0, gw // 2), (gw // 2, gw)):
        lowest = None
        for y in range(gh - 1, int(gh * 0.65), -1):
            for x in range(x_lo, x_hi):
                if solid[y][x] and not covered[y][x] and dist[y][x] >= 1.15:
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
                        lowest = (x, y, max(2.1, dist[y][x]))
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


def main() -> None:
    os.makedirs(SPRITES_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(DEBUG_OUT), exist_ok=True)

    colliders: dict[str, dict] = {}
    extracted: list[tuple[str, Image.Image]] = []

    for sheet in SHEETS:
        img = Image.open(sheet["path"]).convert("RGB")
        parts = split_sheet(img, sheet["layout"])
        for name, crop in zip(sheet["names"], parts):
            sprite = cutout_transparent(crop, punch_donut_hole=(name == "cat_3"))
            out_path = os.path.join(SPRITES_DIR, f"{name}.png")
            sprite.save(out_path, format="PNG", optimize=True)
            circles = fit_compound_circles(sprite)
            w, h = sprite.size
            colliders[name] = {"w": w, "h": h, "circles": circles}
            extracted.append((name, sprite))
            print(f"Extracted {name}: {w}x{h}, {len(circles)} collider circles")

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
