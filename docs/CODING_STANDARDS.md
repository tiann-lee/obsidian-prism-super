# Coding Standards (Review Reference)

Judgement-call standards read during `/code-review`, complementing automated checks in `npm run test:gates`.

## Shared Logic & State

- **Single accent-color helper.** Read theme accent keys, RGB values, rim stops, and composer vertical masks through `ripple-core.js` (`getThemeAccentKey`, `readThemeAccentRgb`, `buildAccentRimStops`, `computeRimVerticalMask`). Do not duplicate CSS-variable color parsing across modules.
- **Transient inline styles must reset on teardown.** Any module that writes inline style properties (e.g., `maskImage`, `display`, custom properties) onto host or canvas elements must clear them in every hide, shrink, early-return, and teardown path.
- **Gate replacement optical layers in Ch1 boot.** When a Ch2+ channel replaces a Ch1 optical layer (e.g., `ambientFx` replacing `conv-aura` / `ag-cs-brand-glow`), sync its suppression attribute in `ui-runtime.js` `applyRootAttrs()` so Ch1 never mounts or flashes the replaced layer before Ch2+ loads.

## Visual & Design Discipline

- **Stepped optical radii over identical copy.** Stacked secondary cards (queued/takeover cards above the composer) should follow the composer radius setting with smaller stepped values (e.g., `6 / 10 / 12 / 14px`) rather than copying large pill radii (`24px`) verbatim.
- **No budget-gaming compression.** When a module approaches its 40 KB cap (`ADR-008`), extract shared logic into a lower-layer helper module rather than stripping whitespace or collapsing readable identifiers.
- **Keep `style.css` within raw budget before finishing.** `test/gates/performance-fitness.test.mjs` enforces `style.css <= 208,800 B` / `860` lines and `darkChatActiveBytes < 180 KB`; deduplicate redundant variable overrides instead of raising thresholds.
- **Reuse lightweight host grouping.** When the host already groups read-only rows with `divide-y` / outer hairline borders (e.g., `ask-*-entry-readonly`), keep rows transparent and tint only the divider instead of wrapping each row in opaque `.rounded-xl.bg-card` chrome.
- **Scope fixed icon-button sizing strictly.** Inside toolbars that mix icons and text pills (e.g., subagent count pills in `cascade-system-message-toolbar`), bind `24x24 / padding: 0` explicitly to icon classes (`.agy-button-icon`, `.agy-button-icon-sm`, `.ag-cs-turn-more-btn`) rather than broad `button:not(...)` selectors.

## Tooling & Hygiene

- **No hardcoded volatile counts in comments.** Avoid writing schema key counts or rule totals in source comments (`CdpClient.cs`, `CdpClient.swift`) that drift on the next config addition.
- **Runtime backups stay untracked.** Daemon snapshots under `backups/` must remain ignored in `.gitignore`.
