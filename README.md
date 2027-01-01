<p align="center">
  <img src="readme/banner.webp" alt="NaiWa Wallpaper — 奶蛙壁纸" width="100%">
</p>

<p align="center">
  <a href="https://naiwawallpaper.pages.dev/"><img src="https://img.shields.io/badge/LANDING-naiwawallpaper.pages.dev-f6c544?style=for-the-badge&logo=cloudflare&logoColor=111111" alt="Landing page"></a>
  <a href="https://naiwa-wallpaper.pages.dev/"><img src="https://img.shields.io/badge/EXTENSION_PREVIEW-open-f6c544?style=for-the-badge&logo=googlechrome&logoColor=111111" alt="Extension preview"></a>
  <a href="https://github.com/NaiwaStudio/NaiWa-Wallpaper/releases/tag/v1.4.6"><img src="https://img.shields.io/badge/version-v1.4.6-2f6b5b?style=for-the-badge" alt="Version v1.4.6"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-3b82f6?style=for-the-badge" alt="MIT License"></a>
</p>

<p align="center">
  <b>English</b> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a>
</p>

<p align="center">
  <img src="readme/demo.gif" alt="NaiWa Wallpaper new-tab preview switching between bundled frog wallpapers" width="88%">
</p>

## Put a frog on your browser and your desktop.

**NaiWa Wallpaper** is the wallpaper software arm of Naiwa Studio: a **Chrome / Edge new-tab extension**, a **Windows 10/11 & Linux desktop client**, and a product site with direct downloads. Both apps bundle the same **135 Naiwa wallpapers** — offline-first, no account, no tracking.

- **135 wallpapers built in** — 53 landscape · 67 portrait · 13 square · 2 in 4K, all stored locally.
- **New-tab extension (Manifest V3)** — big clock, greeting, search box, Bing / random / favourites, smooth blurred-thumbnail progressive loading and true `.webp` downloads.
- **Desktop client** — filter, preview, set as wallpaper, favourite, shuffle and timed rotation on Windows and Linux.
- **Private by design** — no account, no analytics, no upload; assets and `assets.json` live in [NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse).

<p align="center">
  <a href="https://naiwawallpaper.pages.dev/download"><b>⬇️ Download from the landing page →</b></a><br>
  <a href="https://naiwa-wallpaper.pages.dev/">Try the extension live</a> · <a href="https://naiwa-wallpaper.pages.dev/dist/naiwa-wallpaper-v1.7.9.zip">Direct zip: naiwa-wallpaper-v1.7.9.zip</a> (19.1 MB)
</p>

| Product | Path | Version | Highlights |
| --- | --- | --- | --- |
| Product site + download page | `site/` | v1.4.6 | Full-width live new-tab browser frame, interactive desktop scene, 18-wallpaper lightbox wall, direct downloads + SHA-256, offline service worker |
| New-tab extension | `extension/` | v1.7.9 | Chrome / Edge MV3, 135 bundled wallpapers, clock & search, favourites, download, keyboard shortcuts, accessible settings panel |
| Desktop client | `desktop/` | v0.1.1 | Windows 10/11 & Linux (Avalonia / .NET), 135 wallpapers, filters, set-as-wallpaper, shuffle and timed rotation |

> The extension lives in `extension/`; all 2,253 archived items and provenance cards live in **[NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse)**.

| Landing page | Live new-tab preview | Desktop scene |
| --- | --- | --- |
| ![NaiWa Wallpaper landing page](readme/home.webp) | ![Full-screen new-tab preview with clock and search](readme/newtab.webp) | ![Desktop client scene on the landing page](readme/desktop.webp) |

## Download

- **Recommended**: <https://naiwawallpaper.pages.dev/download> — extension zip, Windows x64, Linux x64 and source zip, with sizes, SHA-256 and install steps.
- **Extension zip**: [naiwa-wallpaper-v1.7.9.zip](https://naiwa-wallpaper.pages.dev/dist/naiwa-wallpaper-v1.7.9.zip)
- **Desktop**: [desktop-v0.1.1 release](https://github.com/NaiwaStudio/NaiWa-Wallpaper/releases/tag/desktop-v0.1.1) — Windows x64 / Linux x64 / source zip
- **Web preview**: <https://naiwa-wallpaper.pages.dev/>

## Verify / build locally

```bash
python3 -m pip install -r requirements-dev.txt && python3 -m playwright install chromium
python3 scripts/check_repo.py
cd extension && python3 scripts/build_site.py && python3 scripts/check_page_contract.py && cd ..
python3 scripts/site_qa.py
```

CI: `check.yml` runs Ruff, the repo gate, extension page contract, landing visual regression and extension interaction QA on every push / PR; `landing.yml` and `extension.yml` deploy the site and preview to Cloudflare Pages.

## Licence

Code is **MIT**. Wallpapers are selected from [NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse) with per-item provenance cards. Naiwa is a fan re-creation of Nailong; rights to the original character belong to the original rights holders.
