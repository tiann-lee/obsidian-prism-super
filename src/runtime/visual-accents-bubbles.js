// Ch22 Visual Accents - User Message Bubble Materials (classic, frosted, liquid, prism, aura)
(function (root, factory) {
const api = factory();
if (root) root.__agPrismVisualAccentsBubbles = api;
if (typeof window !== 'undefined' && window && window !== root) window.__agPrismVisualAccentsBubbles = api;
if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
'use strict';
const CL = 'classic';
const VALID_BUBBLE_STYLES = Object.freeze([CL, 'frosted', 'liquid', 'prism', 'aura']);
const STYLE_SET = new Set(VALID_BUBBLE_STYLES);

function normalizeBubbleStyle(raw) {
const v = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
return STYLE_SET.has(v) ? v : CL;
}

function buildBubbleRules(ctx) {
const { active, R, TL, ATTR_BUBBLE, bub, push, v, EASE, pRoot } = ctx;
const I = '!important', T = 'transparent', LG = 'linear-gradient(', RG = 'radial-gradient(';
const BS = 'box-shadow:', BG = 'background:', BI = 'background-image:', BC = 'border-color:', TR = 'transition:';
const rel = `position:relative${I};isolation:isolate${I}`;
const abs = 'content:"";position:absolute;border-radius:inherit;pointer-events:none;';
const cov = `${abs}inset:0;`, m0 = `${LG}#000 0 0)`;
const mask = `-webkit-mask:${m0} content-box,${m0};-webkit-mask-composite:xor;mask:${m0} content-box exclude,${m0}`;
const bf = (s) => `backdrop-filter:${s}${I};-webkit-backdrop-filter:${s}${I}`;
const cm = (fb, p, base) => `color-mix(in srgb,var(--primary,${fb}) ${p},${base})`;
const bSel = (n, pre = '') => `${R}${pre}[${ATTR_BUBBLE}="${n}"]:not(#_) ${bub}`;
const emit = (n) => !active || active.bubbleStyle === n;
const isL = Boolean(active && active.isLight), isWL = Boolean(active && active.isWarmL);
const rimBase = (g) => `${abs}inset:0;padding:1px;z-index:2;${BG}${g};${mask};opacity:.88;${TR}opacity ${EASE}`;
const sheen = (g, op) => `${cov}z-index:1;${BG}${g};opacity:${op};${TR}opacity ${EASE}`;

if (emit('prism')) {
const pBub = bSel('prism');
push(pBub, `${rel};background-color:${T}${I};${BC}${T}${I};${BI}${v('prism-fill')},${v('prism-edge')}${I};background-origin:padding-box,border-box${I};background-clip:padding-box,border-box${I};${BS}${v('prism-sh')}${I}`);
push(`${pBub}::before`, `${abs}inset:-1px;padding:1px;z-index:2;${BG}${v('prism-hrim')};${mask};opacity:0;${TR}opacity ${EASE}`);
push(`${pBub}::after`, `${cov}z-index:1;${BG}${v('prism-hsheen')};${BS}${v('prism-hsh')};opacity:0;${TR}opacity ${EASE}`);
push(`${pBub}:hover::before,${pBub}:hover::after`, 'opacity:1');
}

if (emit('aura')) {
const aBub = bSel('aura');
push(aBub, `${rel};background-color:${T}${I};${BI}${v('aura-fill')}${I};${BC}${T}${I};${BS}none${I}`);
push(`${aBub}::after`, sheen(v('aura-hfill'), 0));
push(`${aBub}:hover::after`, 'opacity:1');
}

if (emit('frosted')) {
const fD = bSel('frosted'), fL = bSel('frosted', TL);
if (!active || !isL) {
push(fD, `${rel};background-color:${cm('#669DF6', '7%', '#12141C7A')}${I};${BI}${LG}180deg,#FFFFFF14 0%,#FFFFFF05 48%,#0000000A 100%)${I};${bf('blur(18px) saturate(145%)')};border:1px solid #FFFFFF24${I};${BS}inset 0 1px 0 #FFFFFF33,0 8px 24px -12px #00000075${I}`);
push(`${fD}::after`, sheen(`${LG}180deg,#FFFFFF17 0%,${T} 65%)`, 0));
push(`${fD}:hover`, `${BC}#FFFFFF3D${I}`);
push(`${fD}:hover::after`, 'opacity:1');
}
if (!active || isL) {
push(fL, `${rel};background-color:${cm('#2563EB', '6%', '#FFFFFF94')}${I};${BI}${LG}180deg,#FFFFFF6B 0%,#FFFFFF14 100%)${I};${bf('blur(18px) saturate(145%)')};${BC}#0F172A1A${I};${BS}inset 0 1px 0 #FFFFFFE0,0 6px 20px -10px #0F172A24${I}`);
if (!active || isWL) push(bSel('frosted', `${TL}:is([data-ag-cs-palette="warm"],[data-ag-cs-palette="obsidian"][data-ag-cs-light-preset="alabaster"])`), `background-color:${cm('#C25934', '5%', '#FFFCF5A3')}${I}`);
if (active && isL) {
push(`${fL}::after`, sheen(`${LG}180deg,#FFFFFF57 0%,${T} 65%)`, 0));
push(`${fL}:hover`, `${BC}#0F172A2E${I}`);
push(`${fL}:hover::after`, 'opacity:1');
}
}
}

if (emit('liquid')) {
const lD = bSel('liquid'), lL = bSel('liquid', TL);
// Host .agy-user-bubble carries overflow-hidden, so Fresnel ::before uses inset:0;padding:1px to avoid clipping.
if (!active || !isL) {
push(lD, `${rel};background-color:${cm('#669DF6', '5%', '#FFFFFF0F')}${I};${BI}${LG}155deg,#FFFFFF29 0%,#FFFFFF0A 28%,#FFFFFF03 58%,${cm('#669DF6', '10%', '#FFFFFF0D')} 100%)${I};${bf('blur(12px) saturate(190%) brightness(1.08)')};border:1px solid ${T}${I};${BS}inset 0 1px .5px #FFFFFF5C,inset 0 -1px 1px #FFFFFF1A,inset 1px 0 .5px #FFFFFF24,0 10px 28px -12px #0000007A,0 2px 8px -2px #00000038${I}`);
push(`${lD}::before`, rimBase(`${LG}135deg,#FFFFFF8F 0%,#FFFFFF2E 22%,#FFFFFF0F 52%,${cm('#669DF6', '24%', '#FFFFFF2E')} 82%,#FFFFFF57 100%)`));
push(`${lD}::after`, sheen(`${RG}120% 70% at 14% 0%,#FFFFFF2E 0%,#FFFFFF08 42%,${T} 70%),${RG}90% 60% at 88% 100%,${cm('#669DF6', '14%', '#FFFFFF14')} 0%,${T} 65%)`, '.65'));
push(`${lD}:hover::before,${lD}:hover::after`, 'opacity:1');
}
if (!active || isL) {
const lRim = `${LG}135deg,#FFFFFFF0 0%,#FFFFFF73 26%,#0F172A1A 54%,${cm('#2563EB', '22%', '#FFFFFFB8')} 84%,#FFFFFFE0 100%)`;
push(lL, `${rel};background-color:#FFFFFF70${I};${BI}${LG}155deg,#FFFFFFAD 0%,#FFFFFF38 38%,#FFFFFF1F 72%,${cm('#2563EB', '8%', '#FFFFFF5C')} 100%)${I};${bf('blur(12px) saturate(175%) brightness(1.03)')};border:1px solid ${T}${I};${BS}inset 0 1.5px 1px #FFFFFFF0,inset 0 -1px 1px #0F172A0F,0 8px 24px -10px #0F172A29,0 2px 6px -2px #0F172A14${I}`);
push(`${lL}::before`, active && isL ? rimBase(lRim) : `${BG}${lRim}`);
if (active && isL) {
push(`${lL}::after`, sheen(`${RG}120% 70% at 14% 0%,#FFFFFF85 0%,#FFFFFF14 42%,${T} 70%),${RG}90% 60% at 88% 100%,${cm('#2563EB', '10%', '#FFFFFF38')} 0%,${T} 65%)`, '.65'));
push(`${lL}:hover::before,${lL}:hover::after`, 'opacity:1');
}
}
}

if (emit('frosted') || emit('liquid')) {
const gSel = active ? `${pRoot}[${ATTR_BUBBLE}="${active.bubbleStyle}"] ${bub}` : `${pRoot}:is([${ATTR_BUBBLE}="frosted"],[${ATTR_BUBBLE}="liquid"]) ${bub}`;
push(gSel, bf('none'));
}
}

return { VALID_BUBBLE_STYLES, normalizeBubbleStyle, buildBubbleRules };
});
