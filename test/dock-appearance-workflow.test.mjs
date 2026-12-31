import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createSettingsMiniDom } from './helpers/mini-dom.mjs';

const require = createRequire(import.meta.url);
const { extractDockI18nDict } = require('../src/channels/builders-prism-dock-i18n.cjs');
const { DEFAULT_CONFIG } = require('../src/config/schema.cjs');
const store = require('../vendor/prism-dock/dock-store.js');
const uiKit = require('../vendor/prism-dock/dock-ui-kit.js');
const trigger = require('../vendor/prism-dock/dock-host-trigger.js');
const appearance = require('../vendor/prism-dock/dock-tab-appearance.js');
const root = fileURLToPath(new URL('../', import.meta.url));

function renderAppearance(language = 'zh-CN', overrides = {}) {
  const { doc, panel } = createSettingsMiniDom();
  const { dict } = extractDockI18nDict(root, language);
  const state = { lang: language, config: { ...DEFAULT_CONFIG, ...overrides } };
  const writes = [];
  const ctx = {
    doc, state, uiKit, store, t: key => dict[key] || key,
    patchConfig(patch) {
      writes.push(patch);
      Object.assign(state.config, patch);
      appearance.render(panel, ctx);
    },
  };
  appearance.render(panel, ctx);
  const byId = id => panel.querySelector(`[data-testid="prism-dock-${id}"]`);
  return { ctx, panel, byId, writes };
}

test('Theme, conversation colors and host accent share a visible section and a search destination', () => {
  const { ctx, panel, writes } = renderAppearance();
  const items = appearance.getSearchItems(ctx);
  for (const key of ['themeOverride', 'convTextColor', 'hostAccent']) {
    const rows = panel.querySelectorAll(`[data-prism-control="${key}"]`);
    assert.equal(rows.length, 1);
    assert.equal(Boolean(rows[0].closest('details')), false, key);
    const section = rows[0].closest('[data-dock-section]').getAttribute('data-dock-section');
    assert.equal(section, 'appearance-theme');
    assert.equal(items.find(item => item.key === key).sectionId, section);
  }
  assert.equal(writes.length, 0);
});

test('Appearance uses localized labels and glow summaries across all supported languages', () => {
  for (const language of ['zh-CN','zh-TW','en','ja','ko','es','fr','de','tr','vi','pt-BR','ru']) {
    const { panel } = renderAppearance(language, { ambientGlowStyle: 'ascii', ambientGlowColor: 'auto' });
    assert.doesNotMatch(panel.textContent, /ao\.[A-Za-z]+|app[A-Z]\w+/, language);
  }
});

test('Switching scene presets also resolves the performance override and supports a single batch undo', () => {
  const { byId, ctx, writes } = renderAppearance('zh-CN', { performanceMode: 'quality', targetFps: 'native', convTextColor: 'off' });
  const before = { ...ctx.state.config };
  byId('preset-eco').click();
  assert.equal(ctx.state.config.performanceMode, 'performance');
  assert.equal(ctx.state.config.motionLevel, 'off');
  assert.equal(ctx.state.config.targetFps, '60');
  byId('preset-eco').click();
  assert.equal(writes.length, 1);
  byId('preset-undo').click();
  assert.deepEqual(ctx.state.config, before);
  assert.equal(writes.length, 2);
  byId('preset-eco').click();
  byId('preset-focus').click();
  assert.equal(ctx.state.config.performanceMode, 'balanced');
  assert.equal(ctx.state.config.motionLevel, 'subtle');
  assert.equal(ctx.state.config.convTextColor, 'off');
  byId('motionLevel-standard').click();
  assert.equal(!!byId('preset-undo'), false);
});

test('Modified performance controls route back to their real tab', () => {
  for (const key of ['targetFps', 'performanceMode', 'ignoreReducedMotion', 'batterySaver']) {
    assert.equal(trigger.keyToTab(key), 'appearance', key);
  }
});

test('Searching, reviewing edits and closing the Dock never retain stale results or controls', () => {
  require('../vendor/prism-dock/dock-bridges.js');
  const { createDockShell } = require('../vendor/prism-dock/dock-shell.js');
  const { doc } = createSettingsMiniDom();
  const listeners = new Map();
  const win = {
    document: doc,
    addEventListener: (key, fn) => listeners.set(key, fn),
    removeEventListener: key => listeners.delete(key),
  };
  const dock = createDockShell({
    window: win, document: doc,
    config: { language: 'en', motionLevel: 'off', targetFps: 'native', performanceMode: 'quality' },
  });
  const search = doc.querySelector('.dock-search-input');
  const main = doc.querySelector('.dock-main');
  const type = value => {
    search.value = value;
    search.dispatchEvent({ type: 'input', target: search });
    search.dispatchEvent({ type: 'keydown', key: 'ArrowDown' });
  };
  try {
    dock.open('appearance');
    type('fps   target');
    assert.ok(main.querySelector('[data-search-key="targetFps"]'));
    doc.querySelector('.modified-pill').click();
    assert.equal(search.value, '');
    assert.equal(main.querySelectorAll('.dock-search-card').length, 0);
    const edited = main.querySelector('[data-modified-key="targetFps"]');
    assert.equal(edited.querySelector('.dock-modified-info').tagName, 'BUTTON');
    edited.querySelector('.dock-modified-info').click();
    assert.equal(dock.getState().activeTab, 'appearance');
    assert.ok(main.querySelector('[data-dock-fold="appearance-advanced"]').open);
    type('themeOverride');
    listeners.get('keydown')({ key: 'Escape' });
    assert.equal(dock.getState().open, true);
    assert.equal(search.value, '');
    listeners.get('keydown')({ key: 'Escape' });
    assert.equal(dock.getState().open, false);
    assert.equal(main.children.length, 0);
    dock.open();
    assert.ok(main.querySelector('.scene-options'));
  } finally {
    dock.destroy();
  }
});

test('Effective power-saving motion does not overwrite the preferred animation level', () => {
  require('../vendor/prism-dock/dock-bridges.js');
  const { createDockShell } = require('../vendor/prism-dock/dock-shell.js');
  const { doc } = createSettingsMiniDom();
  const win = Object.assign(new EventTarget(), { document: doc, CustomEvent });
  const dock = createDockShell({ window: win, document: doc, config: { motionLevel: 'standard' } });
  try {
    dock.open('appearance');
    const click = id => doc.querySelector(`[data-testid="prism-dock-${id}"]`).click();
    click('performanceMode-performance');
    assert.equal(dock.getState().config.motionLevel, 'standard');
    click('performanceMode-balanced');
    assert.equal(dock.getState().config.motionLevel, 'standard');
    click('preset-eco');
    assert.equal(dock.getState().config.motionLevel, 'off');
    click('preset-undo');
    assert.equal(dock.getState().config.motionLevel, 'standard');
  } finally {
    dock.destroy();
  }
});

test('Modified summaries translate structured values using the same labels as their controls', () => {
  const { dict } = extractDockI18nDict(root, 'zh-CN');
  const format = (key, value) => trigger.formatModVal(k => dict[k] || k, 'zh-CN', String, key, value);
  assert.equal(format('telemetryMetrics', 'auto,context'), [dict.wsMetAuto, dict.wsMetContext].join(', '));
  assert.equal(format('placeholderStyle', 'host'), dict.wsHost);
  assert.equal(format('ambientGlowHeight', '0.2'), '20%');
});

test('A hidden custom glow color leads to the first usable setting without changing preferences', () => {
  for (const [ambientIntensity, ambientGlowStyle, expected] of [
    ['0', 'ascii', 'ambientIntensity'],
    ['70', 'aura', 'ambientGlowStyle'],
    ['70', 'ascii', 'ambientGlowColor'],
  ]) {
    const { panel, writes } = renderAppearance('zh-CN', { ambientIntensity, ambientGlowStyle, ambientGlowColor: 'follow' });
    const timers = new Set();
    try {
      const row = trigger.focusFieldIn(panel, 'ambientGlowCustomHex', 'highlight', timers);
      assert.equal(row.getAttribute('data-prism-control'), expected);
      assert.equal(writes.length, 0);
    } finally {
      timers.forEach(clearTimeout);
    }
  }
});
