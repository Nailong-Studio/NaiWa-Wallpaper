<p align="center">
  <img src="readme/banner.webp" alt="NaiWa Wallpaper — 奶蛙壁纸" width="100%">
</p>

<p align="center">
  <a href="https://naiwawallpaper.pages.dev/"><img src="https://img.shields.io/badge/LANDING-naiwawallpaper.pages.dev-f6c544?style=for-the-badge&logo=cloudflare&logoColor=111111" alt="ランディングページ"></a>
  <a href="https://naiwa-wallpaper.pages.dev/"><img src="https://img.shields.io/badge/EXTENSION_PREVIEW-open-f6c544?style=for-the-badge&logo=googlechrome&logoColor=111111" alt="拡張プレビュー"></a>
  <a href="https://github.com/NaiwaStudio/NaiWa-Wallpaper/releases/tag/v1.4.6"><img src="https://img.shields.io/badge/version-v1.4.6-2f6b5b?style=for-the-badge" alt="バージョン v1.4.6"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-3b82f6?style=for-the-badge" alt="MIT ライセンス"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <b>日本語</b>
</p>

<p align="center">
  <img src="readme/demo.gif" alt="NaiWa Wallpaper 新規タブプレビュー：内蔵壁紙を切り替えるデモ" width="88%">
</p>

## カエルを、ブラウザとデスクトップに。

**NaiWa Wallpaper（奶蛙壁纸）** は Naiwa Studio の壁紙ソフトです。**Chrome / Edge の新規タブ拡張**、**Windows 10/11・Linux デスクトップアプリ**、そして直接ダウンロードできる製品サイトで構成されています。どちらのアプリも同じ **135 枚のナイワ壁紙**を内蔵し、オフラインで使えて、アカウントもトラッキングも不要です。

- **135 枚の壁紙を内蔵** — 横長 53・縦長 67・正方形 13・4K 2。すべてローカルに同梱。
- **新規タブ拡張（Manifest V3）** — 大きな時計、挨拶、検索ボックス、Bing / ランダム / お気に入り、ぼかしサムネイルからの段階的読み込み、正しい `.webp` 拡張子でのダウンロード。
- **デスクトップアプリ** — カテゴリ絞り込み、プレビュー、壁紙に設定、お気に入り、ランダム、時間指定の切り替え。Windows と Linux に対応。
- **プライバシー重視** — アカウントなし、解析なし、アップロードなし。素材と `assets.json` は [NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse) にあります。

<p align="center">
  <a href="https://naiwawallpaper.pages.dev/download"><b>⬇️ ダウンロードページへ →</b></a><br>
  <a href="https://naiwa-wallpaper.pages.dev/">拡張をオンラインで試す</a> · <a href="https://naiwa-wallpaper.pages.dev/dist/naiwa-wallpaper-v1.7.9.zip">直接ダウンロード: naiwa-wallpaper-v1.7.9.zip</a>（19.1 MB）
</p>

| 製品 | パス | バージョン | ハイライト |
| --- | --- | --- | --- |
| 製品サイト + ダウンロード | `site/` | v1.4.6 | 実際の新規タブを埋め込んだブラウザフレーム、切り替え可能なデスクトップシーン、18 枚のライトボックス、直接ダウンロード 4 種と SHA-256、オフライン Service Worker |
| 新規タブ拡張 | `extension/` | v1.7.9 | Chrome / Edge MV3、135 枚内蔵、時計と検索、お気に入り、ダウンロード、キーボードショートカット、アクセシブルな設定パネル |
| デスクトップアプリ | `desktop/` | v0.1.1 | Windows 10/11・Linux（Avalonia / .NET）、135 枚、絞り込み、壁紙設定、ランダム、時間指定切り替え |

> 拡張は `extension/` に。2,253 点のアーカイブと出典カードは **[NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse)** にあります。

| 製品サイト | 新規タブプレビュー | デスクトップシーン |
| --- | --- | --- |
| ![NaiWa Wallpaper 製品サイト](readme/home.webp) | ![時計と検索ボックス付きの新規タブプレビュー](readme/newtab.webp) | ![製品サイトのデスクトップアプリシーン](readme/desktop.webp) |

## ダウンロード

- **おすすめ**：<https://naiwawallpaper.pages.dev/download> — 拡張 zip、Windows x64、Linux x64、ソース zip。サイズ・SHA-256・導入手順付き。
- **拡張 zip**：[naiwa-wallpaper-v1.7.9.zip](https://naiwa-wallpaper.pages.dev/dist/naiwa-wallpaper-v1.7.9.zip)
- **デスクトップ**：[desktop-v0.1.1 リリース](https://github.com/NaiwaStudio/NaiWa-Wallpaper/releases/tag/desktop-v0.1.1)
- **オンラインプレビュー**：<https://naiwa-wallpaper.pages.dev/>

## ローカル検証・ビルド

```bash
python3 -m pip install -r requirements-dev.txt && python3 -m playwright install chromium
python3 scripts/check_repo.py
cd extension && python3 scripts/build_site.py && python3 scripts/check_page_contract.py && cd ..
python3 scripts/site_qa.py
```

CI：`check.yml` が毎回の push / PR で Ruff、リポジトリゲート、拡張ページ契約、ランディングの視覚回帰、拡張の操作 QA を実行します。`landing.yml` と `extension.yml` が Cloudflare Pages にデプロイします。

## ライセンス

コードは **MIT**。壁紙は [NaiWa-Verse](https://github.com/NaiwaStudio/NaiWa-Verse) から選定し、1 枚ごとの出典カードに作者・ライセンスを記載しています。ナイワはナイロンのファンによる二次創作であり、原キャラクターの権利は元の権利者に帰属します。
