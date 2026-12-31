// Ch34 rippleAura (Ripple & Conv Aura) 独立按需通道构建器：关闭态或外置主题态严格 0 B / 0 编译 / 0 注入
'use strict';

const fs = require('fs');
const path = require('path');
const { getFileSig, computeHash, serializeJsonForEval } = require('../utils/fs-safe.cjs');
const { reconcileConfigAliases } = require('../config/schema.cjs');
const { minifySingleSource } = require('../compiler/js-string-pool.cjs');
const { resolveBundleCachePathOption } = require('../compiler/cache-validate.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');
const { tagChannelExpressionHash } = require('./channel-spec.cjs');
const { ADDON_CHANNEL_SPECS } = require('./channel-specs-addons.cjs');

const RIPPLE_AURA_SPEC = ADDON_CHANNEL_SPECS.find((s) => s.id === 'rippleAura');
const RIPPLE_AURA_FILES = RIPPLE_AURA_SPEC.files;
const RIPPLE_AURA_KEYS = RIPPLE_AURA_SPEC.configKeys;

const RIPPLE_AURA_CLEANUP_SNIPPET = `
  try { (window.__agPrismRippleAuraPending || globalThis.__agPrismRippleAuraPending)?.(); } catch {}
  try { (window.__agPrismSyncRippleAura || globalThis.__agPrismSyncRippleAura)?.(true); } catch {}
  try { (window.__agPrismRippleWorker || globalThis.__agPrismRippleWorker)?.disposeAll?.(); } catch {}
  try { document.querySelectorAll?.('.ag-cs-ripple-host,.ag-cs-conv-aura-host')?.forEach?.((n) => n.remove?.()); } catch {}
  for (const k of ['__agCsRippleCore', '__agPrismRippleWorker', '__agPrismConvAura', '__agPrismHomeRippleHost', '__agPrismRippleAuraPending']) {
    try { delete window[k]; } catch {}
    try { delete globalThis[k]; } catch {}
  }`;

const RIPPLE_AURA_REMOVE_EXPRESSION = `(() => {${RIPPLE_AURA_CLEANUP_SNIPPET}
  return { ok: true, status: 'off' };
})()`;

function createRippleAuraBuilder({ rootDir, readConfig, bundleCache }) {
  function shouldEnableRippleAura(config = null) {
    const cfg = config && typeof config === 'object' ? reconcileConfigAliases(config) : readConfig();
    return Boolean(RIPPLE_AURA_SPEC.defaultShouldEnable(cfg));
  }

  function readCompiledRippleAuraAssets(opts = null) {
    const fileEntries = RIPPLE_AURA_FILES.map((rel) => ({ rel, fullPath: path.join(rootDir, ...rel.split('/')) }));
    if (fileEntries.some((f) => !fs.existsSync(f.fullPath))) return { sig: '', minRuntime: '', codeHash: '' };
    const sig = fileEntries.map((f) => `${f.rel}:${getFileSig(f.fullPath)}`).join('|');
    const cachePath = resolveBundleCachePathOption(opts);
    const curMem = bundleCache.getChannelMemCache('rippleAura');
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) return curMem;
    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'rippleAura',
      sig,
      fileEntries,
      opts,
      compileFn: () => {
        const minBody = fileEntries
          .map((f) => minifySingleSource(fs.readFileSync(f.fullPath, 'utf8'), { allowMemberProps: true }))
          .join('\n');
        const wTpl = `(() => {try{${CHANNEL_MAIN_FRAME_HOST_GUARD}
const D=document,W=window,G=globalThis,T=(f)=>{try{return f();}catch{}},RC='__agCsRippleCore',RW='__agPrismRippleWorker',CA='__agPrismConvAura',HR='__agPrismHomeRippleHost',PK='__agPrismRippleAuraPending';
const clr=()=>{T(()=>((W[PK]||G[PK])?.()));T(()=>((W.__agPrismSyncRippleAura||G.__agPrismSyncRippleAura)?.(true)));T(()=>((W[RW]||G[RW])?.disposeAll?.()));T(()=>D.querySelectorAll?.('.ag-cs-ripple-host,.ag-cs-conv-aura-host')?.forEach?.((n)=>n.remove?.()));for(const k of[RC,RW,CA,HR,PK]){T(()=>{delete W[k];});T(()=>{delete G[k];});}};
const bootCfg=__BC__,th=__TH__;
const mnt=()=>{if(needDomMarkerOnReady&&!hasDomMarker()&&(isPlainHttpLocalhost||!/\\bantigravity\\b/i.test(String(D.title||''))))return{ok:false,status:'skipped-non-host'};const bx={liveCfg:null};T(()=>{const st=(W.__agPrism||G.__agPrism||W.__agClaudeStyle)?.getState?.();if(st&&st.cfg&&typeof st.cfg==='object')bx.liveCfg=st.cfg;});const lc=bx.liveCfg||bootCfg,tid=(lc&&lc.themeId)||D.documentElement?.getAttribute?.('data-ag-theme-id')||'classic',hOn=(lc?.homeRipple!==false||lc?.homeGlow!==false)&&lc?.homeLayout!=='off',aOn=String(lc?.ambientIntensity??'100')!=='0';if((tid&&tid!=='classic')||lc?.motionLevel==='off'||(!hOn&&!aOn)||D.documentElement?.getAttribute?.('data-ag-prism')==='off'){clr();return{ok:true,status:'off',skippedByLiveCfg:true};}const ex=W[RC]||G[RC];if(ex&&ex.__prismCodeHash===th&&G[HR]&&G[CA]){T(()=>((W.__agPrismSyncRippleAura||G.__agPrismSyncRippleAura)?.(false)));return{ok:true,reused:true,codeHash:th};}clr();
__RAW_BODY__;
const rc=G[RC]||W[RC];if(rc&&typeof rc==='object'){rc.__prismCodeHash=th;T(()=>{W[RC]=rc;});T(()=>{G[RC]=rc;});}T(()=>((W.__agPrismSyncRippleAura||G.__agPrismSyncRippleAura)?.(false)));return{ok:true,status:'mounted',codeHash:th};};
if((needDomMarkerOnReady||!D.documentElement)&&typeof D.addEventListener==='function'){let cx=0;const cp=()=>{cx=1;T(()=>D.removeEventListener?.('DOMContentLoaded',rd));T(()=>{if(W[PK]===cp)delete W[PK];});T(()=>{if(G[PK]===cp)delete G[PK];});};const rd=()=>{if(cx)return;cp();T(mnt);};T(()=>((W[PK]||G[PK])?.()));W[PK]=cp;G[PK]=cp;D.addEventListener('DOMContentLoaded',rd,{once:true});return{ok:true,status:'deferred',codeHash:th};}return mnt();}catch(err){return __ERR_BND__(err);}})()`;
        const minWrap = minifySingleSource(wTpl, { allowMemberProps: false })
          .replace(/__ERR_BND__\(([^)]+)\)/, (_, v) => `{ ok: false, status: 'error', channel: 'rippleAura', error: String(${v} && ${v}.message || ${v}).slice(0, 300), stack: String(${v} && ${v}.stack || '').slice(0, 600) }`);
        const minRuntime = minWrap.replace('__RAW_BODY__', () => minBody);
        return { minRuntime, codeHash: computeHash(minRuntime) };
      },
    });
  }

  function buildRippleAuraExpression(config = null, opts = null) {
    let resolvedCfg = config;
    let resolvedOpts = opts;
    if (
      !resolvedOpts &&
      config &&
      typeof config === 'object' &&
      ('cachePath' in config || 'noDiskCache' in config || 'deferCacheWrite' in config) &&
      !('homeRipple' in config) &&
      !('homeGlow' in config) &&
      !('motionLevel' in config)
    ) {
      resolvedOpts = config;
      resolvedCfg = null;
    }
    const cfg = resolvedCfg && typeof resolvedCfg === 'object' ? reconcileConfigAliases(resolvedCfg) : readConfig();
    if (!shouldEnableRippleAura(cfg)) return '';
    const { minRuntime, codeHash } = readCompiledRippleAuraAssets(resolvedOpts);
    if (!minRuntime || !codeHash) return '';
    const boot = {};
    for (const k of RIPPLE_AURA_KEYS) if (cfg[k] !== undefined) boot[k] = cfg[k];
    return tagChannelExpressionHash(
      minRuntime.replace('__BC__', () => serializeJsonForEval(boot)).replace('__TH__', () => serializeJsonForEval(codeHash)),
      codeHash
    );
  }

  return { shouldEnableRippleAura, buildRippleAuraExpression };
}

module.exports = { createRippleAuraBuilder, RIPPLE_AURA_REMOVE_EXPRESSION };
