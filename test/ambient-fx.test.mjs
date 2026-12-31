import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const { CONFIG_SCHEMA } = require(path.join(ROOT, 'src/config/schema.cjs'));
const { ADDON_CHANNEL_SPECS } = require(path.join(ROOT, 'src/channels/channel-specs-addons.cjs'));
const { createAmbientFxBuilder } = require(path.join(ROOT, 'src/channels/builder-ambient-fx.cjs'));

function makeFakeDoc() {
  const styles = new Map();
  const attrs = new Map();
  const docListeners = new Map();
  const timers = new Set();
  const clearedTimers = new Set();
  let nextTimer = 1;
  let focused = true;

  const mkEl = (tag) => {
    const el = {
      tagName: tag.toUpperCase(),
      id: '',
      hidden: false,
      isConnected: true,
      clientWidth: 1280,
      clientHeight: 720,
      style: { cssText: '', position: '', height: '', display: '', opacity: '', setProperty() {}, getPropertyValue: () => '' },
      children: [],
      parentElement: null,
      firstChild: null,
      attributes: new Map(),
      textContent: '',
      setAttribute(k, v) { this.attributes.set(k, String(v)); },
      getAttribute(k) { return this.attributes.has(k) ? this.attributes.get(k) : null; },
      removeAttribute(k) { this.attributes.delete(k); },
      appendChild(c) { c.parentElement = this; c.isConnected = true; this.children.push(c); this.firstChild = this.children[0]; if (c.id) styles.set(c.id, c); return c; },
      insertBefore(c, ref) { c.parentElement = this; c.isConnected = true; const idx = this.children.indexOf(ref); this.children.splice(idx >= 0 ? idx : 0, 0, c); this.firstChild = this.children[0]; return c; },
      remove() { if (this.parentElement) { this.parentElement.children = this.parentElement.children.filter((x) => x !== this); this.parentElement.firstChild = this.parentElement.children[0] || null; } this.isConnected = false; if (this.id) styles.delete(this.id); },
      getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight }; },
      addEventListener() {},
      removeEventListener() {},
      getContext(type) {
        if (type === '2d') {
          return {
            clearRect() {}, setTransform() {}, fillText() {}, createRadialGradient() { return { addColorStop() {} }; },
            fillRect() {}, font: '', textAlign: '', textBaseline: '', fillStyle: '',
          };
        }
        return null;
      },
    };
    return el;
  };

  const docEl = {
    style: { getPropertyValue: () => '' },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    removeAttribute(k) { attrs.delete(k); },
  };
  const head = mkEl('head');
  const body = mkEl('body');
  const main = mkEl('div');
  main.style.position = 'static';
  main.setAttribute('data-main-content-body', '1');
  body.appendChild(main);

  const doc = {
    documentElement: docEl,
    head,
    body,
    hidden: false,
    hasFocus: () => focused,
    setFocused(v) { focused = v; },
    createElement: mkEl,
    getElementById(id) { return styles.get(id) || body.children.flatMap((c) => [c, ...c.children]).find((e) => e.id === id) || null; },
    querySelector(sel) { if (sel === '[data-main-content-body]') return main; return null; },
    querySelectorAll(sel) { if (sel === '#ag-prism-ambient-fx') return main.children.filter((c) => c.id === 'ag-prism-ambient-fx'); return []; },
    addEventListener(t, fn) { if (!docListeners.has(t)) docListeners.set(t, new Set()); docListeners.get(t).add(fn); },
    removeEventListener(t, fn) { docListeners.get(t)?.delete(fn); },
    emit(t, ev) { for (const fn of docListeners.get(t) || []) fn(ev); },
  };
  const winListeners = new Map();
  let moCb = null;
  let rafQueue = [];
  const win = {
    document: doc,
    devicePixelRatio: 2,
    performance: { now: () => 1000 },
    getComputedStyle: (el) => ({ position: el.style?.position || 'static', getPropertyValue: (k) => (k === '--ag-cs-accent' ? '#22d3ee' : '') }),
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener(t, fn) { if (!winListeners.has(t)) winListeners.set(t, new Set()); winListeners.get(t).add(fn); },
    removeEventListener(t, fn) { winListeners.get(t)?.delete(fn); },
    emit(t, ev) { for (const fn of winListeners.get(t) || []) fn(ev); },
    setTimeout(fn) { const id = nextTimer++; timers.add(id); win._lastTimerFn = fn; return id; },
    clearTimeout(id) { clearedTimers.add(id); timers.delete(id); },
    requestAnimationFrame(fn) { rafQueue.push(fn); return rafQueue.length; },
    cancelAnimationFrame() { rafQueue = []; },
    MutationObserver: class { constructor(cb) { moCb = cb; } observe() {} disconnect() {} },
    ResizeObserver: class { observe() {} disconnect() {} },
    _fireMo() { moCb?.(); },
    _clearedTimers: clearedTimers,
    _timers: timers,
  };
  win.window = win;
  win.globalThis = win;
  return { doc, win, main, attrs, styles };
}

test('Ch33 ambientFx schema & SSOT: default is ascii, explicit aura is 0 B, dither and ambientGlowShape removed', () => {
  assert.deepEqual([...CONFIG_SCHEMA.ambientGlowStyle.values], ['aura', 'ascii']);
  assert.equal(CONFIG_SCHEMA.ambientGlowStyle.default, 'ascii');
  assert.equal(CONFIG_SCHEMA.ambientGlowHeight.default, '0.2');
  assert.equal(CONFIG_SCHEMA.ambientGlowClickBurst.default, 'on');
  assert.deepEqual([...CONFIG_SCHEMA.ambientGlowClickBurst.values], ['on', 'off']);
  assert.equal('ambientGlowShape' in CONFIG_SCHEMA, false, 'dead ambientGlowShape key must be removed');

  const spec = ADDON_CHANNEL_SPECS.find((s) => s.id === 'ambientFx');
  assert.ok(spec);
  assert.ok(spec.configKeys.includes('ambientGlowClickBurst'));
  assert.notEqual(
    spec.cfgSig({ ambientGlowStyle: 'ascii', ambientGlowClickBurst: 'on' }),
    spec.cfgSig({ ambientGlowStyle: 'ascii', ambientGlowClickBurst: 'off' }),
  );
  assert.equal(spec.files.length, 2);
  for (const rel of spec.files) {
    const abs = path.join(ROOT, rel);
    const sz = fs.statSync(abs).size;
    assert.ok(sz <= 40 * 1024, `${rel} must be <= 40 KiB (got ${sz} B)`);
  }

  const bundleCache = { getChannelMemCache: () => null, resolveChannelAssetsWithDiskCache: ({ compileFn }) => compileFn() };
  const builder = createAmbientFxBuilder({ rootDir: ROOT, readConfig: () => ({ ambientGlowStyle: 'ascii' }), bundleCache });
  assert.equal(builder.shouldEnableAmbientFx({}), true);
  assert.equal(builder.shouldEnableAmbientFx({ ambientGlowStyle: 'aura' }), false);
  assert.equal(builder.shouldEnableAmbientFx({ ambientGlowStyle: 'dither' }), false);
  assert.equal(builder.shouldEnableAmbientFx({ ambientGlowStyle: 'ascii', motionLevel: 'off' }), false);
  assert.equal(builder.buildAmbientFxExpression({ ambientGlowStyle: 'aura' }, { noDiskCache: true }), '');
  const expr = builder.buildAmbientFxExpression({ ambientGlowStyle: 'ascii', ambientIntensity: '100', motionLevel: 'ultra' }, { noDiskCache: true });
  assert.ok(expr.length > 1000 && expr.length < spec.budgetBytes);
});

test('Ch33 ambientFx shader: single unified burst removed from GLSL, getComputedStyle read first, zero duplicate helpers', () => {
  const shaderPath = path.join(ROOT, 'vendor/ambient-fx/ambient-fx-shader.js');
  const src = fs.readFileSync(shaderPath, 'utf8');
  assert.equal(src.includes('uBurstAge'), false, 'WebGL2 shader must not run a duplicate clipped burst ring');
  assert.equal(src.includes('uShape'), false, 'dead uShape uniform must be removed');
  const sb = { window: undefined, globalThis: undefined, Math, Array, Object, Number, String, Boolean, JSON, Float32Array };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(src, sb);
  const sh = sb.__agPrismAmbientFxShader;
  assert.ok(sh && typeof sh.buildWorkerSource === 'function');
  assert.equal(sh.buildWorkerSource().includes('uBurstAge'), false);
  // Regression guard: minified buildWorkerSource() must execute cleanly with zero leaked string-pool globals
  const { minifySingleSource } = require(path.join(ROOT, 'src/compiler/js-string-pool.cjs'));
  const minSb = { Math, Array, Object, Number, String, Boolean, JSON, Float32Array };
  minSb.window = minSb;
  minSb.globalThis = minSb;
  vm.runInNewContext(minifySingleSource(src, { allowMemberProps: true }), minSb);
  const wSrc = minSb.__agPrismAmbientFxShader.buildWorkerSource();
  const wMsgs = [];
  const fakeGl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4, ARRAY_BUFFER: 5, STATIC_DRAW: 6,
    TEXTURE_2D: 7, TEXTURE0: 8, RGBA: 9, UNSIGNED_BYTE: 10, TEXTURE_MIN_FILTER: 11, TEXTURE_MAG_FILTER: 12,
    LINEAR_MIPMAP_LINEAR: 13, LINEAR: 14, TEXTURE_WRAP_S: 15, TEXTURE_WRAP_T: 16, CLAMP_TO_EDGE: 17,
    BLEND: 18, ONE: 19, ONE_MINUS_SRC_ALPHA: 20, COLOR_BUFFER_BIT: 21, TRIANGLES: 22, FLOAT: 23,
    createShader: () => ({}), shaderSource() {}, compileShader() {}, getShaderParameter: () => true, deleteShader() {},
    createProgram: () => ({}), attachShader() {}, linkProgram() {}, getProgramParameter: () => true, deleteProgram() {},
    getAttribLocation: () => 0, getUniformLocation: () => ({}), createBuffer: () => ({}), bindBuffer() {}, bufferData() {},
    createTexture: () => ({}), bindTexture() {}, texImage2D() {}, generateMipmap() {}, texParameteri() {},
    enable() {}, blendFunc() {}, viewport() {}, clearColor() {}, clear() {}, useProgram() {}, activeTexture() {},
    uniform1i() {}, uniform1f() {}, uniform2f() {}, uniform3f() {}, enableVertexAttribArray() {}, vertexAttribPointer() {},
    drawArrays() {}, isContextLost: () => false, getExtension: () => null,
  };
  const wSb = {
    Math, Array, Object, Number, String, Boolean, JSON, Float32Array, Error,
    OffscreenCanvas: class { getContext() { return { clearRect() {}, fillText() {}, font: '', fillStyle: '', textAlign: '', textBaseline: '' }; } },
    postMessage: (m) => wMsgs.push(m),
  };
  wSb.self = wSb;
  vm.runInNewContext(wSrc, wSb);
  wSb.onmessage({ data: { type: 'init', canvas: { addEventListener() {}, getContext: () => fakeGl } } });
  assert.equal(JSON.stringify(wMsgs), JSON.stringify([{ type: 'ready' }]), 'minified Worker init must emit ready with 0 ReferenceErrors');
  const calls = [];
  for (const fn of ['uniform1f', 'uniform2f', 'uniform3f', 'useProgram', 'bindTexture', 'drawArrays', 'drawArraysInstanced']) {
    fakeGl[fn] = () => calls.push(fn);
  }
  wSb.onmessage({ data: { type: 'state', t: 0.5, state: { cw: 640, fullCh: 360, riseH: 0.2, cs: 9, dens: 0.5, spd: 0.5, amb: 1, red: false, px: 0, py: 0, bx: 0.5, by: 0.5, br: 0.4, bb: 0.12, ba: 0.8, cols: [[0,0,0],[1,1,1],[1,1,1],[1,1,1]] } } });
  assert.ok(wMsgs.some((m) => m.type === 'painted'), 'minified Worker state draw must emit painted');
  wSb.onmessage({ data: { type: 'draw', t: 0.6, bx: 0.5, by: 0.5, br: 0.5, bb: 0.12, ba: 0.7 } });
  wSb.onmessage({ data: { type: 'draw', t: 0.7, bx: 0, by: 0, br: 0, bb: 0, ba: 0 } });
  assert.equal(calls.filter(fn => fn === 'uniform3f').length, 4, 'palette uploads only on state change');
  calls.length = 0;
  wSb.onmessage({ data: { type: 'draw', t: 0.8 } });
  assert.deepEqual(calls, ['uniform1f', 'drawArrays'], 'a calm frame updates only the clock');
  calls.length = 0;
  wSb.onmessage({ data: { type: 'draw', t: 0.9, px: 0.2, py: 0.3, ring: true, bx: 0.2, by: 0.3, br: 0.1, bb: 0.2, ba: 0.8 } });
  assert.equal(calls.filter(fn => fn === 'uniform2f').length, 2, 'pointer and click center both update');
  assert.equal(calls.filter(fn => fn === 'drawArraysInstanced').length, 1);
  assert.equal(calls.includes('uniform3f'), false);
  const heights = [];
  fakeGl.viewport = (x, y, width, height) => heights.push(height);
  const small = { ...wSb.cur, cw: 640, fullCh: 400, ch: 100, riseH: 0.15, ring: true };
  wSb.onmessage({ data: { type: 'state', t: 1, state: small } });
  sh.drawAsciiQuad(fakeGl, {}, {}, null, small, small.riseH, 1);
  assert.deepEqual(heights, [60, 400, 60, 400], 'short windows retain the same visible glow during a full-height burst');
  const pal = sh.resolvePalette('ascii', 'follow', '#7c3aed', { documentElement: { style: { getPropertyValue: () => '' } } }, { getComputedStyle: () => ({ getPropertyValue: (k) => (k === '--ag-cs-accent' ? '#22d3ee' : '') }) });
  assert.equal(pal.length, 4);
});

test('Ch33 ambientFx controller: restores position, clears moTimer, unmounts on motionLevel=off, heals stuck blur, hides burst cleanly, NaN speed safe', () => {
  const { doc, win, main, attrs } = makeFakeDoc();
  const shaderSrc = fs.readFileSync(path.join(ROOT, 'vendor/ambient-fx/ambient-fx-shader.js'), 'utf8');
  const clientSrc = fs.readFileSync(path.join(ROOT, 'vendor/ambient-fx/ambient-fx-client.js'), 'utf8');
  vm.runInNewContext(shaderSrc, win);
  vm.runInNewContext(clientSrc, win);

  const ctrl = win.__agPrismAmbientFxFactory.createAmbientFxController({ window: win, document: doc, disableWorker: true });
  const r1 = ctrl.sync({ ambientGlowStyle: 'ascii', ambientGlowHeight: '0.3', ambientGlowSpeed: 'bad-num', ambientIntensity: '100', motionLevel: 'ultra' });
  assert.equal(r1.status, 'active');
  assert.equal(main.style.position, 'relative');
  assert.equal(attrs.get('data-ag-cs-glow-style'), 'ascii');
  assert.ok(doc.getElementById('ag-prism-ambient-fx-css').textContent.includes('[data-testid="overview-panel-host"]>div.flex-1.min-w-0.h-full'));

  // Blur stuck self-heal via doc.hasFocus()
  win.emit('blur');
  doc.setFocused(true);
  assert.equal(ctrl.sync({ ambientGlowHeight: '0.45' }).status, 'active');
  assert.equal(main.children[0].children[0].style.height, '45%');

  // Full-screen burst creates overlay canvas on click and hides cleanly after 2.15s duration
  doc.emit('pointerdown', { clientX: 640, clientY: 120 });
  win.performance.now = () => 1200;
  win.requestAnimationFrame = (fn) => { win._nextRaf = fn; return 1; };
  ctrl.sync({ ambientGlowHeight: '0.45' });
  assert.equal(ctrl.getDebugState().burstVisible, true);
  // Still expanding gracefully at +1.5s (slower wave)
  win.performance.now = () => 2500;
  ctrl.sync({ ambientGlowHeight: '0.45' });
  assert.equal(ctrl.getDebugState().burstVisible, true);
  // Cleanly hidden & released after 2.15s
  win.performance.now = () => 3300;
  ctrl.sync({ ambientGlowHeight: '0.45' });
  assert.equal(ctrl.getDebugState().burstVisible, false);

  // motionLevel='off' cleanly unmounts & restores targetEl.style.position
  assert.equal(ctrl.sync({ motionLevel: 'off' }).status, 'off');
  assert.equal(main.style.position, 'static');
  assert.equal(attrs.has('data-ag-cs-glow-style'), false);

  // Re-mount, fire MutationObserver timer, verify destroy clears moTimer
  ctrl.sync({ motionLevel: 'ultra', ambientGlowStyle: 'ascii' });
  win._fireMo();
  assert.ok(win._timers.size >= 1);
  ctrl.destroy();
  assert.equal(win._timers.size, 0, 'destroy() must clear pending moTimer');
  assert.equal(main.style.position, 'static');
});

test('Ch33 ambientFx ignores out-of-bounds / sidebar clicks and yields during route transitions', () => {
  const { doc, win } = makeFakeDoc();
  const shaderSrc = fs.readFileSync(path.join(ROOT, 'vendor/ambient-fx/ambient-fx-shader.js'), 'utf8');
  const clientSrc = fs.readFileSync(path.join(ROOT, 'vendor/ambient-fx/ambient-fx-client.js'), 'utf8');
  vm.runInNewContext(shaderSrc, win);
  vm.runInNewContext(clientSrc, win);

  let rafCb = null;
  win.requestAnimationFrame = (fn) => { rafCb = fn; return 1; };
  const ctrl = win.__agPrismAmbientFxFactory.createAmbientFxController({ window: win, document: doc, disableWorker: true });
  ctrl.sync({ ambientGlowStyle: 'ascii', ambientGlowSpeed: '0.5', ambientIntensity: '100', motionLevel: 'ultra' });

  // Out-of-bounds click (e.g. left sidebar outside main-content-body rect) must NOT trigger full-screen burst
  doc.emit('pointerdown', { clientX: -120, clientY: 120, target: { closest: () => null } });
  win.performance.now = () => 1200;
  ctrl.sync({ ambientGlowHeight: '0.3' });
  assert.equal(ctrl.getDebugState().burstVisible, false, 'out-of-bounds click must not start burst');

  // Click originating from sidebar row must NOT trigger burst even if coordinates overlap
  doc.emit('pointerdown', { clientX: 200, clientY: 120, target: { closest: (s) => (s.includes('conversation-row-sidebar') ? {} : null) } });
  ctrl.sync({ ambientGlowHeight: '0.3' });
  assert.equal(ctrl.getDebugState().burstVisible, false, 'sidebar row click must not start burst');

  // During active route transition, tick() skips drawFrame but keeps rAF armed
  win.__agPrismDomBus = { isTransitionGuarded: () => true };
  const drawsBefore = ctrl.getDebugState().drawCount;
  assert.equal(typeof rafCb, 'function');
  const prevRaf = rafCb;
  rafCb = null;
  prevRaf(1500);
  assert.equal(ctrl.getDebugState().drawCount, drawsBefore, 'tick must skip drawing while route transition is guarded');
  assert.equal(typeof rafCb, 'function', 'tick must reschedule rAF to resume after transition');

  // Once transition clears, tick resumes drawing immediately
  win.__agPrismDomBus = { isTransitionGuarded: () => false };
  const resumeRaf = rafCb;
  resumeRaf(1800);
  assert.equal(ctrl.getDebugState().drawCount, drawsBefore + 1, 'tick must resume drawing once transition finishes');
  ctrl.destroy();
});

test('Ch33 ambientFx respects ambientGlowClickBurst=off by suppressing clicks and clearing active burst', () => {
  const { doc, win } = makeFakeDoc();
  const shaderSrc = fs.readFileSync(path.join(ROOT, 'vendor/ambient-fx/ambient-fx-shader.js'), 'utf8');
  const clientSrc = fs.readFileSync(path.join(ROOT, 'vendor/ambient-fx/ambient-fx-client.js'), 'utf8');
  vm.runInNewContext(shaderSrc, win);
  vm.runInNewContext(clientSrc, win);
  win.requestAnimationFrame = () => 1;

  const ctrl = win.__agPrismAmbientFxFactory.createAmbientFxController({ window: win, document: doc, disableWorker: true });
  ctrl.sync({ ambientGlowStyle: 'ascii', ambientGlowClickBurst: 'on', ambientIntensity: '100', motionLevel: 'ultra' });

  doc.emit('pointerdown', { clientX: 640, clientY: 120 });
  win.performance.now = () => 1100;
  ctrl.sync({ ambientGlowHeight: '0.2' });
  assert.equal(ctrl.getDebugState().burstVisible, true, 'active burst should show when ambientGlowClickBurst=on');

  ctrl.sync({ ambientGlowClickBurst: 'off' });
  assert.equal(ctrl.getDebugState().burstVisible, false, 'disabling ambientGlowClickBurst must hide active burst immediately');

  doc.emit('pointerdown', { clientX: 640, clientY: 120 });
  win.performance.now = () => 1200;
  ctrl.sync({ ambientGlowHeight: '0.2' });
  assert.equal(ctrl.getDebugState().burstVisible, false, 'click must not start burst when ambientGlowClickBurst=off');
  ctrl.destroy();
});

test('Ch33 ambientFx adaptive pacing: calm breathing paces at 30fps (41.67ms in performance), keeps 60fps cap in hot performance, caches getState() by TTL, and uses textureGrad', () => {
  const { doc, win } = makeFakeDoc();
  const shaderSrc = fs.readFileSync(path.join(ROOT, 'vendor/ambient-fx/ambient-fx-shader.js'), 'utf8');
  const clientSrc = fs.readFileSync(path.join(ROOT, 'vendor/ambient-fx/ambient-fx-client.js'), 'utf8');
  vm.runInNewContext(shaderSrc, win);
  vm.runInNewContext(clientSrc, win);

  let now = 1000;
  let getStateCalls = 0;
  win.performance.now = () => now;
  win.__agPrism = {
    getState: () => {
      getStateCalls += 1;
      // Mirror real ui-runtime.js normCfg() returning a fresh object reference every call
      return { cfg: { ambientGlowStyle: 'ascii', ambientGlowSpeed: '0.5', ambientGlowHeight: '0.3', ambientIntensity: '100', performanceMode: win._pm || 'quality', motionLevel: 'subtle' } };
    },
  };

  let rafCb = null;
  win.requestAnimationFrame = (fn) => { rafCb = fn; return 1; };
  const ctrl = win.__agPrismAmbientFxFactory.createAmbientFxController({ window: win, document: doc, disableWorker: true });
  win._pm = 'quality';
  ctrl.sync({ ambientGlowStyle: 'ascii', ambientGlowSpeed: '0.5', ambientGlowHeight: '0.3', ambientIntensity: '100', performanceMode: 'quality', motionLevel: 'subtle' });
  const callsAfterSync = getStateCalls;

  const d0 = ctrl.getDebugState().drawCount;
  // First tick draws at t=1000
  rafCb(now);
  assert.equal(ctrl.getDebugState().drawCount, d0 + 1);
  // Calm ambient frame at +16.6ms must skip (30fps target = 33.33ms) and hit TTL cache (0 extra getState calls)
  now = 1016.6; rafCb(now);
  assert.equal(ctrl.getDebugState().drawCount, d0 + 1, 'calm ambient quality mode must skip intermediate 60Hz tick');
  assert.equal(getStateCalls, callsAfterSync, 'readLiveCfg must cache by TTL even when getState() returns a new object');
  // At +33.4ms it draws cleanly (steady 30fps)
  now = 1033.4; rafCb(now);
  assert.equal(ctrl.getDebugState().drawCount, d0 + 2, 'calm ambient quality mode must draw at ~30fps');

  // Hovering near the bottom ASCII dome boosts back to full 60fps immediately
  now = 1040;
  doc.emit('pointermove', { clientX: 640, clientY: 660 });
  now = 1050; rafCb(now);
  assert.equal(ctrl.getDebugState().drawCount, d0 + 3, 'active pointer over ASCII dome must boost back to full VSync');

  // Performance mode: calm pacing is 41.67ms; hot burst keeps 60fps cap (16.67ms) rather than uncapped VSync
  win._pm = 'performance';
  ctrl.sync({ performanceMode: 'performance' });
  const d1 = ctrl.getDebugState().drawCount;
  now = 2000; rafCb(now); // baseline draw after ptrHot expires
  assert.equal(ctrl.getDebugState().drawCount, d1 + 1);
  now = 2033.4; rafCb(now); // < 41.67ms -> skip
  assert.equal(ctrl.getDebugState().drawCount, d1 + 1, 'calm performance mode must skip ticks under 41.67ms');
  now = 2042; rafCb(now); // >= 41.67ms -> draw
  assert.equal(ctrl.getDebugState().drawCount, d1 + 2, 'calm performance mode must draw at >= 41.67ms');
  // Click burst in performance mode stays capped at 60fps (16.67ms)
  now = 2045;
  doc.emit('pointerdown', { clientX: 640, clientY: 200 });
  now = 2050; rafCb(now); // only 8ms since 2042 -> capped
  assert.equal(ctrl.getDebugState().drawCount, d1 + 2, 'hot performance mode must keep 60fps cap');
  now = 2060; rafCb(now); // 18ms since 2042 -> draw
  assert.equal(ctrl.getDebugState().drawCount, d1 + 3, 'click burst in performance mode must boost up to 60fps');

  // Shader preserves conservative bounding-dome early out, dead-cell skip, and explicit textureGrad
  assert.ok(shaderSrc.includes('dxE * dxE + dyE * dyE'), 'shader must keep bounding-dome early out');
  assert.ok(shaderSrc.includes('if (alive > 0.002)'), 'shader must skip atlas sampling for dead cells');
  assert.ok(shaderSrc.includes('textureGrad(uAtlas'), 'shader must use textureGrad inside divergent branch');
  assert.equal(shaderSrc.includes('texture(uAtlas'), false, 'shader must not use implicit-derivative texture(uAtlas) in divergent flow');
  ctrl.destroy();
});

test('Ch33 ambientFx 12-locale dictionary completeness', () => {
  const keys = ['appAmbientGlowStyle', 'ao.glowAura', 'appAmbientGlowColor', 'appAmbientGlowHex', 'appAmbientGlowHeight', 'appAmbientGlowCell', 'appAmbientGlowDensity', 'appAmbientGlowSpeed', 'ao.glowViolet', 'ao.glowAtmosphere', 'appAmbientGlowBurst', 'appAmbientGlowBurstDesc'];
  const cjk = require(path.join(ROOT, 'vendor/prism-dock/dock-i18n-v3-cjk.js'));
  const lat = require(path.join(ROOT, 'vendor/prism-dock/dock-i18n-v3-latin.js'));
  const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;
  for (const loc of ['zh-CN', 'zh-TW', 'ja', 'ko']) {
    for (const k of keys) assert.ok(cjk.packs[loc]?.[k], `Missing ${loc}.${k}`);
  }
  for (const loc of ['en', 'es', 'fr', 'de', 'tr', 'vi', 'pt-BR', 'ru']) {
    for (const k of keys) {
      assert.ok(lat.packs[loc]?.[k], `Missing ${loc}.${k}`);
      assert.equal(CJK_RE.test(lat.packs[loc][k]), false, `CJK leak in ${loc}.${k}`);
    }
  }
});

function ambientHarness(worker = false, focused = true) {
  const { doc, win, main } = makeFakeDoc();
  doc.setFocused(focused);
  for (const name of ['shader', 'client']) {
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'vendor/ambient-fx/ambient-fx-' + name + '.js'), 'utf8'), win);
  }
  let time = 1000, next = 0, frames = 0, timerCalls = 0, raf, workerRef;
  const timers = new Map(), messages = [];
  win.performance.now = () => time;
  win.requestAnimationFrame = (fn) => { assert.ok(!raf, 'single RAF'); raf = fn; return ++next; };
  win.cancelAnimationFrame = () => { raf = null; };
  win.setTimeout = (fn, delay) => { timers.set(++next, { fn, due: time + delay }); return next; };
  win.clearTimeout = id => timers.delete(id);
  if (worker) {
    const create = doc.createElement;
    doc.createElement = tag => {
      const el = create(tag);
      if (tag === 'canvas') el.transferControlToOffscreen = () => ({});
      return el;
    };
    win.URL = { createObjectURL: () => 'local', revokeObjectURL() {} };
    win.Blob = class {};
    win.Worker = class {
      constructor() { workerRef = this; }
      postMessage(msg) { messages.push(msg); }
      terminate() {}
    };
  }
  const fx = win.__agPrismAmbientFxFactory.createAmbientFxController({ window: win, document: doc });
  fx.sync({ performanceMode: 'balanced' });
  if (worker) workerRef.onmessage({ data: { type: 'ready' } });
  const step = (ms) => {
    time = ms;
    for (const [id, { due, fn }] of timers) if (due <= time) { timers.delete(id); timerCalls++; fn(); }
    if (raf) { const fn = raf; raf = null; frames++; fn(time); }
  };
  return { fx, win, doc, main, step, timers, messages, calls: () => frames + timerCalls };
}

test('Ch33 Worker draws click glyphs on the same GL canvas, returning to the cropped glow after blur or zero-speed completion', () => {
  const { doc, win, fx, main, step, messages } = ambientHarness(true);
  const host = main.children[0];
  const click = () => doc.emit('pointerdown', { clientX: 600, clientY: 240 });
  click();
  step(1100);
  assert.equal(host.children.length, 1, 'no second full-screen 2D overlay or main-thread glyph painting');
  assert.equal(fx.getDebugState().burstVisible, true);
  assert.ok((messages.at(-1).state || messages.at(-1)).ba > 0);
  doc.setFocused(false);
  win.emit('blur');
  assert.equal(fx.getDebugState().running, false);
  assert.equal(fx.getDebugState().burstVisible, false);
  assert.equal((messages.at(-1).state || messages.at(-1)).ba, 0);
  doc.setFocused(true);
  win.emit('focus');
  fx.sync({ ambientGlowSpeed: '0' });
  click();
  step(1200);
  assert.equal(fx.getDebugState().burstVisible, true);
  step(3300);
  assert.equal(fx.getDebugState().running, false);
  assert.equal(fx.getDebugState().burstVisible, false);
  assert.equal((messages.at(-1).state || messages.at(-1)).ba, 0);
  fx.destroy();
});

test('Ch33 skips empty high-refresh callbacks between calm frames and wakes on the very next pointer frame', () => {
  const { doc, fx, step, timers, calls } = ambientHarness(true);
  const before = fx.getDebugState().drawCount;
  for (let i = 0; i < 300; ++i) step(1000 + i * (1000 / 300));
  const draws = fx.getDebugState().drawCount - before;
  assert.ok(draws >= 29 && draws <= 31, 'keep existing 30fps breathing rate');
  assert.ok(calls() <= 155, 'avoid spinning at display rate during calm frames');
  step(2000);
  doc.emit('pointermove', { clientX: 640, clientY: 650 });
  const prev = fx.getDebugState().drawCount;
  for (let i = 1; i <= 20; ++i) step(2000 + i * (1000 / 300));
  assert.equal(fx.getDebugState().drawCount, prev + 20, 'all hot frames must reach the Worker');
  step(2700);
  fx.destroy();
  assert.equal(timers.size, 0);
  assert.equal(fx.getDebugState().running, false);
});

test('Ch33 calm Worker wakes once per frame, skips missed deadlines and cancels on blur', () => {
  const { fx, win, doc, step, timers, calls } = ambientHarness(true);
  step(1000);
  const before = fx.getDebugState().drawCount;
  for (let ms = 1001; ms <= 2001; ++ms) step(ms);
  assert.equal(fx.getDebugState().drawCount - before, 30);
  assert.equal(calls(), 31, 'one initial rAF and one timer per frame');
  step(2400);
  step(2401);
  assert.equal(fx.getDebugState().drawCount - before, 31, 'no catch-up burst');
  assert.equal(timers.size, 1);
  doc.setFocused(false);
  win.emit('blur');
  assert.equal(timers.size, 0);
  step(2800);
  assert.equal(fx.getDebugState().drawCount - before, 31);
  doc.setFocused(true);
  win.emit('focus');
  step(2850);
  assert.equal(timers.size, 1);
  doc.emit('pointerdown', { clientX: 600, clientY: 240 });
  assert.equal(timers.size, 0);
  step(2854);
  assert.equal(fx.getDebugState().burstVisible, true);
  fx.destroy();
});

test('Ch33 static glow coalesces pointer moves near the visible dome, clears on exit and ignores hidden or distant moves', () => {
  const { doc, fx, step } = ambientHarness(true);
  fx.sync({ ambientGlowSpeed: '0' });
  const count = () => fx.getDebugState().drawCount;
  const before = count();
  const moves = (y) => {
    for (let x = 200; x < 500; ++x) doc.emit('pointermove', { clientX: x, clientY: y });
  };
  moves(120);
  step(1100);
  assert.equal(count(), before, 'moving above the dome must do nothing');
  moves(670);
  step(1200);
  assert.equal(count(), before + 1);
  moves(100);
  step(1300);
  assert.equal(count(), before + 2, 'pointer exit clears the last highlight once');
  doc.hidden = true;
  doc.emit('visibilitychange');
  moves(670);
  step(1400);
  assert.equal(count(), before + 2);
  fx.destroy();
});

test('Ch33 fallback releases a visible burst bitmap immediately on blur and does not schedule frames without a mount', () => {
  const { doc, win, main, fx, step } = ambientHarness();
  doc.emit('pointerdown', { clientX: 600, clientY: 240 });
  step(1200);
  const overlay = main.children[0].children[1];
  assert.ok(overlay.width > 0);
  doc.setFocused(false);
  win.emit('blur');
  assert.equal(overlay.width, 0);
  assert.equal(overlay.height, 0);
  doc.querySelector = () => null;
  doc.setFocused(true);
  win.emit('focus');
  assert.equal(fx.getDebugState().running, false);
  fx.destroy();
});

test('Ch33 complete settings avoid polling diagnostics and keep follow color, density and pointer updates live', () => {
  const { fx, win, messages, step, doc } = ambientHarness(true);
  let probes = 0;
  win.__agPrism = { getState() { probes++; return { cfg: {} }; } };
  fx.sync({
    ambientGlowStyle: 'ascii', ambientIntensity: '100', ambientGlowHeight: '0.3',
    ambientGlowColor: 'follow', ambientGlowCustomHex: '#7c3aed', ambientGlowSpeed: '0.5',
    ambientGlowDensity: '0.65', ambientGlowCellSize: '9', ambientGlowClickBurst: 'on',
    motionLevel: 'standard', performanceMode: 'balanced',
  });
  const initial = probes;
  messages.length = 0;
  for (let i = 1; i <= 90; ++i) step(1000 + i * (1000 / 60));
  assert.equal(probes, initial);
  assert.equal(messages.filter(m => m.type === 'state').length, 1, 'resample the host accent once a second');
  fx.sync({ ambientGlowDensity: '0.85', ambientGlowHeight: '0.6' });
  assert.equal(messages.at(-1).state.dens, 0.85);
  doc.emit('pointermove', { clientX: 600, clientY: 360 });
  step(2520);
  assert.ok(messages.at(-1).px >= 0);
  fx.destroy();
});

test('Ch33 loaded in a background window shows one static frame and waits for focus before animating', () => {
  for (const worker of [true, false]) {
    const { fx, win, doc, step, calls } = ambientHarness(worker, false);
    const first = fx.getDebugState();
    assert.equal(first.drawCount, 1, 'the visible backdrop must not be blank');
    assert.equal(first.running, false);
    step(1500);
    assert.equal(calls(), 0);
    doc.setFocused(true);
    win.emit('focus');
    step(1600);
    assert.equal(fx.getDebugState().running, true);
    assert.ok(fx.getDebugState().drawCount > first.drawCount);
    fx.destroy();
  }
});
