// Obsidian Prism — Ch33 ambientFx Controller (Gradient ASCII)
// VSync for input, paced deadlines for calm frames -> OffscreenCanvas WebGL2 Worker (0 main-thread GL calls).
// Crisp Retina-sharp Rise dome (adjustable 15%–60%, default 20%) + single unified full-screen click burst overlay.
// Strict 0 B when ambientGlowStyle==='aura' or motionLevel==='off' or ambientIntensity==='0'.
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;
  const SH = G.__agPrismAmbientFxShader || (typeof window !== 'undefined' ? window.__agPrismAmbientFxShader : null);
  if (!SH) return;

  const M = Math, cl = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const HOST_ID = 'ag-prism-ambient-fx', STYLE_ID = 'ag-prism-ambient-fx-css', GLOW_ATTR = 'data-ag-cs-glow-style';
  const OVERRIDE_KEYS = ['ambientGlowStyle', 'ambientGlowColor', 'ambientGlowCustomHex', 'ambientGlowHeight', 'ambientGlowCellSize', 'ambientGlowDensity', 'ambientGlowSpeed', 'ambientGlowClickBurst', 'ambientIntensity', 'motionLevel', 'performanceMode'];
  const DEFAULT_RISE_H = 0.2, BURST_DUR_S = 2.15;
  const CFG_TTL_MS = 250, PTR_HOT_MS = 450, RAF_JITTER_MS = 1.5;
  const GAP_60FPS_MS = 16.67, GAP_30FPS_MS = 1000 / 30, GAP_IDLE_PERF_MS = 41.67;
  const safeCall = (fn) => { try { return fn(); } catch { return undefined; } };
  const clampNum = (v, lo, hi, fb) => { const n = Number(v); return Number.isFinite(n) ? cl(n, lo, hi) : fb; };

  function findMountTarget(doc) {
    if (!doc?.querySelector) return null;
    const home = doc.querySelector('.agy-home');
    if (home && !home.hidden && home.style?.display !== 'none') return home;
    const main = doc.querySelector('[data-main-content-body]');
    if (main) return main;
    return doc.querySelector('[data-testid="conversation-view"]')?.parentElement || null;
  }

  function createAmbientFxController(opts) {
    const o = opts || {}, win = o.window || G, doc = o.document || win.document || null;
    let host = null, cv = null, bCv = null, bCtx = null, gl = null, ctx2d = null, vbo = null, atlasTex = null, prog = null, mode = 'none';
    let worker = null, workerUrl = '', workerReady = false, workerFailed = false, workerTimer = 0;
    let targetEl = null, prevTargetPos = '', hasSavedPos = false, ro = null, mo = null, moTimer = 0;
    let rafId = 0, wakeTimer = 0, lastDraw = 0, drawCount = 0, startAt = 0, lastTimeSec = 0;
    let destroyed = false, lost = false, blurred = doc?.hasFocus?.() === false, listenersBound = false, mqReduced = null, mqMatches = false;
    let ptrUv = [-2, -2], ptrDirty = false, burstPt = [0, 0], burstAtMs = -99999, bShown = false, lastBurstActive = false;
    let cachedW = 0, cachedH = 0, cachedRect = null, cachedRectAt = 0, cachedPalKey = '', cachedPal = null, lastCrop = -1;
    let lastWorkerCfg = null, lastAccentSecond = -1;
    let ptrActiveAt = -99999, cachedCfg = null, cachedCfgAt = -99999;
    const cfg = {
      ambientGlowStyle: 'ascii', ambientGlowColor: 'auto', ambientGlowCustomHex: '#7c3aed',
      ambientGlowHeight: '0.2', ambientGlowCellSize: '9', ambientGlowDensity: '0.65',
      ambientGlowSpeed: '0.5', ambientGlowClickBurst: 'on', ambientIntensity: '100', motionLevel: 'ultra',
    };
    const supplied = new Set();
    const nowMs = () => (win.performance?.now ? win.performance.now() : Date.now());
    const readLiveCfg = (force = false) => {
      // A complete channel snapshot already owns all rendering options. Only
      // reduced motion can still require a live preference outside that snapshot.
      if (supplied.size === OVERRIDE_KEYS.length && mqReduced && !mqMatches) return cfg;
      const n = nowMs();
      if (!force && cachedCfg && n >= cachedCfgAt && n - cachedCfgAt < CFG_TTL_MS) return cachedCfg;
      const lc = safeCall(() => (win.__agPrism || G.__agPrism || win.__agClaudeStyle)?.getState?.()?.cfg);
      cachedCfgAt = n;
      const next = { ...cfg };
      if (lc && typeof lc === 'object') {
        for (const k of OVERRIDE_KEYS) if (!supplied.has(k) && k in lc) next[k] = lc[k];
        next.ignoreReducedMotion = lc.ignoreReducedMotion ?? cfg.ignoreReducedMotion;
      }
      if (!cachedCfg || next.ignoreReducedMotion !== cachedCfg.ignoreReducedMotion ||
          OVERRIDE_KEYS.some(k => next[k] !== cachedCfg[k])) cachedCfg = next;
      return cachedCfg;
    };
    const onMqChange = (ev) => { mqMatches = Boolean(ev?.matches); if (!destroyed) updateState(true); };
    const isReduced = (c) => {
      if (c.motionLevel === 'off') return true;
      if (c.ignoreReducedMotion) return false;
      if (mqReduced) return mqMatches;
      return Boolean(safeCall(() => win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches));
    };
    const isBurstOn = (c) => c.ambientGlowClickBurst !== 'off' && c.ambientGlowClickBurst !== false;
    const isOffCfg = (c) => c.ambientGlowStyle !== 'ascii' || clampNum(c.ambientIntensity, 0, 100, 100) <= 0 || c.motionLevel === 'off';
    const shouldPause = (c, allowSnapshot = false) => {
      if (blurred && doc?.hasFocus?.() === true) blurred = false;
      return destroyed || isOffCfg(c) || doc?.hidden === true || (blurred && !allowSnapshot) || isReduced(c)
        || doc?.documentElement?.getAttribute?.('data-ag-prism') === 'off';
    };
    const resolveRiseH = (c) => clampNum(c?.ambientGlowHeight, 0.12, 0.72, DEFAULT_RISE_H);
    const setCropCss = (ys) => {
      if (!cv || lastCrop === ys) return;
      lastCrop = ys;
      cv.style.height = ys < 1 ? `${+(ys * 100).toFixed(2)}%` : '100%';
    };
    const getWallTimeSec = (now) => {
      if (!startAt) startAt = now;
      lastTimeSec = M.max(0, (now - startAt) / 1000);
      return lastTimeSec;
    };
    const buildPalKey = (c) => {
      const h = doc?.documentElement;
      const base = `${c.ambientGlowColor || 'auto'}|${c.ambientGlowCustomHex || ''}`;
      if (c.ambientGlowColor !== 'follow') return base;
      const core = win.__agCsRippleCore || G.__agCsRippleCore;
      // Ch34 can be disabled. In that case always resolve a fresh palette
      // when syncing the state or sampling the accent once per second.
      if (!core?.getThemeAccentKey) return null;
      const key = core.getThemeAccentKey(doc, h?.getAttribute?.('data-ag-cs-theme') === 'dark');
      return `${base}|${key}|${M.floor(nowMs() / 1000)}`;
    };
    const resolveLivePalette = (c) => {
      const pk = buildPalKey(c);
      return pk !== null && pk === cachedPalKey && cachedPal ? cachedPal : (cachedPalKey = pk, cachedPal = SH.resolvePalette('ascii', c.ambientGlowColor, c.ambientGlowCustomHex, doc, win));
    };
    const noBurst = { active: false, gpu: { ring: false, bx: 0, by: 0, br: 0, bb: 0, ba: 0 } };
    const computeBurst = (now, c) => {
      const red = isReduced(c), bAge = (red || !isBurstOn(c)) ? -1 : (now - burstAtMs) / 1000;
      if (red || bAge < 0 || bAge >= BURST_DUR_S) return noBurst;
      const rw = cachedW || targetEl?.clientWidth || 1280, rh = cachedH || targetEl?.clientHeight || 720;
      const cx = burstPt[0], cy = burstPt[1];
      const maxR = M.hypot(M.max(cx, rw - cx), M.max(cy, rh - cy));
      const p = bAge / BURST_DUR_S, ease = 1 - M.pow(1 - p, 1.55);
      const rad = ease * maxR * 1.04, band = M.max(56, M.min(rw, rh) * 0.115), amp = M.pow(1 - p, 1.25);
      const ring = amp * clampNum(c.ambientIntensity, 0, 100, 100) * 0.0094 >= 0.05;
      const gpu = { ring, bx: cx / rw, by: 1 - cy / rh, br: rad / rh, bb: band / rh, ba: amp };
      return { active: true, gpu, bAge, rad, band, amp, cx, cy, rw, rh };
    };
    const buildRenderState = (c, bs) => {
      const rw = cachedW || targetEl?.clientWidth || 1280;
      const rh = cachedH || targetEl?.clientHeight || 720;
      const isPerf = c.performanceMode === 'performance', isBal = c.performanceMode === 'balanced';
      const riseH = resolveRiseH(c);
      const dpr = cl(Number(win.devicePixelRatio) || 1, 1, 2);
      const scale = isPerf ? 1.0 : (isBal ? M.min(dpr, 1.5) : dpr);
      const maxW = isPerf ? 1920 : (isBal ? 2880 : 3840);
      const maxH = isPerf ? 1080 : (isBal ? 1620 : 2160);
      const cols = resolveLivePalette(c);
      const cw = cl(M.round(rw * scale), 320, maxW);
      const fullCh = cl(M.round(rh * scale), 240, maxH);
      const ch = M.max(100, M.round(fullCh * riseH));
      const cs = clampNum(c.ambientGlowCellSize, 6, 20, 9) * (cw / M.max(1, rw));
      const dens = clampNum(c.ambientGlowDensity, 0.15, 1.0, 0.65);
      const spd = clampNum(c.ambientGlowSpeed, 0.0, 2.0, 0.5);
      const amb = clampNum(c.ambientIntensity, 0, 100, 100) / 100;
      const red = isReduced(c);
      return { cw, fullCh, ch, riseH, cs, dens, spd, amb, red, cols, px: ptrUv[0], py: ptrUv[1], ...bs.gpu };
    };
    const notifyAura = (active) => safeCall(() => {
      const ca = win.__agPrismConvAura || G.__agPrismConvAura;
      const inst = ca?.getInstance?.();
      if (!active && inst) inst.wake?.(true);
      else if (active && inst) inst.wake?.(true);
    });

    function restoreTargetPos() {
      if (targetEl && hasSavedPos) safeCall(() => { targetEl.style.position = prevTargetPos; });
      hasSavedPos = false; prevTargetPos = '';
    }
    function setAuraSuppress(active) {
      if (!doc?.documentElement) return;
      if (active) {
        doc.documentElement.setAttribute(GLOW_ATTR, 'ascii');
        if (!doc.getElementById?.(STYLE_ID) && doc.head?.appendChild && doc.createElement) {
          const stEl = doc.createElement('style');
          stEl.id = STYLE_ID;
          // Suppress Aura + mirror style.css:214-215 wrapper transparency independent of convRipple (Browser Hole guarded)
          const g = `html[${GLOW_ATTR}="ascii"]:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])`;
          stEl.textContent = `html[${GLOW_ATTR}="ascii"] :is(.ag-cs-conv-aura-host,.ag-cs-conv-glow){display:none!important;opacity:0!important;visibility:hidden!important;}${g} [data-main-content-body]:not([data-has-browser-hole="true"]){position:relative!important;isolation:isolate!important;}${g} :is([data-main-content-body],.agy-inset-shell,.agy-sheet):not([data-has-browser-hole="true"])>:is(div.flex-1.min-h-0,div.flex-1.min-w-0.h-full),${g} :is([data-main-content-body],.agy-inset-shell,.agy-sheet):not([data-has-browser-hole="true"])>div.flex-1.min-h-0.flex.flex-col>div.flex-1.min-w-0.h-full:not([data-has-browser-hole="true"]),${g} [data-main-content-body] :is([data-split-panes],[data-split-root],[data-tiling-pane],[data-pane-id],[data-testid="overview-panel-host"]):not([data-has-browser-hole="true"]),${g} [data-main-content-body] [data-testid="overview-panel-host"]>div.flex-1.min-w-0.h-full:not([data-has-browser-hole="true"]){background:0 0!important;}`;
          doc.head.appendChild(stEl);
        }
        notifyAura(true);
      } else {
        if (doc.documentElement.getAttribute?.(GLOW_ATTR) === 'ascii') doc.documentElement.removeAttribute(GLOW_ATTR);
        safeCall(() => doc.getElementById?.(STYLE_ID)?.remove?.());
        notifyAura(false);
      }
    }

    const hideBurst = () => {
      if (!bShown) return;
      bShown = false;
      if (!bCv) return;
      bCv.style.display = 'none';
      safeCall(() => { bCv.width = bCv.height = 0; });
    };
    // Canvas2D fallback only. Reject cells outside the annulus before taking a square root.
    function drawBurst(bs, c) {
      if (!host || !bs || !bs.active) return hideBurst();
      if (!bCv && doc?.createElement) {
        bCv = doc.createElement('canvas');
        bCv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:none;pointer-events:none;z-index:1;';
        host.appendChild(bCv);
        bCtx = safeCall(() => bCv.getContext('2d')) || null;
      }
      if (!bCv || !bCtx) return;
      const { rw, rh, cx, cy, rad, band, amp, bAge } = bs;
      const bd = M.min(cl(Number(win.devicePixelRatio) || 1, 1, 2), 1.5);
      const bw = M.max(1, M.round(rw * bd)), bh = M.max(1, M.round(rh * bd));
      if (!bShown) { bShown = true; bCv.style.display = 'block'; }
      if (bCv.width !== bw || bCv.height !== bh) { bCv.width = bw; bCv.height = bh; }
      bCtx.setTransform(bd, 0, 0, bd, 0, 0); bCtx.clearRect(0, 0, rw, rh);
      const cs = clampNum(c.ambientGlowCellSize, 6, 20, 9), amb = clampNum(c.ambientIntensity, 0, 100, 100) / 100;
      const pal = resolveLivePalette(c);
      const mxC = (a, b, k) => `${M.round((a[0] + (b[0] - a[0]) * k) * 255)},${M.round((a[1] + (b[1] - a[1]) * k) * 255)},${M.round((a[2] + (b[2] - a[2]) * k) * 255)}`;
      const cA = mxC(pal[0], pal[1], 0.72), cB = mxC(pal[1], pal[2], 0.85), cC = mxC(pal[2], pal[3], 0.35), fade = amp * amb * 0.94;
      const visibleBand = band * (1 - M.sqrt(0.05 / fade));
      const inner = M.max(0, rad - visibleBand) ** 2, outer = (rad + visibleBand) ** 2;
      const i0 = M.max(0, M.floor((cx - rad - band) / cs)), i1 = M.min(M.ceil(rw / cs), M.ceil((cx + rad + band) / cs));
      const j0 = M.max(0, M.floor((cy - rad - band) / cs)), j1 = M.min(M.ceil(rh / cs), M.ceil((cy + rad + band) / cs));
      bCtx.font = `600 ${M.max(7, M.round(cs * 0.92))}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;
      bCtx.textAlign = 'center'; bCtx.textBaseline = 'middle';
      for (let j = j0; j <= j1; j++) {
        const py = j * cs + cs * 0.5, dy = py - cy;
        for (let i = i0; i <= i1; i++) {
          const px = i * cs + cs * 0.5, d2 = (px - cx) ** 2 + dy * dy;
          if (d2 < inner || d2 > outer) continue;
          const dist = M.abs(M.sqrt(d2) - rad);
          const k = 1 - dist / band, w = k * k * fade;
          if (w < 0.05) continue;
          const gi = 1 + (M.abs(M.imul(i + 7, 374761393) + M.imul(j + 13, 668265263) + M.floor(bAge * 10) * 1442695041) % 15);
          bCtx.fillStyle = `rgba(${k > 0.84 ? cC : k > 0.48 ? cB : cA},${w.toFixed(2)})`;
          bCtx.fillText(SH.GLYPHS[gi], px, py);
        }
      }
    }

    function disposeWorker() {
      if (workerTimer && win.clearTimeout) { safeCall(() => win.clearTimeout(workerTimer)); workerTimer = 0; }
      if (worker) {
        safeCall(() => worker.postMessage({ type: 'dispose' }));
        safeCall(() => { worker.onmessage = worker.onerror = null; worker.terminate(); });
        worker = null;
      }
      if (workerUrl) { safeCall(() => (win.URL || G.URL)?.revokeObjectURL?.(workerUrl)); workerUrl = ''; }
      workerReady = false;
    }
    function disposeGpu() {
      if (gl) {
        safeCall(() => {
          if (prog) gl.deleteProgram(prog.prog);
          if (atlasTex) gl.deleteTexture(atlasTex);
          if (vbo) gl.deleteBuffer(vbo);
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        });
      }
      prog = vbo = atlasTex = gl = ctx2d = null;
    }
    function initMainGpu() {
      if (!gl || (gl.isContextLost && gl.isContextLost())) return false;
      prog = SH.compileProgram(gl, SH.VERT_SRC, SH.ASCII_FRAG_SRC, SH.UNIFORM_NAMES);
      if (!prog) return false;
      vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      const ac = doc?.createElement?.('canvas');
      atlasTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      if (ac) { ac.width = 1024; ac.height = 64; SH.buildGlyphAtlas(ac, SH.GLYPHS); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ac); gl.generateMipmap(gl.TEXTURE_2D); }
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, ac ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      return true;
    }
    const onLost = (ev) => { ev?.preventDefault?.(); lost = true; };
    const onRestored = () => {
      if (destroyed || !gl) return;
      prog = vbo = atlasTex = null;
      if (initMainGpu()) { lost = false; drawFrame(nowMs(), readLiveCfg()); } else lost = true;
    };
    const mkCanvas = (initCrop) => {
      const n = doc.createElement('canvas');
      const hPct = initCrop < 1 ? `${+(initCrop * 100).toFixed(2)}%` : '100%';
      n.style.cssText = `position:absolute;left:0;right:0;bottom:0;top:auto;width:100%;height:${hPct};display:block;pointer-events:none;transform:translateZ(0);opacity:0;`;
      lastCrop = initCrop;
      return n;
    };
    const initFallbackContext = () => {
      gl = safeCall(() => cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'low-power' })) || null;
      if (gl && initMainGpu()) mode = 'webgl2';
      else {
        if (gl) { safeCall(() => gl.getExtension('WEBGL_lose_context')?.loseContext()); gl = null; }
        ctx2d = safeCall(() => cv.getContext('2d')) || null;
        mode = ctx2d ? '2d' : 'none';
      }
      cv.addEventListener('webglcontextlost', onLost, false);
      cv.addEventListener('webglcontextrestored', onRestored, false);
    };
    function mountMainFallback() {
      if (destroyed || !host) return;
      disposeWorker();
      if (cv) {
        safeCall(() => cv.removeEventListener('webglcontextlost', onLost, false));
        safeCall(() => cv.removeEventListener('webglcontextrestored', onRestored, false));
        safeCall(() => cv.remove());
      }
      cv = mkCanvas(resolveRiseH(readLiveCfg()));
      host.appendChild(cv);
      initFallbackContext();
      updateState(true);
    }
    function tryStartWorker() {
      const B = win.Blob || G.Blob, U = win.URL || G.URL, Wk = win.Worker || G.Worker;
      if (workerFailed || o.disableWorker || !cv || typeof cv.transferControlToOffscreen !== 'function' || !B || !U?.createObjectURL || !Wk) return false;
      try {
        const off = cv.transferControlToOffscreen();
        workerUrl = U.createObjectURL(new B([SH.buildWorkerSource()], { type: 'application/javascript' }));
        worker = new Wk(workerUrl);
        mode = 'worker-webgl2';
        const failW = () => { if (destroyed || workerFailed) return; workerFailed = true; mountMainFallback(); };
        worker.onmessage = (ev) => {
          const d = ev?.data; if (!d || destroyed) return;
          if (d.type === 'ready') {
            if (workerTimer && win.clearTimeout) { safeCall(() => win.clearTimeout(workerTimer)); workerTimer = 0; }
            workerReady = true; updateState(true);
          } else if (d.type === 'crop') setCropCss(d.yScale);
          else if (d.type === 'painted') { if (cv) cv.style.opacity = '1'; }
          else if (d.type === 'lost' || d.type === 'error') failW();
        };
        worker.onerror = failW;
        if (win.setTimeout) workerTimer = win.setTimeout(() => { if (!workerReady && !destroyed) failW(); }, 2500);
        worker.postMessage({ type: 'init', canvas: off }, [off]);
        return true;
      } catch {
        disposeWorker(); workerFailed = true;
        return false;
      }
    }
    const isTransitionGuarded = () => Boolean((win.__agPrismDomBus || G.__agPrismDomBus)?.isTransitionGuarded?.());
    function postWorkerDraw(now, c, force, b) {
      if (!worker || !workerReady || destroyed) return false;
      const red = isReduced(c), t = red ? 0 : getWallTimeSec(now);
      const accentSecond = c.ambientGlowColor === 'follow' ? M.floor(now / 1000) : 0;
      if (force || c !== lastWorkerCfg || accentSecond !== lastAccentSecond) {
        lastWorkerCfg = c;
        lastAccentSecond = accentSecond;
        const state = buildRenderState(c, b);
        safeCall(() => worker.postMessage({ type: 'state', state, t }));
      } else {
        const msg = { type: 'draw', t };
        if (ptrDirty) { msg.px = ptrUv[0]; msg.py = ptrUv[1]; }
        if (b.active || lastBurstActive) Object.assign(msg, b.gpu);
        safeCall(() => worker.postMessage(msg));
      }
      ptrDirty = false;
      lastBurstActive = b.active;
      drawCount += 1;
      return true;
    }
    const saveAndEnsurePositioned = (t) => {
      const cs = safeCall(() => win.getComputedStyle?.(t));
      if (cs && cs.position === 'static') {
        prevTargetPos = t.style.position || ''; hasSavedPos = true;
        t.style.position = 'relative';
      }
    };
    function ensureMounted() {
      if (!doc) return false;
      const t = findMountTarget(doc);
      if (!t) { unmountHost(); return false; }
      if (host && host.isConnected && targetEl === t) { setAuraSuppress(true); return true; }
      if (host && cv && (mode === 'worker-webgl2' || mode === 'webgl2' || mode === '2d')) {
        safeCall(() => doc.querySelectorAll?.('#' + HOST_ID)?.forEach?.((el) => { if (el !== host) el.remove?.(); }));
        restoreTargetPos(); targetEl = t; setAuraSuppress(true); saveAndEnsurePositioned(t);
        if (t.firstChild) t.insertBefore(host, t.firstChild); else t.appendChild(host);
        if (ro) safeCall(() => { ro.disconnect(); ro.observe(t); });
        cachedW = t.clientWidth || cachedW || 1280; cachedH = t.clientHeight || cachedH || 720; cachedRect = null;
        lastWorkerCfg = null;
        return true;
      }
      unmountHost();
      setAuraSuppress(true);
      safeCall(() => doc.querySelectorAll?.('#' + HOST_ID)?.forEach?.((el) => el.remove?.()));
      targetEl = t; saveAndEnsurePositioned(t);
      host = doc.createElement('div');
      host.id = HOST_ID; host.setAttribute('aria-hidden', 'true'); host.setAttribute('data-ag-owned', '1');
      host.style.cssText = 'position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;contain:strict;';
      cv = mkCanvas(resolveRiseH(readLiveCfg()));
      host.appendChild(cv);
      if (t.firstChild) t.insertBefore(host, t.firstChild); else t.appendChild(host);
      cachedW = t.clientWidth || 1280; cachedH = t.clientHeight || 720; cachedRect = null;
      if (!tryStartWorker()) initFallbackContext();
      if (typeof win.ResizeObserver === 'function') {
        ro = new win.ResizeObserver((entries) => {
          const r = entries?.[0]?.contentRect;
          if (r && r.width > 0 && r.height > 0) { cachedW = r.width; cachedH = r.height; cachedRect = null; }
          if (!destroyed) updateState(true);
        });
        safeCall(() => ro.observe(t));
      }
      return true;
    }
    function unmountHost() {
      stopLoop();
      if (ro) { safeCall(() => ro.disconnect()); ro = null; }
      hideBurst(); disposeWorker();
      if (cv) {
        safeCall(() => cv.removeEventListener('webglcontextlost', onLost, false));
        safeCall(() => cv.removeEventListener('webglcontextrestored', onRestored, false));
        if (mode !== 'worker-webgl2') safeCall(() => { cv.width = cv.height = 0; });
      }
      disposeGpu();
      if (host) safeCall(() => host.remove());
      restoreTargetPos(); setAuraSuppress(false);
      host = cv = bCv = bCtx = targetEl = null; bShown = false; mode = 'none'; lastWorkerCfg = null;
      burstAtMs = -99999; lastBurstActive = false;
    }

    function drawFrame(now, cOpt, force = false) {
      if (destroyed || !host || !cv || !targetEl) return false;
      const c = cOpt || readLiveCfg();
      if (isOffCfg(c)) {
        hideBurst();
        if (mode === 'worker-webgl2' && worker && workerReady) safeCall(() => worker.postMessage({ type: 'clear' }));
        else if (gl && !lost) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
        else if (ctx2d) ctx2d.clearRect(0, 0, cv.width, cv.height);
        return false;
      }
      const bs = computeBurst(now, c);
      if (ctx2d) {
        if (bs.gpu.ring) drawBurst(bs, c);
        else hideBurst();
      } else bShown = bs.gpu.ring;
      if (mode === 'worker-webgl2') return postWorkerDraw(now, c, force, bs);
      ptrDirty = false;
      const st = buildRenderState(c, bs), t = st.red ? 0 : getWallTimeSec(now);
      const full = gl && bs.gpu.ring;
      setCropCss(full ? 1 : st.riseH);
      if (cv.width !== st.cw) cv.width = st.cw;
      const height = full ? st.fullCh : st.ch;
      if (cv.height !== height) cv.height = height;
      if (mode === 'webgl2' && gl && !lost && prog) {
        SH.drawAsciiQuad(gl, prog, vbo, atlasTex, st, st.riseH, t);
        cv.style.opacity = '1'; drawCount += 1; return true;
      }
      if (ctx2d) {
        ctx2d.clearRect(0, 0, st.cw, st.ch);
        const toRgba = (r, a) => `rgba(${M.round(r[0] * 255)},${M.round(r[1] * 255)},${M.round(r[2] * 255)},${cl(a, 0, 1).toFixed(3)})`;
        const g = ctx2d.createRadialGradient(st.cw * 0.5, st.ch * 1.1, st.ch * 0.05, st.cw * 0.5, st.ch, st.ch * 0.85);
        g.addColorStop(0, toRgba(st.cols[2], 0.55 * st.amb)); g.addColorStop(0.5, toRgba(st.cols[0], 0.35 * st.amb)); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx2d.fillStyle = g; ctx2d.fillRect(0, 0, st.cw, st.ch);
        cv.style.opacity = '1'; drawCount += 1; return true;
      }
      return false;
    }

    function cancelWake() {
      if (wakeTimer) { win.clearTimeout(wakeTimer); wakeTimer = 0; }
    }
    function requestTick() {
      cancelWake();
      if (!rafId && win.requestAnimationFrame) rafId = win.requestAnimationFrame(tick);
    }
    function stopLoop() {
      cancelWake();
      if (rafId && win.cancelAnimationFrame) safeCall(() => win.cancelAnimationFrame(rafId));
      rafId = 0;
    }
    function pause() {
      stopLoop();
      burstAtMs = ptrActiveAt = -99999;
      if (bShown && !ctx2d) drawFrame(nowMs());
      else hideBurst();
    }
    function wakeWorker() {
      wakeTimer = 0;
      // Preserve phase across fractional timer delays, but never replay missed frames.
      const deadline = lastDraw + GAP_30FPS_MS;
      tick(nowMs() - deadline < 8 ? deadline : undefined);
    }
    function tick(ms) {
      rafId = 0;
      const n = nowMs(), c = readLiveCfg();
      if (shouldPause(c)) return pause();
      const spd = clampNum(c.ambientGlowSpeed, 0, 2, 0.5);
      const hasB = isBurstOn(c) && burstAtMs >= 0 && n >= burstAtMs && (n - burstAtMs) < BURST_DUR_S * 1000;
      if (spd <= 0 && !hasB) { drawFrame(n, c); return; }
      if (!hasB && isTransitionGuarded()) return requestTick();
      // Adaptive pacing: keep 60fps cap in performance mode even while hot; calm breathing paces at 30fps
      // (41.67ms in performance mode => 20fps@60Hz / 24fps@120Hz), and lifts when speed > 1.0 so fast flow stays smooth.
      const perf = c.performanceMode === 'performance';
      const ptrHot = ptrActiveAt >= 0 && n >= ptrActiveAt && (n - ptrActiveAt) < PTR_HOT_MS;
      const gap = (hasB || ptrHot) ? (perf ? GAP_60FPS_MS : 0) : (spd > 1.0 ? (perf ? GAP_30FPS_MS : GAP_60FPS_MS) : (perf ? GAP_IDLE_PERF_MS : GAP_30FPS_MS));
      const tickAt = typeof ms === 'number' && n >= ms - 16 && n - ms < 1000 ? ms : n;
      if (gap > 0 && lastDraw && tickAt - lastDraw < gap - RAF_JITTER_MS) return requestTick();
      lastDraw = tickAt;
      drawFrame(n, c);
      // OffscreenCanvas submits independently. Avoid waking the main compositor
      // for a second callback on each calm frame. Input still preempts via rAF.
      const remaining = gap - (nowMs() - tickAt);
      if (gap >= GAP_30FPS_MS && remaining > 8 && win.setTimeout && win.clearTimeout) {
        wakeTimer = workerReady && gap === GAP_30FPS_MS
          ? win.setTimeout(wakeWorker, remaining)
          : win.setTimeout(requestTick, remaining - 8);
      } else requestTick();
    }
    function updateState(force) {
      const n = nowMs(), c = readLiveCfg(true);
      if (!host || mode === 'none' || shouldPause(c, true)) return pause();
      drawFrame(n, c, force);
      // A visible window can already be unfocused when the channel loads.
      if (blurred) return stopLoop();
      if (clampNum(c.ambientGlowSpeed, 0, 2, 0.5) > 0 || n - burstAtMs < BURST_DUR_S * 1000) requestTick();
      else stopLoop();
    }

    const readCachedRect = () => {
      const n = nowMs();
      if (!cachedRect || n - cachedRectAt > 600) { cachedRect = targetEl?.getBoundingClientRect?.() || null; cachedRectAt = n; }
      return cachedRect;
    };
    const onPtrMove = (ev) => {
      if (!targetEl || blurred || doc.hidden) return;
      const c = readLiveCfg();
      if (isReduced(c)) return;
      const r = readCachedRect();
      if (!r || r.width <= 0 || r.height <= 0) return;
      const ux = (ev.clientX - r.left) / r.width, uy = 1 - (ev.clientY - r.top) / r.height;
      const near = uy >= 0 && uy <= resolveRiseH(c) + 0.08 && ux >= 0 && ux <= 1;
      if (!near && ptrUv[0] < 0) return;
      ptrUv[0] = near ? ux : -2; ptrUv[1] = near ? uy : -2; ptrDirty = true;
      if (near) ptrActiveAt = nowMs();
      if (!rafId) requestTick();
    };
    const onPtrDown = (ev) => {
      const c = readLiveCfg();
      if (!targetEl || shouldPause(c) || !isBurstOn(c)) return;
      if (ev?.target?.closest?.('aside,[data-testid="conversation-list-sidebar"],[data-testid="conversation-row-sidebar"]')) return;
      const r = readCachedRect();
      if (!r || r.width <= 0 || r.height <= 0) return;
      const cx = ev.clientX, cy = ev.clientY;
      if (cx < r.left || cx > r.left + r.width || cy < r.top || cy > r.top + r.height) return;
      burstPt = [cx - r.left, cy - r.top];
      burstAtMs = nowMs();
      requestTick();
    };
    const onVis = () => { if (!destroyed) updateState(true); };
    const onBlur = () => { blurred = true; pause(); };
    const onFocus = () => { blurred = false; if (!destroyed) { ensureMounted(); updateState(true); } };

    function bindListeners() {
      if (listenersBound || !doc) return;
      listenersBound = true;
      safeCall(() => doc.addEventListener('pointermove', onPtrMove, { passive: true }));
      safeCall(() => doc.addEventListener('pointerdown', onPtrDown, { passive: true }));
      safeCall(() => doc.addEventListener('visibilitychange', onVis));
      safeCall(() => { win.addEventListener?.('blur', onBlur); win.addEventListener?.('focus', onFocus); });
      safeCall(() => {
        if (!mqReduced && typeof win.matchMedia === 'function') {
          mqReduced = win.matchMedia('(prefers-reduced-motion: reduce)');
          mqMatches = Boolean(mqReduced?.matches);
          mqReduced?.addEventListener?.('change', onMqChange);
        }
      });
      if (typeof win.MutationObserver === 'function' && doc.body) {
        mo = new win.MutationObserver(() => {
          if (destroyed || moTimer) return;
          moTimer = win.setTimeout(() => { moTimer = 0; if (!destroyed && findMountTarget(doc) !== targetEl) { ensureMounted(); updateState(true); } }, 180);
        });
        safeCall(() => mo.observe(doc.body, { childList: true, subtree: false }));
      }
    }

    function sync(nextCfg) {
      if (destroyed) return { ok: false, status: 'destroyed' };
      if (nextCfg && typeof nextCfg === 'object') {
        for (const k of OVERRIDE_KEYS) if (Object.hasOwn(nextCfg, k)) { cfg[k] = nextCfg[k]; supplied.add(k); }
        if (Object.hasOwn(nextCfg, 'ignoreReducedMotion')) cfg.ignoreReducedMotion = nextCfg.ignoreReducedMotion;
      }
      const c = readLiveCfg(true);
      if (isOffCfg(c)) { unmountHost(); return { ok: true, status: 'off' }; }
      if (!isBurstOn(c)) { burstAtMs = -99999; hideBurst(); }
      bindListeners();
      ensureMounted();
      updateState(true);
      return { ok: true, status: 'active', mode, style: 'ascii' };
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      if (moTimer && win.clearTimeout) { safeCall(() => win.clearTimeout(moTimer)); moTimer = 0; }
      if (listenersBound) {
        listenersBound = false;
        safeCall(() => doc?.removeEventListener('pointermove', onPtrMove));
        safeCall(() => doc?.removeEventListener('pointerdown', onPtrDown));
        safeCall(() => doc?.removeEventListener('visibilitychange', onVis));
        safeCall(() => { win.removeEventListener?.('blur', onBlur); win.removeEventListener?.('focus', onFocus); });
        safeCall(() => mqReduced?.removeEventListener?.('change', onMqChange));
        mqReduced = null;
      }
      if (mo) { safeCall(() => mo.disconnect()); mo = null; }
      unmountHost();
    }

    return {
      sync, destroy,
      getStatus: () => ({ status: destroyed ? 'destroyed' : (host ? 'active' : 'off'), mode, style: readLiveCfg().ambientGlowStyle, running: Boolean(rafId || wakeTimer) }),
      getDebugState: () => ({ destroyed, mode, hasHost: Boolean(host), workerReady, running: Boolean(rafId || wakeTimer), tS: +lastTimeSec.toFixed(2), drawCount, burstVisible: bShown }),
    };
  }

  const exported = { HOST_ID, FX_PALETTES: SH.FX_PALETTES, resolvePalette: SH.resolvePalette, createAmbientFxController };
  G.__agPrismAmbientFxFactory = exported;
  if (typeof window !== 'undefined') window.__agPrismAmbientFxFactory = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
