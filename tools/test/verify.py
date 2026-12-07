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
            page.wait_for_timeout(400)

            # Spawn a few cute cats of different shapes & traits so we can inspect visual quality!
            page.evaluate("""() => {
                const g = window.__nekopile;
                g.spawn(0, 120, 320, ['friendly']);
                g.spawn(1, 210, 320, []);
                g.spawn(2, 165, 250, ['barky']);
                g.spawn(4, 180, 190, []); // ながねこ (capsule)
                g.spawn(6, 255, 240, ['sleepy']); // ぺるしゃ (fluffy)
                g.spawn(3, 90, 220, ['crated']); // みけ in cardboard box
                g.step(1/60, 110);
            }""")
            page.wait_for_timeout(200)
            page.screenshot(path=os.path.join(SHOTS, "pc_sunny.png"))

            # Test merge
            before = page.evaluate("window.__nekopile.state()")
            page.evaluate("""() => {
                const g = window.__nekopile;
                g.spawn(0, 180, 110, ['show', 'extragood']);
                g.spawn(0, 184, 95, []);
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
            mpage.wait_for_timeout(300)
            mpage.evaluate("""() => {
                const g = window.__nekopile;
                g.setPalette('sunny');
                g.spawn(0, 120, 320, ['friendly']);
                g.spawn(4, 180, 260, []);
                g.spawn(6, 250, 300, []);
                g.spawn(3, 95, 240, ['crated']);
                g.step(1/60, 100);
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
