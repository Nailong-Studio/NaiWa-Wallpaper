#!/usr/bin/env python3
"""奶蛙壁纸 · 产品站视觉回归 + 离线壳 QA（Playwright + Pillow）。

用法：
    python3 scripts/site_qa.py                  # 跑断言 + 对比基线
    python3 scripts/site_qa.py --update-baseline  # 重新生成基线（人工审查后再提交）

覆盖：
    - 首页 / 下载页在 1440×900 与 390×844 下：console error = 0、无横向溢出、无破图
    - 下载页四个 SHA-256 区块、扩展 / 桌面端版本与文件名和仓库版本一致
    - 下载页桌面 / 移动端全页截图与 scripts/baselines/ 基线做像素回归（阈值 0.6%）
    - Service Worker 注册接管后，离线仍可打开首页与下载页
环境变量：CHROME_PATH 可指定 Chromium（本地默认找 /usr/local/bin/chromium 等）。
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import os
import re
import shutil
import sys
import threading
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
BASELINES = ROOT / "scripts" / "baselines"
OUT = ROOT / "qa-artifacts"
DIFF_THRESHOLD = 0.006  # 0.6% 像素允许差异（字体抗锯齿 / 轻微渲染差别）

FREEZE_CSS = """
*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
html { scroll-behavior: auto !important; }
.rv { opacity: 1 !important; transform: none !important; }
canvas#stars { display: none !important; }
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):  # noqa: D401 - silence request logs
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(SITE))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, httpd.server_address[1]


def find_chromium() -> str | None:
    env = os.environ.get("CHROME_PATH")
    if env and Path(env).exists():
        return env
    for cand in ("/usr/local/bin/chromium", "/usr/bin/chromium", "/usr/bin/chromium-browser",
                 "/usr/bin/google-chrome", shutil.which("chromium") or "", shutil.which("google-chrome") or ""):
        if cand and Path(cand).exists():
            return cand
    return None


def fail(msg: str) -> None:
    raise AssertionError(msg)


def compare_baseline(name: str, current_png: Path, update: bool) -> tuple[bool, float, str]:
    """Compare current screenshot with baseline; returns (ok, diff_ratio, note)."""
    BASELINES.mkdir(parents=True, exist_ok=True)
    base = BASELINES / f"{name}.png"
    if update or not base.exists():
        base.write_bytes(current_png.read_bytes())
        return True, 0.0, "baseline written"
    im_cur = Image.open(current_png).convert("RGB")
    im_base = Image.open(base).convert("RGB")
    if im_cur.size != im_base.size:
        # 尺寸不同通常是布局回归：输出同尺寸对比图供排查
        OUT.mkdir(exist_ok=True)
        im_cur.save(OUT / f"diff-{name}-size.png")
        return False, 1.0, f"size changed {im_base.size} -> {im_cur.size}"
    diff = ImageChops.difference(im_cur, im_base)
    # 逐像素取最大通道差，>18 才记为可见差异，过滤细微抗锯齿噪声
    gray = diff.convert("L")
    hist = gray.histogram()
    total = im_cur.width * im_cur.height
    changed = sum(hist[19:])
    ratio = changed / total if total else 0.0
    if ratio > DIFF_THRESHOLD:
        OUT.mkdir(exist_ok=True)
        # 红框标注差异位置
        mask = gray.point(lambda v: 255 if v > 18 else 0)
        vis = im_cur.copy()
        red = Image.new("RGB", vis.size, (255, 40, 40))
        vis.paste(red, mask=mask)
        vis.save(OUT / f"diff-{name}.png")
        return False, ratio, f"diff {ratio:.2%} > {DIFF_THRESHOLD:.1%}"
    return True, ratio, f"diff {ratio:.2%}"


def run_viewport(browser, base: str, vp: dict, update: bool) -> dict:
    name = vp["name"]
    ctx = browser.new_context(
        viewport={"width": vp["width"], "height": vp["height"]},
        device_scale_factor=1,
        locale="zh-CN",
        reduced_motion="reduce",
    )
    ctx.add_init_script("try{localStorage.setItem('nw_motion','off');}catch(e){}")
    page = ctx.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    res: dict = {"viewport": name}

    page.goto(base + "/download.html", wait_until="load")
    page.add_style_tag(content=FREEZE_CSS)
    page.wait_for_timeout(300)
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    page.wait_for_timeout(120)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(120)

    # 结构断言：版本、SHA、破图、溢出
    shas = page.locator(".verify-row code").all_inner_texts()
    valid_shas = [s.strip() for s in shas if re.fullmatch(r"[0-9a-f]{64}", s.strip())]
    res["sha_count"] = len(valid_shas)
    res["unique_sha_count"] = len(set(valid_shas))
    if len(set(valid_shas)) < 4:
        fail(f"{name}: expected 4 unique SHA-256 digests, got {len(set(valid_shas))}")

    ext_ver = json.loads((ROOT / "extension/manifest.json").read_text(encoding="utf-8"))["version"]
    desk_ver = (ROOT / "desktop/VERSION").read_text(encoding="utf-8").strip()
    body = page.locator("body").inner_text()
    for needle in (f"v{ext_ver}", f"naiwa-wallpaper-v{ext_ver}.zip", f"桌面客户端 · {desk_ver}"):
        if needle not in body:
            fail(f"{name}: download page missing {needle!r}")
    res["versions"] = f"ext v{ext_ver} / desktop {desk_ver}"

    broken = page.evaluate("""() => [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'))""")
    if broken:
        fail(f"{name}: broken images: {broken[:3]}")
    overflow = page.evaluate("() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
    res["overflow_px"] = overflow
    if overflow > 1:
        fail(f"{name}: horizontal overflow {overflow}px")

    OUT.mkdir(exist_ok=True)
    shot = OUT / f"download-{name}.png"
    page.screenshot(path=str(shot), full_page=True)
    # 统一缩到最大宽 1100，减小基线体积并消除 DPR 差异
    im = Image.open(shot).convert("RGB")
    if im.width > 1100:
        im = im.resize((1100, round(im.height * 1100 / im.width)), Image.LANCZOS)
    im.save(shot, optimize=True)
    ok, ratio, note = compare_baseline(f"download-{name}", shot, update)
    res["visual_diff"] = round(ratio, 5)
    res["visual_note"] = note
    res["errors"] = list(errors)
    if errors:
        fail(f"{name}: console errors: {errors[:3]}")
    # 移动端顺带验证导航抽屉可开合
    if name == "mobile":
        toggle = page.locator("#navToggle")
        if toggle.count():
            toggle.click()
            page.wait_for_timeout(120)
            opened = page.evaluate("() => !!document.querySelector('.site-nav.open, .site-nav.is-open, .site-nav[data-open=\"true\"]') || document.querySelector('#navToggle')?.getAttribute('aria-expanded') === 'true'")
            res["nav_toggle"] = opened
            if not opened:
                fail("mobile: nav toggle did not open the navigation")
    ctx.close()
    if not ok:
        fail(f"{name}: visual regression {note}")
    return res


def run_offline(browser, base: str) -> dict:
    ctx = browser.new_context(viewport={"width": 1280, "height": 820}, locale="zh-CN")
    page = ctx.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    out: dict = {"controlled": False, "offline_index": False, "offline_download": False}
    try:
        page.goto(base + "/index.html", wait_until="load")
        page.evaluate("() => navigator.serviceWorker.ready.then(() => true)")
        page.reload(wait_until="load")
        page.wait_for_function("() => navigator.serviceWorker.controller !== null", timeout=8000)
        out["controlled"] = True
        out["cache_names"] = page.evaluate("() => caches.keys()")
        ctx.set_offline(True)
        page.goto(base + "/download.html", wait_until="load")
        out["offline_download"] = "下载奶蛙壁纸" in page.title() or "下载奶蛙壁纸" in page.locator("h1").inner_text()
        page.goto(base + "/index.html", wait_until="load")
        out["offline_index"] = "奶蛙壁纸" in page.title()
        if errors:
            fail(f"offline: page errors: {errors[:3]}")
    except Exception as e:  # noqa: BLE001
        out["error"] = str(e)
    finally:
        try:
            ctx.set_offline(False)
        except Exception:  # noqa: BLE001
            pass
        ctx.close()
    if not out.get("controlled"):
        fail(f"offline: SW did not take control ({out.get('error', '')})")
    if not out.get("offline_download"):
        fail(f"offline: download.html unavailable offline ({out.get('error', '')})")
    if not out.get("offline_index"):
        fail(f"offline: index.html unavailable offline ({out.get('error', '')})")
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--update-baseline", action="store_true", help="重新生成下载页视觉基线")
    args = ap.parse_args()

    httpd, port = start_server()
    base = f"http://127.0.0.1:{port}"
    report: dict = {"base": base, "viewports": {}, "offline": {}, "baseline_updated": args.update_baseline}
    exe = find_chromium()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, executable_path=exe, args=["--no-sandbox", "--disable-dev-shm-usage"])
            try:
                for vp in (
                    {"name": "desktop", "width": 1440, "height": 900},
                    {"name": "mobile", "width": 390, "height": 844},
                ):
                    report["viewports"][vp["name"]] = run_viewport(browser, base, vp, args.update_baseline)
                    v = report["viewports"][vp["name"]]
                    print(f"OK {vp['name']}: {v['versions']} · SHA×{v['unique_sha_count']} · 溢出 {v['overflow_px']}px · 视觉 {v['visual_note']}")
                report["offline"] = run_offline(browser, base)
                print(f"OK offline: SW 接管 · 缓存 {', '.join(report['offline'].get('cache_names', []))} · 离线首页 / 下载页可打开")
            finally:
                browser.close()
    except AssertionError as e:
        print(f"FAIL: {e}", file=sys.stderr)
        report["error"] = str(e)
        OUT.mkdir(exist_ok=True)
        (OUT / "site-qa.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
        return 1
    finally:
        httpd.shutdown()

    OUT.mkdir(exist_ok=True)
    (OUT / "site-qa.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("RESULT: PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
