# Antigravity Host & Repo Gotchas

Disclosed reference for agents modifying host CSS, theme-color tracking, home toolbar selectors, or ripple/rim modules.

## Live Host Behavior

1. **Theme color switches mutate `html.style` directly.** Antigravity updates `--primary`, `--foreground`, and `--link` inline on `document.documentElement.style` without changing `data-ag-cs-*` attributes, `data-ag-theme-id`, or `<style>` elements. Cache keys for accent color must include inline `--ag-cs-accent` and `--primary` plus `data-ag-cs-host-accent`, and read `getComputedStyle(html)` before falling back to `html.style`.
2. **Tailwind v4 `.divide-y` sets `border-bottom`.** Unlike Tailwind v3 (`border-top`), Antigravity's `.divide-y` (e.g., inside `[data-testid="overview-panel"]`) puts `border-bottom: 1px` on every non-last child. Always clear `border-bottom: 0 !important` on `.divide-y > *` when rendering custom `::before` hairlines.
3. **Home toolbar `Local checkout` carries `hover:!bg-transparent`.** Inside `[data-testid="input-box-bottom-toolbar"]`, `project-selector-trigger` does not carry `!bg-transparent`, whereas `environment-selector-trigger` wraps `NewConversationToolbarButton` with Tailwind's `hover:!bg-transparent`. Style `[data-testid="input-box-bottom-toolbar"] button:not(#_)` under `:is(#antigravity\.agentSidePanelInputBox,.agy-home)` to unify idle, hover, and open states.
4. **Live CDP port & target selection.** Read `DevToolsActivePort` instead of hardcoding `9222`, and prefer `http://127.0.0.1:<port>/` targets over `data:` splash pages or embedded webviews. Use `npm run cdp:inspect -- --list` or `--file <script>`.

## Module Naming Traps

- `ripple-core.js` registers its browser global as **`window.__agCsRippleCore`** (not `__agPrismRipple`).
- `home-ripple-host.js` gets the document via **`docOf()`** (not `getDoc()`).
- On this macOS shell environment, `rg` may not be installed; use `grep -rn`.
