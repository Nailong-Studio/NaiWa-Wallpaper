#!/usr/bin/env python3
"""新标签页预览（extension/index.html）的交互与无障碍回归。

在本地 HTTP 服务上加载 build_site.py 生成的预览页，用 Playwright 验证：
- 无 console / page error，壁纸清单与首屏能够正常加载；
- 所有按钮都有可访问名称，关闭的设置面板 inert 且 Tab 不会进入；
- 设置面板用键盘打开 / Esc 关闭 / 焦点回到触发按钮，面板内空格键不会触发换壁纸；
- 空格换壁纸、F 收藏快捷键在非交互焦点下仍然有效；
- 下载壁纸按真实格式给出 .webp 扩展名；
- 收藏按钮生成可聚焦的「应用」按钮与带名称的移除按钮。
"""
from __future__ import annotations

import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
EXTENSION = ROOT / "extension"
sys.path.insert(0, str(ROOT / "scripts"))
from site_qa import find_chromium  # noqa: E402


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def start_server():
    handler = partial(QuietHandler, directory=str(EXTENSION))
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}"


def fail(msg: str):
    raise AssertionError(msg)


def main() -> int:
    httpd, base = start_server()
    errors: list[str] = []
    try:
        exe = find_chromium()
        with sync_playwright() as pw:
            args = ["--no-sandbox", "--disable-dev-shm-usage"]
            browser = pw.chromium.launch(headless=True, executable_path=exe, args=args) if exe else pw.chromium.launch(headless=True, args=args)
            ctx = browser.new_context(viewport={"width": 1280, "height": 800}, locale="zh-CN")
            page = ctx.new_page()
            page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            page.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
            page.goto(base + "/index.html", wait_until="load")
            page.wait_for_function("() => document.querySelector('#credit').textContent.trim().length > 0", timeout=8000)
            page.wait_for_timeout(300)
            if errors:
                fail(f"load errors: {errors[:3]}")
            if "奶蛙" not in page.text_content("#credit"):
                fail("initial wallpaper credit missing")

            unnamed = page.evaluate("""() => [...document.querySelectorAll('button')]
                .filter(b => !(b.getAttribute('aria-label') || '').trim() && !b.textContent.trim())
                .map(b => b.id || b.className)""")
            if unnamed:
                fail(f"buttons without accessible name: {unnamed}")

            panel = page.locator("#panel")
            if not panel.evaluate("e => e.inert && e.getAttribute('aria-hidden') === 'true'"):
                fail("closed settings panel should be inert and aria-hidden")
            if page.get_attribute("#btn-settings", "aria-expanded") != "false":
                fail("settings button should start with aria-expanded=false")

            # 关闭状态 Tab 顺序：设置按钮之后不能落进屏幕外的面板
            page.focus("#btn-settings")
            page.keyboard.press("Tab")
            inside = page.evaluate("() => !!document.activeElement.closest('#panel')")
            if inside:
                fail("Tab from settings skipped into the hidden panel")

            # 键盘打开设置 → 焦点入面板 → Esc 关闭 → 焦点回设置按钮
            page.focus("#btn-settings")
            page.keyboard.press("Enter")
            page.wait_for_timeout(350)
            if "open" not in (page.get_attribute("#panel", "class") or ""):
                fail("settings panel did not open")
            if page.evaluate("() => document.querySelector('#panel').inert"):
                fail("open panel should not be inert")
            if page.get_attribute("#btn-settings", "aria-expanded") != "true":
                fail("settings button should report aria-expanded=true")
            if page.evaluate("() => document.activeElement.id") != "btn-close":
                fail("opening the panel should move focus to its close button")
            page.keyboard.press("Escape")
            page.wait_for_timeout(350)
            if "open" in (page.get_attribute("#panel", "class") or ""):
                fail("Escape did not close the settings panel")
            if page.evaluate("() => document.activeElement.id") != "btn-settings":
                fail("closing the panel should restore focus to the settings button")

            # 空格在按钮上走原生 click，而不是被全局快捷键劫持
            page.focus("#btn-settings")
            page.keyboard.press("Enter")
            page.wait_for_timeout(350)
            page.focus("#btn-close")
            page.keyboard.press("Space")
            page.wait_for_timeout(350)
            if "open" in (page.get_attribute("#panel", "class") or ""):
                fail("Space on the close button was hijacked by the wallpaper shortcut")

            # 空白处 F 收藏、Space 换一张仍可用
            page.mouse.click(640, 420)
            page.keyboard.press("f")
            page.wait_for_timeout(300)
            if "faved" not in (page.get_attribute("#btn-fav", "class") or ""):
                fail("F shortcut did not favorite the current wallpaper")
            page.wait_for_timeout(100)
            fav_open = page.locator("#fav-grid .fav-open")
            if fav_open.count() != 1 or not (fav_open.first.get_attribute("aria-label") or "").startswith("应用收藏壁纸"):
                fail("favorite entry should expose a named apply button")
            fav_del = page.locator("#fav-grid .fav-del")
            if not (fav_del.first.get_attribute("aria-label") or "").startswith("移除收藏"):
                fail("favorite remove button should have an accessible name")

            credit_before = page.text_content("#credit")
            with page.expect_download(timeout=8000) as dl_info:
                page.locator("#btn-download").click()
            dl = dl_info.value
            if not dl.suggested_filename.endswith(".webp"):
                fail(f"download filename should use the real .webp extension, got {dl.suggested_filename}")
            page.evaluate("() => document.activeElement && document.activeElement.blur()")
            page.keyboard.press("Space")
            page.wait_for_function("(prev) => document.querySelector('#credit').textContent !== prev", arg=credit_before, timeout=8000)

            ctx.close()
            browser.close()
    except Exception as exc:  # noqa: BLE001
        print(f"FAIL: {exc}", file=sys.stderr)
        return 1
    finally:
        httpd.shutdown()
    print("PASS: extension newtab preview · a11y names · inert panel · shortcuts · webp download")
    return 0


if __name__ == "__main__":
    sys.exit(main())
