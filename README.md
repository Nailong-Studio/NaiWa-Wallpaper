# NaiWa Wallpaper · 奶蛙壁纸

**Wallpaper software: a Windows/Linux desktop client and a browser new-tab extension. Each bundles 135 NaiWa wallpapers — offline-first, no tracking, no account.**

[![Landing](https://img.shields.io/badge/landing-naiwawallpaper.pages.dev-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://naiwawallpaper.pages.dev/)
[![Extension preview](https://img.shields.io/badge/extension%20preview-naiwa--wallpaper.pages.dev-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://naiwa-wallpaper.pages.dev/)
[![Universe](https://img.shields.io/badge/assets-NaiWa%20Verse-FFD700?style=for-the-badge)](https://github.com/NaiwaStudio/NaiWa-Verse)
[![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](LICENSE)

**English** · [简体中文](README.zh-CN.md)

---

## What this is

This repository is **only the wallpaper software**. All 2,262 archived items, the origin chronicle and the provenance ledger live in **[NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse)**.

| Product | Where | Version | What |
| --- | --- | --- | --- |
| **Desktop client** | `desktop/` | v0.1.1 | Windows 10/11 & Linux; 135 bundled wallpapers, filters, set-as-wallpaper, favourites, shuffle, timed rotation |
| **New-tab extension** | `extension/` | v1.7.8 | Chrome/Edge Manifest V3; clock, greeting, search box, 135 bundled wallpapers |
| **Product site + download page** | `site/` | v1.4.5 | First screen is a full-width browser frame with the live new-tab extension embedded and interactive; 18-wallpaper lightbox wall, and a dedicated `download.html` with four direct files, install steps and SHA-256; Cloudflare Pages `naiwawallpaper` |

> The browser extension lives in `extension/`; all assets and `assets.json` live in `NaiWa-Verse`.

## Download

- **Download page (recommended)**: <https://naiwawallpaper.pages.dev/download> — extension zip, Windows x64, Linux x64 and source zip with direct links, sizes, SHA-256 and install steps.
- Product site: <https://naiwawallpaper.pages.dev/> — live browser preview, desktop-in-use scene and wallpaper wall.
- Desktop release: [desktop-v0.1.1](https://github.com/NaiwaStudio/NaiWa-Wallpaper/releases/tag/desktop-v0.1.1)
- Extension: [live preview](https://naiwa-wallpaper.pages.dev/) · [offline zip v1.7.8](https://naiwa-wallpaper.pages.dev/dist/naiwa-wallpaper-v1.7.8.zip)
- All assets & provenance: [NaiWa-Verse](https://naiwa-verse.pages.dev/)

## Verify / build locally

```bash
python3 -m pip install -r requirements-dev.txt && python3 -m playwright install chromium
python3 scripts/check_repo.py
cd extension && python3 scripts/build_site.py && python3 scripts/check_page_contract.py && cd ..
python3 scripts/site_qa.py
```

## Licence

Code MIT. Wallpapers are selected from [NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse) with per-item provenance cards. NaiWa is a fan re-creation; rights to the original character belong to the original rights holders.
