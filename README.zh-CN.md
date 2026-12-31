# 奶蛙壁纸 · NaiWa Wallpaper

**壁纸软件仓：Windows / Linux 桌面客户端 + 浏览器新标签扩展。各自内置 135 张奶蛙壁纸，离线可用，不联网、不统计、不登录。**

[![Landing](https://img.shields.io/badge/landing-naiwawallpaper.pages.dev-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://naiwawallpaper.pages.dev/)
[![Extension preview](https://img.shields.io/badge/extension%20preview-naiwa--wallpaper.pages.dev-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://naiwa-wallpaper.pages.dev/)
[![Universe](https://img.shields.io/badge/全部素材-奶蛙宇宙-FFD700?style=for-the-badge)](https://github.com/NaiwaStudio/NaiWa-Verse)
[![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](LICENSE)

[English](README.md) · **简体中文**

---

## 这是什么

这个仓库只放**壁纸软件**。全部 2253 件藏品、前世今生与全网搜集在姊妹仓库 **[奶蛙宇宙 NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse)**；本仓只保留壁纸软件运行所需的 135 张精选壁纸与代码。

| 产品 | 位置 | 版本 | 说明 |
| --- | --- | --- | --- |
| **桌面客户端** | `desktop/` | v0.1.1 | Windows 10/11 与 Linux；内置 135 张壁纸，按横屏 / 竖屏 / 方形 / 4K分类，一键设为桌面壁纸、收藏、随机、定时轮换 |
| **新标签页扩展** | `extension/` | v1.7.8 | Chrome / Edge Manifest V3；把新标签页换成奶蛙每日精选壁纸，大时钟、问候语、搜索框；不读页面、不注入脚本 |
| **产品站 + 下载页** | `site/` | v1.4.5 | 首屏默认通栏浏览器框，内嵌真实新标签页插件可直接操作；GLightbox 灯箱（18 张壁纸样例）、独立 `download.html`（四个直接下载文件 + 安装步骤 + SHA-256）；部署到 Cloudflare Pages `naiwawallpaper` |

> 浏览器扩展就在本仓 `extension/`；全部素材与 `assets.json` 在 `NaiWa-Verse`。

## 下载

- **下载页（推荐）**：<https://naiwawallpaper.pages.dev/download> —— 插件 zip、Windows x64、Linux x64、源码包四个文件的直链、大小、SHA-256 与安装步骤。
- 产品首页：<https://naiwawallpaper.pages.dev/>（浏览器插件实拍 / 在线预览、可切换壁纸的桌面运行场景、壁纸墙与灯箱）
- 桌面端：[desktop-v0.1.1 Release](https://github.com/NaiwaStudio/NaiWa-Wallpaper/releases/tag/desktop-v0.1.1)（Windows / Linux 便携包）
- 浏览器扩展：[在线预览](https://naiwa-wallpaper.pages.dev/) · [离线安装包 v1.7.8 zip](https://naiwa-wallpaper.pages.dev/dist/naiwa-wallpaper-v1.7.8.zip)（19.1 MB）
- 全部素材与出处：[奶蛙宇宙 NaiWa-Verse](https://naiwa-verse.pages.dev/)

## 仓库结构

```
.
├── desktop/          ← NaiWa Wallpaper v0.1.1（Avalonia / .NET，Windows + Linux）
├── extension/        ← 奶蛙壁纸新标签页 v1.7.8（Chrome / Edge MV3，135 张内置壁纸）
│   ├── wallpapers/   ← 135 张 WebP + list.json
│   ├── scripts/build_site.py  ← 生成预览页与离线安装 zip（dist/）
│   └── scripts/check_page_contract.py ← 扩展页面与安装包门禁
├── site/             ← 产品站 + 下载页（Cloudflare Pages: naiwawallpaper）
│   ├── index.html    ← 首屏内嵌真实插件浏览器框、桌面场景、18 张壁纸灯箱
│   ├── download.html ← 4 个具体文件下载 / 安装步骤 / SHA-256 / FAQ
│   └── assets/       ← 字体、截图、壁纸缩略/大图、CSS/JS、官方 Logo
├── scripts/check_repo.py ← 仓库门禁
├── VERSION  CHANGELOG.md
└── README.md  README.zh-CN.md  CONTRIBUTING.md  SECURITY.md  LICENSE
```

## 本地校验与构建

```bash
python3 -m pip install -r requirements-dev.txt && python3 -m playwright install chromium
python3 scripts/check_repo.py
cd extension && python3 scripts/build_site.py && python3 scripts/check_page_contract.py && cd ..
python3 scripts/site_qa.py
```

CI（GitHub Actions）：

- `check.yml`：每次 push / PR 跑 `scripts/check_repo.py` 与扩展门禁
- `landing.yml`：`site/**` 变更 → 部署 Cloudflare Pages `naiwawallpaper`
- `extension.yml`：`extension/**` 变更 → 构建预览页与 zip → 部署 Cloudflare Pages `naiwa-wallpaper`

## 素材与授权

- 135 张壁纸从 [奶蛙宇宙 NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse) 精选，逐件来源、作者与许可见宇宙仓各条目登记卡（`.txt`）。
- 程序代码 MIT。奶蛙是网友对「奶龙」的二次创作，角色原型权利归原权利人。
