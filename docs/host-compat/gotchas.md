# Antigravity Host & Repo Gotchas

Disclosed reference for agents modifying host CSS, theme-color tracking, home toolbar selectors, or ripple/rim modules.

## Live Host Behavior

1. **Theme color switches mutate `html.style` directly.** Antigravity updates `--primary`, `--foreground`, and `--link` inline on `document.documentElement.style` without changing `data-ag-cs-*` attributes, `data-ag-theme-id`, or `<style>` elements. Cache keys for accent color must include inline `--ag-cs-accent` and `--primary` plus `data-ag-cs-host-accent`, and read `getComputedStyle(html)` before falling back to `html.style`.
2. **Tailwind v4 `.divide-y` sets `border-bottom`.** Unlike Tailwind v3 (`border-top`), Antigravity's `.divide-y` (e.g., inside `[data-testid="overview-panel"]`) puts `border-bottom: 1px` on every non-last child. Always clear `border-bottom: 0 !important` on `.divide-y > *` when rendering custom `::before` hairlines.
3. **Home toolbar `Local checkout` carries `hover:!bg-transparent`.** Inside `[data-testid="input-box-bottom-toolbar"]`, `project-selector-trigger` does not carry `!bg-transparent`, whereas `environment-selector-trigger` wraps `NewConversationToolbarButton` with Tailwind's `hover:!bg-transparent`. Style `[data-testid="input-box-bottom-toolbar"] button:not(#_)` under `:is(#antigravity\.agentSidePanelInputBox,.agy-home)` to unify idle, hover, and open states.
4. **Live CDP port & target selection.** Read `DevToolsActivePort` instead of hardcoding `9222`, and prefer `http://127.0.0.1:<port>/` targets over `data:` splash pages or embedded webviews. Use `npm run cdp:inspect -- --list`, `--selector "<css>"` (with optional `--clip-shot <out.png>`), or `--file <script>`.
5. **Conversation scroll container & collapsed read-only Q&A rows.** The main conversation scroller is `[data-testid="autoscroll-viewport"]` (not a generic `.overflow-y-auto` query). Read-only `[data-testid="ask-question-entry-readonly"]` entries sit inside collapsed `worked-for-collapsible` groups in a native `divide-y divide-border` container; keep them transparent and divider-only rather than wrapping them as heavy opaque cards.
6. **Main stylesheet lives in `document.adoptedStyleSheets`.** Inspect live Prism CSS rules through `document.adoptedStyleSheets` rather than `#ag-prism-css` (which is empty when adopted sheets are active).
7. **Sync live plugin via `npm run install:plugin`, not `daemon:reload`.** Antigravity launches the installed plugin sidecar (`../daemon/main.mjs`) independently of the repo's `.daemon.pid`. Running `npm run daemon:reload` while that sidecar is alive spawns a competing daemon that flickers the window every 4 seconds (`Hot-healed window`).
8. **Release tag preflight checklist.** Run `node scripts/bump-version.mjs <ver>`, add `## [<ver>] - YYYY-MM-DD` with `### 中文更新摘要` in `CHANGELOG.md`, verify `node scripts/bump-version.mjs --check --tag v<ver>`, and ensure GitHub Actions is enabled on the fork before pushing the `v*` tag.
9. **Opaque wrapper between `[data-main-content-body]` and `conversation-view`.** When `convRipple` is off, `[data-testid="overview-panel-host"] > div.flex-1.min-w-0.h-full` paints an opaque `#0b0b0e` backdrop above children mounted on `[data-main-content-body]`. Independent background layers (e.g., `ambientFx`) must mirror the full transparency selector list from `style.css` (with Browser-Hole guards) rather than assuming `convRipple` clears it.

## Module Naming Traps

- `ripple-core.js` registers its browser global as **`window.__agCsRippleCore`** (not `__agPrismRipple`).
- `home-ripple-host.js` gets the document via **`docOf()`** (not `getDoc()`).
- On this macOS shell environment, `rg` may not be installed; use `grep -rn`.
