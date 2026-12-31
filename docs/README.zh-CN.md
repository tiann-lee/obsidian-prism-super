<div align="center">

<img src="../assets/logo.svg" width="96" height="96" alt="Obsidian Prism特调版 Logo" />

# Obsidian Prism特调版

**专为 Antigravity 打磨的视觉精修、极简控制坞、渐变 ASCII 微光与丝滑切页定制分支**

当前实机演示搭配 [**tiann-lee/cyberpunk-night-city**](https://github.com/tiann-lee/cyberpunk-night-city)（赛博朋克主题），同样推荐搭配 [**tiann-lee/superman-themes**](https://github.com/tiann-lee/superman-themes) 使用！

[**主 README**](../README.md) · [**更新日志**](../CHANGELOG.md) · [**版本发布 (Releases)**](https://github.com/tiann-lee/obsidian-prism-super/releases) · [**配套赛博朋克主题**](https://github.com/tiann-lee/cyberpunk-night-city) · [**原版仓库 (`RMvdesi/obsidian-prism`)**](https://github.com/RMvdesi/obsidian-prism) · [**兼容矩阵**](./host-compat/matrix.md)

<p>
  <a href="https://github.com/tiann-lee/obsidian-prism-super/releases"><img src="https://img.shields.io/github/v/release/tiann-lee/obsidian-prism-super?include_prereleases&style=flat-square&color=3186ff&label=Release" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Version-1.1.7--beta.3--superman.4-0f172a?style=flat-square" alt="Version 1.1.7-beta.3-superman.4" />
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20Universal%20%7C%20Linux-1e293b?style=flat-square" alt="Platform" />
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-2563eb?style=flat-square" alt="License: GPL-3.0" /></a>
  <a href="../NOTICE"><img src="https://img.shields.io/badge/Attribution-Required%20(NOTICE)-8b5cf6?style=flat-square" alt="Attribution Required" /></a>
</p>

> [!NOTE]
> 本仓库是基于 [**RMvdesi/obsidian-prism**](https://github.com/RMvdesi/obsidian-prism)（已同步至 `v1.1.7-beta.3`）的中文特调分支（**GPL-3.0**）。**原版功能介绍已省略**，本页只展示特调版新增、精修与优化了什么；如需查看原版完整功能文档，请直接前往 [原版仓库](https://github.com/RMvdesi/obsidian-prism)。

<img src="../assets/screenshots/cyberpunk/cyberpunk-ascii-glow.webp" width="100%" alt="Obsidian Prism v1.1.7-beta.3-superman.4 界面演示" />

<sub>实机动图（赛博朋克主题）：**`Ch33` 渐变 ASCII 微光 + 双波点击扩散冲击波** + 胶囊输入框 + 霓虹黄流光光边沿上边缘丝滑跟随（下边零串亮）。</sub>

<br />

<img src="../assets/screenshots/cyberpunk/cyberpunk-hero.jpg" width="100%" alt="Obsidian Prism特调版 赛博朋克实机工作台" />

<sub>实机全貌：当前运行 `cyberpunk-night-city` 主题（`ambientGlowStyle: ascii`、`composerRadius: pill`、`composerPrismRim: accent`、`hostAccent: on`、`convTextColor: off`）。注：右侧面板内「当前额度」双池进度条来自其他插件，非本插件自带。</sub>

</div>

---

## 为什么选择特调版？（核心优势）

- **会呼吸、会扩散的 ASCII 微光**：新增 `Ch33` 渐变 ASCII 微光（默认 `ascii`），点击主对话区触发全屏字符冲击波扩散，并提供独立 `ambientGlowClickBurst` 开关。
- **强迫症级 UI 细节打磨**：输入框 5 档圆角与阶梯待发送卡片、同心圆角流光光边（消除转角双弧重影）、零 `backdrop-filter` 轻量化弹冲气泡、统一 `24×24` 操作按钮、子智能体胶囊防裁剪、透明 `step-plan`、单细线分割、`1px` 切页微光与提问导航圆点对齐。
- **切对话更快、帧率更稳**：单次切对话 `document.querySelectorAll` 从 `1,239` 次砍至 **`235` 次（`-81%`）**，切换首帧 `raf2Ms` 从 `606.5 ms` 降至 **`293.2 ms`（`-51.7%`）**。
- **控制坞重构，设置一眼看懂**：右侧 Prism Dock 升级为 `64px` 常驻「图标 + 短文字」分区导航，首屏只留 4 项高频决策，12 语种 759 键全面去工程术语。
- **主题配色主权还给宿主**：`hostAccent` 与 `convTextColor` 解耦，搭赛博朋克 / 超人主题零串色，经典彩虹光边不被壁纸染色。

## 赛博朋克实机细节一览

| 极简控制坞（64px 图文分区导航） |
| :---: |
| <img src="../assets/screenshots/cyberpunk/cyberpunk-dock.jpg" width="340" alt="新版 Prism 控制坞 64px 图文分区导航与精简外观首屏" /> |

| 胶囊输入框 + 同心流光光边 + 底部 ASCII 字符海 |
| :---: |
| <img src="../assets/screenshots/cyberpunk/cyberpunk-composer.jpg" width="100%" alt="胶囊输入框与同心圆角霓虹黄流光光边" /> |

| 轻量化弹冲（tinted）用户气泡 + Diff 摘要 + 统一操作栏 |
| :---: |
| <img src="../assets/screenshots/cyberpunk/cyberpunk-bubble.jpg" width="100%" alt="轻量化弹冲用户气泡与统一消息操作栏" /> |

## 完整 UI 细节清单与安装说明

基于 **Obsidian Prism (`v1.1.7-beta.3-superman.4`)** 的完整 UI 细节打磨清单、技术改动总表与快速安装说明，请直接阅读主首页 [`README.md`](../README.md)。

- 完整变更日志：[`CHANGELOG.md`](../CHANGELOG.md)
- 开源协议与归属：[`LICENSE`](../LICENSE) · [`NOTICE`](../NOTICE) · [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md)
- 上游与设计来源：[`RMvdesi/obsidian-prism`](https://github.com/RMvdesi/obsidian-prism)（GPL-3.0-only） · [`RMvdesi/prism-periodic-console`](https://github.com/RMvdesi/prism-periodic-console)（GPL-3.0）
- 插件清单：`obsidian-prism@1.1.7-beta.3-superman.4`

<details>
<summary>引用元数据（BibTeX）</summary>

```bibtex
@software{rmvdesi_obsidian_prism_2026,
  author       = {RMvdesi},
  title        = {{Obsidian Prism: Modular Optical UI, Workbench Enhancements, Omni File Viewer, Quota Telemetry & Thought Translator for Antigravity}},
  year         = {2026},
  version      = {1.1.7-beta.3-superman.4},
  license      = {GPL-3.0-only},
  url          = {https://github.com/RMvdesi/obsidian-prism}
}
```

</details>
