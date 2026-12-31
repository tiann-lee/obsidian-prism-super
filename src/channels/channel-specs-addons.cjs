// 新增扩展交互通道静态规格表（供 Phase 2 并入 channel-specs.cjs / registry.cjs）
'use strict';

const { defineSpec } = require('./channel-spec.cjs');
const { stdProbe } = require('./channel-specs-assets.cjs');

function isRippleAuraEnabled(cfg) {
  if ((cfg?.themeId && cfg.themeId !== 'classic') || cfg?.motionLevel === 'off') return false;
  const isHomeOn = (cfg?.homeRipple !== false || cfg?.homeGlow !== false) && cfg?.homeLayout !== 'off';
  const isAuraOn = String(cfg?.ambientIntensity ?? '100') !== '0';
  return isHomeOn || isAuraOn;
}

const ADDON_CHANNEL_SPECS = Object.freeze([
  defineSpec({
    id: 'convReorder',
    channelNumber: 31,
    order: 310,
    tier: 'addon',
    topLevelPack: true,
    label: 'Sidebar Conversation Drag-to-Reorder',
    configKeys: ['convReorder'],
    files: [
      'vendor/conv-reorder/conv-reorder-client.js',
    ],
    mountGlobal: '__agPrismConvReorder',
    respectSkippedByLiveCfg: true,
    tracksSkippedNonHost: true,
    budgetBytes: 24 * 1024,
    probeLines: stdProbe(
      'hasConvReorder',
      'convReorderCodeHash',
      '__agPrismConvReorder',
      "!$g.getDebugState?.()?.destroyed && $g.getStatus?.()?.status !== 'destroyed'"
    ),
    fieldOverrides: {
      skippedField: 'convReorderSkipped',
      cdpShouldFn: 'shouldEnableConvReorder',
      cdpBuildFn: 'buildConvReorderExpression',
      cdpRemoveConst: 'CONV_REORDER_REMOVE_EXPRESSION',
    },
    defaultShouldEnable: (cfg) => cfg?.convReorder !== 'off' && cfg?.convReorder !== false,
    cfgSig: (cfg) => (cfg?.convReorder === 'off' || cfg?.convReorder === false ? 'off' : 'on'),
  }),
  defineSpec({
    id: 'holidaySnow',
    channelNumber: 32,
    order: 320,
    tier: 'runtime',
    topLevelPack: true,
    label: 'Holiday Snow Enhancer',
    configKeys: ['themeId', 'motionLevel'],
    files: [
      'src/runtime/holiday-snow-enhancer.js',
    ],
    mountGlobal: '__agPrismSnowEnhancerFactory',
    respectSkippedByLiveCfg: true,
    tracksSkippedNonHost: true,
    budgetBytes: 24 * 1024,
    probeLines: stdProbe(
      'hasHolidaySnow',
      'holidaySnowCodeHash',
      '__agPrismSnowEnhancerFactory',
      'true'
    ),
    fieldOverrides: {
      skippedField: 'holidaySnowSkipped',
      cdpShouldFn: 'shouldEnableHolidaySnow',
      cdpBuildFn: 'buildHolidaySnowExpression',
      cdpRemoveConst: 'HOLIDAY_SNOW_REMOVE_EXPRESSION',
    },
    defaultShouldEnable: (cfg) => (!cfg?.themeId || cfg.themeId === 'classic') && cfg?.motionLevel !== 'off',
    cfgSig: (cfg) => ((!cfg?.themeId || cfg.themeId === 'classic') && cfg?.motionLevel !== 'off' ? 'on' : 'off'),
  }),
  defineSpec({
    id: 'ambientFx',
    channelNumber: 33,
    order: 330,
    tier: 'runtime',
    topLevelPack: true,
    label: 'Ambient Glow FX (Gradient ASCII)',
    configKeys: ['ambientGlowStyle', 'ambientGlowColor', 'ambientGlowCustomHex', 'ambientGlowHeight', 'ambientGlowCellSize', 'ambientGlowDensity', 'ambientGlowSpeed', 'ambientGlowClickBurst', 'ambientIntensity', 'motionLevel'],
    files: [
      'vendor/ambient-fx/ambient-fx-shader.js',
      'vendor/ambient-fx/ambient-fx-client.js',
    ],
    mountGlobal: '__agPrismAmbientFx',
    respectSkippedByLiveCfg: true,
    tracksSkippedNonHost: true,
    budgetBytes: 36 * 1024,
    probeLines: stdProbe(
      'hasAmbientFx',
      'ambientFxCodeHash',
      '__agPrismAmbientFx',
      "!$g.getDebugState?.()?.destroyed && $g.getStatus?.()?.status !== 'destroyed'"
    ),
    fieldOverrides: {
      skippedField: 'ambientFxSkipped',
      cdpShouldFn: 'shouldEnableAmbientFx',
      cdpBuildFn: 'buildAmbientFxExpression',
      cdpRemoveConst: 'AMBIENT_FX_REMOVE_EXPRESSION',
    },
    defaultShouldEnable: (cfg) => (cfg?.ambientGlowStyle ?? 'ascii') === 'ascii' && String(cfg?.ambientIntensity ?? '100') !== '0' && cfg?.motionLevel !== 'off',
    cfgSig: (cfg) => ((cfg?.ambientGlowStyle ?? 'ascii') === 'ascii' && String(cfg?.ambientIntensity ?? '100') !== '0' && cfg?.motionLevel !== 'off'
      ? `on:${cfg.ambientGlowStyle ?? 'ascii'}:${cfg.ambientGlowColor || 'auto'}:${cfg.ambientGlowCustomHex || '#7c3aed'}:${cfg.ambientGlowHeight || '0.2'}:${cfg.ambientGlowCellSize || '9'}:${cfg.ambientGlowDensity || '0.65'}:${cfg.ambientGlowSpeed || '0.5'}:${cfg.ambientGlowClickBurst === 'off' || cfg.ambientGlowClickBurst === false ? 'off' : 'on'}:${cfg.ambientIntensity || '100'}`
      : 'off'),
  }),
  defineSpec({
    id: 'rippleAura',
    channelNumber: 34,
    order: 340,
    tier: 'runtime',
    topLevelPack: true,
    label: 'Ripple & Conv Aura',
    configKeys: ['themeId', 'homeRipple', 'homeGlow', 'homeLayout', 'ambientIntensity', 'motionLevel'],
    files: [
      'src/runtime/ripple-worker.js',
      'ripple-core.js',
      'conv-aura.js',
      'home-ripple-host.js',
    ],
    mountGlobal: '__agCsRippleCore',
    respectSkippedByLiveCfg: true,
    tracksSkippedNonHost: true,
    budgetBytes: 144 * 1024,
    probeLines: stdProbe(
      'hasRippleAura',
      'rippleAuraCodeHash',
      '__agCsRippleCore',
      'Boolean(window.__agPrismHomeRippleHost && window.__agPrismConvAura)'
    ),
    fieldOverrides: {
      skippedField: 'rippleAuraSkipped',
      cdpShouldFn: 'shouldEnableRippleAura',
      cdpBuildFn: 'buildRippleAuraExpression',
      cdpRemoveConst: 'RIPPLE_AURA_REMOVE_EXPRESSION',
    },
    defaultShouldEnable: isRippleAuraEnabled,
    cfgSig: (cfg) => (isRippleAuraEnabled(cfg) ? 'on' : 'off'),
  }),
]);

module.exports = { ADDON_CHANNEL_SPECS };
