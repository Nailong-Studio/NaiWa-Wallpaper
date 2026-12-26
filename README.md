# NaiWa Wallpaper · 奶蛙壁纸

**Wallpaper software: a Windows/Linux desktop client and a browser new-tab extension. Each bundles 205 NaiWa wallpapers — offline-first, no tracking, no account.**

[![Landing](https://img.shields.io/badge/landing-nailoong--wallpaper.pages.dev-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://nailoong-wallpaper.pages.dev/)
[![Extension preview](https://img.shields.io/badge/extension%20preview-naiwa--wallpaper.pages.dev-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://naiwa-wallpaper.pages.dev/)
[![Universe](https://img.shields.io/badge/assets-NaiWa%20Verse-FFD700?style=for-the-badge)](https://github.com/Nailong-Studio/NaiWa-Verse)
[![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](LICENSE)

**English** · [简体中文](README.zh-CN.md)

---

## What this is

This repository is **only the wallpaper software**. All 408 source assets, the origin chronicle and the provenance ledger moved to **[NaiWa-Verse](https://github.com/Nailong-Studio/NaiWa-Verse)**.

| Product | Where | Version | What |
| --- | --- | --- | --- |
| **Desktop client** | `desktop/` | v0.0.3 | Windows 10/11 & Linux; 205 bundled wallpapers, filters, set-as-wallpaper, favourites, shuffle, timed rotation |
| **New-tab extension** | `extension/` | v1.7.6 | Chrome/Edge Manifest V3; clock, greeting, search box, 205 bundled wallpapers |
| **Landing page** | `site/` | — | Deployed to Cloudflare Pages project `nailoong-wallpaper` |

> The former `NaiWa-NewTab` repository is now `extension/` in this repo. The old asset-warehouse site and `assets.json` live in `NaiWa-Verse`.

## Download

- Desktop: [desktop-v0.0.3 Release](https://github.com/Nailong-Studio/NaiWa-Wallpaper/releases/tag/desktop-v0.0.3)
- Extension: [live preview](https://naiwa-wallpaper.pages.dev/) · [offline zip](https://naiwa-wallpaper.pages.dev/dist/naiwa-wallpaper-v1.7.6.zip)
- All 408 assets & provenance: [NaiWa-Verse](https://nailoong-universe.pages.dev/)

## Verify / build locally

```bash
python3 scripts/check_repo.py
cd extension && python3 scripts/build_site.py && python3 scripts/check_page_contract.py
```

## Licence

Code MIT. Wallpapers are selected from [NaiWa-Verse](https://github.com/Nailong-Studio/NaiWa-Verse) with per-item provenance cards. NaiWa is a fan re-creation; rights to the original character belong to the original rights holders.
