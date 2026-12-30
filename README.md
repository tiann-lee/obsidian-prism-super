<div align="center">

<img src="assets/logo.svg" width="96" height="96" alt="Obsidian Prism特调版 Logo" />

# Obsidian Prism特调版

**专为 Antigravity 打磨的视觉精修、极简控制坞、渐变 ASCII 微光与丝滑切页定制分支**

推荐搭配 [**tiann-lee/superman-themes**](https://github.com/tiann-lee/superman-themes)（超人主题）或 [**tiann-lee/cyberpunk-night-city**](https://github.com/tiann-lee/cyberpunk-night-city) 食用，体验最佳！

[**更新日志**](./CHANGELOG.md) · [**版本发布 (Releases)**](https://github.com/tiann-lee/obsidian-prism-superman/releases) · [**配套超人主题**](https://github.com/tiann-lee/superman-themes) · [**原版仓库 (`RMvdesi/obsidian-prism`)**](https://github.com/RMvdesi/obsidian-prism) · [**兼容矩阵**](./docs/host-compat/matrix.md)

<p>
  <a href="https://github.com/tiann-lee/obsidian-prism-superman/releases"><img src="https://img.shields.io/github/v/release/tiann-lee/obsidian-prism-superman?include_prereleases&style=flat-square&color=3186ff&label=Release" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Version-1.1.7--beta.3--superman.3-0f172a?style=flat-square" alt="Version 1.1.7-beta.3-superman.3" />
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20Universal%20%7C%20Linux-1e293b?style=flat-square" alt="Platform" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-2563eb?style=flat-square" alt="License: GPL-3.0" /></a>
  <a href="./NOTICE"><img src="https://img.shields.io/badge/Attribution-Required%20(NOTICE)-8b5cf6?style=flat-square" alt="Attribution Required" /></a>
</p>

> [!NOTE]
> 本仓库是基于 [**RMvdesi/obsidian-prism**](https://github.com/RMvdesi/obsidian-prism)（已同步至 `v1.1.7-beta.3`）的中文特调分支（**GPL-3.0**）。**原版功能介绍已省略**，本页只展示特调版新增、精修与优化了什么；如需查看原版完整功能文档，请直接前往 [原版仓库](https://github.com/RMvdesi/obsidian-prism)。

<img src="assets/screenshots/superman/superman-ascii-glow.webp" width="100%" alt="Obsidian Prism v1.1.7-beta.3-superman.3 showcase" />

<sub>实机动图：`Ch33` 渐变 ASCII 微光（默认 `ascii`） + 胶囊输入框 + 主题色流光光边悬停跟随（上边扫光时下边零串亮）。</sub>

<br />

<img src="assets/screenshots/superman/superman-hero.jpg" width="100%" alt="Obsidian Prism特调版 实机工作台" />

<sub>实机全貌：搭配 `superman-themes`（`composerRadius: pill`、`composerPrismRim: accent`、`hostAccent: on`、`convTextColor: off`）。</sub>

</div>

---

## 为什么选择特调版？（核心优势）

| 优势 | 具体提升 |
| --- | --- |
| **更有氛围感的微光与光学细节** | 新增 **`Ch33` 渐变 ASCII 微光**（默认 `ascii`，独立 OffscreenCanvas WebGL2 Worker 渲染），叠加同心圆角流光光边、透明融壁纸 `step-plan` 卡片与无死黑「弹冲（tinted）」气泡，好看但不刺眼。 |
| **切对话更快、帧率更稳** | 单次切对话 `document.querySelectorAll` 从 `1,239` 次砍至 **`235` 次（`-81%`）**，切换首帧 `raf2Ms` 从 `606.5 ms` 降至 **`293.2 ms`（`-51.7%`）**，主帧 LoAF 从 `530.7 ms` 降至 **`274.3 ms`**；同时修复侧边栏/容器外点击误触发全屏字符爆发。 |
| **控制坞重构，设置一眼看懂** | 右侧 Prism Dock 升级为 `64px` 常驻「**图标 + 短文字**」分区导航，外观首屏只保留 4 项高频决策，细参折叠收纳；全面清理 **12 语种 759 键**里的工程术语，上手零门槛。 |
| **把主题配色主权真正还给宿主** | `hostAccent` 与 `convTextColor` 解耦，搭 `superman-themes` / `cyberpunk-night-city` 等第三方主题时零串色、正文链接与行内代码忠实跟随宿主，且经典彩虹光边不被壁纸取色污染。 |
| **持续追平上游 + 防撞防翻车** | 无损同步上游 `v1.1.7-beta.3`（26 个提交），补充 `daemon:reload` **双守护进程互斥保护**、只读 `cdp:inspect` 截图巡检、体积与同心圆角静态门禁。 |

> [!TIP]
> **最佳搭配参数**（在 *Prism 控制坞 → 外观* 中调整）：开启 **`保留原主题强调色`（`hostAccent: on`）**、关闭 **`接管对话文字颜色`（`convTextColor: off`）**，即可让外部主题接管主色、链接与文字，同时保留特调版的顺滑棱镜光边与 ASCII 微光。

---

## 实机细节一览

| 极简控制坞（64px 图文分区导航） | 透明步骤卡片（融入壁纸） |
| :---: | :---: |
| <img src="assets/screenshots/superman/superman-dock.jpg" width="320" alt="新版 Prism 控制坞 64px 图文分区导航与精简外观首屏" /> | <img src="assets/screenshots/superman/superman-step-plan.jpg" width="100%" alt="透明融壁纸步骤卡片" /> |
| **胶囊输入框与主题色停止环** | **单细线清爽概览面板** |
| <img src="assets/screenshots/superman/superman-composer.jpg" width="100%" alt="胶囊输入框与主题色停止环" /> | <img src="assets/screenshots/superman/superman-overview.jpg" width="100%" alt="单细线清爽概览面板" /> |

---

## 相比原版 `RMvdesi/obsidian-prism` 改了什么

基于 **Obsidian Prism (`v1.1.7-beta.3-superman.3`)**（无损合入上游 `v1.1.7-beta.3` 全部 26 个提交）的完整特调清单：

| 模块 | 特调改动 |
| --- | --- |
| **`Ch33` 渐变 ASCII 微光** | 新增 `ambientFx` 渐变 ASCII 背景微光（默认 `ascii`），采用 OffscreenCanvas WebGL2 Worker 离线程渲染并自带 12 语种控制坞细调；新增 **`ambientGlowClickBurst`** 点击扩散开关（默认 `on`，关闭时立即回收瞬态波纹）；修复 fallback 画布尺寸与背景层解耦，补齐 `Performance Fitness 9` 门禁。 |
| **切对话性能专项优化** | 第三方互斥检测 `matchProv` / `matchProvider` 先走 `querySelector` 快速剪枝，`syncThirdPartyMutex()` 从 33+ 条全量扫描收敛为单条探测（`qsa` **`-81%`**）；`stampForeignMutation()` 延迟 `closest()`；点击对话行首帧触发 `beginRouteTransition(280)` 并延后非关键同步（`raf2Ms` **`-51.7%`**）；修复 `onPtrDown` 在侧边栏误触发全屏字符爆发，`postWorkerDraw` 增加 `fastKey` 稳态缓存。 |
| **Prism Dock 控制坞精简** | 右侧导航升级为 `64px` 常驻「图标 + 短文字」分区栏，细分隔线区分核心 4 项（外观 / 主题 / 工作区 / 系统）与可选扩展（壁纸 / 桌宠 / AI）；`01 / 核心外观` 前置场景预设并精简首屏为 4 项高频决策，微光细参 / 对话与输入外观 / 遥测细调 / 缓存诊断 / 内存快照全部收进折叠抽屉；统一 `TABS` 为顺序、快捷键与动画方向单源，修复 `sys-host-settings` 搜索锚点与重复设置行；清理 12 语种 759 键中的工程术语（`GOMEMLIMIT`、`--primary`、`/compact`、`LS` 等）。 |
| **输入框与同心圆角光边** | 新增 `composerRadius` 圆角档位（`default` / `sharp` 6px / `medium` 12px / `round` 18px / `pill` 24px），待发送/接管卡片改用阶梯圆角 `--ag-cs-top-r`（`6 / 10 / 12 / 14px`）；移除输入聚焦描边环，发送/停止按钮悬停原地微放大（`1.07`）零位移。新增 `composerPrismRim: accent`（跟随主题色），抽离 `src/runtime/prism-rim-geo.js` 对齐位图与非均匀同心圆角，消除转角双弧重影；GPU `mask-image` 垂直渐隐确保上边发光时下边不串亮；修复经典彩虹光边 `composerPrismRim="on"` 被壁纸取色覆盖的问题。 |
| **主题色主权与气泡精修** | 新增 `hostAccent` 开关保留宿主 `--primary` / `--link`；修复 `convTextColor` 关闭态语义（`isOffVal`），`--link` 覆盖严格收束至开启且非 `hostAccent` 时，关闭后彻底放手正文、链接、行内代码与文件胶囊颜色（含 `codex-flow` / `inline-diff`）。用户气泡改为轻量化「**弹冲（tinted）**」样式（零 `backdrop-filter`），统一消息操作按钮（复制/撤回/编辑/Fork/点赞/更多）尺寸与悬停，修复子智能体胶囊裁剪并恢复工具栏 `2px` 间距。 |
| **新建首页与界面 Bug 修复** | 新增 `homeUsagePanel` 开关隐藏统计面板并将问候语下移至输入框上方不遮壁纸；新增 `homeGlowColor` 配色预设并与光边共用强调色解析；统一首页三颗工具按钮毛玻璃 `999px` 胶囊；步骤清单 `step-plan` 去死黑底与蓝紫顶光；`ask-*-entry-readonly` 改为复用宿主 `divide-y` 的轻量透明行；修复 Tailwind v4 `.divide-y` 双横线与通配规则；恢复主面板左上圆角；切对话扫光改为 `1px` 顶线微光且文字零位移；提问导航左右边距统一 `8px` 并中性化圆点。 |
| **工程工具与守护进程护栏** | 新增 `scripts/daemon-reload.mjs` **双守护进程互斥保护**（防止误起第二个进程导致画面闪烁）；新增只读 `npm run cdp:inspect`（支持 `--selector` / `--clip-shot` 精确元素取图）；补充 `docs/host-compat/gotchas.md`、`docs/CODING_STANDARDS.md`、`style.css <= 208,800 B` 门禁与全仓 `>= 98%` 模块体积预警；修复探针 JSON `process.exitCode` 输出截断。 |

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
- 常用开发命令：`npm run test:gates`（28 项门禁）、`npm run version:check`、`npm run cdp:inspect`、`npm run daemon:reload`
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
