#!/usr/bin/env python3
"""奶蛙壁纸（NaiWa Wallpaper）仓库门禁：壁纸软件仓只放壁纸软件。

用法：python3 scripts/check_repo.py
检查：目录结构、旧素材库残留、版本号、扩展 / 桌面端子项目、落地页链接、无外部 CDN。
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

from bs4 import BeautifulSoup

ROOT = pathlib.Path(__file__).resolve().parent.parent


class Report:
    def __init__(self) -> None:
        self.sections: list[tuple[str, list[str]]] = []

    def section(self, name: str):
        problems: list[str] = []
        self.sections.append((name, problems))
        return problems

    def failed(self) -> bool:
        return any(p for _, p in self.sections)

    def render(self) -> None:
        for name, problems in self.sections:
            if problems:
                print(f"FAIL {name}")
                for p in problems:
                    print(f"  - {p}")
            else:
                print(f"OK   {name}")


def fail(problems: list[str], cond: bool, msg: str) -> None:
    if not cond:
        problems.append(msg)


def main() -> int:
    rep = Report()
    p = rep.section("structure")
    required = [
        "VERSION", "CHANGELOG.md", "README.md", "README.zh-CN.md", "LICENSE",
        "CONTRIBUTING.md", "SECURITY.md", "scripts/check_repo.py",
        "desktop/VERSION", "desktop/CHANGELOG.md", "desktop/src/NaiWaWallpaper.csproj",
        "desktop/README.md",
        "extension/manifest.json", "extension/newtab.html", "extension/wallpapers/list.json",
        "extension/scripts/build_site.py", "extension/scripts/check_page_contract.py",
        "site/index.html", "site/sw.js", "site/_headers",
        "scripts/site_qa.py", "scripts/extension_qa.py", "scripts/baselines/download-desktop.png", "scripts/baselines/download-mobile.png",
        ".github/workflows/check.yml", ".github/workflows/landing.yml", ".github/workflows/extension.yml",
    ]
    for f in required:
        fail(p, (ROOT / f).exists(), f"missing {f}")

    p = rep.section("asset warehouse fully moved out")
    legacy = ["classic", "thumbs", "art", "emotes", "poses", "poses-wall", "pet", "hd", "4k",
              "mobile", "frames", "videos", "fan-videos", "audio", "laugh-gallery",
              "assets.json", "index.html", "collection.html", "history.html", "today.html",
              "zones.html", "take.html", "404.html"]
    for f in legacy:
        fail(p, not (ROOT / f).exists(), f"legacy asset-warehouse path still present: {f}")

    p = rep.section("versions")
    ver = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
    fail(p, bool(re.fullmatch(r"v\d+\.\d+\.\d+", ver)), f"bad VERSION {ver!r}")
    cl = (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
    fail(p, f"## {ver}" in cl, f"CHANGELOG missing heading ## {ver}")
    ext_manifest = json.loads((ROOT / "extension/manifest.json").read_text(encoding="utf-8"))
    ext_ver = ext_manifest.get("version", "")
    fail(p, f"v{ext_ver}" in (ROOT / "extension/CHANGELOG.md").read_text(encoding="utf-8"),
         f"extension CHANGELOG missing v{ext_ver}")
    desk_ver = (ROOT / "desktop/VERSION").read_text(encoding="utf-8").strip()
    desk_changelog = (ROOT / "desktop/CHANGELOG.md").read_text(encoding="utf-8")
    fail(p, f"## {desk_ver}" in desk_changelog, f"desktop CHANGELOG missing ## {desk_ver}")

    # 桌面端 / 扩展 / 站点：版本号、首个变更日志标题、README 表格三处必须一致
    sw_src = (ROOT / "site/sw.js").read_text(encoding="utf-8") if (ROOT / "site/sw.js").exists() else ""
    fail(p, f"const VERSION = 'nw-site-{ver}'" in sw_src,
         f"site/sw.js VERSION must be nw-site-{ver}")
    fail(p, "serviceWorker.register('sw.js')" in (ROOT / "site/assets/js/site.js").read_text(encoding="utf-8"),
         "site/assets/js/site.js should register sw.js")
    versions = [
        ("site", ver, (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")),
        ("extension", f"v{ext_ver}", (ROOT / "extension/CHANGELOG.md").read_text(encoding="utf-8")),
        ("desktop", desk_ver, desk_changelog),
    ]
    for label, cur, log in versions:
        first = next((line.strip() for line in log.splitlines() if line.startswith("## ")), "")
        pat = re.compile(r"^## " + re.escape(cur) + r"（\d{4}-\d{2}-\d{2}）")
        fail(p, bool(pat.match(first)), f"{label} CHANGELOG first heading should be '## {cur}（YYYY-MM-DD）', got {first!r}")
    desk_num = desk_ver.lstrip("v")
    csproj = (ROOT / "desktop/src/NaiWaWallpaper.csproj").read_text(encoding="utf-8")
    fail(p, f"<Version>{desk_num}</Version>" in csproj,
         f"desktop csproj <Version> must be {desk_num}")
    desk_readme = (ROOT / "desktop/README.md").read_text(encoding="utf-8")
    fail(p, f"`{desk_ver}`" in desk_readme, f"desktop/README.md should mention {desk_ver}")
    for fn in ("README.md", "README.zh-CN.md"):
        rd = (ROOT / fn).read_text(encoding="utf-8")
        rows = {"site/": ver, "extension/": f"v{ext_ver}", "desktop/": desk_ver}
        for needle, want in rows.items():
            line = next((ln for ln in rd.splitlines() if "|" in ln and f"`{needle}`" in ln), "")
            fail(p, want in line, f"{fn} table row for {needle} should show {want}")
        fail(p, f"naiwa-wallpaper-v{ext_ver}.zip" in rd,
             f"{fn} should link the v{ext_ver} extension zip")

    p = rep.section("extension inventory")
    wl = json.loads((ROOT / "extension/wallpapers/list.json").read_text(encoding="utf-8"))
    fail(p, len(wl) == 135, f"expected 135 wallpapers in list.json, got {len(wl)}")
    missing = [x["file"] for x in wl if not (ROOT / "extension" / x["file"]).is_file()]
    fail(p, not missing, f"{len(missing)} wallpapers missing on disk, e.g. {missing[:1]}")
    fail(p, ext_manifest.get("manifest_version") == 3, "extension manifest_version must be 3")

    p = rep.section("landing page & download page")
    site_dir = ROOT / "site"
    for f in ["index.html", "download.html", "404.html", "manifest.webmanifest", "robots.txt", "sitemap.xml",
              "assets/css/site.css", "assets/js/site.js", "assets/js/stars.js", "assets/wallpapers.json",
              "assets/vendor/glightbox/glightbox.min.js", "assets/vendor/glightbox/glightbox.min.css", "assets/vendor/glightbox/LICENSE.md",
              "assets/ext-newtab.webp", "assets/ext-settings.webp", "assets/desktop-preview.webp",
              "assets/desktop-bg.webp", "assets/mf-logo.webp"]:
        fail(p, (site_dir / f).is_file(), f"missing site/{f}")

    banned = ("fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net", "unpkg.com")
    pages = sorted(site_dir.glob("*.html"))
    # BeautifulSoup 解析 HTML 属性：同时覆盖单引号、srcset / data-src、poster 与页内 #锚点，
    # 比只扫双引号 href/src 的正则更完整（而且不会把 JS 字符串里的 href= 当成链接）。
    soups: dict[str, BeautifulSoup] = {}
    for page in pages:
        html = page.read_text(encoding="utf-8")
        soup = soups[page.name] = BeautifulSoup(html, "html.parser")
        for b in banned:
            fail(p, b not in html, f"site/{page.name} references {b}")
        ids = {tag.get("id") for tag in soup.find_all(id=True)}
        refs: list[tuple[str, str]] = []
        for tag in soup.find_all(True):
            for attr in ("href", "src", "poster", "data-src"):
                val = tag.get(attr)
                if isinstance(val, str):
                    refs.append((attr, val))
            for attr in ("srcset", "data-srcset"):
                val = tag.get(attr)
                if isinstance(val, str):
                    refs.extend(("srcset", part.strip().split()[0]) for part in val.split(",") if part.strip())
        for attr, target in refs:
            if target.startswith(("http://", "https://", "mailto:", "data:", "javascript:", "tel:")):
                continue
            if target.startswith("#"):
                frag = target[1:]
                if frag and frag not in ids:
                    fail(p, False, f"site/{page.name} broken in-page anchor {target}")
                continue
            url, _, frag = target.partition("#")
            clean = url.split("?", 1)[0]
            if not clean:
                continue
            dest = site_dir / clean
            fail(p, dest.exists(), f"site/{page.name} broken local link {target} ({attr})")
            # 跨页 #fragment 也核对目标页 id
            if frag and dest.is_file() and dest.suffix == ".html":
                target_soup = soups.get(dest.name)
                if target_soup is None:
                    target_soup = soups[dest.name] = BeautifulSoup(dest.read_text(encoding="utf-8"), "html.parser")
                target_ids = {tag.get("id") for tag in target_soup.find_all(id=True)}
                fail(p, frag in target_ids, f"site/{page.name} broken cross-page anchor {target}")

    index = (site_dir / "index.html").read_text(encoding="utf-8")
    download = (site_dir / "download.html").read_text(encoding="utf-8")
    fail(p, "download.html" in index, "site/index.html should link to download.html")
    fail(p, ("naiwa-verse.pages.dev" in index or "NaiWa-Verse" in index), "site/index.html should link to NaiWa-Verse")
    fail(p, "chrome" in index.lower() and "edge" in index.lower(), "site/index.html should name Chrome / Edge")
    fail(p, "assets/ext-newtab.webp" in index, "site/index.html should show the real extension screenshot")
    fail(p, "assets/desktop-preview.webp" in index, "site/index.html should show the real desktop screenshot")
    for needle in ['id="deskBg"', 'id="dsList"', 'id="navToggle"', 'assets/vendor/glightbox/glightbox.min.js', 'application/ld+json', 'id="wallLoading"', 'class="skip-link"', 'id="main-content"', 'nw-ready']:
        fail(p, needle in index, f"site/index.html missing interactive element {needle!r}")
    for needle in ['id="navToggle"', 'aria-controls="siteNav"', 'class="skip-link"', 'id="main-content"', 'nw-ready']:
        fail(p, needle in download, f"site/download.html missing {needle!r}")
    fail(p, "extension/CHANGELOG.md" in download, "site/download.html should link extension changelog")
    fail(p, "desktop/CHANGELOG.md" in download, "site/download.html should link desktop changelog")

    ext_ver = ext_manifest.get("version", "")
    desk_num = desk_ver.lstrip("v")
    desk_tag = f"desktop-{desk_ver}" if desk_ver.startswith("v") else f"desktop-v{desk_ver}"
    for needle in [
        f"naiwa-wallpaper-v{ext_ver}.zip",
        f"{desk_tag}/NaiWaWallpaper-{desk_num}-win-x64.zip",
        f"{desk_tag}/NaiWaWallpaper-{desk_num}-linux-x64.zip",
        f"{desk_tag}/NaiWaWallpaper-{desk_num}-source.zip",
        "SHA-256", "chrome://extensions", "edge://extensions", "设为桌面壁纸",
    ]:
        fail(p, needle in download, f"site/download.html missing {needle!r}")
    shas = re.findall(r"\b[0-9a-f]{64}\b", download)
    fail(p, len(shas) >= 4, f"site/download.html should list at least 4 SHA-256 digests, got {len(shas)}")
    # 站点副本 site/dist 只能留当前版本的扩展 zip，且内容与 extension/dist 构建产物一致
    if (ROOT / "extension/dist").exists():
        built = sorted((ROOT / "extension/dist").glob("naiwa-wallpaper-v*.zip"))
        mirror = sorted((ROOT / "site/dist").glob("*.zip")) if (ROOT / "site/dist").exists() else []
        fail(p, [x.name for x in mirror] == [f"naiwa-wallpaper-v{ext_ver}.zip"],
             f"site/dist should contain only naiwa-wallpaper-v{ext_ver}.zip, got {[x.name for x in mirror]}")
        if built and mirror:
            import hashlib
            fail(p, hashlib.sha256(built[0].read_bytes()).hexdigest() == hashlib.sha256(mirror[0].read_bytes()).hexdigest(),
                 "site/dist extension zip is out of date with extension/dist build")

    wall_json = json.loads((site_dir / "assets/wallpapers.json").read_text(encoding="utf-8"))
    fail(p, len(wall_json) == 18, f"site wallpapers.json expected 18 preview items, got {len(wall_json)}")
    for item in wall_json:
        for field in ("thumb", "full"):
            fail(p, (site_dir / item[field]).is_file(), f"site wallpaper asset missing: {item[field]}")
    for c in ("desktop", "vertical", "square", "4k"):
        fail(p, any(x.get("cat") == c for x in wall_json), f"site wallpapers.json missing category {c}")

    rep.render()
    print("\nRESULT:", "FAIL" if rep.failed() else "PASS")
    return 1 if rep.failed() else 0


if __name__ == "__main__":
    sys.exit(main())
