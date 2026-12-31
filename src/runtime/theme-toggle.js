// Obsidian Prism — Phase 1 Theme Override & ViewTransition Controller (12 locales, 0 innerHTML)
(function (root, factory) {
  const api = factory();
  if (root) root.__agPrismThemeToggle = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismThemeToggle = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const TI = {
    'zh-CN': '浅色|深色|右键自动',
    'zh-TW': '淺色|深色|右鍵自動',
    en: 'Light|Dark|R-click: Auto',
    ja: 'ライト|ダーク|右クリック自動',
    ko: '라이트|다크|우클릭 자동',
    es: 'Claro|Oscuro|Clic der.: Auto',
    fr: 'Clair|Sombre|Clic droit: Auto',
    de: 'Hell|Dunkel|Rechtsklick: Auto',
    tr: 'Açık|Koyu|Sağ tık: Oto',
    vi: 'Sáng|Tối|Chuột phải: Tự động',
    'pt-BR': 'Claro|Escuro|Botão dir.: Auto',
    ru: 'Светлая|Тёмная|ПКМ: Авто',
  };
  const TC = 'theme-dark|theme-light|dark|light|dark-theme|light-theme'.split('|');
  const NT = 'ag-th-sw';
  const CS = 'color-scheme';
  // The desktop Appearance control uses System / Light / Dark in this order.
  const HOST_MODE = { auto: 1, light: 2, dark: 3 };
  const TOOLBAR = '[data-testid="pane-titlebar-toolbar"]';

  function themeProvider(win, doc) {
    const bridge = win.__agHostBridge;
    if (typeof bridge?.findFiberUp !== 'function') return null;
    const toolbar = doc.querySelector?.(TOOLBAR) || doc.querySelector?.('.agy-shell');
    if (!toolbar) return null;
    try {
      const provider = bridge.findFiberUp(toolbar, fiber => fiber.memoizedProps?.value?.themeModeProvider, 256);
      if (typeof provider?.pushUpdate !== 'function' || ![1, 2, 3].includes(provider.getState?.())) return null;
      return provider;
    } catch {
      return null;
    }
  }

  function createThemeToggleController(ctx) {
    const { W, D, gC, sO, gL, isD, mR, aR, eO, oT, gM, sA } = ctx;
    const ST = setTimeout, CT = clearTimeout;
    const rAF = (f) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : ST(f, 0));
    const de = () => D.documentElement;
    const qs = (s, r = D) => r?.querySelector?.(s) || null;
    const clHas = (e, c) => Boolean(e?.classList?.contains?.(c));
    const isExt = (e) => { const t = e?.getAttribute?.('data-ag-theme-id'); return Boolean((t && t !== 'classic') || e?.getAttribute?.('data-ag-prism-theme-pack')); };
    const sp = (e, k, v) => e?.style?.setProperty?.(k, v);
    const gp = (e, k) => e?.style?.getPropertyValue?.(k) || '';

    let sn = null, dm = '', gn = 0, pd = null, gT = 0, tT = 0, lp = 0, ld = 0, bt = null, idEl = null, idHad = false, nativeResolved = null, vfEl = null, ownFrz = false;
    const VF_ID = 'ag-br-vt-freeze-style';
    const setVfCss = (on) => {
      try {
        if (!vfEl && on && typeof D.createElement === 'function') {
          vfEl = D.getElementById?.(VF_ID) || D.createElement('style');
          if (vfEl) {
            if (!vfEl.id) vfEl.id = VF_ID;
            if (!vfEl.textContent) vfEl.textContent = 'button,a,svg,span{transition:none!important}';
            if (!vfEl.parentNode) (D.head || de())?.appendChild?.(vfEl);
          }
        }
        if (vfEl) vfEl.disabled = !on;
      } catch {}
    };
    const emitVt = (ev) => {
      if (typeof W.CustomEvent !== 'function') return;
      for (const tg of [W, D]) try { tg?.dispatchEvent?.(new W.CustomEvent(ev)); } catch {}
    };
    const vtFrz = (on) => {
      const h = de();
      if (h) on ? sA(h, 'data-ag-br-vt-freeze', '1') : h.removeAttribute?.('data-ag-br-vt-freeze');
      for (const s of ['[data-testid="sidebar-split"]>div:first-child', '[data-testid="pane-titlebar-toolbar"]']) {
        const el = qs(s);
        if (el) on ? sA(el, 'data-ag-br-vt-freeze', '1') : el.removeAttribute?.('data-ag-br-vt-freeze');
      }
      setVfCss(on);
    };
    const clrTr = (emitRes) => { CT(gT); gT = 0; pd = null; de()?.classList?.remove?.(NT); if (ownFrz) { ownFrz = false; vtFrz(false); if (emitRes) emitVt('ag-br:vt-resume'); } };
    const osD = () => (typeof W.matchMedia === 'function' ? W.matchMedia('(prefers-color-scheme: dark)')?.matches : undefined);
    const ov = () => gC().themeOverride || 'auto';
    const isWpOn = () => {
      const h = de(), l = h?.getAttribute?.('data-ag-wp-live');
      return Boolean(h && (h.getAttribute?.('data-ag-prism-wallpaper') === 'on' || l === '1' || l === 'dark' || l === 'light'));
    };
    const rdC = (e) => TC.filter((c) => clHas(e, c));
    const hd = (a, b) => !(a.length ? a : b).some((c) => c.includes('l'));
    const dk = () => (ov() === 'auto' ? hd(rdC(D.body), rdC(de())) : ov() === 'dark');
    const tx = () => (TI[gL()] || TI.en).split('|');

    const dom = (o, h, settled = null) => {
      const es = [D.body, h || de()], au = o === 'auto';
      if (au && !sn && !idEl && !settled) return;
      if (!au && sn && dm === o && es[0] && clHas(es[0], 'theme-' + o) && (!es[1] || clHas(es[1], 'theme-' + o)) && (!idEl || clHas(idEl, 'dark') === (o === 'dark'))) return;
      if (!au || settled) { if (!sn) sn = [rdC(es[0]), rdC(es[1]), gp(es[0], CS), gp(es[1], CS), osD()]; dm = o; }
      const co = au ? osD() : void 0;
      const osF = au && sn && typeof co === 'boolean' && typeof sn[4] === 'boolean' && co !== sn[4];
      const exC = au && !settled && sn && dm && es[0] && !clHas(es[0], 'theme-' + dm);
      const ap = (e, u, k) => { e?.classList?.remove?.(...TC.filter((c) => k || c.includes('l') === (u === 'dark'))); e?.classList?.add?.('theme-' + u); sp(e, CS, u); };
      if (sn && (!au || !exC)) {
        if (osF && !settled) es.forEach((e) => ap(e, co ? 'dark' : 'light', 1));
        else es.forEach((e, i) => {
          if (!e) return;
          if (!au) return ap(e, o);
          if (settled && (!i || sn[i].length)) {
            // Keep the host's compatible aliases (dark, dark-theme, etc.).
            ap(e, settled);
          } else {
            e.classList?.remove?.(...TC);
            e.classList?.add?.(...sn[i]);
          }
          const saved = sn[i + 2];
          if (saved) sp(e, CS, settled && /^(dark|light)$/.test(saved) ? settled : saved);
          else e?.style?.removeProperty?.(CS);
        });
      }
      if (!au && (!idEl || idEl.isConnected === false)) { const e = qs('div.h-full.w-full.dark'); if (e && e !== D.body && e !== de()) { idEl = e; idHad = clHas(e, 'dark'); } }
      if (idEl) {
        const w = settled ? settled === 'dark' : au ? (osF ? co : idHad) : o === 'dark';
        if (!(au && exC) && clHas(idEl, 'dark') !== w) w ? idEl.classList?.add?.('dark') : idEl.classList?.remove?.('dark');
        if (au) { idEl = null; idHad = false; }
      }
      if (au) { sn = null; dm = ''; nativeResolved = null; }
    };

    const syncBtn = () => {
      if (!bt?.isConnected) return;
      const t = tx(), p = `${t[dk() ? 0 : 1]} (${t[2]})`;
      sA(bt, 'data-override', ov());
      sA(bt, 'title', p);
      sA(bt, 'aria-label', p);
    };

    const showAuto = () => {
      let toast = qs('.ag-prism-theme-toast');
      if (!toast) {
        toast = D.createElement('div');
        toast.className = 'ag-cs-ctx-toast ag-prism-theme-toast';
        sA(toast, 'data-ag-owned', 1);
        sA(toast, 'role', 'status');
        (D.body || de())?.appendChild?.(toast);
      }
      const eco = gC().performanceMode === 'performance' || de()?.getAttribute?.('data-ag-cs-motion') === 'off';
      toast.style.cssText = 'position:fixed;top:54px;bottom:auto;left:50%;transform:translateX(-50%);' +
        'border-radius:999px;padding:7px 16px;white-space:nowrap;pointer-events:none;' +
        'background:var(--ag-prism-bg-popover);color:var(--ag-prism-text-primary);border:1px solid var(--ag-prism-border-default);' +
        'box-shadow:var(--ag-prism-shadow-surface);backdrop-filter:' + (eco ? 'none' : 'blur(16px)');
      toast.textContent = tx()[2];
      CT(tT);
      tT = ST(() => { tT = 0; toast.remove(); }, 1800);
    };

    // The host can acknowledge a write asynchronously. Keep only the latest
    // queued intent and never compare it against an in-flight provider value.
    let flight = null;
    let cfgApplied = null;
    const applyMode = (provider, mode, resolved, done) => {
      const generation = gn;
      if (flight) {
        flight.mode = mode;
        flight.next = () => {
          if (generation === gn) applyMode(provider, mode, resolved, done);
        };
        return 'requested';
      }
      const job = flight = { mode, timer: 0, next: null };
      const settle = (status, actual) => {
        if (flight !== job) return;
        CT(job.timer);
        flight = null;
        if (isD()) return;
        if (job.next) return job.next();
        if (generation !== gn) return;
        const failed = status === 'failed';
        const selected = failed ? Object.keys(HOST_MODE).find(k => HOST_MODE[k] === actual) || 'auto' : mode;
        cfgApplied = selected;
        const effective = selected === 'auto' ? (osD() ? 'dark' : 'light') : selected;
        nativeResolved = status === 'matched' ? effective : null;
        if (failed) {
          dom('auto', null, actual ? effective : null);
          console.warn('[Prism] Native appearance update failed');
          ctx.onError?.({ code: 'appearance_nav_missing' });
        } else dom(mode, de(), mode === 'auto' ? nativeResolved : null);
        sO(selected);
        aR();
        done?.(status, selected, failed ? (actual ? effective : dk() ? 'dark' : 'light') : nativeResolved || resolved);
        return status;
      };
      if (!provider) return settle('unavailable');
      const read = () => {
        try { return provider.getState(); } catch { return null; }
      };
      const value = HOST_MODE[mode];
      const fail = () => settle('failed', read());
      const verify = (attempt = 0) => {
        if (flight !== job) return;
        const actual = read();
        if (actual === value) return settle('matched');
        if (attempt >= 5) return settle('failed', actual);
        job.timer = ST(() => verify(attempt + 1), 32 << attempt);
        return 'requested';
      };
      if (read() === value) return settle('matched');
      let update;
      try { update = provider.pushUpdate(value); } catch { return fail(); }
      // The native state can already be authoritative before its Promise
      // resolves. Preserve that immediate acknowledgement path.
      if (read() === value) return settle('matched');
      // Bound the host acknowledgement separately. The provider can remain
      // pending forever, which must not block every subsequent user choice.
      job.timer = ST(fail, 2000);
      if (!update?.then) return verify();
      if (update?.then) Promise.resolve(update).then(() => verify(), fail);
      return 'requested';
    };

    const tg = (m = 'toggle', ox, oy) => {
      const h = de();
      if (isD() || !h) return { ok: false };
      const currentDark = flight ? (flight.mode === 'auto' ? osD() : flight.mode === 'dark') : dk();
      const nv = m === 'dark' || m === 'light' || m === 'auto' ? m : (pd ?? currentDark) ? 'light' : 'dark';
      // User-initiated switch. Passive DOM observation and disposal stay local.
      const provider = themeProvider(W, D);
      const systemDark = nv === 'auto' ? osD() : undefined;
      const autoDark = typeof systemDark === 'boolean' && (provider || (sn && sn[4] !== systemDark))
        ? systemDark : sn ? hd(sn[0], sn[1]) : hd(rdC(D.body), rdC(h));
      const ed = nv === 'auto' ? autoDark : nv === 'dark';
      const rt = ed ? 'dark' : 'light';
      const d = { mode: nv, resolvedTheme: rt, themeOverride: nv, effectiveTheme: rt, nativeTheme: provider ? 'pending' : 'unavailable' };
      const useVt = typeof D.startViewTransition === 'function' && !mR() && gC().performanceMode !== 'performance'
        && gC().motionLevel !== 'off' && h.getAttribute?.('data-ag-cs-motion') !== 'off';
      const g = ++gn, r = useVt && bt?.isConnected ? bt.getBoundingClientRect?.() : null, iw = W.innerWidth || 1280, ih = W.innerHeight || 800;
      const x = ox > 0 || ox === 0 ? ox : r?.width ? (r.left + r.width / 2) | 0 : iw - 110;
      const y = oy > 0 || oy === 0 ? oy : r?.height ? (r.top + r.height / 2) | 0 : 48;
      const ok = () => !isD() && g === gn;
      const ext = isExt(h);
      const isBr = h.getAttribute?.('data-ag-theme-id') === 'borealis';
      const hadFrz = ext && h.getAttribute?.('data-ag-br-vt-freeze') === '1';
      pd = ed; CT(gT);
      if (!ext) h.classList?.add?.(NT);
      else if (useVt && !hadFrz) {
        ownFrz = true; vtFrz(true);
        if (isBr) {
          const mr = Math.ceil(Math.hypot(Math.max(x, iw - x), Math.max(y, ih - y)));
          sp(h, '--vt-x', `${Math.round(x)}px`); sp(h, '--vt-y', `${Math.round(y)}px`); sp(h, '--vt-r', `${mr}px`);
          emitVt('ag-br:vt-pause');
        }
      }

      const cm = () => {
        if (!ok()) return;
        d.nativeTheme = applyMode(provider, nv, rt, (status, mode, effective) => {
          Object.assign(d, { mode, themeOverride: mode, resolvedTheme: effective, effectiveTheme: effective, nativeTheme: status });
          if (status !== 'failed') eO(mode);
          W.dispatchEvent?.(new CustomEvent('ag-prism-theme-switch', { detail: { ...d, forceSlotSync: true, deferHeavy: Boolean(ext && (hadFrz || useVt)) } }));
        });
      };

      let dn = 0;
      const fn = () => {
        if (dn) return;
        dn = 1;
        if (g !== gn) return;
        clrTr(ext);
        if (!isD()) rAF(() => ST(() => { if (ok()) { try { oT(); } catch {} } }, 0));
      };

      if (useVt) {
        let vt;
        try { vt = D.startViewTransition(cm); } catch { cm(); }
        if (vt?.ready?.then) {
          if (!isBr) {
            const xp = ((x / iw) * 100).toFixed(2), yp = ((y / ih) * 100).toFixed(2);
            const rp = ((Math.hypot(Math.max(x, iw - x), Math.max(y, ih - y)) / (Math.hypot(iw, ih) / Math.SQRT2)) * 100).toFixed(2);
            const c = (z) => `circle(${z}% at ${xp}% ${yp}%)`;
            vt.ready.then(() => { if (ok()) h.animate({ clipPath: [c(0), c(rp)] }, { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }); }).catch(() => {});
          }
          if (vt.finished?.then) vt.finished.then(fn, fn); else ST(fn, 400);
          gT = ST(fn, 900);
        } else rAF(fn);
      } else { cm(); rAF(fn); }
      return { ok: d.nativeTheme !== 'failed', ...d };
    };

    const mount = () => {
      if (isD() || typeof D.createElement !== 'function') return;
      const ho = qs(TOOLBAR) || qs('[data-testid="title-menu-bar"]');
      if (!ho) return;
      if (!bt) {
        const b = D.createElement('button'), mk = (t, a) => {
          const n = typeof D.createElementNS === 'function' ? D.createElementNS('http://www.w3.org/2000/svg', t) : D.createElement(t);
          for (const k in a) sA(n, k, a[k]);
          return n;
        }, s = mk('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }), clr = () => { CT(lp); lp = 0; }, au = () => { tg('auto'); showAuto(); };
        b.id = 'ag-prism-theme-toggle'; b.type = 'button'; sA(b, 'data-ag-owned', 1);
        s.appendChild(mk('path', { class: 'ag-th-moon', d: 'M20.2 12A6.2 6.2 0 0 1 12.4 4.2a7.8 7.8 0 1 0 7.8 7.8z' }));
        s.appendChild(mk('path', { class: 'ag-th-sun', d: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 4v1.8m0 12.4V20M4 12h1.8m12.4 0H20M6.3 6.3l1.3 1.3m8.8 8.8 1.3 1.3m0-11.4-1.3 1.3M7.6 16.4l-1.3 1.3' }));
        b.appendChild(s);
        b.onpointerdown = (e) => { if (!e.button) { ld = 0; clr(); lp = ST(() => { lp = 0; ld = 1; au(); }, 550); } };
        b.onpointerup = b.onpointercancel = b.onpointerleave = clr;
        b.onclick = (e) => { e.stopPropagation(); if (ld) ld = 0; else tg(); };
        b.oncontextmenu = (e) => { e.preventDefault(); e.stopPropagation(); clr(); au(); };
        bt = b;
      }
      const ref = qs('[data-testid="ag-prism-dock-trigger"]', ho) || qs('[data-testid="toggle-overview-panel"]', ho);
      const ch = ho.children, okPos = bt.parentElement === ho && (!ref || (bt.nextElementSibling !== void 0 ? bt.nextElementSibling === ref : Array.isArray(ch) && ch.indexOf(bt) === ch.indexOf(ref) - 1));
      if (!okPos) gM(() => { if (ref) ho.insertBefore(bt, ref); else ho.appendChild(bt); });
      syncBtn();
    };

    const stop = (full) => {
      ++gn; CT(flight?.timer); flight = null; CT(gT); CT(tT); CT(lp);
      gT = tT = lp = 0;
      pd = null;
      de()?.classList?.remove?.(NT);
      if (ownFrz) { ownFrz = false; vtFrz(false); emitVt('ag-br:vt-resume'); }
      if (full) {
        try { vfEl?.remove?.(); } catch {}
        vfEl = null;
        try { bt?.remove?.(); qs('.ag-prism-theme-toast')?.remove?.(); } catch {}
        bt = null;
        dom('auto', null, nativeResolved);
        try { if (W.__agPrismToggleTheme === tg) delete W.__agPrismToggleTheme; } catch {}
      }
    };

    // A confirmed settings change can arrive after the runtime has restarted
    // with an older snapshot. Apply it once, without a transition or save.
    const restoreMode = (mode) => {
      if (isD() || flight || pd !== null || mode !== ov() || !Object.hasOwn(HOST_MODE, mode)) return;
      applyMode(themeProvider(W, D), mode, mode === 'auto' ? (osD() ? 'dark' : 'light') : mode, null);
    };
    const applyConfig = (m = 1) => {
      const want = ov();
      if (pd === null && !flight && want !== cfgApplied) { cfgApplied = want; dom(want, de()); }
      if (m) mount(); else syncBtn();
    };
    W.__agPrismToggleTheme = tg;
    return { ov, dk, isWpOn, dom, syncBtn, mount, applyConfig, restoreMode, switching: () => pd !== null || !!flight,
      hasBtn: () => Boolean(bt && bt.isConnected), stop, dispose: () => stop(true) };
  }

  function mountForDock({ W, D, S, sa, patchConfig, ok, isDead, onError }) {
    const ctl = createThemeToggleController({
      W, D, onError, gC: () => S.config,
      sO: (v) => { S.config.themeOverride = v; ok(() => W?.__agPrism?.sync?.({ themeOverride: v })); },
      gL: () => S.lang || S.config.language || 'en', isD: isDead,
      mR: () => (W?.__agPrismReducedMotion ? !!W.__agPrismReducedMotion(D, W) : (!S.config.ignoreReducedMotion && !!ok(() => W.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches))),
      aR: () => { ctl.syncBtn(); },
      eO: (v) => patchConfig({ themeOverride: v }, { rerender: false }),
      oT: () => ok(() => W?.__agPrism?.syncHostEnhancer?.()),
      gM: (fn) => fn(), sA: sa,
    });
    return {
      restoreMode: ctl.restoreMode, switching: ctl.switching,
      sync: (m = 1) => ok(() => ctl.applyConfig(m)),
      hasBtn: () => ctl.hasBtn(),
      dispose: () => ctl.dispose(),
    };
  }

  return { createThemeToggleController, mountForDock };
});
