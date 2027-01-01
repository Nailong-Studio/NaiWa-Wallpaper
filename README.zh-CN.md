<p align="center">
  <img src="readme/banner.webp" alt="奶蛙壁纸 · NaiWa Wallpaper" width="100%">
</p>

<p align="center">
  <a href="https://naiwawallpaper.pages.dev/"><img src="https://img.shields.io/badge/产品站-naiwawallpaper.pages.dev-f6c544?style=for-the-badge&logo=cloudflare&logoColor=111111" alt="产品站"></a>
  <a href="https://naiwa-wallpaper.pages.dev/"><img src="https://img.shields.io/badge/插件在线预览-打开-f6c544?style=for-the-badge&logo=googlechrome&logoColor=111111" alt="插件在线预览"></a>
  <a href="https://github.com/NaiwaStudio/NaiWa-Wallpaper/releases/tag/v1.4.6"><img src="https://img.shields.io/badge/版本-v1.4.6-2f6b5b?style=for-the-badge" alt="版本 v1.4.6"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/许可-MIT-3b82f6?style=for-the-badge" alt="MIT 许可"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <b>简体中文</b> · <a href="README.ja.md">日本語</a>
</p>

<p align="center">
  <img src="readme/demo.gif" alt="奶蛙壁纸新标签页预览：自动切换内置壁纸" width="88%">
</p>

## 把奶蛙，装进浏览器和桌面。

**奶蛙壁纸（NaiWa Wallpaper）** 是奶蛙工作室的壁纸软件：一枚 **Chrome / Edge 新标签页扩展**、一个 **Windows 10/11 与 Linux 桌面客户端**，外加可以直链下载的产品站。两边内置同一批 **135 张奶蛙壁纸**——离线可用、不登录、不联网统计。

- **内置 135 张壁纸**：横屏 53 · 竖屏 67 · 方形 13 · 4K 2，全部本地打包。
- **新标签页扩展（Manifest V3）**：大时钟、问候语、搜索框、必应 / 随机 / 收藏、缩略图渐进加载、下载保留真实 `.webp` 扩展名。
- **桌面客户端**：按分类筛选、大图预览、一键设为桌面壁纸、收藏、随机和定时轮换，支持 Windows 与 Linux。
- **隐私优先**：无账号、无统计、不上传；全部素材与 `assets.json` 都在 [奶蛙宇宙](https://github.com/NaiwaStudio/NaiWa-Verse)。

<p align="center">
  <a href="https://naiwawallpaper.pages.dev/download"><b>⬇️ 去下载页挑一个 →</b></a><br>
  <a href="https://naiwa-wallpaper.pages.dev/">在线试用扩展</a> · <a href="https://naiwa-wallpaper.pages.dev/dist/naiwa-wallpaper-v1.7.9.zip">直链安装包 naiwa-wallpaper-v1.7.9.zip</a>（19.1 MB）
</p>

| 产品 | 位置 | 版本 | 亮点 |
| --- | --- | --- | --- |
| 产品站 + 下载页 | `site/` | v1.4.6 | 通栏真实新标签页浏览器框、可切换壁纸的桌面场景、18 张壁纸灯箱、四个直接下载与 SHA-256、离线 Service Worker |
| 新标签页扩展 | `extension/` | v1.7.9 | Chrome / Edge MV3、135 张内置壁纸、时钟与搜索、收藏、下载、快捷键、可访问的设置面板 |
| 桌面客户端 | `desktop/` | v0.1.1 | Windows 10/11 与 Linux（Avalonia / .NET）、135 张壁纸、筛选、设为壁纸、随机与定时轮换 |

> 浏览器扩展就在 `extension/`；全部 2253 件藏品与出处登记卡都在 **[奶蛙宇宙 NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse)**。

| 产品站 | 新标签页预览 | 桌面客户端场景 |
| --- | --- | --- |
| ![奶蛙壁纸产品站](readme/home.webp) | ![带时钟与搜索框的新标签页预览](readme/newtab.webp) | ![产品站里的桌面客户端场景](readme/desktop.webp) |

## 下载

- **推荐**：<https://naiwawallpaper.pages.dev/download> —— 扩展 zip、Windows x64、Linux x64、源码包，附文件大小、SHA-256 与安装步骤。
- **扩展安装包**：[naiwa-wallpaper-v1.7.9.zip](https://naiwa-wallpaper.pages.dev/dist/naiwa-wallpaper-v1.7.9.zip)
- **桌面端**：[desktop-v0.1.1 Release](https://github.com/NaiwaStudio/NaiWa-Wallpaper/releases/tag/desktop-v0.1.1)（Windows x64 / Linux x64 / 源码包）
- **在线预览**：<https://naiwa-wallpaper.pages.dev/>

## 本地校验与构建

```bash
python3 -m pip install -r requirements-dev.txt && python3 -m playwright install chromium
python3 scripts/check_repo.py
cd extension && python3 scripts/build_site.py && python3 scripts/check_page_contract.py && cd ..
python3 scripts/site_qa.py
```

CI：`check.yml` 在每次推送 / PR 跑 Ruff、仓库门禁、扩展契约、产品站视觉回归与扩展交互 QA；`landing.yml` 与 `extension.yml` 分别部署产品站与在线预览到 Cloudflare Pages。

## 素材与授权

程序代码采用 **MIT**。135 张壁纸精选自 [奶蛙宇宙 NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse)，逐件来源、作者与许可见各条目登记卡。奶蛙是网友对奶龙的二次创作，角色原型权利归原权利人。
