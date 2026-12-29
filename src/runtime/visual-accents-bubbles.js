// Ch22 Visual Accents - User Message Bubble Materials (classic, tinted, prism, aura)
(function (root, factory) {
  const api = factory();
  if (root) root.__agPrismVisualAccentsBubbles = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismVisualAccentsBubbles = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  const CLASSIC = 'classic';
  const VALID_BUBBLE_STYLES = Object.freeze([CLASSIC, 'tinted', 'prism', 'aura']);
  const STYLE_SET = new Set(VALID_BUBBLE_STYLES);

  function normalizeBubbleStyle(raw) {
    const val = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    return STYLE_SET.has(val) ? val : CLASSIC;
  }

  function buildBubbleRules(ctx) {
    const { active, R, TL, ATTR_BUBBLE, bub, push, v, EASE } = ctx;
    const imp = '!important';
    const tr = 'transparent';
    const lg = 'linear-gradient(';
    const rel = `position:relative${imp};isolation:isolate${imp}`;
    const abs = 'content:"";position:absolute;border-radius:inherit;pointer-events:none;';
    const cov = `${abs}inset:0;`;
    const m0 = `${lg}#000 0 0)`;
    const mask = `-webkit-mask:${m0} content-box,${m0};-webkit-mask-composite:xor;mask:${m0} content-box exclude,${m0}`;
    const bSel = (n, pre = '') => `${R}${pre}[${ATTR_BUBBLE}="${n}"]:not(#_) ${bub}`;
    const emit = (n) => !active || active.bubbleStyle === n;
    const isLight = Boolean(active && active.isLight);

    if (emit('tinted')) {
      const tDark = bSel('tinted');
      const tLight = bSel('tinted', TL);
      if (!active || !isLight) {
        push(tDark, `background-color:#00000033${imp};background-image:none${imp};border:1px solid #FFFFFF1A${imp};box-shadow:none${imp}`);
      }
      if (!active || isLight) {
        push(tLight, `background-color:#0000000F${imp};background-image:none${imp};border:1px solid #0000001A${imp};box-shadow:none${imp}`);
      }
    }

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
      push(`${aBub}::after`, `${cov}z-index:1;background:${v('aura-hfill')};opacity:0;transition:opacity ${EASE}`);
      push(`${aBub}:hover::after`, 'opacity:1');
    }
  }

  return { VALID_BUBBLE_STYLES, normalizeBubbleStyle, buildBubbleRules };
});
