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

            # Spawn rich Dogpile-style Felidae pile across monotonic sizes & silhouettes!
            page.evaluate("""() => {
                const g = window.__nekopile;
                g.spawn(0, 44, 370, []);   // A: tiny nugget pebble
                g.spawn(1, 95, 360, []);   // 2: fluffy cloud
                g.spawn(2, 148, 355, []);  // 3: tilted bean
                g.spawn(3, 215, 345, []);  // 4: hollow donut
                g.spawn(4, 295, 335, []);  // 5: chunky horseshoe arch
                g.spawn(5, 75, 250, []);   // 6: flat-bottomed dome wedge
                g.spawn(7, 175, 240, []);  // 8: leaning kidney bean
                g.spawn(8, 280, 215, []);  // 9: thick sausage log
                g.spawn(10, 115, 130, []); // J: flat-bottomed mountain block
                g.spawn(11, 245, 105, []); // Q: giant sunburst Lion
                g.step(1/60, 240);
            }""")
            page.wait_for_timeout(150)

            # Quantitative zero-jitter test: snapshot settled bodies, step 90 frames (1.5s), check delta!
            jitter = page.evaluate("""() => {
                const g = window.__nekopile;
                const before = new Map();
                for (const ent of g.engine.entities.values()) {
                    before.set(ent.id, {
                        x: ent.body.position.x,
                        y: ent.body.position.y,
                        a: ent.body.angle,
                    });
                }
                g.step(1/60, 90);
                let maxPosDelta = 0;
                let maxAngleDelta = 0;
                for (const ent of g.engine.entities.values()) {
                    const prev = before.get(ent.id);
                    if (!prev) continue;
                    const pd = Math.hypot(ent.body.position.x - prev.x, ent.body.position.y - prev.y);
                    const ad = Math.abs(ent.body.angle - prev.a);
                    if (pd > maxPosDelta) maxPosDelta = pd;
                    if (ad > maxAngleDelta) maxAngleDelta = ad;
                }
                return { count: before.size, maxPosDelta, maxAngleDelta };
            }""")
            print("Jitter check after settle:", jitter)
            assert jitter["maxPosDelta"] < 0.35, f"Pile jittering! maxPosDelta={jitter['maxPosDelta']}"
            assert jitter["maxAngleDelta"] < 0.015, f"Angle jittering! maxAngleDelta={jitter['maxAngleDelta']}"

            page.screenshot(path=os.path.join(SHOTS, "pc_sunny.png"))

            # Toggle live Matter.js convex polygon overlay & capture debug screenshot
            page.evaluate("window.__nekopile.setDebugColliders(true);")
            page.wait_for_timeout(100)
            page.screenshot(path=os.path.join(SHOTS, "pc_colliders_debug.png"))
            page.evaluate("window.__nekopile.setDebugColliders(false);")

            # Capture Glossary modal showing all 13 Felidae
            page.click("#btn-glossary")
            page.wait_for_timeout(300)
            page.screenshot(path=os.path.join(SHOTS, "pc_glossary.png"))
            page.click(".modal-footer button")
            page.wait_for_timeout(150)

            # Isolated wall-clamp & merge checks
            page.evaluate("window.__nekopile.engine.newRun();")
            clamp_pos = page.evaluate("""() => {
                const g = window.__nekopile;
                g.spawn(11, 5, 110, []);
                g.step(1/60, 30);
                const ents = Array.from(g.engine.entities.values());
                const last = ents[ents.length - 1];
                return {
                    x: last.body.position.x,
                    y: last.body.position.y,
                    minX: last.body.bounds.min.x,
                    maxX: last.body.bounds.max.x,
                };
            }""")
            print("Wall-clamp test pos:", clamp_pos)
            assert clamp_pos["minX"] >= 0 and clamp_pos["maxX"] <= 360, f"Clipped wall bounds: {clamp_pos}"

            # Test merge on settled twins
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
                g.spawn(1, 118, 355, []);          // Fluffy cloud
                g.spawn(2, 195, 345, []);          // Tilted bean
                g.spawn(3, 285, 335, []);          // Hollow donut
                g.spawn(4, 155, 220, []);          // Chunky horseshoe arch
                g.step(1/60, 180);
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
