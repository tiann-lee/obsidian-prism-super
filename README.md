<div align="center">

<img src="assets/logo.svg" width="96" height="96" alt="Obsidian Prism特调版 Logo" />

# Obsidian Prism特调版

**专为 Antigravity 打磨的视觉精修、极简控制坞、渐变 ASCII 微光与丝滑切页定制分支**

当前实机演示搭配 [**tiann-lee/cyberpunk-night-city**](https://github.com/tiann-lee/cyberpunk-night-city)（赛博朋克主题），同样推荐搭配 [**tiann-lee/superman-themes**](https://github.com/tiann-lee/superman-themes) 使用！

[**更新日志**](./CHANGELOG.md) · [**版本发布 (Releases)**](https://github.com/tiann-lee/obsidian-prism-superman/releases) · [**配套赛博朋克主题**](https://github.com/tiann-lee/cyberpunk-night-city) · [**原版仓库 (`RMvdesi/obsidian-prism`)**](https://github.com/RMvdesi/obsidian-prism) · [**兼容矩阵**](./docs/host-compat/matrix.md)

<p>
  <a href="https://github.com/tiann-lee/obsidian-prism-superman/releases"><img src="https://img.shields.io/github/v/release/tiann-lee/obsidian-prism-superman?include_prereleases&style=flat-square&color=3186ff&label=Release" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Version-1.1.7--beta.3--superman.3-0f172a?style=flat-square" alt="Version 1.1.7-beta.3-superman.3" />
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20Universal%20%7C%20Linux-1e293b?style=flat-square" alt="Platform" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-2563eb?style=flat-square" alt="License: GPL-3.0" /></a>
  <a href="./NOTICE"><img src="https://img.shields.io/badge/Attribution-Required%20(NOTICE)-8b5cf6?style=flat-square" alt="Attribution Required" /></a>
</p>

> [!NOTE]
> 本仓库是基于 [**RMvdesi/obsidian-prism**](https://github.com/RMvdesi/obsidian-prism)（已同步至 `v1.1.7-beta.3`）的中文特调分支（**GPL-3.0**）。**原版功能介绍已省略**，本页只展示特调版新增、精修与优化了什么；如需查看原版完整功能文档，请直接前往 [原版仓库](https://github.com/RMvdesi/obsidian-prism)。

<img src="assets/screenshots/cyberpunk/cyberpunk-ascii-glow.webp" width="100%" alt="Obsidian Prism v1.1.7-beta.3-superman.3 showcase" />

<sub>实机动图（赛博朋克主题）：**`Ch33` 渐变 ASCII 微光 + 双波点击扩散冲击波** + 胶囊输入框 + 霓虹黄流光光边沿上边缘丝滑跟随（下边零串亮）。</sub>

<br />

<img src="assets/screenshots/cyberpunk/cyberpunk-hero.jpg" width="100%" alt="Obsidian Prism特调版 赛博朋克实机工作台" />

<sub>实机全貌：当前运行 `cyberpunk-night-city` 主题（`ambientGlowStyle: ascii`、`composerRadius: pill`、`composerPrismRim: accent`、`hostAccent: on`、`convTextColor: off`）。</sub>

</div>

---

## 为什么选择特调版？（核心优势）

| 优势 | 具体提升 |
| --- | --- |
| **会呼吸、会扩散的 ASCII 微光** | 新增 **`Ch33` 渐变 ASCII 微光**（默认 `ascii`），采用 OffscreenCanvas WebGL2 Worker 离线程渲染；点击主对话区触发全屏字符冲击波扩散，并提供独立 `ambientGlowClickBurst` 开关与 6 项细参折叠抽屉。 |
| **强迫症级 UI 细节打磨** | 从输入框圆角、同心光边、零重影、单细线分割、轻量化弹冲气泡，到 `24×24` 消息操作按钮、子智能体胶囊防裁剪与 `1px` 切页微光，逐像素清掉原版粗糙感（见下方完整细节清单）。 |
| **切对话更快、帧率更稳** | 单次切对话 `document.querySelectorAll` 从 `1,239` 次砍至 **`235` 次（`-81%`）**，切换首帧 `raf2Ms` 从 `606.5 ms` 降至 **`293.2 ms`（`-51.7%`）**，主帧 LoAF 从 `530.7 ms` 降至 **`274.3 ms`**；修复侧边栏/容器外误触发全屏字符爆发。 |
| **控制坞重构，设置一眼看懂** | 右侧 Prism Dock 升级为 `64px` 常驻「**图标 + 短文字**」分区导航，外观首屏只留 4 项高频决策，细参折叠收纳；全面清理 **12 语种 759 键**里的工程术语，上手零门槛。 |
| **把主题配色主权真正还给宿主** | `hostAccent` 与 `convTextColor` 解耦，搭赛博朋克 / 超人等第三方主题时零串色、正文链接与行内代码忠实跟随宿主，且经典彩虹光边不被壁纸取色污染。 |
| **持续追平上游 + 防撞防翻车** | 无损同步上游 `v1.1.7-beta.3`（26 个提交），补充 `daemon:reload` **双守护进程互斥保护**、只读 `cdp:inspect` 截图巡检与 29 项静态门禁。 |

> [!TIP]
> **最佳搭配参数**（在 *Prism 控制坞 → 外观* 中调整）：开启 **`保留原主题强调色`（`hostAccent: on`）**、关闭 **`接管对话文字颜色`（`convTextColor: off`）**，即可让外部主题接管主色、链接与文字，同时完整享受特调版的同心流光光边与渐变 ASCII 微光。

---

## 赛博朋克实机细节一览

| 极简控制坞（64px 图文分区导航） | 单细线清爽概览面板（霓虹黄双池额度） |
| :---: | :---: |
| <img src="assets/screenshots/cyberpunk/cyberpunk-dock.jpg" width="320" alt="新版 Prism 控制坞 64px 图文分区导航与精简外观首屏" /> | <img src="assets/screenshots/cyberpunk/cyberpunk-overview.jpg" width="320" alt="单细线清爽概览面板与双池额度条" /> |

| 胶囊输入框 + 同心流光光边 + 底部 ASCII 字符海 |
| :---: |
| <img src="assets/screenshots/cyberpunk/cyberpunk-composer.jpg" width="100%" alt="胶囊输入框与同心圆角霓虹黄流光光边" /> |

| 轻量化弹冲（tinted）用户气泡 + Diff 摘要 + 统一操作栏 |
| :---: |
| <img src="assets/screenshots/cyberpunk/cyberpunk-bubble.jpg" width="100%" alt="轻量化弹冲用户气泡与统一消息操作栏" /> |

---

## UI 细节打磨清单（强迫症级精修）

本特调版除了大功能，重点花了大量精力修掉日常盯着看最难受的 UI 瑕疵：

- **输入框与待发送卡片**
  - 新增 5 档圆角 `composerRadius`（`default` / `sharp 6px` / `medium 12px` / `round 18px` / `pill 24px`）；
  - 顶部待发送/接管卡片改用阶梯圆角 `--ag-cs-top-r`（`6 / 10 / 12 / 14px`），并与 `sidebar-studio` 对话模式联动；
  - 去掉输入框聚焦态多余描边环；底栏按钮与状态栏胶囊统一为无描边 `999px` 悬停胶囊；
  - 发送/停止按钮悬停改为原地微放大（`1.07`），不再上下抖动位移。
- **同心圆角流光光边（消除双弧重影）**
  - 新增 `composerPrismRim: accent` 跟随当前主题色，修复宿主内联切换 `--primary` 时光边颜色不刷新的缓存 bug；
  - 抽离 `src/runtime/prism-rim-geo.js` 支持非均匀边框/圆角，严格对齐 Canvas 位图与同心圆角半径，并修正 `::before` 降级层圆角为 `12px`；
  - 增加 GPU `mask-image` 垂直渐隐：鼠标移到上边时下边绝不跟着亮，正中亮度 100% 不压暗；
  - 锁住经典彩虹光边 `composerPrismRim="on"`，在任意强调色与壁纸取色（`data-ag-wp-tint="1"`）下都不被篡改。
- **轻量化气泡与统一消息操作栏**
  - 移除沉重的毛玻璃/液态玻璃分支，改用零 `backdrop-filter` 的「**弹冲（tinted）**」用户气泡（深色 `#00000033` + `#FFFFFF1A` 细边 / 浅色 `#0000000F` + `#0000001A` 细边），更清爽且更省 GPU；
  - 统一复制、撤回、编辑、Fork、点赞、更多等按钮为整齐的 `24×24` 尺寸、统一圆角与悬停底色；
  - 收窄工具栏图标尺寸选择器范围，修复 `2 个` 子智能体胶囊被裁切问题，恢复 `cascade-system-message-toolbar` 的 `2px` 间距。
- **卡片、分割线与主面板微修**
  - 步骤清单 `step-plan` 去掉死黑底与蓝紫顶光，改为融入主题背景与壁纸的透明微 tint 卡片；
  - `ask-*-entry-readonly` 只读问答记录去掉多余黑底、描边、圆角和阴影，改为透明轻量行直接复用宿主原生 `divide-y` 分割线；
  - 修复概览面板「后台任务」处因 Tailwind v4 `.divide-y` 导致的双横线，并清理 `.divide-y > *` 通配规则；
  - 恢复主面板左上圆角；统一深/浅色壁纸下操作按钮悬停态与浅色 Diff 令牌。
- **切对话、导航与新建首页**
  - 切对话扫光改为极简 `1px` 顶线微光，文字零位移；
  - 弱化左侧「新建对话」按钮，并将 `new-conversation-button` / `system-message-row` 统一对齐至 `var(--ag-cs-r-md)` 圆角预设；
  - 提问导航大纲按钮左右边距对齐为 `8px`，改用中性前景色/半透明圆点；
  - 新建对话首页新增 `homeUsagePanel` 开关（隐藏统计并将问候语下移至输入框上方不遮壁纸）、`homeGlowColor` 配色预设（`follow / prism / rainbow / cyber / sunset / aurora / plasma / mono`），并统一「此计算机 / 项目 / 本地检出」三颗按钮毛玻璃 `999px` 胶囊与悬停态（覆盖宿主 `hover:!bg-transparent`）。
- **控制坞（Prism Dock）体验重做**
  - 右侧导航栏升级为 `64px` 常驻「图标 + 短文字」分区导航，用细分隔线区分核心 4 项（外观 / 主题 / 工作区 / 系统）与可选扩展（壁纸 / 桌宠 / AI）；
  - `01 / 核心外观` 前置场景预设，首屏精简至 4 项高频决策；微光细参、对话与输入外观、遥测细调、缓存诊断、内存快照全部收进默认折叠抽屉；
  - 统一 `TABS` 为导航顺序、`1–7` 快捷键与滑入方向单一来源，修复 `sys-host-settings` 搜索锚点、移除重复设置行；
  - 全面清理 12 语种共 759 键中的工程术语（`GOMEMLIMIT`、`--primary`、`--link`、`/compact`、`LS` 等）。

---

## 相比原版 `RMvdesi/obsidian-prism` 技术改动总表

基于 **Obsidian Prism (`v1.1.7-beta.3-superman.3`)**（已无损合入上游 `v1.1.7-beta.3` 全部 26 个提交）：

| 模块 | 改动概要 |
| --- | --- |
| **`Ch33` 渐变 ASCII 微光** | 新增 OffscreenCanvas WebGL2 Worker 渐变 ASCII 背景微光（默认 `ascii`）、全屏点击扩散冲击波与 `ambientGlowClickBurst` 开关；修复 fallback 画布尺寸与背景层解耦，补齐 `Performance Fitness 9` 门禁。 |
| **切对话性能飞跃** | `matchProv` / `matchProvider` 先走 `querySelector` 快速剪枝，`syncThirdPartyMutex()` 从 33+ 条全量扫描收敛为单条探测（`qsa` **`-81%`**）；首帧触发 `beginRouteTransition(280)` 并延后非关键同步（`raf2Ms` **`-51.7%`**）；修复侧边栏误触发全屏字符爆发，`postWorkerDraw` 增加 `fastKey` 稳态缓存。 |
| **主题色主权解耦** | 新增 `hostAccent` 开关保留宿主 `--primary` / `--link`；修复 `convTextColor` 关闭态语义（`isOffVal`），`--link` 覆盖严格收束至开启且非 `hostAccent` 时，关闭后彻底放手正文、链接、行内代码与文件胶囊颜色（含 `codex-flow` / `inline-diff`）。 |
| **工程工具与护栏** | 新增 `scripts/daemon-reload.mjs` 双守护进程互斥保护（防止误起第二个进程闪烁）；新增只读 `npm run cdp:inspect`（支持 `--selector` / `--clip-shot` 精确元素取图）；补充 `docs/host-compat/gotchas.md`、`docs/CODING_STANDARDS.md`、`style.css <= 208,800 B` 门禁与 `>= 98%` 模块体积预警。 |

---

## 快速安装

> [!IMPORTANT]
> 请在你自己的终端或系统里直接运行安装器，**不要让 Antigravity 内的 AI 自己安装或重启自己**，以免断开当前会话或丢失 `--remote-debugging-port=0` 桥接。

### 方式一：独立安装包（推荐）

前往 [**GitHub Releases**](https://github.com/tiann-lee/obsidian-prism-superman/releases) 下载对应平台安装包：

- **Windows (`x64`)**：`obsidian-prism-installer.exe`（免 Node.js 环境；如被杀软误报请改用方式二源码部署）
- **macOS (`Universal`)**：`Obsidian-Prism-macOS-universal.dmg`（拖入 `/Applications` 后双击打开一次；若 Gatekeeper 拦截可执行 `xattr -cr "/Applications/Obsidian Prism.app"`）
- **Linux**：`obsidian-prism-linux-portable.tar.gz`（解压后执行 `./install.sh`，需 Node.js >= 22）

### 方式二：源码 CLI 部署（零 `.exe`、开发者推荐）

需要 **Node.js >= 22.0.0**（零第三方 `npm install` 依赖）：

```bash
git clone -b custom https://github.com/tiann-lee/obsidian-prism-superman.git
cd obsidian-prism-superman

# 完整安装插件并启动常驻守护进程
npm run install:plugin

# 检查安装与守护进程健康状态
node tools/install-plugin.cjs --status
```

安装完成后点击右上角 **Prism 控制坞** 图标（或按 `Alt+Shift+P`）打开设置。

> 提示：不要把 `npm run inject` 当作正式安装（它只是一次性临时注入，刷新或重启会失效）。

---

## 许可、归属与免责声明

1. **开源协议（GPL-3.0-only + `NOTICE`）**：本特调版严格遵循 [`GPL-3.0-only`](./LICENSE) 开源，完整保留原作者归属：
   - 原版项目：[**`RMvdesi/obsidian-prism`**](https://github.com/RMvdesi/obsidian-prism)（`Copyright (C) 2026 RMvdesi`）
   - 元素周期表设计来源：[**`RMvdesi/prism-periodic-console`**](https://github.com/RMvdesi/prism-periodic-console)
   - 完整第三方开源致谢与许可声明见 [`NOTICE`](./NOTICE) 与 [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)
2. **分支标识说明**：本项目名称为 **`Obsidian Prism特调版`**，为社区个人定制分支，非 `RMvdesi` 官方发布。
3. **非官方免责声明**：本工具为纯本地 UI/体验增强插件，**与 Google LLC 及 Antigravity 官方团队无任何隶属、赞助或背书关系**；零 `app.asar` 补丁、零凭据采集、零 API 中转、零多账号切换。软件按 `"AS IS"` 提供，宿主升级可能导致临时样式失效，使用前请备份个人配置。

<details>
<summary>版本锚点与引用元数据（展开查看）</summary>

- 插件清单：`obsidian-prism@1.1.7-beta.3-superman.3`
- 常用开发命令：`npm run test:gates`（29 项门禁）、`npm run version:check`、`npm run cdp:inspect`、`npm run daemon:reload`
- 完整架构说明：[`.github/ARCHITECTURE.md`](./.github/ARCHITECTURE.md) · [`docs/ROADMAP.md`](./docs/ROADMAP.md) · [`docs/README.zh-CN.md`](./docs/README.zh-CN.md)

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
