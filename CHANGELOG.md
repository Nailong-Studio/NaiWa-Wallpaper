# 变更日志 · 奶蛙壁纸 · NaiWa Wallpaper

## v1.4.6（2026-12-31）· 全量审计：新标签页可访问性 / 快捷键 / 下载格式修复

- **扩展 v1.7.9**：设置面板关闭时 `inert` + `aria-hidden`，Tab 不再落进屏幕外控件；打开时焦点进入关闭按钮，Esc / 关闭后焦点回到设置按钮；5 个图标按钮补齐 `aria-label` 与 `type="button"`，设置按钮维护 `aria-expanded`。
- **快捷键修复**：全局 Space 不再 `preventDefault` 抢走按钮原生激活；面板打开或焦点位于按钮 / 链接 / 输入框时不触发换一张 / 收藏 / 下载 / 设置快捷键；空白处空格、F 收藏照旧。
- **下载格式修复**：下载前检查 `res.ok`，按 `blob.type` / URL 后缀给出真实扩展名（内置 .webp 不再被存成 .jpg）；自定义链接只接受 `http(s)://`，CSS `url()` 对引号 / 反斜杠做转义。
- **稳定性**：`nw:bing` 缓存写入失败不再丢弃成功抓取的列表，Bing 缩略图改用 URL `w/h` 参数且兼容绝对地址；存储配额失败时提示并继续应用当前壁纸；自动切换设置新增 30 秒定时器，新标签页长时间停留也会按时换图；并发刷新只保留最后一次的加载指示。
- **收藏夹**：每个收藏项改为可聚焦的「应用收藏壁纸」按钮并带删除按钮可访问名称；空 `src` 占位与 `favicon` 404 清理。
- **开发工具链**：`check_repo.py` 的站内链接扫描从正则改为 **BeautifulSoup 4.15** 解析（同时检查单引号 / `srcset` / `data-src` / `poster` / 页内锚点 / 跨页 `#fragment`）；`requirements-dev.txt` 增加 `beautifulsoup4>=4.15.0`、`ruff>=0.17.8`；新增 `ruff.toml` 并在 `check.yml` 先装依赖再跑 Ruff（0 告警）。
- **品牌化门面与三语 README**：新增 `readme/banner.webp`、`home.webp`、`newtab.webp`、`desktop.webp`、`demo.gif`（新标签页自动换壁纸演示）与 `logo.webp`；重写 English / 简体中文 / 日本語 README，重点前置、突出 135 张壁纸与零追踪，并修正旧 README 中 2262 件藏品的陈旧口径为 2253 件。
- **仓库检查**：`scripts/extension_qa.py` 新增 Playwright 交互回归（可访问名称、inert 面板、Tab 顺序、键盘开关面板、Space/F 快捷键、.webp 下载文件名），接入 `check.yml`；`scripts/site_qa.py` 内容差异改用 Pillow `ImageStat`/LUT 在 C 层统计，去掉逐像素 Python 循环；产品站 `dsList` / `wallFilters` / `dl-jump` 补 `role="group"`，`site/sw.js` 离线兜底改为合法 `Response.error()`，缓存版本 `nw-site-v1.4.6`。

## v1.4.5（2026-12-31）· 渐进首图 + 产品站离线壳 + 视觉回归与版本自动化

- **扩展 v1.7.8 首图渐进加载**：新标签页先用 `thumb` 模糊铺满并立即完成切换，原图就绪后在同一背景层去掉 `.preview` 平滑变清晰（`.bg.preview::after` + `.bg::after` filter 过渡）；`applySeq` 丢弃过期的原图回调，不阻塞连续「换一张」；内置壁纸原图异常时保留缩略图不退回渐变。设置面板分类下拉 73/75/34/5 → 53/67/13/2，并由 `syncCategoryCounts()` 从 `list.json` 实时计算防止再漂移；静态版本号 1.7.6 → 1.7.8。
- **产品站离线壳（对照 Immich PWA，手写 `site/sw.js`）**：`nw-site-v1.4.5` 预缓存首页 / 下载页 / 404 / 核心 CSS·JS·vendor·wallpapers.json·manifest；HTML 网络优先回退同路径缓存 → 404；CSS/JS/JSON/woff 走 stale-while-revalidate；图片运行时缓存上限 80；`site.js` 在 https/localhost 注册且失败静默；`_headers` 给 `/sw.js` 加 no-cache。跨域（GitHub、插件预览 iframe）不拦截。
- **下载页 Playwright 截图回归**：新增 `scripts/site_qa.py`（Python Playwright + Pillow）—本地起静态服务，1440×900 与 390×844 双视口冻结动画后截图，对比 `scripts/baselines/download-{desktop,mobile}.png` 内容回归：缩到 320px 宽、灰度高斯模糊后只在文字 / 图片 / 按钮等内容像素上比较（关闭字体 hinting / LCD 子像素后比较：内容平均差 ≤9 且显著差异占比 ≤10%，高度容差 12px），CI 固定 `playwright==1.66.1` 与基线浏览器一致，并断言 4 个 SHA-256 区块、下载链接版本、无 console error、无横向溢出、无破图、Service Worker 接管后离线仍可打开首页与下载页；差异图输出 `qa-artifacts/`。`.github/workflows/check.yml` 加装 Playwright + Pillow 并执行；CI 覆盖 gate → 扩展包 → 契约 → 视觉回归。
- **版本 / 更新说明自动化**：`scripts/check_repo.py` 新增校验站点 `sw.js` 版本常量、三仓首个 CHANGELOG 标题（版本 + 日期）、desktop `csproj` `<Version>` 与 README 版本一致、根 README 中英表格三组件版本、`site/dist` 只留当前扩展 zip 且与 `extension/dist` 构建 SHA 一致；`extension/scripts/check_page_contract.py` 新增 newtab 静态分类数量、渐进加载标记、插件 README 下载链接版本校验。
- **旧数据清理**：根 README 中英修正 2262 → 2253 件藏品、site v1.4.3 → v1.4.5、desktop v0.1.0 → v0.1.1、extension v1.7.7 → v1.7.8、旧 Release 链接与扩展包大小；`site/dist` 移除旧 v1.7.7 zip 换成 v1.7.8；下载页 / 首页版本与 SHA-256 同步更新（v1.7.8 · 19.1 MB）。
- **验证**：`python3 scripts/check_repo.py` PASS；`build_site.py` + `check_page_contract.py` PASS；`python3 scripts/site_qa.py` 通过（含基线对比与离线）；本地查看新标签页预览、下载页桌面 / 移动端截图；人工复查渐进加载首屏。

## v1.4.4（2026-12-29）

- **同步清理官方奶龙图片**：产品站 18 张代表预览里移除 10 张奶龙 / 奶龙式图（红晕大笑特写、仰头捧腹大笑、桌边微笑、弯腰大笑、看书、4K 叉腰指点、4K 捶头大笑、举旗、出诊、甜筒），换成绿眼圈奶蛙馆藏（高清 03/04/06、云上眺望、山巅巨人、表情 02/03/05、4K 托腮沉思 04、4K 抱头震惊 02）。
- 全站文案同步：内置壁纸 205 → 135，横屏 53 / 竖屏 67 / 方形 13 / 4K 2，移除「姿势壁纸」分类；插件 v1.7.7、桌面端 v0.1.1 下载文件名、大小与 SHA-256 更新。

## v1.4.3（2026-12-29）· Lenis 平滑滚动 + 跨页 View Transitions + Speculation Rules 预取

- **平滑滚动**：产品站自托管 **Lenis 1.3.32**（MIT，`site/assets/vendor/lenis/`），`site.js` 在动效开启时初始化、关闭时销毁；触屏保持原生，首屏内嵌插件 iframe 保持可交互（不套用 `iframe{pointer-events:none}` 规则）。
- **跨页转场与预取**：`site.css` 增加 `@view-transition`（顶栏/页脚共享元素 + 正文淡入，`prefers-reduced-motion` 自动关闭）；三个页面加 `speculationrules` 同源 moderate 预取。
- **验证**：本地 1440 / 390 无 error / 0 4xx、无横向溢出；滚轮 0 → 900 平滑滚动、`#extension` 锚点滚到 1054、iframe `pointer-events:auto`；动效关闭后 Lenis 销毁、原生滚动恢复（1054 → 1454）；`check_repo.py` PASS。

## v1.4.2（2026-12-29）· 桌面端 v0.1.0：开源库替换手写样板

- **桌面端 v0.1.0**：`MainViewModel` / `WallpaperItem` 从手写 `INotifyPropertyChanged` 迁到 **CommunityToolkit.Mvvm 8.4.0** 的 `ObservableObject` + `[ObservableProperty]`；Linux 壁纸命令执行从手写 `Process` 迁到 **CliWrap 3.9.0**（保留 10 秒超时与八个桌面环境分支）；`csproj` 显式钉住 **SkiaSharp 2.88.9**。界面、交互与 205 张内置壁纸不变。
- **下载页与 README**：桌面端下载链接、文件名、大小、SHA-256 更新到 v0.1.0（Windows 59.1 MB / Linux 57.4 MB / 源码 21.3 MB）。
- **验证**：`dotnet build -c Release` 0 warning / 0 error；Xvfb 下 Linux x64 构建启动、切卡、收藏、预览正常；`check_repo.py` PASS；下载页与 Release 资产回读 200。

## v1.4.1（2026-12-29）· 壁纸大图灯箱改用 GLightbox（开源替换手写灯箱）

- **开源替换**：移除 `site.js` 里约 86 行手写大图灯箱（prev/next、Esc、焦点陷阱、触摸滑动、遮罩关闭）和 `site.css` 约 70 行 `.lb*` 样式，改用 **GLightbox 3.3.1**（MIT，自托管 `site/assets/vendor/glightbox/`，含 LICENSE）；支持键盘 ←/→/Esc、触摸滑动、缩放、HTML 描述内下载链接。
- **保留交互**：壁纸墙筛选、18 张预览卡、灯箱标题/分类/尺寸/下载这张预览图/去下载完整版；筛选后灯箱按当前列表重建。
- **验证**：本地/线上 1440 卡片 18 张、点开灯箱、next/prev/键盘/关闭、筛选后灯箱列表正确、390/320 无溢出、0 console error；`check_repo.py`、`extension/scripts/check_page_contract.py` PASS。

## v1.4.0（2026-12-28）· 默认首屏就是浏览器新标签页（在线可点）

- **首屏重做**：打开 `naiwawallpaper.pages.dev` 默认看到的不再是半边文字 + 静态截图，而是通栏 Chrome 浏览器框，框内直接加载真实插件预览页 `naiwa-wallpaper.pages.dev`（新标签页壁纸背景、时钟、搜索框、收藏/下载/换图/设置都能直接点）。不用再往下滚或单独点「在线预览」。
- **文案收敛**：首屏引导压缩为一行标题 + 一句说明 + 三个入口（下载插件 / 下载桌面端 / 新窗口打开），205 张、插件 v1.7.6、桌面端 v0.0.3、MIT 信息保留在右侧与下方；`#extension` 区的在线预览与功能说明保留。
- **窄屏兜底**：≤900px 仍隐藏跨域 iframe，浏览器框内显示真实插件截图 + 「打开在线预览 ↗」按钮，避免手机滑动被 iframe 吃掉；≤640px 按钮与标题自适应，不横向溢出。
- **验收**：1440 / 1024 / 390 / 320 首屏截图与 DOM 检查；iframe 首屏即载入且可交互；`check_repo.py`、`extension/scripts/check_page_contract.py` PASS；CF Pages landing 与 extension 预览站 200。

## v1.3.0（2026-12-28）· 全量细节巡检：320px 适配 / 键盘与读屏 / 弱网降级 / 对比度

- **320px 窄屏修复**：≤360px 收紧顶栏 padding / 品牌字标 / 按钮尺寸，320px 下「下载 ↓」「选包下载 ↓」不再溢出裁切；404 标题字号降到 28px 一行放得下；墙页 `head` 文案与灯箱头部在 ≤360px 收紧（灯箱 crumb 缩为「壁纸预览」、按钮 34px）。
- **可访问性**：新增「跳到主要内容」skip-link 与 `<main id="main-content">`；全局 `:focus-visible` 黄色焦点环（输入框、链接、按钮、summary 统一）；移动菜单展开后焦点自动进第一项、按 Esc 关闭并焦点回到 ☰ 按钮（`aria-controls="siteNav"`）；灯箱打开聚焦关闭按钮、Tab 在灯箱内循环、关闭后焦点回到触发卡片；灯箱下载链接与图片标题同步；触摸滑动加入纵向判定（避免斜滑误触）。
- **弱网 / JS 失败降级**：`site.js` 加载成功并跑完 init 才标记 `nw-ready`；页面尾部 1.5s 超时兜底移除 `js` 类，`.rv` 内容不会因脚本加载失败永久隐形；壁纸墙内置初始占位提示（`#wallLoading`），JS 失败仍能看到说明；桌面背景图 `loading="lazy" decoding="async"`。
- **交互健壮性**：桌面缩略图快速连点用递增 token 防异步加载竞态；在线预览 iframe 在从窄屏拉宽到桌面时通过 resize 自动补载；`html.motion-off` 关闭平滑滚动；所有 `data-tilt` 在动效关闭时禁用。
- **文案与真实性**：桌面场景改标「桌面场景示意（真实壁纸 + 客户端实拍界面合成）」「运行效果」；插件权限说明改为与 manifest 一致：本地存储 `storage / unlimitedStorage` 与在线来源域名（Bing / Picsum），不再写“只申请 storage”；复制按钮加大点击区；安装步骤/规格表内联代码换行自然（`overflow-wrap:anywhere`）；补充 `.art-title` / `.side-title` 为 h3 标题。
- **对比度与可读性**：页脚 / 说明 / 规格标签 / 灯箱注记由 #7f786c 一档提亮到 #92–#95 区间（≥5.5:1）；标签与状态小字 10–11.5px 适度放大。
- **验收**：本地 + CF 线上 320 / 360 / 390 / 768 / 844×390 / 1024 / 1440 / 1920 全页无横向滚动、无控件越界、无 console error；`check_repo.py`、`check_page_contract.py` PASS；断 JS 页面仍可读；动效开关持久化；320px 下载页 / 灯箱 / 404 / 顶栏逐页截图复核。

## v1.2.0（2026-12-28）· 桌面壁纸可交互切换 + 移动端菜单 + 灯箱下载/滑动 + SEO 结构化数据

- **桌面场景可交互换壁纸**：桌面运行场景新增 `#deskBg` 图层与「点一张，换桌面壁纸看看（演示预览）」缩略图条（`#dsList`，读取 `wallpapers.json` 中 8 张横屏壁纸），点任意缩略图会淡出/加载/淡入切换整个桌面背景与当前名称（如樱花都市 → 厨师烹饪），缩略图同步高亮；仍只是前端演示，真实设为壁纸由桌面客户端完成。
- **移动端顶栏菜单**：`index.html` 与 `download.html` 新增 `#navToggle`（≤960px 显示 ☰）：展开为粘在顶栏下方的纵向导航（浏览器插件 / 桌面客户端 / 壁纸墙 / 下载页），点击链接、点外部、按 Esc 自动收起，按钮 ☰ / ✕ 与 `aria-expanded` 同步。
- **壁纸灯箱增强**：底部新增「下载这张预览图 ↓」（指向对应 1600px `-f.webp`，带 `download="slug.webp"`，明确标注预览图而非原始大图）；手机端支持左滑 / 右滑切换上一张 / 下一张（≥45px 位移触发），仍保留箭头按钮与键盘 ←/→/Esc。
- **下载页**：页脚补插件更新日志与桌面端更新日志链接；安装步骤内联代码换行改为 `overflow-wrap:anywhere`，不再把 `NaiWaWallpaper.exe`、`gsettings` 拆成碎段。
- **首页 SEO**：`<head>` 增加 `application/ld+json`（SoftwareApplication × 2：插件 v1.7.6 与桌面端 v0.0.3，含 downloadUrl 与免费 Offer）。
- **验收**：本地与 CF 线上 1440 / 390 / 360 无溢出无报错；桌面缩略图 8 张、点击第 2 张名称变「厨师烹饪」且 `#deskBg` 加载 1600px 大图；移动端菜单展开/点击链接自动收起；灯箱下载链接 `sakura-city-f.webp`、手机触摸滑动从第 1 张切到第 2 张；`check_repo.py` 与 `check_page_contract.py` PASS。

## v1.1.0（2026-12-28）· 产品落地页重做 + 独立下载页

- **落地页重做（`site/index.html` + `site/assets/`）**：从纯文字双卡升级为产品向站点——奶蛙视觉系统（官方头像 / 自托管字体 / 3D 星海 / 奶蛙黄高亮），首屏直接展示浏览器插件在 Chrome 新标签页里的运行截图、插件启用状态条与桌面壁纸入口；新增 205 张 / 2 种形态 / 0 请求 / MIT 数据条。
- **浏览器插件区**：Chrome 风格浏览器框内嵌**真实插件在线预览 iframe**（`naiwa-wallpaper.pages.dev`，桌面端可交互：齿轮设置 / 收藏 / 换一张），手机端回退到真实截图 + 在线预览入口；附 4 条功能说明与设置面板实拍（`ext-settings.webp`）。
- **桌面客户端区**：用真实壁纸（樱花都市）与客户端界面合成桌面运行场景（桌面图标、任务栏、实时时钟、应用窗口与「正在使用」角标），配功能卡、Windows / Linux 直接下载按钮与平台说明；窄屏追加界面原图。
- **内置壁纸墙**：18 张精选预览（`wallpapers.json` + WebP 缩略/大图，共 1.4 MB），按 5 类筛选，点击打开灯箱大图，支持 ←/→ 翻页、Esc 关闭；说明完整 205 张在包内。
- **独立下载页（`site/download.html`）**：浏览器插件 zip（v1.7.6 · 21.0 MB）、Windows x64（58.9 MB）、Linux x64（57.2 MB）、源码包（21.3 MB）四个具体文件；每个文件有直链、文件名、字节数、SHA-256 与一键复制、安装步骤、Linux 后端说明、FAQ 与校验值总表；插件 SHA-256 与构建出的 zip 严格一致（`check_page_contract.py` 跨页校验）。
- **插件预览修复**：`extension/scripts/build_site.py` 为预览页注入 iframe 专用的 `focus()` 保护，避免被落地页以跨域 iframe 嵌入时 Chrome 因自动聚焦搜索框在控制台报错；真实扩展与 zip 内容不变（SHA 仍为 `3544e5d1…`）。
- **其它**：新增 404 页、PWA manifest、robots、sitemap、`_headers` 缓存策略；`scripts/check_repo.py` 升级为检查全部站点页面、本地链接、18 张壁纸资产、三个桌面包与插件下载直链、SHA 列表；所有 CSS / 字体 / JS / 图片均自托管，无外部 CDN。

## v1.0.1（2026-12-27）· 落地页切到 naiwawallpaper 域名

- 落地页 Cloudflare Pages 项目由 `nailoong-wallpaper` 换为 `naiwawallpaper`，新域名 **https://naiwawallpaper.pages.dev/**（工作流自动建项目并部署）；README 与落地页里的宇宙链接同步改为 `naiwa-verse.pages.dev`。
- 扩展预览域名 `naiwa-wallpaper.pages.dev` 不变。

## v1.0.0（2026-12-27）· 重构为壁纸软件仓

- **仓库定位收窄**：本仓只保留壁纸软件（`desktop/` + `extension/` + `site/`）。408 件素材、素材库房站、`assets.json` 与前世今生等全部迁往 [NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse)。
- **并入扩展**：原 `NaiWa-NewTab` 仓库源码并入 `extension/`（v1.7.6，205 张内置壁纸，预览站 `naiwa-wallpaper.pages.dev` 不变）。
- **新落地页**：`site/index.html` 上线到 Cloudflare Pages `nailoong-wallpaper`，分别给出桌面端与扩展的下载、预览入口。
- **工作流**：`check.yml`（push/PR 门禁）、`landing.yml`（部署落地页）、`extension.yml`（构建扩展预览与 zip 并部署 `naiwa-wallpaper`）。
- 旧 `desktop/`（v0.0.3）与 `extension/`（v1.7.6）子目录保留各自的详细 CHANGELOG。
