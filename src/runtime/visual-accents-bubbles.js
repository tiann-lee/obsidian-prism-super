// Ch22 Visual Accents - User Message Bubble Materials (classic, frosted, liquid, prism, aura)
(function (root, factory) {
  const api = factory();
  if (root) root.__agPrismVisualAccentsBubbles = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismVisualAccentsBubbles = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  const CLASSIC = 'classic';
  const VALID_BUBBLE_STYLES = Object.freeze([CLASSIC, 'frosted', 'liquid', 'prism', 'aura']);
  const STYLE_SET = new Set(VALID_BUBBLE_STYLES);

  function normalizeBubbleStyle(raw) {
    const val = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    return STYLE_SET.has(val) ? val : CLASSIC;
  }

  function clampInt(raw, min, max, fallback) {
    const n = typeof raw === 'number' ? raw : (typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN);
    if (!Number.isFinite(n)) return fallback;
    const r = Math.round(n);
    return r < min ? min : (r > max ? max : r);
  }

  const normalizeBubbleBlur = (raw) => clampInt(raw, 0, 32, 16);
  const normalizeBubbleOpacity = (raw) => clampInt(raw, 0, 100, 36);

  function buildBubbleRules(ctx) {
    const { active, R, TL, ATTR_BUBBLE, bub, push, v, EASE, pRoot } = ctx;
    const imp = '!important';
    const tr = 'transparent';
    const lg = 'linear-gradient(';
    const rg = 'radial-gradient(';
    const rel = `position:relative${imp};isolation:isolate${imp}`;
    const abs = 'content:"";position:absolute;border-radius:inherit;pointer-events:none;';
    const cov = `${abs}inset:0;`;
    const m0 = `${lg}#000 0 0)`;
    const mask = `-webkit-mask:${m0} content-box,${m0};-webkit-mask-composite:xor;mask:${m0} content-box exclude,${m0}`;
    const bf = (s) => `backdrop-filter:${s}${imp};-webkit-backdrop-filter:${s}${imp}`;
    const bSel = (n, pre = '') => `${R}${pre}[${ATTR_BUBBLE}="${n}"]:not(#_) ${bub}`;
    const emit = (n) => !active || active.bubbleStyle === n;
    const isLight = Boolean(active && active.isLight);
    const rim = (g) => `${abs}inset:0;padding:1px;z-index:2;background:${g};${mask};opacity:.88;transition:opacity ${EASE}`;
    const sheen = (g, op) => `${cov}z-index:1;background:${g};opacity:${op};transition:opacity ${EASE}`;

    if (emit('prism')) {
      const pBub = bSel('prism');
      push(pBub, `${rel};background-color:${tr}${imp};border-color:${tr}${imp};background-image:${v('prism-fill')},${v('prism-edge')}${imp};background-origin:padding-box,border-box${imp};background-clip:padding-box,border-box${imp};box-shadow:${v('prism-sh')}${imp}`);
      push(`${pBub}::before`, `${abs}inset:-1px;padding:1px;z-index:2;background:${v('prism-hrim')};${mask};opacity:0;transition:opacity ${EASE}`);
      push(`${pBub}::after`, `${cov}z-index:1;background:${v('prism-hsheen')};box-shadow:${v('prism-hsh')};opacity:0;transition:opacity ${EASE}`);
      push(`${pBub}:hover::before,${pBub}:hover::after`, 'opacity:1');
    }

    if (emit('aura')) {
      const aBub = bSel('aura');
      push(aBub, `${rel};background-color:${tr}${imp};background-image:${v('aura-fill')}${imp};border-color:${tr}${imp};box-shadow:none${imp}`);
      push(`${aBub}::after`, sheen(v('aura-hfill'), 0));
      push(`${aBub}:hover::after`, 'opacity:1');
    }

    if (emit('frosted') || emit('liquid')) {
      const blurPx = normalizeBubbleBlur(active?.bubbleBlur);
      const opRatio = +(normalizeBubbleOpacity(active?.bubbleOpacity) / 100).toFixed(2);
      const blurVar = `var(--ag-prism-va-glass-blur,${blurPx}px)`;
      const opVar = `var(--ag-prism-va-glass-op,${opRatio})`;
      push(R, `--ag-prism-va-glass-blur:${blurPx}px;--ag-prism-va-glass-op:${opRatio}`);

      if (emit('frosted')) {
        const fDark = bSel('frosted');
        const fLight = bSel('frosted', TL);
        if (!active || !isLight) {
          push(fDark, `${rel};background-color:rgb(20 22 28 / ${opVar})${imp};background-image:${lg}180deg,#FFFFFF14 0%,#FFFFFF05 48%,#0000000A 100%)${imp};${bf(`blur(${blurVar}) saturate(140%)`)};border:1px solid #FFFFFF24${imp};box-shadow:inset 0 1px 0 #FFFFFF33,0 8px 24px -12px #00000075${imp}`);
          push(`${fDark}::after`, sheen(`${lg}180deg,#FFFFFF17 0%,${tr} 65%)`, 0));
          push(`${fDark}:hover`, `border-color:#FFFFFF3D${imp}`);
          push(`${fDark}:hover::after`, 'opacity:1');
        }
        if (!active || isLight) {
          push(fLight, `${rel};background-color:rgb(255 255 255 / ${opVar})${imp};background-image:${lg}180deg,#FFFFFF6B 0%,#FFFFFF14 100%)${imp};${bf(`blur(${blurVar}) saturate(140%)`)};border-color:#0F172A1A${imp};box-shadow:inset 0 1px 0 #FFFFFFE0,0 6px 20px -10px #0F172A24${imp}`);
          push(`${fLight}::after`, sheen(`${lg}180deg,#FFFFFF57 0%,${tr} 65%)`, 0));
          push(`${fLight}:hover`, `border-color:#0F172A2E${imp}`);
          push(`${fLight}:hover::after`, 'opacity:1');
        }
      }

      if (emit('liquid')) {
        const lDark = bSel('liquid');
        const lLight = bSel('liquid', TL);
        // Host .agy-user-bubble carries overflow-hidden, so Fresnel ::before uses inset:0;padding:1px to avoid clipping.
        if (!active || !isLight) {
          push(lDark, `${rel};background-color:rgb(20 22 28 / calc(${opVar} * .72))${imp};background-image:${lg}155deg,#FFFFFF2B 0%,#FFFFFF0B 30%,#FFFFFF03 60%,#FFFFFF12 100%)${imp};${bf(`blur(${blurVar}) saturate(185%) brightness(1.07)`)};border:1px solid ${tr}${imp};box-shadow:inset 0 1px .5px #FFFFFF5C,inset 0 -1px 1px #FFFFFF1A,inset 1px 0 .5px #FFFFFF24,0 10px 28px -12px #0000007A,0 2px 8px -2px #00000038${imp}`);
          push(`${lDark}::before`, rim(`${lg}135deg,#FFFFFF94 0%,#FFFFFF33 24%,#FFFFFF12 54%,#FFFFFF2E 82%,#FFFFFF66 100%)`));
          push(`${lDark}::after`, sheen(`${rg}120% 70% at 14% 0%,#FFFFFF2E 0%,#FFFFFF08 42%,${tr} 70%),${rg}90% 60% at 88% 100%,#FFFFFF1C 0%,${tr} 65%)`, '.65'));
          push(`${lDark}:hover::before,${lDark}:hover::after`, 'opacity:1');
        }
        if (!active || isLight) {
          push(lLight, `${rel};background-color:rgb(255 255 255 / calc(.14 + ${opVar} * .76))${imp};background-image:${lg}155deg,#FFFFFFAD 0%,#FFFFFF38 38%,#FFFFFF1F 72%,#FFFFFF52 100%)${imp};${bf(`blur(${blurVar}) saturate(175%) brightness(1.03)`)};border:1px solid ${tr}${imp};box-shadow:inset 0 1.5px 1px #FFFFFFF0,inset 0 -1px 1px #0F172A0F,0 8px 24px -10px #0F172A29,0 2px 6px -2px #0F172A14${imp}`);
          push(`${lLight}::before`, rim(`${lg}135deg,#FFFFFFF2 0%,#FFFFFF7A 26%,#0F172A1C 54%,#FFFFFFB8 84%,#FFFFFFE6 100%)`));
          push(`${lLight}::after`, sheen(`${rg}120% 70% at 14% 0%,#FFFFFF85 0%,#FFFFFF14 42%,${tr} 70%),${rg}90% 60% at 88% 100%,#FFFFFF40 0%,${tr} 65%)`, '.65'));
          push(`${lLight}:hover::before,${lLight}:hover::after`, 'opacity:1');
        }
      }

      const glassSel = active
        ? `${pRoot}[${ATTR_BUBBLE}="${active.bubbleStyle}"] ${bub}`
        : `${pRoot}:is([${ATTR_BUBBLE}="frosted"],[${ATTR_BUBBLE}="liquid"]) ${bub}`;
      push(glassSel, bf('none'));
    }
  }

  return { VALID_BUBBLE_STYLES, normalizeBubbleStyle, normalizeBubbleBlur, normalizeBubbleOpacity, buildBubbleRules };
});
