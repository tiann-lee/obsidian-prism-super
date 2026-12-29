// Channel 22 (visualAccents) 独立通道编译器：默认 classic+off 态严格 0 B，零 Ch1 负担
'use strict';

const fs = require('fs');
const path = require('path');
const { getFileSig, computeHash, serializeJsonForEval } = require('../utils/fs-safe.cjs');
const { reconcileConfigAliases } = require('../config/schema.cjs');
const { resolveBundleCachePathOption } = require('../compiler/cache-validate.cjs');
const { minifySingleSource } = require('../compiler/js-string-pool.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');
const { tagChannelExpressionHash } = require('./channel-spec.cjs');

function createVisualAccentsBuilder({ rootDir, readConfig, bundleCache }) {
  const isBubbleActive = (b) => b === 'prism' || b === 'aura' || b === 'frosted' || b === 'liquid';
  function shouldEnableVisualAccents(config = null) {
    const cfg = config && typeof config === 'object' ? reconcileConfigAliases(config) : readConfig();
    return isBubbleActive(cfg?.userBubbleStyle) || cfg?.permissionIconTone === 'duotone';
  }

  function readCompiledVisualAccentsAssets(opts = null) {
    const rels = ['src/runtime/visual-accents-bubbles.js', 'src/runtime/visual-accents.js'];
    const fileEntries = rels.map((rel) => ({ rel, fullPath: path.join(rootDir, ...rel.split('/')) }));
    if (fileEntries.some((e) => !fs.existsSync(e.fullPath))) return { sig: '', minRuntime: '', codeHash: '' };
    const sig = fileEntries.map((e) => getFileSig(e.fullPath)).join('|');
    const cachePath = resolveBundleCachePathOption(opts);
    const curMem = bundleCache.getChannelMemCache('visualAccents');
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) return curMem;
    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'visualAccents',
      sig,
      fileEntries,
      opts,
      compileFn: () => {
        const minBody = fileEntries
          .map((e) => minifySingleSource(fs.readFileSync(e.fullPath, 'utf8'), { allowMemberProps: false }))
          .join('\n');
        const wTpl = `(() => {try{${CHANNEL_MAIN_FRAME_HOST_GUARD}
const D=document,W=window,T=(f)=>{try{return f();}catch{}},gP=(k)=>W[k]||globalThis[k],P='__agPrismVisualAccents',PK=P+'Pending';
const isOn=(c)=>Boolean(c&&(c.userBubbleStyle==='prism'||c.userBubbleStyle==='aura'||c.userBubbleStyle==='frosted'||c.userBubbleStyle==='liquid'||c.permissionIconTone==='duotone'));
const clr=()=>{T(()=>gP(PK)?.());T(()=>gP(P)?.destroy?.());T(()=>{const r=D.documentElement;r?.removeAttribute?.('data-ag-prism-bubble-style');r?.removeAttribute?.('data-ag-prism-perm-tone');});T(()=>D.getElementById?.('ag-prism-visual-accents-css')?.remove?.());T(()=>D.querySelectorAll?.('[data-ag-prism-va-icon]')?.forEach?.((n)=>n.remove?.()));T(()=>D.querySelectorAll?.('[data-ag-prism-va-orig-svg]')?.forEach?.((n)=>n.removeAttribute?.('data-ag-prism-va-orig-svg')));T(()=>D.querySelectorAll?.('[data-ag-prism-perm-preset],[data-ag-prism-va-selected]')?.forEach?.((n)=>{n.removeAttribute?.('data-ag-prism-perm-preset');n.removeAttribute?.('data-ag-prism-va-selected');}));for(const s of['','Factory','Pending','Bubbles']){const k=P+s;T(()=>{delete W[k];});T(()=>{delete globalThis[k];});}};
const bootCfg=__BC__,th=__TH__;
const mnt=()=>{if(needDomMarkerOnReady&&!hasDomMarker()&&(isPlainHttpLocalhost||!/\\bantigravity\\b/i.test(String(D.title||''))))return{ok:false,status:'skipped-non-host'};const bx={liveCfg:null};T(()=>{const st=gP('__agPrism')?.getState?.()||gP('__agClaudeStyle')?.getState?.();if(st&&st.cfg&&typeof st.cfg==='object')bx.liveCfg=st.cfg;});const ec=bx.liveCfg?Object.assign({},bootCfg,bx.liveCfg):bootCfg;if(bx.liveCfg&&!isOn(ec)){clr();return{ok:true,status:'off',skippedByLiveCfg:true};}const ex=gP(P);if(ex&&ex.__prismCodeHash===th&&ex.getStatus?.()?.status!=='destroyed'){T(()=>ex.sync?.(ec));return{ok:true,reused:true,codeHash:th};}clr();
__RAW_BODY__;
const fa=gP(P+'Factory');let md=null;if(fa&&typeof fa.mountVisualAccents==='function')md=fa.mountVisualAccents({root:W,doc:D,config:ec});if(md&&typeof md==='object'){md.__prismCodeHash=th;T(()=>{W[P]=md;});T(()=>{globalThis[P]=md;});}return{ok:true,status:'mounted',codeHash:th};};
if((needDomMarkerOnReady||!D.documentElement)&&typeof D.addEventListener==='function'){let dead=0;const off=()=>{dead=1;T(()=>D.removeEventListener?.('DOMContentLoaded',onR));T(()=>{if(W[PK]===off)delete W[PK];});T(()=>{if(globalThis[PK]===off)delete globalThis[PK];});};const onR=()=>{if(dead)return;off();T(mnt);};T(()=>{gP(PK)?.();W[PK]=off;globalThis[PK]=off;});D.addEventListener('DOMContentLoaded',onR,{once:true});return{ok:true,status:'deferred',codeHash:th};}return mnt();}catch(err){return __ERR_BND__(err);}})()`;
        const minWrap = minifySingleSource(wTpl, { allowMemberProps: false })
          .replace(/__ERR_BND__\(([^)]+)\)/, (_, v) => `{ ok: false, status: 'error', channel: 'visualAccents', error: String(${v} && ${v}.message || ${v}).slice(0, 300), stack: String(${v} && ${v}.stack || '').slice(0, 600) }`);
        const minRuntime = minWrap.replace('__RAW_BODY__', () => minBody);
        return { minRuntime, codeHash: computeHash(minRuntime) };
      },
    });
  }

  function buildVisualAccentsExpression(config = null, opts = null) {
    let resolvedCfg = config;
    let resolvedOpts = opts;
    if (
      !resolvedOpts &&
      config &&
      typeof config === 'object' &&
      ('cachePath' in config || 'noDiskCache' in config || 'deferCacheWrite' in config) &&
      !('userBubbleStyle' in config) &&
      !('permissionIconTone' in config)
    ) {
      resolvedOpts = config;
      resolvedCfg = null;
    }
    const cfg = resolvedCfg && typeof resolvedCfg === 'object' ? reconcileConfigAliases(resolvedCfg) : readConfig();
    if (!shouldEnableVisualAccents(cfg)) return '';
    const { minRuntime, codeHash } = readCompiledVisualAccentsAssets(resolvedOpts);
    if (!minRuntime || !codeHash) return '';

    const bootCfgJson = serializeJsonForEval({
      userBubbleStyle: cfg.userBubbleStyle || 'classic',
      userBubbleBlur: Number.isInteger(cfg.userBubbleBlur) ? cfg.userBubbleBlur : 16,
      userBubbleOpacity: Number.isInteger(cfg.userBubbleOpacity) ? cfg.userBubbleOpacity : 36,
      permissionIconTone: cfg.permissionIconTone || 'off',
      themeOverride: cfg.themeOverride || 'auto',
      palette: cfg.palette || 'obsidian',
      lightPreset: cfg.lightPreset || 'crystal',
      accentTone: cfg.accentTone || 'follow',
      performanceMode: cfg.performanceMode || 'balanced',
      motionLevel: cfg.motionLevel || 'ultra',
    });
    const hashJson = serializeJsonForEval(codeHash);

    return tagChannelExpressionHash(
      minRuntime
        .replace('__BC__', () => bootCfgJson)
        .replace('__TH__', () => hashJson),
      codeHash
    );
  }

  return {
    shouldEnableVisualAccents,
    buildVisualAccentsExpression,
  };
}

module.exports = {
  createVisualAccentsBuilder,
};
