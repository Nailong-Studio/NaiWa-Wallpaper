# 变更日志 · 奶蛙壁纸 · NaiWa Wallpaper

## v1.0.1（2026-12-27）· 落地页切到 naiwawallpaper 域名

- 落地页 Cloudflare Pages 项目由 `nailoong-wallpaper` 换为 `naiwawallpaper`，新域名 **https://naiwawallpaper.pages.dev/**（工作流自动建项目并部署）；README 与落地页里的宇宙链接同步改为 `naiwa-verse.pages.dev`。
- 扩展预览域名 `naiwa-wallpaper.pages.dev` 不变。

## v1.0.0（2026-12-27）· 重构为壁纸软件仓

- **仓库定位收窄**：本仓只保留壁纸软件（`desktop/` + `extension/` + `site/`）。408 件素材、素材库房站、`assets.json` 与前世今生等全部迁往 [NaiWa-Verse](https://github.com/Nailong-Studio/NaiWa-Verse)。
- **并入扩展**：原 `NaiWa-NewTab` 仓库源码并入 `extension/`（v1.7.6，205 张内置壁纸，预览站 `naiwa-wallpaper.pages.dev` 不变）。
- **新落地页**：`site/index.html` 上线到 Cloudflare Pages `nailoong-wallpaper`，分别给出桌面端与扩展的下载、预览入口。
- **工作流**：`check.yml`（push/PR 门禁）、`landing.yml`（部署落地页）、`extension.yml`（构建扩展预览与 zip 并部署 `naiwa-wallpaper`）。
- 旧 `desktop/`（v0.0.3）与 `extension/`（v1.7.6）子目录保留各自的详细 CHANGELOG。
