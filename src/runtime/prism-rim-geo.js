// Pure geometry helpers for Obsidian Prism rim canvas (src/runtime/prism-rim-geo.js).
// Reads border radii and border widths in a single getComputedStyle pass and computes
// concentric canvas dimensions, pointer offsets, and corner radii without distortion.
(function (root) {
  'use strict';

  const globalObj = root || (typeof globalThis !== 'undefined' ? globalThis : window);
  if (!globalObj) return;

  const { min, max, round } = Math;

  const RIM_PALETTES = Object.fromEntries((
    'default|0=rgba(255,255,255,.96)/.24=#4285F4/.5=#9B72CB/.74=#EA4335/.92=#FBBC04/1=rgba(251,188,4,0)|0=#0EA5E9/.24=#2563EB/.5=#7C3AED/.76=#E11D48/.92=#D97706/1=;' +
    'warm|0=rgba(255,246,238,.95)/.26=#F6BD60/.54=#F0A37E/.82=#D97757/1=rgba(217,119,87,0)|0=#F59E0B/.26=#D97706/.56=#EA580C/.84=#C25934/1=;' +
    'cobalt|0=rgba(240,249,255,.96)/.26=#7CE2FF/.56=#4285F4/.86=#1B49B2/1=rgba(27,73,178,0)|0=#0EA5E9/.26=#0284C7/.56=#2563EB/.86=#4F46E5/1=;' +
    'iris|0=rgba(245,243,255,.95)/.26=#DDD6FE/.56=#A58AF8/.86=#6D28D9/1=rgba(109,40,217,0)|0=#8B5CF6/.26=#7C3AED/.56=#9333EA/.86=#DB2777/1=;' +
    'amber|0=rgba(255,251,235,.95)/.26=#FDE68A/.56=#F2B84B/.86=#D97706/1=rgba(217,119,6,0)|0=#F59E0B/.26=#D97706/.56=#EA580C/.86=#B45309/1=;' +
    'mono|0=rgba(248,250,252,.92)/.28=#E2E8F0/.6=#94A3B8/.88=#64748B/1=rgba(100,116,139,0)|0=#334155/.28=#475569/.6=#64748B/.88=#94A3B8/1=;' +
    'silver|0=rgba(255,255,255,.98)/.26=#F1F5F9/.58=#CBD5E1/.88=rgba(203,213,225,.28)/1=rgba(203,213,225,0)|0=rgba(255,255,255,.98)/.24=#E2E8F0/.54=#94A3B8/.84=#64748B/1='
  ).split(';').map((entry) => {
    const [key, darkSpec, lightSpec] = entry.split('|');
    const parseStops = (spec) => {
      let lastColor = '';
      return spec.split('/').map((token) => {
        const [offset, color] = token.split('=');
        return [+offset, color ? (lastColor = color) : lastColor + '00'];
      });
    };
    return [key, { dark: parseStops(darkSpec), light: parseStops(lightSpec) }];
  }));

  function parseNonNegativePx(value, fallback) {
    const num = parseFloat(value || '');
    return Number.isFinite(num) && num >= 0 ? num : fallback;
  }

  function isUniformTuple(values) {
    return values[0] === values[1] && values[0] === values[2] && values[0] === values[3];
  }

  /**
   * Read all four corner radii and four border widths in one getComputedStyle call.
   * Returns a structured geometry object (no positional tuple clump).
   */
  function readBoxGeometry(el, fallbackRadius) {
    const fallback = {
      radius: fallbackRadius,
      radii: null,
      borderTop: 0,
      borderRight: 0,
      borderBottom: 0,
      borderLeft: 0,
      uniformBorder: true,
    };
    if (!el || typeof globalObj.getComputedStyle !== 'function') return fallback;
    try {
      const cs = globalObj.getComputedStyle(el);
      const topLeft = parseNonNegativePx(cs?.borderTopLeftRadius, fallbackRadius);
      const topRight = parseNonNegativePx(cs?.borderTopRightRadius, topLeft);
      const bottomRight = parseNonNegativePx(cs?.borderBottomRightRadius, topLeft);
      const bottomLeft = parseNonNegativePx(cs?.borderBottomLeftRadius, topLeft);
      const corners = [topLeft, topRight, bottomRight, bottomLeft];

      const borderTop = parseNonNegativePx(cs?.borderTopWidth, 0);
      const borderRight = parseNonNegativePx(cs?.borderRightWidth, borderTop);
      const borderBottom = parseNonNegativePx(cs?.borderBottomWidth, borderTop);
      const borderLeft = parseNonNegativePx(cs?.borderLeftWidth, borderTop);
      const uniformBorder =
        borderTop === borderRight && borderTop === borderBottom && borderTop === borderLeft;

      return {
        radius: topLeft,
        radii: isUniformTuple(corners) ? null : corners,
        borderTop,
        borderRight,
        borderBottom,
        borderLeft,
        uniformBorder,
      };
    } catch {
      return fallback;
    }
  }

  function createFallbackGeometry(fallbackRadius) {
    return {
      radius: fallbackRadius,
      radii: null,
      borderTop: 0,
      borderRight: 0,
      borderBottom: 0,
      borderLeft: 0,
      uniformBorder: true,
    };
  }

  function shrinkCornerRadius(rawRadius, insetX, insetY, halfWidth, halfHeight, dpr) {
    const shrink = max(insetX, insetY);
    return min(halfWidth, halfHeight, max(0, rawRadius - shrink) * dpr);
  }

  /**
   * Compute exact canvas bitmap dimensions, origin offsets, stroke inset, and
   * concentric corner radii (scalar when uniform, 4-tuple when non-uniform).
   */
  function computeRimLayout(rectWidth, rectHeight, geo, insetPadding, dpr) {
    const g = geo || createFallbackGeometry(10);
    const halfPad = insetPadding * 0.5;
    const offsetTop = g.borderTop - halfPad;
    const offsetRight = g.borderRight - halfPad;
    const offsetBottom = g.borderBottom - halfPad;
    const offsetLeft = g.borderLeft - halfPad;

    const canvasWidth = max(4, round((rectWidth - offsetLeft - offsetRight) * dpr));
    const canvasHeight = max(4, round((rectHeight - offsetTop - offsetBottom) * dpr));

    const minOffset = min(offsetTop, offsetRight, offsetBottom, offsetLeft);
    const strokeInsetCss = minOffset < 0 ? -minOffset : 0.5;
    const strokeInset = strokeInsetCss * dpr;
    const strokeWidth = max(2, canvasWidth - strokeInset * 2);
    const strokeHeight = max(2, canvasHeight - strokeInset * 2);

    const halfStrokeW = strokeWidth * 0.5;
    const halfStrokeH = strokeHeight * 0.5;
    const halfCanvasW = canvasWidth * 0.5;
    const halfCanvasH = canvasHeight * 0.5;

    let strokeRadius;
    let clipRadius;
    if (g.radii) {
      strokeRadius = [
        shrinkCornerRadius(g.radii[0], offsetLeft + strokeInsetCss, offsetTop + strokeInsetCss, halfStrokeW, halfStrokeH, dpr),
        shrinkCornerRadius(g.radii[1], offsetRight + strokeInsetCss, offsetTop + strokeInsetCss, halfStrokeW, halfStrokeH, dpr),
        shrinkCornerRadius(g.radii[2], offsetRight + strokeInsetCss, offsetBottom + strokeInsetCss, halfStrokeW, halfStrokeH, dpr),
        shrinkCornerRadius(g.radii[3], offsetLeft + strokeInsetCss, offsetBottom + strokeInsetCss, halfStrokeW, halfStrokeH, dpr),
      ];
      clipRadius = [
        shrinkCornerRadius(g.radii[0], offsetLeft, offsetTop, halfCanvasW, halfCanvasH, dpr),
        shrinkCornerRadius(g.radii[1], offsetRight, offsetTop, halfCanvasW, halfCanvasH, dpr),
        shrinkCornerRadius(g.radii[2], offsetRight, offsetBottom, halfCanvasW, halfCanvasH, dpr),
        shrinkCornerRadius(g.radii[3], offsetLeft, offsetBottom, halfCanvasW, halfCanvasH, dpr),
      ];
    } else {
      const baseRadius = g.radius >= 0 ? g.radius : 10;
      const offsetMax = max(offsetLeft, offsetRight, offsetTop, offsetBottom);
      strokeRadius = min(halfStrokeW, halfStrokeH, max(0, baseRadius - offsetMax - strokeInsetCss) * dpr);
      clipRadius = min(halfCanvasW, halfCanvasH, max(0, baseRadius - offsetMax) * dpr);
    }

    const sig = `${offsetLeft},${offsetTop},${offsetRight},${offsetBottom}|${g.radii ? g.radii.join(',') : g.radius}`;
    return {
      offsetX: offsetLeft,
      offsetY: offsetTop,
      canvasWidth,
      canvasHeight,
      strokeInset,
      strokeWidth,
      strokeHeight,
      strokeRadius,
      clipRadius,
      sig,
    };
  }

  /**
   * Trace a rounded rectangle supporting either a uniform numeric radius or a
   * [topLeft, topRight, bottomRight, bottomLeft] array (with arcTo fallback).
   */
  function traceRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, width, height, radius);
      return;
    }
    const maxR = min(width * 0.5, height * 0.5);
    const clampR = (val) => max(0, min(val, maxR));
    const tl = Array.isArray(radius) ? clampR(radius[0]) : clampR(radius);
    const tr = Array.isArray(radius) ? clampR(radius[1]) : tl;
    const br = Array.isArray(radius) ? clampR(radius[2]) : tl;
    const bl = Array.isArray(radius) ? clampR(radius[3]) : tl;
    ctx.moveTo(x + tl, y);
    ctx.arcTo(x + width, y, x + width, y + height, tr);
    ctx.arcTo(x + width, y + height, x, y + height, br);
    ctx.arcTo(x, y + height, x, y, bl);
    ctx.arcTo(x, y, x + width, y, tl);
    ctx.closePath();
  }

  const api = {
    RIM_PALETTES,
    parseNonNegativePx,
    readBoxGeometry,
    createFallbackGeometry,
    computeRimLayout,
    traceRoundedRect,
  };

  if (typeof module === 'object' && module.exports) module.exports = api;
  globalObj.__agPrismRimGeo = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
