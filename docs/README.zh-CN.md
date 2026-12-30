<div align="center">

<img src="../assets/logo.svg" width="96" height="96" alt="Obsidian Prism特调版 Logo" />

# Obsidian Prism特调版

**专为 Antigravity 打磨的视觉精修、极简控制坞、渐变 ASCII 微光与丝滑切页定制分支**

推荐配合 [**tiann-lee/superman-themes**](https://github.com/tiann-lee/superman-themes)（超人主题）或 [**tiann-lee/cyberpunk-night-city**](https://github.com/tiann-lee/cyberpunk-night-city) 食用，体验最佳！

[**主 README**](../README.md) · [**更新日志**](../CHANGELOG.md) · [**版本发布 (Releases)**](https://github.com/tiann-lee/obsidian-prism-superman/releases) · [**配套超人主题**](https://github.com/tiann-lee/superman-themes) · [**原版仓库 (`RMvdesi/obsidian-prism`)**](https://github.com/RMvdesi/obsidian-prism) · [**兼容矩阵**](./host-compat/matrix.md)

<p>
  <a href="https://github.com/tiann-lee/obsidian-prism-superman/releases"><img src="https://img.shields.io/github/v/release/tiann-lee/obsidian-prism-superman?include_prereleases&style=flat-square&color=3186ff&label=Release" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Version-1.1.7--beta.3--superman.3-0f172a?style=flat-square" alt="Version 1.1.7-beta.3-superman.3" />
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20Universal%20%7C%20Linux-1e293b?style=flat-square" alt="Platform" />
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-2563eb?style=flat-square" alt="License: GPL-3.0" /></a>
  <a href="../NOTICE"><img src="https://img.shields.io/badge/Attribution-Required%20(NOTICE)-8b5cf6?style=flat-square" alt="Attribution Required" /></a>
</p>

> [!NOTE]
> 本仓库是基于 [**RMvdesi/obsidian-prism**](https://github.com/RMvdesi/obsidian-prism)（已同步至 `v1.1.7-beta.3`）的中文特调分支（**GPL-3.0**）。**原版功能介绍已省略**，本页只展示特调版新增、精修与优化了什么；如需查看原版完整功能文档，请直接前往 [原版仓库](https://github.com/RMvdesi/obsidian-prism)。

<img src="../assets/screenshots/superman/superman-ascii-glow.webp" width="100%" alt="Obsidian Prism v1.1.7-beta.3-superman.3 界面演示" />

<sub>实机动图：`Ch33` 渐变 ASCII 微光（默认 `ascii`） + 胶囊输入框 + 主题色流光光边悬停跟随（上边扫光时下边零串亮）。</sub>

<br />

<img src="../assets/screenshots/superman/superman-hero.jpg" width="100%" alt="Obsidian Prism特调版 实机工作台" />

<sub>实机全貌：搭配 `superman-themes`（`composerRadius: pill`、`composerPrismRim: accent`、`hostAccent: on`、`convTextColor: off`）。</sub>

</div>

---

## 为什么选择特调版？（核心优势）

- **更有氛围感的微光与光学细节**：新增 `Ch33` 渐变 ASCII 微光（默认 `ascii`），叠加同心圆角流光光边、透明融壁纸 `step-plan` 卡片与无死黑「弹冲（tinted）」气泡。
- **切对话更快、帧率更稳**：单次切对话 `document.querySelectorAll` 从 `1,239` 次砍至 **`235` 次（`-81%`）**，切换首帧 `raf2Ms` 从 `606.5 ms` 降至 **`293.2 ms`（`-51.7%`）**，主帧 LoAF 从 `530.7 ms` 降至 **`274.3 ms`**。
- **控制坞重构，设置一眼看懂**：右侧 Prism Dock 升级为 `64px` 常驻「图标 + 短文字」分区导航，首屏只留 4 项高频决策，12 语种 759 键全面去工程术语。
- **主题配色主权还给宿主**：`hostAccent` 与 `convTextColor` 解耦，搭第三方主题零串色，经典彩虹光边不被壁纸染色。
- **持续追平上游 + 防撞防翻车**：无损同步上游 `v1.1.7-beta.3`，补充双守护进程互斥保护、只读 `cdp:inspect` 与静态门禁。

## 实机细节一览

| 极简控制坞（64px 图文分区导航） | 透明步骤卡片（融入壁纸） |
| :---: | :---: |
| <img src="../assets/screenshots/superman/superman-dock.jpg" width="320" alt="新版 Prism 控制坞 64px 图文分区导航与精简外观首屏" /> | <img src="../assets/screenshots/superman/superman-step-plan.jpg" width="100%" alt="透明融壁纸步骤卡片" /> |
| **胶囊输入框与主题色停止环** | **单细线清爽概览面板** |
| <img src="../assets/screenshots/superman/superman-composer.jpg" width="100%" alt="胶囊输入框与主题色停止环" /> | <img src="../assets/screenshots/superman/superman-overview.jpg" width="100%" alt="单细线清爽概览面板" /> |

## 相比原版 `RMvdesi/obsidian-prism` 改了什么

基于 **Obsidian Prism (`v1.1.7-beta.3-superman.3`)** 的完整改动清单与快速安装说明，请直接阅读主首页 [`README.md`](../README.md)。

- 完整变更日志：[`CHANGELOG.md`](../CHANGELOG.md)
- 开源协议与归属：[`LICENSE`](../LICENSE) · [`NOTICE`](../NOTICE) · [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md)
- 插件清单：`obsidian-prism@1.1.7-beta.3-superman.3`

<details>
<summary>引用元数据（BibTeX）</summary>

```bibtex
@software{rmvdesi_obsidian_prism_2026,
  author       = {RMvdesi},
  title        = {{Obsidian Prism: Modular Optical UI, Workbench Enhancements, Omni File Viewer, Quota Telemetry & Thought Translator for Antigravity}},
  year         = {2026},
  version      = {1.1.7-beta.3-superman.3},
  license      = {GPL-3.0-only},
  url          = {https://github.com/RMvdesi/obsidian-prism}
}
```

</details>
