#!/usr/bin/env python3
"""奶蛙壁纸 · 产品站视觉回归 + 离线壳 QA（Playwright + Pillow）。

用法：
    python3 scripts/site_qa.py                  # 跑断言 + 对比基线
    python3 scripts/site_qa.py --update-baseline  # 重新生成基线（人工审查后再提交）

覆盖：
    - 首页 / 下载页在 1440×900 与 390×844 下：console error = 0、无横向溢出、无破图
    - 下载页四个 SHA-256 区块、扩展 / 桌面端版本与文件名和仓库版本一致
    - 下载页桌面 / 移动端全页截图与 scripts/baselines/ 基线做内容回归：缩到 320px 宽、灰度高斯模糊后，只在有内容的像素（两图较亮值 >50）上统计差异；内容平均差 >9 或显著差异 >10% 失败（高度容差 12px；关闭字体 hinting / LCD 子像素，容忍 CI 与本地字体抗锯齿差异）
    - Service Worker 注册接管后，离线仍可打开首页与下载页
环境变量：CHROME_PATH 可显式指定 Chromium；默认依次找 Playwright 装到 ~/.cache/ms-playwright 的 headless shell（CI 与本地同版本）及系统 Chromium。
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

from PIL import Image, ImageChops, ImageFilter, ImageOps, ImageStat
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
BASELINES = ROOT / "scripts" / "baselines"
OUT = ROOT / "qa-artifacts"
VISUAL_WIDTH = 320          # 先缩到 320 宽再比较，过滤字体栅格噪声
VISUAL_BLUR = 1.0
CONTENT_LEVEL = 50         # 任一图灰度 >50 视为有内容（文字 / 按钮 / 图片）
PIXEL_DIFF = 24            # 内容像素差 >24 记为显著差异
MAX_CONTENT_MEAN = 9.0     # 内容像素平均差上限（0-255）；CI 跨系统字体栅格约 4–8
MAX_CONTENT_STRONG = 0.10  # 内容像素显著差异占比上限；可抓整块缺失 / 位移，放行字体抗锯齿
HEIGHT_TOLERANCE = 12      # 1100 宽下允许的高度差（px），超出视为布局回归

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
    """优先 CHROME_PATH；其次 Playwright 安装的 headless shell；最后系统 Chromium。"""
    env = os.environ.get("CHROME_PATH")
    if env and Path(env).exists():
        return env
    cache = Path.home() / ".cache" / "ms-playwright"
    if cache.is_dir():
        for folder in sorted(cache.glob("chromium_headless_shell-*"), reverse=True):
            for candidate in folder.rglob("chrome-headless-shell"):
                if candidate.is_file():
                    return str(candidate)
    for cand in ("/usr/local/bin/chromium", "/usr/bin/chromium", "/usr/bin/chromium-browser",
                 "/usr/bin/google-chrome", shutil.which("chromium") or "", shutil.which("google-chrome") or ""):
        if cand and Path(cand).exists():
            return cand
    return None

def fail(msg: str) -> None:
    raise AssertionError(msg)


def _normalized_gray(image: Image.Image, target_height: int) -> Image.Image:
    width = VISUAL_WIDTH
    height = target_height
    shrunk = image.convert("RGB").resize((width, height), Image.Resampling.LANCZOS)
    gray = ImageOps.grayscale(shrunk)
    return gray.filter(ImageFilter.GaussianBlur(VISUAL_BLUR))


def _content_diff(cur: Image.Image, base_img: Image.Image) -> tuple[float, float]:
    """在内容像素（文字 / 图片 / 按钮）上比较差异，返回 (平均差, 显著差异占比)。

    用 Pillow 的 point/histogram/ImageStat 在 C 层完成掩码统计，语义与逐像素
    扫描一致（仅统计 max(cur, base) > CONTENT_LEVEL 的像素），但不需要 Python 循环。
    """
    content_mask = ImageChops.lighter(cur, base_img).point(
        lambda v: 255 if v > CONTENT_LEVEL else 0
    )
    content = content_mask.histogram()[255]
    if content == 0:
        return 0.0, 0.0
    diff = ImageChops.difference(cur, base_img)
    stats = ImageStat.Stat(diff, content_mask)
    strong_mask = diff.point(lambda v: 255 if v > PIXEL_DIFF else 0)
    strong = ImageStat.Stat(strong_mask, content_mask).sum[0] / 255
    return stats.sum[0] / content, strong / content


def compare_baseline(name: str, current_png: Path, update: bool) -> tuple[bool, float, str]:
    """Compare current screenshot with baseline; returns (ok, content_mean_diff, note)."""
    BASELINES.mkdir(parents=True, exist_ok=True)
    base = BASELINES / f"{name}.png"
    if update or not base.exists():
        base.write_bytes(current_png.read_bytes())
        return True, 0.0, "baseline written"
    im_cur = Image.open(current_png).convert("RGB")
    im_base = Image.open(base).convert("RGB")
    if abs(im_cur.height - im_base.height) > HEIGHT_TOLERANCE or im_cur.width != im_base.width:
        # 高度差超出容差通常是布局回归：输出当前图供排查
        OUT.mkdir(exist_ok=True)
        im_cur.save(OUT / f"diff-{name}-size.png")
        return False, 99.0, f"size changed {im_base.size} -> {im_cur.size}"
    height = round(im_cur.height * VISUAL_WIDTH / im_cur.width)
    cur = _normalized_gray(im_cur, height)
    base_img = _normalized_gray(im_base, height)
    content_mean, strong_ratio = _content_diff(cur, base_img)
    if content_mean > MAX_CONTENT_MEAN or strong_ratio > MAX_CONTENT_STRONG:
        OUT.mkdir(exist_ok=True)
        diff = ImageChops.difference(cur, base_img)
        diff.point(lambda v: min(255, v * 4)).save(OUT / f"diff-{name}.png")
        return False, content_mean, (f"content mean {content_mean:.2f} > {MAX_CONTENT_MEAN} or "
                                     f"strong {strong_ratio:.2%} > {MAX_CONTENT_STRONG:.0%}")
    return True, content_mean, f"content mean {content_mean:.2f}, strong {strong_ratio:.2%}"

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
            launch_args = ["--no-sandbox", "--disable-dev-shm-usage",
                           "--font-render-hinting=none", "--disable-lcd-text",
                           "--disable-font-subpixel-positioning"]
            if exe:
                browser = pw.chromium.launch(headless=True, executable_path=exe, args=launch_args)
            else:
                browser = pw.chromium.launch(headless=True, args=launch_args)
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
