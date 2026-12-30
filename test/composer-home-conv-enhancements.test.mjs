// Regression tests for composer radius, composer prism rim accent mode,
// home usage panel toggle + greeting drop, home glow color presets, and conversation text color boost.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const schema = require(path.join(ROOT, 'src/config/schema.cjs'));
const dockStore = require(path.join(ROOT, 'vendor/prism-dock/dock-store.js'));
const rippleCore = require(path.join(ROOT, 'ripple-core.js'));
const { createHomeRippleController } = require(path.join(ROOT, 'home-ripple-host.js'));
const { createPrismRimCanvasController } = require(path.join(ROOT, 'prism-rim-canvas.js'));
const { createHomeStudioPanelController } = require(path.join(ROOT, 'home-studio-panel.js'));

const NEW_I18N_KEYS = [
  'wsComposerRadius', 'wsRadDef', 'wsRadSharp', 'wsRadMed', 'wsRadRound', 'wsRadPill',
  'wsPrismRimAccent',
  'appHomeUsagePanel', 'appHomeUsagePanelDesc',
  'appHomeGlowColor', 'ao.glowPrism', 'ao.glowRainbow', 'ao.glowCyber', 'ao.glowSunset', 'ao.glowAurora', 'ao.glowPlasma',
  'appConvTextColor', 'appConvTextColorDesc',
  'appHostAccent', 'appHostAccentDesc',
  'ao.tinted', 'appSecChatSurface', 'appSecHome',
  'wsGrpModels', 'wsGrpInputAssist', 'wsGrpSidebarPreview',
];
const ALL_12 = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr', 'vi', 'pt-BR', 'ru'];
const NON_CJK = ['en', 'ko', 'es', 'fr', 'de', 'tr', 'vi', 'pt-BR', 'ru'];
const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;

test('Schema, example config, dock store, and teardown cover all 5 enhancements', () => {
  const example = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.example.json'), 'utf8'));

  assert.equal(schema.DEFAULT_CONFIG.userBubbleStyle, 'classic');
  assert.equal(example.userBubbleStyle, 'classic');
  assert.equal(schema.validateConfigEntry('userBubbleStyle', 'tinted'), true);
  assert.equal(schema.validateConfigEntry('userBubbleStyle', 'frosted'), false);
  assert.equal(schema.validateConfigEntry('userBubbleStyle', 'liquid'), false);
  assert.equal('userBubbleBlur' in schema.DEFAULT_CONFIG, false);
  assert.equal('userBubbleOpacity' in schema.DEFAULT_CONFIG, false);
  assert.equal('userBubbleBlur' in example, false);
  assert.equal('userBubbleOpacity' in example, false);

  assert.equal(schema.DEFAULT_CONFIG.composerRadius, 'default');
  assert.equal(example.composerRadius, 'default');
  for (const v of ['default', 'sharp', 'medium', 'round', 'pill']) {
    assert.equal(schema.validateConfigEntry('composerRadius', v), true);
  }
  assert.equal(schema.validateConfigEntry('composerRadius', 'invalid'), false);

  assert.equal(schema.DEFAULT_CONFIG.composerPrismRim, 'on');
  assert.equal(schema.validateConfigEntry('composerPrismRim', 'accent'), true);
  assert.equal(schema.reconcileConfigAliases({ composerPrismRim: 'theme' }).composerPrismRim, 'accent');
  assert.equal(dockStore.normCfgVal('composerPrismRim', 'theme'), 'accent');
  assert.equal(dockStore.normCfgVal('composerPrismRim', 'accent'), 'accent');

  assert.equal(schema.DEFAULT_CONFIG.homeUsagePanel, true);
  assert.equal(example.homeUsagePanel, true);
  assert.equal(schema.validateConfigEntry('homeUsagePanel', false), true);
  assert.equal(schema.reconcileConfigAliases({ homeUsagePanel: 'off' }).homeUsagePanel, false);

  assert.equal(schema.DEFAULT_CONFIG.homeGlowColor, 'follow');
  assert.equal(example.homeGlowColor, 'follow');
  for (const v of ['follow', 'prism', 'rainbow', 'cyber', 'sunset', 'aurora', 'plasma', 'mono']) {
    assert.equal(schema.validateConfigEntry('homeGlowColor', v), true);
  }
  assert.equal(schema.validateConfigEntry('homeGlowColor', 'neon-bogus'), false);

  assert.equal(schema.DEFAULT_CONFIG.convTextColor, 'on');
  assert.equal(example.convTextColor, 'on');
  assert.equal(schema.validateConfigEntry('convTextColor', 'on'), true);
  assert.equal(schema.validateConfigEntry('convTextColor', 'off'), true);
  assert.equal(schema.reconcileConfigAliases({ convTextColor: false }).convTextColor, 'off');
  assert.equal(dockStore.normCfgVal('convTextColor', false), 'off');
  assert.equal(dockStore.DEFAULT_CONFIG.convTextColor, 'on');

  assert.equal(schema.DEFAULT_CONFIG.hostAccent, 'off');
  assert.equal(example.hostAccent, 'off');
  assert.equal(schema.validateConfigEntry('hostAccent', 'on'), true);
  assert.equal(schema.validateConfigEntry('hostAccent', 'off'), true);
  assert.equal(schema.reconcileConfigAliases({ hostAccent: true }).hostAccent, 'on');
  assert.equal(dockStore.normCfgVal('hostAccent', true), 'on');

  const teardownSrc = fs.readFileSync(path.join(ROOT, 'src/channels/teardown.cjs'), 'utf8');
  for (const attr of ['data-ag-cs-composer-radius', 'data-ag-cs-home-usage', 'data-ag-cs-home-glow-color', 'data-ag-cs-conv-text-color', 'data-ag-cs-host-accent']) {
    assert.ok(teardownSrc.includes(attr), `teardown.cjs must remove ${attr}`);
  }
});

test('style.css defines rules for composerRadius, prism-rim accent, homeUsagePanel off, and convTextColor on', () => {
  const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  assert.match(css, /data-ag-cs-composer-radius="sharp"\]\{--ag-cs-composer-r:6px;--ag-cs-top-r:6px\}/);
  assert.match(css, /data-ag-cs-composer-radius="medium"\]\{--ag-cs-composer-r:12px;--ag-cs-top-r:10px\}/);
  assert.match(css, /data-ag-cs-composer-radius="round"\]\{--ag-cs-composer-r:18px;--ag-cs-top-r:12px\}/);
  assert.match(css, /data-ag-cs-composer-radius="pill"\]\{--ag-cs-composer-r:24px;--ag-cs-top-r:14px\}/);
  assert.match(css, /border-radius:var\(--ag-cs-composer-r,var\(--ag-cs-r-lg\)\)!important/);
  assert.match(css, /border-radius:var\(--ag-cs-top-r,var\(--ag-cs-r-lg\)\)!important/);
  assert.match(css, /data-ag-cs-prism-rim="accent"/);
  assert.match(css, /data-ag-cs-home="studio"\]\[data-ag-cs-home-usage="off"\] \.agy-home/);
  assert.match(css, /justify-content:flex-end!important/);
  assert.match(css, /\[data-ag-cs-conv-text-color="on"\]\{--foreground:#F2F2F5!important/);
  assert.match(css, /html\[data-ag-cs-style\]\[data-ag-cs-conv-text-color="on"\]\{/);
  assert.equal(css.includes('li::marker{color:'), false, 'convTextColor must NOT add extra heading/bold/marker accent tinting');
  assert.match(css, /:not\(\[data-ag-cs-host-accent="on"\]\)/);
  assert.match(css, /&\[data-ag-cs-host-accent="on"\]\{/);
  // accentTone link overrides must also yield when convTextColor is off or hostAccent is on
  assert.equal(/&\[data-ag-cs-accent="(?:cobalt|iris|amber|mono)"\],&\[data-ag-cs-accent="(?:cobalt|iris|amber|mono)"\]>body\{[^}]*--link:/.test(css), false, 'bare accentTone rules must not override --link unconditionally');
  const gatedLinks = css.match(/&\[data-ag-cs-accent\]:not\(\[data-ag-cs-accent="follow"\]\):not\(\[data-ag-cs-host-accent="on"\]\)\[data-ag-cs-conv-text-color="on"\]\{--link:color-mix\(in srgb,var\(--ag-cs-accent\) \d+%,#(?:FFF|000)\)!important\}/g) || [];
  assert.equal(gatedLinks.length, 2, 'both dark and light accentTone --link overrides must be gated by hostAccent!=on and convTextColor=on');
  const uiSrc = fs.readFileSync(path.join(ROOT, 'ui-runtime.js'), 'utf8');
  assert.match(uiSrc, /isOffVal\s*=\s*\(v\)\s*=>\s*v\s*===\s*false\s*\|\|\s*v\s*===\s*0/);
  assert.match(uiSrc, /out\.convTextColor\s*=\s*toOnOff\(!isOffVal\(out\.convTextColor\)\)/);
  assert.match(uiSrc, /'convTextColor' in patch && \(patch\.convTextColor = toOnOff\(!isOffVal\(patch\.convTextColor\)\)\)/);
  const cfCss = fs.readFileSync(path.join(ROOT, 'vendor/codex-flow/codex-flow-styles.js'), 'utf8');
  assert.match(cfCss, /\[data-ag-cs-codex-flow="on"\]\[data-ag-cs-conv-text-color="on"\]/);
  const idCss = fs.readFileSync(path.join(ROOT, 'vendor/inline-diff/inline-diff-styles.js'), 'utf8');
  assert.match(idCss, /\[data-ag-cs-conv-text-color="on"\] \[data-ag-diff-chip="1"\]/);
  assert.match(css, /:is\(\[data-testid="user-message-actions"\],\[data-testid="cascade-system-message-toolbar"\]\)\{gap:2px;/);
  assert.match(css, /:is\(\[data-testid="user-message-actions"\] button,\[data-testid="cascade-system-message-toolbar"\] button:is\(\.agy-button-icon,\.agy-button-icon-sm,\.ag-cs-turn-more-btn\)\)\{[^}]*width:24px!important;height:24px!important;padding:0!important;border:0!important;[^}]*border-radius:var\(--ag-cs-r-sm\)!important/);
  assert.equal(css.includes('button:not(.ag-cs-turn-diff-btn)'), false, 'must scope 24px icon sizing strictly to icon-only buttons so pill buttons like subagent counts are never clipped');
  assert.match(css, /#ag-prism-theme-toggle\{[^}]*border-radius:var\(--ag-cs-r-sm,4px\)!important/);
  const dockShellSrc = fs.readFileSync(path.join(ROOT, 'vendor/prism-dock/dock-shell.js'), 'utf8');
  assert.match(dockShellSrc, /\.ag-prism-dock-trigger\.ag-prism-dock-trigger\[data-testid="ag-prism-dock-trigger"\]\{[^}]*border-radius:var\(--ag-cs-r-sm,4px\)!important/);
  assert.match(css, /\[data-testid="system-message-row"\]\{border:1px solid var\(--_kb\)!important;border-radius:var\(--ag-cs-r-md\)!important;[^}]*& button\{border-radius:calc\(var\(--ag-cs-r-md\) - 1px\)!important\}\}/);
  assert.match(css, /html\[data-ag-cs-style\] \[data-testid="new-conversation-button"\]\{border:0!important;border-radius:var\(--ag-cs-r-md\)!important;/);
  assert.equal(css.includes('[data-testid="revert-button"]'), false, 'revert-button must share unified message action bar style with no special border/red hover');
  const cmCss = fs.readFileSync(path.join(ROOT, 'vendor/context-menu/context-menu-styles.js'), 'utf8');
  assert.match(cmCss, /\.ag-cs-turn-diff-btn,& \.ag-cs-turn-more-btn\{[^}]*height:24px;min-width:24px;[^}]*border-radius:var\(--ag-cs-r-sm,4px\)/);
  assert.match(cmCss, /\.ag-cs-turn-more-btn\{display:inline-grid;place-items:center;width:24px;padding:0\}/);
  const wpSecCss = fs.readFileSync(path.join(ROOT, 'vendor/wallpaper/optics-css-secondary.js'), 'utf8');
  assert.match(wpSecCss, /MSG_TOOLBAR\}[^`]*background:var\(--ag-cs-hover-wash,#ffffff1a\)!important;color:var\(--foreground,#F2F6FC\)!important/);
});

test('prism-rim-canvas uses live theme accent color when data-ag-cs-prism-rim="accent"', () => {
  const attrs = new Map([
    ['data-ag-cs-prism-rim', 'accent'],
    ['data-ag-cs-accent', 'follow'],
    ['data-ag-cs-palette', 'obsidian'],
    ['data-ag-cs-composer-radius', 'round'],
    ['data-ag-cs-ambient', '1'],
  ]);
  const stops = [];
  const fakeCtx = {
    globalAlpha: 1,
    clearRect() {},
    save() {},
    restore() {},
    translate() {},
    clip() {},
    beginPath() {},
    roundRect() {},
    moveTo() {},
    arcTo() {},
    closePath() {},
    stroke() {},
    fillRect() {},
    createRadialGradient() {
      return {
        addColorStop(o, c) {
          stops.push([o, c]);
        },
      };
    },
  };
  const fakeCanvas = {
    className: 'ag-cs-prism-rim-cv',
    width: 0,
    height: 0,
    isConnected: true,
    style: { setProperty() {}, display: 'none' },
    setAttribute() {},
    getContext: () => fakeCtx,
    remove() {},
  };
  const fakeBox = {
    isConnected: true,
    firstElementChild: fakeCanvas,
    classList: { contains: (c) => c === 'surface-composer-card' },
    style: { setProperty() {} },
    getAttribute: (k) => (k === 'data-ag-cs-prism-box' ? '1' : null),
    hasAttribute: () => true,
    removeAttribute() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 300, bottom: 100, width: 300, height: 100 }),
    querySelector: () => fakeCanvas,
    appendChild() {},
    closest: () => null,
    contains: () => false,
  };
  fakeCanvas.parentElement = fakeBox;

  const html = {
    getAttribute: (k) => attrs.get(k) ?? null,
    hasAttribute: (k) => attrs.has(k),
    style: { getPropertyValue: (k) => (k === '--ag-cs-accent' ? '#a855f7' : '') },
    addEventListener() {},
    removeEventListener() {},
  };
  let rafCb = null;
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCaf = globalThis.cancelAnimationFrame;
  const prevGcs = globalThis.getComputedStyle;
  const prevCore = globalThis.__agCsRippleCore;
  globalThis.__agCsRippleCore = rippleCore;
  globalThis.document = {
    hidden: false,
    documentElement: html,
    createElement: () => fakeCanvas,
    querySelectorAll: (s) => (s.includes('data-ag-cs-prism-box') ? [fakeBox] : s === '.ag-cs-prism-rim-cv' ? [fakeCanvas] : []),
    addEventListener() {},
    removeEventListener() {},
  };
  globalThis.window = {
    devicePixelRatio: 1,
    getComputedStyle: (el) => (el === fakeBox ? { borderTopLeftRadius: '18px' } : { getPropertyValue: () => '' }),
    addEventListener() {},
    removeEventListener() {},
  };
  globalThis.getComputedStyle = globalThis.window.getComputedStyle;
  globalThis.requestAnimationFrame = (fn) => { rafCb = fn; return 1; };
  globalThis.cancelAnimationFrame = () => { rafCb = null; };
  try {
    const ctl = createPrismRimCanvasController({
      isDestroyed: () => false,
      isAllowed: () => true,
      isDarkTheme: () => true,
      motionReduced: () => false,
      getMinFrameGapMs: () => 0,
      getAmbientIntensity: () => 1,
      getAccentTone: () => 'follow',
      canMountRealCanvas: () => true,
      setAttrIfChanged: () => {},
      runGuardedMut: (fn) => fn(),
      getActiveCrystalTrack: () => null,
      setCrystalPointerClient: () => {},
    });
    ctl.onPointerMove({ clientX: 120, clientY: 50, target: fakeBox });
    if (rafCb) rafCb(100);
    assert.ok(stops.length >= 4, 'expected accent radial gradient stops');
    assert.ok(stops.some(([, c]) => c.includes('168,85,247')), `expected #a855f7 accent RGB in gradient stops, got ${JSON.stringify(stops)}`);
    ctl.teardown();
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.requestAnimationFrame = prevRaf;
    globalThis.cancelAnimationFrame = prevCaf;
    globalThis.getComputedStyle = prevGcs;
    if (prevCore === undefined) delete globalThis.__agCsRippleCore; else globalThis.__agCsRippleCore = prevCore;
  }
});

test('prism-rim-canvas refreshes accent rim immediately on live host --primary change and prefers computed --ag-cs-accent over inline host --primary', () => {
  const attrs = new Map([
    ['data-ag-cs-prism-rim', 'accent'],
    ['data-ag-cs-accent', 'follow'],
    ['data-ag-cs-host-accent', 'on'],
    ['data-ag-cs-palette', 'obsidian'],
    ['data-ag-cs-composer-radius', 'round'],
    ['data-ag-cs-ambient', '1'],
  ]);
  let inlinePrimary = '#3b9eff';
  let computedAccent = '#3b9eff';
  const stops = [];
  const fakeCtx = {
    globalAlpha: 1,
    clearRect() {}, save() {}, restore() {}, translate() {}, clip() {},
    beginPath() {}, roundRect() {}, moveTo() {}, arcTo() {}, closePath() {}, stroke() {}, fillRect() {},
    createRadialGradient() { return { addColorStop(o, c) { stops.push([o, c]); } }; },
  };
  const fakeCanvas = {
    className: 'ag-cs-prism-rim-cv', width: 0, height: 0, isConnected: true,
    style: { setProperty() {}, display: 'none' }, setAttribute() {},
    getContext: () => fakeCtx, remove() {},
  };
  const fakeBox = {
    isConnected: true, firstElementChild: fakeCanvas,
    classList: { contains: (c) => c === 'surface-composer-card' },
    style: { setProperty() {} },
    getAttribute: (k) => (k === 'data-ag-cs-prism-box' ? '1' : null),
    hasAttribute: () => true, removeAttribute() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 300, bottom: 100, width: 300, height: 100 }),
    querySelector: () => fakeCanvas, appendChild() {}, closest: () => null, contains: () => false,
  };
  fakeCanvas.parentElement = fakeBox;
  const html = {
    getAttribute: (k) => attrs.get(k) ?? null,
    hasAttribute: (k) => attrs.has(k),
    style: { getPropertyValue: (k) => (k === '--primary' ? inlinePrimary : '') },
    addEventListener() {}, removeEventListener() {},
  };
  let rafCb = null;
  const prevDoc = globalThis.document, prevWin = globalThis.window, prevRaf = globalThis.requestAnimationFrame, prevCaf = globalThis.cancelAnimationFrame, prevGcs = globalThis.getComputedStyle, prevCore = globalThis.__agCsRippleCore;
  globalThis.__agCsRippleCore = rippleCore;
  globalThis.document = {
    hidden: false, documentElement: html, createElement: () => fakeCanvas,
    querySelectorAll: (s) => (s.includes('data-ag-cs-prism-box') ? [fakeBox] : s === '.ag-cs-prism-rim-cv' ? [fakeCanvas] : []),
    addEventListener() {}, removeEventListener() {},
  };
  globalThis.window = {
    devicePixelRatio: 1,
    getComputedStyle: (el) => (el === fakeBox ? { borderTopLeftRadius: '18px' } : { getPropertyValue: (k) => (k === '--ag-cs-accent' ? computedAccent : k === '--primary' ? inlinePrimary : '') }),
    addEventListener() {}, removeEventListener() {},
  };
  globalThis.getComputedStyle = globalThis.window.getComputedStyle;
  globalThis.requestAnimationFrame = (fn) => { rafCb = fn; return 1; };
  globalThis.cancelAnimationFrame = () => { rafCb = null; };
  try {
    const ctl = createPrismRimCanvasController({
      isDestroyed: () => false, isAllowed: () => true, isDarkTheme: () => true, motionReduced: () => false,
      getMinFrameGapMs: () => 0, getAmbientIntensity: () => 1, getAccentTone: () => 'follow',
      canMountRealCanvas: () => true, setAttrIfChanged: () => {}, runGuardedMut: (fn) => fn(),
      getActiveCrystalTrack: () => null, setCrystalPointerClient: () => {},
    });
    ctl.onPointerMove({ clientX: 120, clientY: 50, target: fakeBox });
    if (rafCb) rafCb(100);
    assert.ok(stops.some(([, c]) => c.includes('59,158,255')), `expected initial #3b9eff blue, got ${JSON.stringify(stops)}`);
    assert.equal(fakeCanvas.style.maskImage, '', 'vertical center must stay unmasked at 100% brightness');

    // Top edge: bottom fades to 0%
    ctl.onPointerMove({ clientX: 122, clientY: 1, target: fakeBox });
    if (rafCb) rafCb(110);
    assert.equal(fakeCanvas.style.maskImage, 'linear-gradient(rgba(0,0,0,1.00),rgba(0,0,0,0.00))');

    // Bottom edge: top fades to 0%
    ctl.onPointerMove({ clientX: 123, clientY: 99, target: fakeBox });
    if (rafCb) rafCb(115);
    assert.equal(fakeCanvas.style.maskImage, 'linear-gradient(rgba(0,0,0,0.00),rgba(0,0,0,1.00))');

    // Switch host theme inline --primary without changing any data-ag-* attr
    stops.length = 0;
    inlinePrimary = '#ff4d42';
    computedAccent = '#ff4d42';
    ctl.onPointerMove({ clientX: 124, clientY: 52, target: fakeBox });
    if (rafCb) rafCb(120);
    assert.ok(stops.some(([, c]) => c.includes('255,77,66')), `expected updated #ff4d42 red, got ${JSON.stringify(stops)}`);

    // Switch OP accentTone while inline host --primary remains #ff4d42
    stops.length = 0;
    attrs.set('data-ag-cs-accent', 'iris');
    computedAccent = '#a58af8';
    ctl.onPointerMove({ clientX: 128, clientY: 54, target: fakeBox });
    if (rafCb) rafCb(140);
    assert.ok(stops.some(([, c]) => c.includes('165,138,248')), `expected computed iris #a58af8 over inline host --primary, got ${JSON.stringify(stops)}`);
    ctl.teardown();
    assert.equal(fakeCanvas.style.maskImage, '', 'teardown clears rim maskImage');
  } finally {
    globalThis.document = prevDoc; globalThis.window = prevWin; globalThis.requestAnimationFrame = prevRaf; globalThis.cancelAnimationFrame = prevCaf; globalThis.getComputedStyle = prevGcs;
    if (prevCore === undefined) delete globalThis.__agCsRippleCore; else globalThis.__agCsRippleCore = prevCore;
  }
});

test('home-ripple-host forwards homeGlowColor preset palettes and theme accent follow palette to horizon glow', () => {
  const glowDraws = [];
  const attrs = new Map([['data-ag-cs-home-glow-color', 'cyber'], ['data-ag-cs-accent', 'follow'], ['data-ag-cs-palette', 'host']]);
  let glowColor = 'cyber';
  let rafQueue = [];
  const makeEl = (tag) => {
    const el = {
      tagName: tag.toUpperCase(),
      className: '',
      children: [],
      isConnected: true,
      clientWidth: 640,
      clientHeight: 400,
      style: { setProperty() {}, removeProperty() {} },
      attrs: new Map(),
      setAttribute(k, v) { el.attrs.set(k, String(v)); },
      getAttribute(k) { return el.attrs.get(k) ?? null; },
      hasAttribute(k) { return el.attrs.has(k); },
      removeAttribute(k) { el.attrs.delete(k); },
      appendChild(c) { c.parentElement = el; el.children.push(c); return c; },
      insertBefore(c) { c.parentElement = el; el.children.unshift(c); return c; },
      remove() { el.isConnected = false; },
      addEventListener() {},
      removeEventListener() {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 400 }),
    };
    return el;
  };
  const home = makeEl('div');
  home.className = 'agy-home';
  let inlinePrimary = '#e11d48';
  let computedAccent = '#e11d48';
  const html = {
    getAttribute: (k) => attrs.get(k) ?? null,
    hasAttribute: (k) => attrs.has(k),
    setAttribute: (k, v) => attrs.set(k, String(v)),
    removeAttribute: (k) => attrs.delete(k),
    style: { getPropertyValue: (k) => (k === '--primary' ? inlinePrimary : '') },
    dataset: { agCsPerfMode: 'balanced' },
  };
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCaf = globalThis.cancelAnimationFrame;
  const prevGcs = globalThis.getComputedStyle;
  const prevCore = globalThis.__agCsRippleCore;
  globalThis.__agCsRippleCore = rippleCore;
  globalThis.document = {
    hidden: false,
    documentElement: html,
    body: { getAttribute: () => null },
    createElement: makeEl,
    querySelector: (s) => (s === '.agy-home' ? home : null),
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
  };
  globalThis.window = {
    devicePixelRatio: 1,
    getComputedStyle: () => ({ getPropertyValue: (k) => (k === '--ag-cs-accent' ? computedAccent : k === '--primary' ? inlinePrimary : '') }),
    addEventListener() {},
    removeEventListener() {},
    document: globalThis.document,
  };
  globalThis.getComputedStyle = globalThis.window.getComputedStyle;
  globalThis.requestAnimationFrame = (fn) => { rafQueue.push(fn); return rafQueue.length; };
  globalThis.cancelAnimationFrame = () => { rafQueue = []; };
  const fakeRc = {
    RIPPLE: { cellWidth: 7, cellHeight: 15 },
    parseCssColorToRgb: rippleCore.parseCssColorToRgb,
    getThemeAccentKey: rippleCore.getThemeAccentKey,
    readThemeAccentRgb: rippleCore.readThemeAccentRgb,
    mountBrandHorizonGlow: () => ({
      mode: 'webgl2',
      resize() {},
      invalidate() {},
      clear() {},
      setPaused() {},
      dispose() {},
      draw(_now, opts) { glowDraws.push(opts); },
    }),
  };
  try {
    const ctl = createHomeRippleController({
      rippleCore: fakeRc,
      isDestroyed: () => false,
      isAllowed: () => false,
      isGlowAllowed: () => true,
      isConvAllowed: () => false,
      getConvLevel: () => 'off',
      isConvRunning: () => false,
      isDarkTheme: () => true,
      motionReduced: () => false,
      getMinFrameGapMs: () => 0,
      getAmbientIntensity: () => 1,
      getAccentTone: () => 'follow',
      getHomeGlowColor: () => glowColor,
      setAttrIfChanged: (el, k, v) => el?.setAttribute?.(k, v),
    });
    ctl.sync();
    while (rafQueue.length) rafQueue.shift()(100);
    assert.ok(glowDraws.length > 0);
    assert.equal(glowDraws.at(-1).wpPaletteKey, 'cyber');
    assert.ok(Array.isArray(glowDraws.at(-1).wpPalette) && glowDraws.at(-1).wpPalette.length === 4);

    glowColor = 'follow';
    attrs.set('data-ag-cs-home-glow-color', 'follow');
    ctl.refreshTheme();
    while (rafQueue.length) rafQueue.shift()(200);
    assert.equal(glowDraws.at(-1).wpPaletteKey, 'acc:225,29,72');

    // Live host inline --primary change refreshes follow glow immediately
    inlinePrimary = '#75ff57';
    computedAccent = '#75ff57';
    ctl.refreshTheme();
    while (rafQueue.length) rafQueue.shift()(300);
    assert.equal(glowDraws.at(-1).wpPaletteKey, 'acc:117,255,87');

    // Computed --ag-cs-accent takes precedence over stale inline host --primary
    attrs.set('data-ag-cs-accent', 'iris');
    computedAccent = '#a58af8';
    ctl.refreshTheme();
    while (rafQueue.length) rafQueue.shift()(400);
    assert.equal(glowDraws.at(-1).wpPaletteKey, 'acc:165,138,248');
    ctl.unmount();
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.requestAnimationFrame = prevRaf;
    globalThis.cancelAnimationFrame = prevCaf;
    globalThis.getComputedStyle = prevGcs;
  }
});

test('home-studio-panel hides panel seat and skips rollup when getHomeUsagePanel returns false', () => {
  const prevDoc = globalThis.document;
  const h1 = { textContent: 'Welcome', setAttribute() {}, removeAttribute() {} };
  const greeting = { parentElement: { insertBefore() {} } };
  const home = { querySelector: (s) => (s === '[data-testid="home-greeting"]' ? greeting : null) };
  globalThis.document = {
    head: { appendChild() {} },
    getElementById: () => null,
    querySelector: (s) => (s === '[data-testid="home-greeting"] h1' ? h1 : s === '.agy-home' ? home : null),
    createElement: (tag) => ({ tagName: tag, className: '', style: {}, setAttribute() {}, appendChild() {}, removeChild() {} }),
  };
  try {
    const ctl = createHomeStudioPanelController({
      usageCore: { formatCompactTokens: String, formatHomeCount: String, homeShortDate: String },
      getHomeLayout: () => 'studio',
      getHomeUsagePanel: () => false,
      getLang: () => 'zh-CN',
      uiText: () => ({}),
      getDisplayName: () => 'lee',
      ensureHooks: () => null,
      canMountRealCanvas: () => true,
      setAttrIfChanged: () => {},
      runGuardedMut: (fn) => fn(),
    });
    ctl.syncGreeting(true);
    assert.equal(h1.textContent, '接下来做什么，lee？');
    ctl.renderHomePanel(true);
    assert.equal(ctl.hasConnectedPanel(), false);
    ctl.dispose();
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Prism Dock v3 i18n covers all 26 new keys in all 12 locales with 0 CJK leaks in non-CJK locales', () => {
  const sandbox = { globalThis: null, window: null };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  for (const rel of ['vendor/prism-dock/dock-i18n-v3-cjk.js', 'vendor/prism-dock/dock-i18n-v3-latin.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), sandbox, { filename: rel });
  }
  const packs = sandbox.__agPrismDockI18n.packs;
  for (const loc of ALL_12) {
    assert.ok(packs[loc], `missing locale pack ${loc}`);
    for (const k of NEW_I18N_KEYS) {
      assert.ok(typeof packs[loc][k] === 'string' && packs[loc][k].length > 0, `missing ${loc}.${k}`);
      if (NON_CJK.includes(loc)) {
        assert.equal(CJK_RE.test(packs[loc][k]), false, `CJK leak in ${loc}.${k}: ${packs[loc][k]}`);
      }
    }
  }
});
