# 贡献指南 · 奶蛙壁纸

这个仓库只做壁纸软件：`desktop/` 桌面客户端、`extension/` 浏览器新标签扩展、`site/` 落地页。

## 提交前

```bash
python3 scripts/check_repo.py
cd extension && python3 scripts/build_site.py && python3 scripts/check_page_contract.py
# 桌面端（需要 .NET SDK，见 desktop/README.md）
```

## 改动类型

- **桌面端**：`desktop/src/`，Avalonia / .NET；更新 `desktop/VERSION` 与 `desktop/CHANGELOG.md`
- **扩展**：`extension/`；改了壁纸或版本后同步 `extension/manifest.json`、`extension/CHANGELOG.md`、`extension/wallpapers/list.json`
- **落地页**：`site/index.html`
- **素材**：不要往本仓提交新素材——全部素材与来源登记请到 [NaiWa-Verse](https://github.com/Nailong-Studio/NaiWa-Verse)

## 规矩

- 不引入统计、遥测、账号系统与云端依赖；壁纸软件保持离线可用。
- 不提交令牌 / 密钥 / 个人隐私。
- 提 PR 说清改了什么、为什么改，附上本地校验结果。
- 参与即同意 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。
