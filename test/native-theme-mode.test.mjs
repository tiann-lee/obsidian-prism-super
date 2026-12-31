import test from 'node:test';
import assert from 'node:assert/strict';
import { createSettingsMiniDom } from './helpers/mini-dom.mjs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { mountForDock } = require('../src/runtime/theme-toggle.js');
const bridge = require('../src/runtime/host-bridge.js');

function createHost({ convTextColor = 'off', osDark = false } = {}) {
  const { doc } = createSettingsMiniDom();
  const html = doc.documentElement;
  doc.body.className = 'theme-standalone theme-dark';
  // DOMTokenList accepts several tokens. The shared fixture accepts one.
  for (const el of [doc.body, html]) {
    for (const name of ['add', 'remove']) {
      const change = el.classList[name].bind(el.classList);
      el.classList[name] = (...tokens) => tokens.forEach(token => change(token));
    }
  }
  const inner = doc.createElement('div');
  inner.className = 'h-full w-full dark';
  doc.body.appendChild(inner);
  const toolbar = doc.createElement('div');
  toolbar.setAttribute('data-testid', 'pane-titlebar-toolbar');
  inner.appendChild(toolbar);
  const native = { mode: 3, foreground: '#E4F2F7', link: '#37E8F5' };
  const updates = [], patches = [], events = [];
  const provider = {
    getState: () => native.mode,
    pushUpdate(mode) {
      updates.push(mode);
      native.mode = mode;
      const dark = mode === 3 || (mode === 1 && osDark);
      native.foreground = dark ? '#E4F2F7' : '#1A202C';
      native.link = dark ? '#37E8F5' : '#1A4EA8';
      inner.classList.toggle('dark', dark);
    }
  };
  const service = { themeModeProvider: provider };
  let fiber = { memoizedProps: { value: service } };
  // On a standalone workbench the provider sits well above the toolbar.
  for (let i = 0; i < 162; i++) fiber = { return: fiber };
  toolbar.__reactFiber$theme = fiber;
  const S = { config: { themeOverride: 'dark', convTextColor, hostAccent: 'on' } };
  const W = {
    __agHostBridge: bridge,
    matchMedia: query => ({ matches: query.includes('color-scheme') && osDark }),
    __agPrism: { sync: patch => {
      html.setAttribute('data-ag-cs-theme', patch.themeOverride === 'auto' ? (doc.body.classList.contains('theme-dark') ? 'dark' : 'light') : patch.themeOverride);
      html.setAttribute('data-ag-cs-conv-text-color', S.config.convTextColor);
    } },
    dispatchEvent(event) { if (event.type === 'ag-prism-theme-switch') events.push(event.detail); },
  };
  const controller = mountForDock({
    D: doc, W, S, sa: (el, key, value) => el.setAttribute(key, value),
    isDead: () => false, ok: fn => fn(),
    patchConfig: patch => patches.push(patch)
  });
  controller.sync();
  return { S, W, controller, native, inner, doc, updates, patches, events, provider, service };
}

for (const convTextColor of ['off', 'on']) {
  test(`theme toggle updates native Appearance with chat takeover ${convTextColor}, preserving the preference`, () => {
    const { W, S, controller, native, doc, updates, patches } = createHost({ convTextColor });
    try {
      assert.deepEqual(updates, [], 'mount must never change a native preference');
      doc.querySelector('#ag-prism-theme-toggle').onclick({ stopPropagation() {} });
      assert.equal(native.mode, 2, 'official Appearance should select Light');
      assert.equal(native.foreground, '#1A202C', 'native light foreground must be ready for chat text');
      assert.equal(native.link, '#1A4EA8');
      assert.equal(doc.documentElement.getAttribute('data-ag-cs-conv-text-color'), convTextColor);
      controller.sync();
      W.__agPrismToggleTheme('light');
      W.__agPrismToggleTheme('dark');
      assert.equal(native.foreground, '#E4F2F7');
      assert.equal(S.config.convTextColor, convTextColor);
      assert.deepEqual(updates, [2, 3], 'repeated calls and configuration refreshes must not cause native writes');
      assert.ok(patches.every(p => Object.keys(p).join() === 'themeOverride'));
    } finally { controller.dispose(); }
  });
}

test('Auto resolves the current system mode instead of restoring a stale dark snapshot', () => {
  const { W, controller, native, events, doc, inner, updates } = createHost();
  try {
    const result = W.__agPrismToggleTheme('auto');
    assert.equal(result.resolvedTheme, 'light');
    assert.equal(native.mode, 1);
    assert.equal(events.at(-1).resolvedTheme, 'light');
    assert.equal(doc.body.classList.contains('theme-light'), true);
    assert.equal(inner.classList.contains('dark'), false);
  } finally { controller.dispose(); }
  assert.deepEqual(updates, [1]);
});

test('a background refresh or unrelated native control never receives a mode write', () => {
  const { W, controller, provider, updates, doc } = createHost();
  try {
    provider.getState = () => 99;
    const result = W.__agPrismToggleTheme('light');
    assert.equal(result.nativeTheme, 'unavailable');
    assert.equal(doc.body.classList.contains('theme-light'), true);
    controller.sync();
    assert.deepEqual(updates, []);
  } finally { controller.dispose(); }
});

test('disposing after a successful native switch leaves the chosen mode intact', () => {
  const { W, controller, doc, inner, updates } = createHost();
  W.__agPrismToggleTheme('light');
  controller.dispose();
  assert.deepEqual(updates, [2]);
  assert.equal(doc.body.classList.contains('theme-light'), true);
  assert.equal(inner.classList.contains('dark'), false);
});

test('ui-runtime grants native text and link colors back once the host finishes switching', () => {
  const vm = require('node:vm');
  const uiFactory = require('../ui-runtime.js');
  const { doc } = createSettingsMiniDom();
  const html = doc.documentElement;
  doc.body.className = 'theme-standalone theme-dark';
  const state = { colorTheme: { type: 'dark' } };
  let onChanged, flushStore;
  const store = {
    getState: () => state,
    subscribe(fn) { onChanged = fn; return () => { onChanged = null; }; },
  };
  const frames = [];
  const runtime = {
    document: doc, location: { pathname: '/', href: 'app://antigravity/' }, navigator: { language: 'en' },
    __agHostBridge: { getStore: () => store },
    setTimeout(fn, ms) { if (ms === 400) flushStore = fn; return 1; },
    clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    requestAnimationFrame(fn) { frames.push(fn); return frames.length; },
    cancelAnimationFrame() {}, addEventListener() {}, removeEventListener() {},
    getComputedStyle: () => ({ getPropertyValue: () => '' }), performance: { now: () => 1000 },
    MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
  };
  runtime.window = runtime.globalThis = runtime;
  const config = { convTextColor: 'off', hostAccent: 'on', themeOverride: 'light', palette: 'obsidian' };
  vm.runInNewContext(`(${uiFactory.toString()})(${JSON.stringify(config)})`, runtime);
  const api = runtime.__agPrism;
  const color = () => html.getAttribute('data-ag-cs-conv-text-color');
  const notifyTheme = type => {
    state.colorTheme.type = type;
    onChanged();
    flushStore();
    frames.splice(0).forEach(fn => fn());
  };
  try {
    assert.equal(color(), 'on', 'old light glyphs would be unreadable against a new light canvas');
    assert.equal(api.getState().cfg.convTextColor, 'off', 'the user setting must stay untouched');
    notifyTheme('light');
    assert.equal(color(), 'off', 'native text is safe as soon as the color scheme matches');
    assert.equal(html.getAttribute('data-ag-cs-host-accent'), 'on');
    api.sync({ themeOverride: 'dark' });
    assert.equal(color(), 'on');
    notifyTheme('dark');
    assert.equal(color(), 'off');
    api.sync({ themeOverride: 'light', palette: 'host' });
    assert.equal(color(), 'off', 'pass-through keeps native foreground with native background');
    api.sync({ themeOverride: 'auto', palette: 'obsidian' });
    assert.equal(color(), 'off');
  } finally { api.destroy(); }
});

test('switching back to native dark mode preserves all native class aliases on teardown', () => {
  const { controller, W, doc, provider } = createHost();
  const push = provider.pushUpdate;
  provider.pushUpdate = mode => {
    push(mode);
    doc.body.classList.toggle('dark', mode === 3);
    doc.body.classList.toggle('dark-theme', mode === 3);
  };
  W.__agPrismToggleTheme('light');
  W.__agPrismToggleTheme('dark');
  controller.dispose();
  for (const c of ['theme-standalone', 'dark', 'dark-theme', 'theme-dark']) assert.ok(doc.body.classList.contains(c), c);
  assert.equal(doc.body.classList.contains('theme-light'), false);
});

test('switching with motion off skips both ViewTransition and button geometry', () => {
  const { S, W, doc, controller, updates } = createHost();
  let transitions = 0, measurements = 0;
  doc.startViewTransition = commit => { transitions++; commit(); };
  doc.querySelector('#ag-prism-theme-toggle').getBoundingClientRect = () => { measurements++; };
  S.config.motionLevel = 'off';
  W.__agPrismToggleTheme('light');
  controller.dispose();
  assert.equal(transitions, 0);
  assert.equal(measurements, 0);
  assert.deepEqual(updates, [2]);
});

test('superseded or disposed transitions never write obsolete native modes or Prism settings', () => {
  const { W, doc, controller, updates, patches } = createHost();
  const commits = [];
  doc.startViewTransition = commit => { commits.push(commit); };
  W.__agPrismToggleTheme('light');
  W.__agPrismToggleTheme('dark');
  commits.forEach(commit => commit());
  assert.deepEqual(updates, []);
  assert.deepEqual(patches, [{ themeOverride: 'dark' }]);
  W.__agPrismToggleTheme('light');
  controller.dispose();
  commits.at(-1)();
  assert.deepEqual(updates, []);
  assert.deepEqual(patches, [{ themeOverride: 'dark' }]);
});

test('A newer saved Dock mode repairs stale host and chat state after a reload without another save', () => {
  const { hydCfg } = require('../vendor/prism-dock/dock-host-trigger.js');
  const { S, controller, native, doc, updates, patches } = createHost();
  const noop = () => {};
  const R = {
    S, D: doc, gT: () => controller, sAT: noop, uH: noop, dPr: noop,
    ht: { thm: noop, lay: noop },
    aCfg(patch) {
      if (patch.themeOverride === S.config.themeOverride) return {};
      Object.assign(S.config, patch);
      return patch;
    },
  };
  try {
    hydCfg(R, { themeOverride: 'light' }, 0);
    assert.equal(native.mode, 2);
    assert.equal(doc.documentElement.getAttribute('data-ag-cs-theme'), 'light');
    assert.equal(doc.documentElement.getAttribute('data-ag-cs-conv-text-color'), 'off');
    assert.equal(doc.querySelector('#ag-prism-theme-toggle').getAttribute('data-override'), 'light');
    hydCfg(R, { themeOverride: 'light' }, 0);
    assert.deepEqual(updates, [2]);
    assert.deepEqual(patches, []);
  } finally { controller.dispose(); }
});

test('An earlier Dock read cannot supersede a pending theme transition', () => {
  const { hydCfg } = require('../vendor/prism-dock/dock-host-trigger.js');
  const { S, W, doc, controller, updates, patches } = createHost();
  let commit;
  doc.startViewTransition = fn => { commit = fn; };
  try {
    W.__agPrismToggleTheme('light');
    const cfg = { themeOverride: 'dark', language: 'en' };
    hydCfg({ S, tC: controller, aCfg(patch) {
      assert.deepEqual(patch, { language: 'en' });
      return {};
    } }, cfg, 0);
    assert.equal(cfg.themeOverride, 'dark');
    commit();
    assert.deepEqual(updates, [2]);
    assert.deepEqual(patches, [{ themeOverride: 'light' }]);
  } finally { controller.dispose(); }
});
