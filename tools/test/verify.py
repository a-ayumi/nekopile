import os
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SHOTS = os.path.join(ROOT, "tools", "test", "shots")
os.makedirs(SHOTS, exist_ok=True)


def main():
    server = subprocess.Popen(
        ["npx", "vite", "preview", "--port", "4181", "--strictPort"],
        cwd=ROOT,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    time.sleep(1.5)
    errors = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()

            # 1. Desktop (1280x800)
            page = browser.new_page(viewport={"width": 1280, "height": 800})
            page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)

            page.goto("http://localhost:4181/", wait_until="networkidle")
            page.wait_for_function("() => window.__nekopile && window.__nekopile.spritesReady()")
            page.wait_for_timeout(200)

            # Spawn extreme silhouettes & 8x size range across the full spectrum!
            page.evaluate("""() => {
                const g = window.__nekopile;
                g.spawn(0, 48, 360, []);   // A: tiny pebble kitten (30px)
                g.spawn(1, 95, 310, []);   // 2: ultra-long noodle baguette bar
                g.spawn(3, 185, 340, []);  // 4: hollow donut ring
                g.spawn(4, 295, 310, []);  // 5: tall narrow Sphynx arch
                g.spawn(5, 130, 225, []);  // 6: flat wide Pallas pancake loaf
                g.spawn(6, 62, 165, []);   // 7: skyscraper L-shape Serval
                g.spawn(9, 250, 175, []);  // 10: 5-point X-starfish Snow Leopard
                g.spawn(11, 185, 95, []);  // Q: towering sunburst Lion
                g.step(1/60, 140);
            }""")
            page.wait_for_timeout(200)
            page.screenshot(path=os.path.join(SHOTS, "pc_sunny.png"))

            # Capture Glossary modal showing all 13 Felidae
            page.click("#btn-glossary")
            page.wait_for_timeout(300)
            page.screenshot(path=os.path.join(SHOTS, "pc_glossary.png"))
            page.click(".modal-footer button")
            page.wait_for_timeout(150)

            # Wall-clamp sanity check on giant rank 11 Lion near left wall (x = 5)
            clamp_pos = page.evaluate("""() => {
                const g = window.__nekopile;
                g.spawn(11, 5, 110, []);
                g.step(1/60, 30);
                const ents = Array.from(g.engine.entities.values());
                const last = ents[ents.length - 1];
                return { x: last.body.position.x, y: last.body.position.y };
            }""")
            print("Wall-clamp test pos:", clamp_pos)
            assert 0 < clamp_pos["x"] < 360 and 0 < clamp_pos["y"] < 440, f"Invalid clamped pos: {clamp_pos}"

            # Test merge
            before = page.evaluate("window.__nekopile.state()")
            page.evaluate("""() => {
                const g = window.__nekopile;
                g.spawn(0, 180, 90, ['show', 'extragood']);
                g.spawn(0, 184, 75, []);
                g.step(1/60, 90);
            }""")
            after = page.evaluate("window.__nekopile.state()")
            print(f"Merges: {before['totalMerges']} -> {after['totalMerges']}, Fish: {before['fish']} -> {after['fish']}, Money: {before['money']} -> {after['money']}")
            assert after["totalMerges"] > before["totalMerges"], "Merge did not trigger!"
            assert after["fish"] > before["fish"], "Fish did not increase!"

            # Test Shop modal + Berry palette
            page.evaluate("window.__nekopile.setPalette('berry'); window.__nekopile.openShop();")
            page.wait_for_timeout(250)
            page.screenshot(path=os.path.join(SHOTS, "pc_shop_berry.png"))

            # 2. Mobile Portrait (390x844)
            mpage = browser.new_page(viewport={"width": 390, "height": 844})
            mpage.on("pageerror", lambda e: errors.append(f"mobile pageerror: {e}"))
            mpage.on("console", lambda m: errors.append(f"mobile console.{m.type}: {m.text}") if m.type == "error" else None)

            mpage.goto("http://localhost:4181/", wait_until="networkidle")
            mpage.wait_for_function("() => window.__nekopile && window.__nekopile.spritesReady()")
            mpage.wait_for_timeout(200)
            mpage.evaluate("""() => {
                const g = window.__nekopile;
                g.setPalette('sunny');
                g.spawn(0, 52, 360, ['friendly']); // Tiny pebble kitten
                g.spawn(1, 145, 340, []);          // Ultra-long noodle bar
                g.spawn(2, 275, 340, []);          // Sharp onigiri triangle
                g.spawn(3, 180, 230, []);          // Hollow donut
                g.spawn(4, 92, 220, []);           // Tall narrow Sphynx arch
                g.step(1/60, 120);
            }""")
            mpage.wait_for_timeout(200)
            mpage.screenshot(path=os.path.join(SHOTS, "mobile_sunny.png"))

            # Midnight palette check
            mpage.evaluate("window.__nekopile.setPalette('midnight');")
            mpage.wait_for_timeout(200)
            mpage.screenshot(path=os.path.join(SHOTS, "mobile_midnight.png"))

            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=5)

    if errors:
        print("ERRORS FOUND:")
        for e in errors:
            print("  -", e)
        sys.exit(1)
    print("ALL VERIFY CHECKS PASSED! Screenshots saved to", SHOTS)


if __name__ == "__main__":
    main()
