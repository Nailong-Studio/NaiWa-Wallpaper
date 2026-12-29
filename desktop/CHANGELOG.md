# Changelog

## v0.1.1（2026-12-29）

- **同步清理官方奶龙图片**：内置壁纸 205 → 135，移除 70 张奶龙官方 / 奶龙式图片（大笑藏馆 4、姿势壁纸 24、高清 19、表情 11、艺术 5、4K 3）。
- 分类改为桌面横屏 53 / 手机竖屏 67 / 方形大图 13 / 4K 巨幕 2；侧栏移除「姿势壁纸」分类。
- 素材目录 `assets/wallpapers/` 与 `list.json` 同步重建；Windows / Linux 便携包与源码包重新打包。

## v0.1.0（2026-12-29）

桌面端源码重构：把手写的通用样板换成了成熟开源库，行为与界面不变。

- **MVVM**：`MainViewModel`、`WallpaperItem` 改用 **CommunityToolkit.Mvvm 8.4.0**（MIT）的 `ObservableObject` + `[ObservableProperty]` 源生成器，删掉手写 `INotifyPropertyChanged` / setter 通知 / 属性字段重复声明。
- **Linux 壁纸命令**：`LinuxWallpaperService.RunAsync` 改用 **CliWrap 3.9.0**（MIT）执行并收集 stdout/stderr，保留 10 秒超时取消与八个桌面环境分支。
- **显式依赖**：`NaiWaWallpaper.csproj` 显式钉住 **SkiaSharp 2.88.9**（原先只靠 Avalonia 传递依赖），并补上 CommunityToolkit.Mvvm、CliWrap 引用。
- **验证**：`dotnet build -c Release` 0 warning / 0 error；Xvfb 下启动 Linux x64 构建，卡片切换、预览加载、收藏与状态栏更新均正常；Windows x64 交叉发布产物生成成功。
- 205 张内置壁纸、离线、无账号、无网络请求保持不变。

## v0.0.3（2026-11-20）

从 Windows 单平台扩到 Windows + Linux 桌面。

- 新增 Linux 壁纸后端：GNOME / Cinnamon / MATE / KDE Plasma / XFCE / Sway / Hyprland。
- 没有已知桌面环境时，支持通用 X11 兜底（feh 或 xwallpaper）。
- 界面文案从 Windows 专用改为跨平台；对外名称统一为 NaiWa Wallpaper / 奶蛙壁纸。
- 版本升到 0.0.3。
- 保持 205 张精选素材、本地离线、无账号、无网络请求。

## v0.0.2（2026-11-20）

首个 Windows 桌面版原型。

- 205 张奶蛙壁纸，桌面横屏 / 手机竖屏 / 方形 / 4K / 姿势五类。
- 搜索、分类筛选、大图预览、收藏、随机一张、下一张。
- 一键设为 Windows 桌面壁纸；设置前统一转高质量 JPG，兼容 WebP 原件。
- 定时自动轮换（30 分钟 / 1 小时 / 1 天，程序运行期间生效）。
- 本地离线，无账号、无网络请求、无遥测。
