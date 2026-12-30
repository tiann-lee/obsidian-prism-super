// Ch33 ambientFx (Gradient ASCII) 独立按需通道构建器：SSOT 复用 channel-specs-addons，默认 aura 态严格 0 B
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

const AMBIENT_FX_SPEC = ADDON_CHANNEL_SPECS.find((s) => s.id === 'ambientFx');
const AMBIENT_FX_FILES = AMBIENT_FX_SPEC.files;
const AMBIENT_FX_KEYS = AMBIENT_FX_SPEC.configKeys;

const AMBIENT_FX_CLEANUP_SNIPPET = `
  try { (window.__agPrismAmbientFxPending || globalThis.__agPrismAmbientFxPending)?.(); } catch {}
  try { (window.__agPrismAmbientFx || globalThis.__agPrismAmbientFx)?.destroy?.(); } catch {}
  try { document.getElementById?.('ag-prism-ambient-fx')?.remove?.(); } catch {}
  try { document.getElementById?.('ag-prism-ambient-fx-css')?.remove?.(); } catch {}
  for (const k of ['__agPrismAmbientFx', '__agPrismAmbientFxFactory', '__agPrismAmbientFxShader', '__agPrismAmbientFxPending']) {
    try { delete window[k]; } catch {}
    try { delete globalThis[k]; } catch {}
  }`;

const AMBIENT_FX_REMOVE_EXPRESSION = `(() => {${AMBIENT_FX_CLEANUP_SNIPPET}
  return { ok: true, status: 'off' };
})()`;

function createAmbientFxBuilder({ rootDir, readConfig, bundleCache }) {
  function shouldEnableAmbientFx(config = null) {
    const cfg = config && typeof config === 'object' ? reconcileConfigAliases(config) : readConfig();
    return Boolean(AMBIENT_FX_SPEC.defaultShouldEnable(cfg));
  }

  function readCompiledAmbientFxAssets(opts = null) {
    const fileEntries = AMBIENT_FX_FILES.map((rel) => ({ rel, fullPath: path.join(rootDir, ...rel.split('/')) }));
    if (fileEntries.some((f) => !fs.existsSync(f.fullPath))) return { sig: '', minRuntime: '', codeHash: '' };
    const sig = fileEntries.map((f) => `${f.rel}:${getFileSig(f.fullPath)}`).join('|');
    const cachePath = resolveBundleCachePathOption(opts);
    const curMem = bundleCache.getChannelMemCache('ambientFx');
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) return curMem;
    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'ambientFx',
      sig,
      fileEntries,
      opts,
      compileFn: () => {
        const minBody = fileEntries.map((f) => minifySingleSource(fs.readFileSync(f.fullPath, 'utf8'), { allowMemberProps: true })).join('\n');
        const wTpl = `(() => {try{${CHANNEL_MAIN_FRAME_HOST_GUARD}
const D=document,W=window,G=globalThis,T=(f)=>{try{return f();}catch{}},F='__agPrismAmbientFxFactory',SH='__agPrismAmbientFxShader',I='__agPrismAmbientFx',PK='__agPrismAmbientFxPending';
const clr=()=>{T(()=>((W[PK]||G[PK])?.()));T(()=>((W[I]||G[I])?.destroy?.()));T(()=>D.getElementById?.('ag-prism-ambient-fx')?.remove?.());T(()=>D.getElementById?.('ag-prism-ambient-fx-css')?.remove?.());for(const k of[I,F,SH,PK]){T(()=>{delete W[k];});T(()=>{delete G[k];});}};
const bootCfg=__BC__,th=__TH__;
const mnt=()=>{if(needDomMarkerOnReady&&!hasDomMarker()&&(isPlainHttpLocalhost||!/\\bantigravity\\b/i.test(String(D.title||''))))return{ok:false,status:'skipped-non-host'};const bx={liveCfg:null};T(()=>{const st=(W.__agPrism||G.__agPrism||W.__agClaudeStyle)?.getState?.();if(st&&st.cfg&&typeof st.cfg==='object')bx.liveCfg=st.cfg;});const lc=bx.liveCfg||bootCfg,sty=lc?.ambientGlowStyle??'ascii';if(sty!=='ascii'||String(lc?.ambientIntensity??'100')==='0'||lc?.motionLevel==='off'||D.documentElement?.getAttribute?.('data-ag-prism')==='off'){clr();return{ok:true,status:'off',skippedByLiveCfg:true};}const ex=W[I]||G[I];if(ex&&ex.__prismCodeHash===th&&!ex.getDebugState?.()?.destroyed){T(()=>ex.sync(lc));return{ok:true,reused:true,codeHash:th};}clr();
__RAW_BODY__;
const fa=G[F]||W[F];if(!fa||typeof fa.createAmbientFxController!=='function')return{ok:false,status:'missing-factory'};const inst=fa.createAmbientFxController({window:W,document:D});inst.__prismCodeHash=th;W[I]=inst;G[I]=inst;inst.sync(lc);return{ok:true,status:'mounted',codeHash:th};};
if((needDomMarkerOnReady||!D.documentElement)&&typeof D.addEventListener==='function'){let cx=0;const cp=()=>{cx=1;T(()=>D.removeEventListener?.('DOMContentLoaded',rd));T(()=>{if(W[PK]===cp)delete W[PK];});T(()=>{if(G[PK]===cp)delete G[PK];});};const rd=()=>{if(cx)return;cp();T(mnt);};T(()=>((W[PK]||G[PK])?.()));W[PK]=cp;G[PK]=cp;D.addEventListener('DOMContentLoaded',rd,{once:true});return{ok:true,status:'deferred',codeHash:th};}return mnt();}catch(err){return __ERR_BND__(err);}})()`;
        const minWrap = minifySingleSource(wTpl, { allowMemberProps: false })
          .replace(/__ERR_BND__\(([^)]+)\)/, (_, v) => `{ ok: false, status: 'error', channel: 'ambientFx', error: String(${v} && ${v}.message || ${v}).slice(0, 300), stack: String(${v} && ${v}.stack || '').slice(0, 600) }`);
        const minRuntime = minWrap.replace('__RAW_BODY__', () => minBody);
        return { minRuntime, codeHash: computeHash(minRuntime) };
      },
    });
  }

  function buildAmbientFxExpression(config = null, opts = null) {
    let resolvedCfg = config;
    let resolvedOpts = opts;
    if (
      !resolvedOpts &&
      config &&
      typeof config === 'object' &&
      ('cachePath' in config || 'noDiskCache' in config || 'deferCacheWrite' in config) &&
      !('ambientGlowStyle' in config)
    ) {
      resolvedOpts = config;
      resolvedCfg = null;
    }
    const cfg = resolvedCfg && typeof resolvedCfg === 'object' ? reconcileConfigAliases(resolvedCfg) : readConfig();
    if (!shouldEnableAmbientFx(cfg)) return '';
    const { minRuntime, codeHash } = readCompiledAmbientFxAssets(resolvedOpts);
    if (!minRuntime || !codeHash) return '';
    const boot = {};
    for (const k of AMBIENT_FX_KEYS) if (cfg[k] !== undefined) boot[k] = cfg[k];
    return tagChannelExpressionHash(
      minRuntime.replace('__BC__', () => serializeJsonForEval(boot)).replace('__TH__', () => serializeJsonForEval(codeHash)),
      codeHash
    );
  }

  return { shouldEnableAmbientFx, buildAmbientFxExpression };
}

module.exports = { createAmbientFxBuilder, AMBIENT_FX_REMOVE_EXPRESSION };
