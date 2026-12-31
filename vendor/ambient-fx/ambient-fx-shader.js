// Obsidian Prism — Ch33 ambientFx Shader, Palette & Worker Source (L1/L2 pure helper)
// Single source of truth for GLYPHS, FX_PALETTES, GLSL ES 3.00 shaders, host-accent parsing,
// glyph atlas builder, WebGL2 program compiler, and OffscreenCanvas Worker source.
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const M = Math, cl = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const GLYPHS = [' ', '.', ':', '-', '=', '+', '*', 'i', 'c', 'o', 'e', 'a', 'x', '8', '%', '#'];
  const FX_PALETTES = Object.freeze({
    atmosphere: Object.freeze(['#1e3fd8', '#38bdf8', '#a5d8ff', '#f6f8ff']),
    violet: Object.freeze(['#2e1065', '#6d28d9', '#a78bfa', '#f5f3ff']),
    cyber: Object.freeze(['#0e7490', '#22d3ee', '#a855f7', '#fef08a']),
    sunset: Object.freeze(['#9a3412', '#f97316', '#f43f5e', '#fef3c7']),
    aurora: Object.freeze(['#065f46', '#10b981', '#38bdf8', '#ecfeff']),
    plasma: Object.freeze(['#581c87', '#c026d3', '#38bdf8', '#fae8ff']),
    mono: Object.freeze(['#334155', '#64748b', '#cbd5e1', '#f8fafc']),
  });
  const HEX_RE = /^#([0-9a-f]{6})$/i;

  function hexToRgb01(hex, fb) {
    const m = typeof hex === 'string' ? HEX_RE.exec(hex.trim()) : null;
    if (!m) return fb || [0.486, 0.227, 0.929];
    const n = parseInt(m[1], 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function mixRgb(a, b, t) {
    const k = cl(t, 0, 1);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  function deriveFourStop(rgb) {
    const c = [cl(rgb[0], 0, 1), cl(rgb[1], 0, 1), cl(rgb[2], 0, 1)];
    return [mixRgb([0.04, 0.04, 0.1], c, 0.58), c, mixRgb(c, [0.92, 0.95, 1], 0.48), mixRgb(c, [0.98, 0.99, 1], 0.86)];
  }
  // Reuse ripple-core.js shared accent parser when loaded; read getComputedStyle(html) FIRST per host-compat/gotchas.md #1
  function readHostAccentRgb01(doc, win) {
    const rc = G.__agCsRippleCore || win?.__agCsRippleCore || null;
    if (rc && typeof rc.readThemeAccentRgb === 'function') {
      const rgb255 = rc.readThemeAccentRgb(doc, win);
      if (Array.isArray(rgb255) && rgb255.length >= 3) return [cl(rgb255[0] / 255, 0, 1), cl(rgb255[1] / 255, 0, 1), cl(rgb255[2] / 255, 0, 1)];
    }
    const h = doc?.documentElement;
    if (!h) return null;
    const cs = win?.getComputedStyle ? win.getComputedStyle(h) : null;
    const raw = (cs?.getPropertyValue?.('--ag-cs-accent') || cs?.getPropertyValue?.('--primary') || '')
      || (h.style?.getPropertyValue?.('--ag-cs-accent') || h.style?.getPropertyValue?.('--primary') || '');
    const s = String(raw).trim();
    if (!s) return null;
    if (rc && typeof rc.parseCssColorToRgb === 'function') {
      const p = rc.parseCssColorToRgb(s);
      if (Array.isArray(p) && p.length >= 3) return [cl(p[0] / 255, 0, 1), cl(p[1] / 255, 0, 1), cl(p[2] / 255, 0, 1)];
    }
    if (HEX_RE.test(s)) return hexToRgb01(s);
    const short = /^#([0-9a-f]{3})$/i.exec(s);
    if (short) return hexToRgb01('#' + short[1][0] + short[1][0] + short[1][1] + short[1][1] + short[1][2] + short[1][2]);
    const m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(s);
    return m ? [cl(+m[1] / 255, 0, 1), cl(+m[2] / 255, 0, 1), cl(+m[3] / 255, 0, 1)] : null;
  }
  function resolvePalette(_style, colorKey, customHex, doc, win) {
    const k = String(colorKey || 'auto').trim().toLowerCase();
    if (k === 'custom') return deriveFourStop(hexToRgb01(customHex || '#7c3aed'));
    if (k === 'follow') {
      const acc = readHostAccentRgb01(doc, win);
      if (acc) return deriveFourStop(acc);
    }
    const useKey = k !== 'auto' && k !== 'follow' && FX_PALETTES[k] ? k : 'atmosphere';
    return (FX_PALETTES[useKey] || FX_PALETTES.atmosphere).map((h) => hexToRgb01(h));
  }

  const VERT_SRC = `#version 300 es
precision highp float;
in vec2 aPos;
uniform float uCols;
uniform mediump vec2 uRes, uBurstOrigin;
uniform mediump float uBurstRad, uBurstBand, uBurstAmp, uCellSize, uIntensity, uTime;
out vec2 vUv;
flat out mediump vec3 vGlyph;
void main(){
  vUv = aPos * 0.5 + 0.5;
  vGlyph = vec3(0.0);
  if(uCols < 1.0){ gl_Position = vec4(aPos, 0.0, 1.0); return; }
  // One vertex per cell. Cull transparent points before rasterization.
  vec2 cell = vec2(gl_InstanceID % int(uCols), gl_InstanceID / int(uCols));
  vec2 px = (cell + 0.5) * uCellSize;
  vec2 center = vec2(uBurstOrigin.x, 1.0 - uBurstOrigin.y) * uRes;
  float d = abs(length(px - center) / uRes.y - uBurstRad);
  float k = max(0.0, 1.0 - d / uBurstBand);
  float a = k * k * uBurstAmp * uIntensity * 0.94;
  gl_PointSize = uCellSize * 1.3;
  if(a < 0.05){ gl_Position = vec4(-2.0,-2.0,0.0,1.0); return; }
  float idx = 1.0 + mod(cell.x * 7.0 + cell.y * 13.0 + floor(uTime * 10.0) * 11.0, 15.0);
  vGlyph = vec3(idx, k, a);
  gl_Position = vec4((px / uRes * 2.0 - 1.0) * vec2(1.0,-1.0), 0.0, 1.0);
}`;

  // Crisp single-glyph Rise dome shader (single source for both Worker and main-thread fallback).
  // The second pass reuses the glyph atlas, framebuffer, program and premultiplied blending.
  const ASCII_FRAG_SRC = `#version 300 es
precision mediump float;
uniform sampler2D uAtlas;
uniform vec2 uRes, uPointer, uBurstOrigin;
uniform vec3 uC0, uC1, uC2, uC3;
uniform float uTime, uReduced, uCellSize, uDensity, uIntensity, uSpeed, uYScale, uRiseH, uBurstRad, uBurstBand, uBurstAmp;
in vec2 vUv;
flat in mediump vec3 vGlyph;
out vec4 fragColor;

float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  // Factor h21 at the four corners. Each x and y term is shared by two corners.
  vec4 c = fract((i.xyxy + vec4(0.0,0.0,1.0,1.0)) * vec4(123.34,456.21,123.34,456.21));
  vec4 d = c * (c + 45.32);
  vec4 s = d.xzxz + d.yyww;
  vec4 h = fract((c.xzxz + s) * (c.yyww + s));
  return mix(mix(h.x,h.y,u.x),mix(h.z,h.w,u.x),u.y);
}
float ign(highp vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

float shapeField(vec2 uv, float t, float asp, float rh){
  float wA = vn(uv * vec2(2.6, 5.2) + vec2(t * 0.62, -t * 0.34));
  float wB = vn(uv * vec2(4.4, 8.4) - vec2(t * 0.38, t * 0.28) + 5.7);
  float flowOff = ((wA * 0.62 + wB * 0.38) - 0.5) * 0.24;
  float breathe = 1.0 + sin(t * 1.15) * 0.045;
  vec2 p = vec2((uv.x - 0.5) * (asp / (1.35 * breathe)), (uv.y + rh * 0.20) / (rh * 1.02 * breathe));
  return smoothstep(1.16, 0.08, length(p) + flowOff * 0.26);
}
vec3 evalPalette(float v){
  vec3 c = mix(uC0, uC1, smoothstep(0.14, 0.62, v));
  c = mix(c, uC2, smoothstep(0.54, 0.86, v));
  return mix(c, uC3, smoothstep(0.84, 1.0, v));
}

void main(){
  if(vGlyph.x > 0.0){
    vec3 col = vGlyph.y > 0.84 ? mix(uC2,uC3,0.35) : vGlyph.y > 0.48 ? mix(uC1,uC2,0.85) : mix(uC0,uC1,0.72);
    vec2 uv = vec2((vGlyph.x + gl_PointCoord.x) / 16.0, gl_PointCoord.y);
    float dy = 1.0 / (uCellSize * 1.3);
    float a = textureGrad(uAtlas,uv,vec2(dy / 16.0,0.0),vec2(0.0,dy)).a * vGlyph.z;
    fragColor = vec4(col * a, a);
    return;
  }
  float yScale = uYScale > 0.01 ? uYScale : 1.0;
  vec2 fullUv = vec2(vUv.x, vUv.y * yScale);
  float rhCap = clamp(uRiseH > 0.05 ? uRiseH : 0.2, 0.12, 0.72);
  if (fullUv.y > rhCap) { fragColor = vec4(0.0); return; }
  float topFade = smoothstep(rhCap, max(0.01, rhCap * 0.58), fullUv.y);

  float t = uReduced > 0.5 ? 0.0 : uTime * max(0.0, uSpeed);
  float asp = uRes.x / max(1.0, uRes.y);
  float cs = max(6.0, uCellSize);
  vec2 px = fullUv * uRes;
  vec2 cell = floor(px / cs);
  vec2 cellF = fract(px / cs);
  vec2 cUv = (cell + 0.5) * cs / uRes;

  float bHit = 0.0;
  if (uReduced < 0.5 && uBurstAmp > 0.004 && uBurstBand > 0.001) {
    float bd = abs(length((cUv - uBurstOrigin) * vec2(asp, 1.0)) - uBurstRad);
    if (bd < uBurstBand) {
      float bk = 1.0 - bd / uBurstBand;
      bHit = uBurstAmp * bk * bk;
    }
  }
  // At maximum breath the outer radius is at most 1.16 + 0.12 * 0.26.
  // Keep a margin up to 1.20 for rounding and the small residual burst shift.
  float invB = 1.0 / 1.045;
  float dxE = (cUv.x - 0.5) * (asp / 1.35) * invB;
  float dyE = (cUv.y + rhCap * 0.20) / (rhCap * 1.02) * invB;
  if (bHit <= 0.001 && (dxE * dxE + dyE * dyE) > 1.44) { fragColor = vec4(0.0); return; }
  float field = shapeField(cUv - vec2(0.0, bHit * 0.035), t, asp, rhCap);
  float effField = bHit == 0.0 ? field : clamp(field + bHit * 0.24 * smoothstep(rhCap, max(0.01, rhCap * 0.45), fullUv.y), 0.0, 1.0);
  if (effField <= 0.004) { fragColor = vec4(0.0); return; }

  vec2 dPtrV = (cUv - uPointer) * vec2(asp, 1.0);
  float ptrD2 = dot(dPtrV, dPtrV);
  float scram = (uReduced < 0.5 && ptrD2 < 0.0064) ? smoothstep(0.08, 0.0, sqrt(ptrD2)) : 0.0;
  scram = max(scram, bHit * 0.92);
  float wave = 0.88 + 0.16 * sin(cUv.x * 5.2 - t * 1.45 + cUv.y * 3.1);
  float litF = clamp(effField * wave + scram * 0.28 + bHit * 0.52, 0.0, 1.0);

  vec3 cellCol = evalPalette(litF);
  float washA = pow(field, 1.45) * 0.25 * wave;
  if (bHit > 0.0) washA += bHit * 0.20 * smoothstep(0.004, 0.18, field);
  washA = washA * topFade * uIntensity;
  float cellRnd = h21(cell * 1.17 + vec2(3.1, 7.3));
  float alive = smoothstep(1.0 - uDensity - 0.12, 1.0 - uDensity + 0.18, litF * 1.06 + cellRnd * 0.34 + bHit * 0.35);
  float gA = 0.0;
  vec3 gRgb = vec3(0.0);
  // Skip glyph hash, sin shimmer, and atlas sample for dead/invisible cells (visually lossless, <1 LSB at peak burst).
  // Use textureGrad with analytic screen-space derivatives to avoid GLSL ES 3.00 implicit-derivative UB in divergent flow.
  if (alive > 0.002) {
    float cellPh = cellRnd * 6.2831853;
    float cyc = t * (0.85 + h21(cell + vec2(7.1, 2.3)) * 1.55) + cellRnd * 11.0;
    float cycStep = floor(cyc), cycFrac = fract(cyc);
    float flipFade = max(bHit * 0.85, smoothstep(0.0, 0.18, cycFrac) * smoothstep(1.0, 0.82, cycFrac));
    float shimmer = max(bHit * 0.95, 0.42 + 0.58 * (0.5 + 0.5 * sin(t * (2.6 + cellRnd * 2.8) + cellPh)));
    float glyphMul = alive * litF * shimmer * flipFade * (0.86 + bHit * 0.48) * topFade * uIntensity;
    if (glyphMul > 0.002) {
      float baseIdx = 1.0 + mod(floor(litF * 10.5 + (cellRnd - 0.5) * 4.0) + floor(h21(cell + cycStep * 0.37) * 5.0), 15.0);
      float scramIdx = 1.0 + floor(h21(cell + floor(t * 14.0)) * 15.0);
      float idx = mix(baseIdx, scramIdx, step(0.18, scram));
      float ax = (clamp(floor(idx), 0.0, 15.0) + clamp(cellF.x, 0.04, 0.96)) / 16.0;
      float ay = 1.0 - clamp(cellF.y, 0.04, 0.96);
      float rawA = textureGrad(uAtlas, vec2(ax, ay), vec2(1.0 / (16.0 * cs), 0.0), vec2(0.0, -1.0 / cs)).a;
      gA = smoothstep(0.30, 0.56, rawA) * glyphMul;
      vec3 gCol = mix(cellCol, uC2, clamp(0.35 + 0.55 * bHit, 0.0, 0.9));
      gRgb = mix(gCol, uC3, 0.22 + 0.24 * scram) * gA;
    }
  }
  float dith = (ign(gl_FragCoord.xy) - 0.5) * 0.009 * smoothstep(0.004, 0.06, washA + gA);
  vec3 rgb = cellCol * washA + gRgb + vec3(dith);
  float a = clamp(washA + gA * 0.96, 0.0, 0.96);
  fragColor = vec4(clamp(rgb, 0.0, a), a);
}`;

  const UNIFORM_NAMES = ['uAtlas', 'uRes', 'uPointer', 'uBurstOrigin', 'uC0', 'uC1', 'uC2', 'uC3', 'uTime', 'uReduced', 'uCellSize', 'uDensity', 'uIntensity', 'uSpeed', 'uYScale', 'uRiseH', 'uBurstRad', 'uBurstBand', 'uBurstAmp', 'uCols'];

  function buildGlyphAtlas(cv, glyphs) {
    const ctx = cv?.getContext?.('2d');
    if (!ctx) return false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 44px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    for (let i = 0; i < 16; i++) ctx.fillText(glyphs[i], i * 64 + 32, 34);
    return true;
  }

  function compileProgram(gl, vSrc, fSrc, uniformNames) {
    const mk = (type, src) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
      return sh;
    };
    const vs = mk(gl.VERTEX_SHADER, vSrc), fs = mk(gl.FRAGMENT_SHADER, fSrc);
    if (!vs || !fs) { if (vs) gl.deleteShader(vs); if (fs) gl.deleteShader(fs); return null; }
    const prog = gl.createProgram();
    if (!prog) { gl.deleteShader(vs); gl.deleteShader(fs); return null; }
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl.deleteProgram(prog); return null; }
    const locs = { prog, aPos: gl.getAttribLocation(prog, 'aPos') };
    for (const n of uniformNames) locs[n] = gl.getUniformLocation(prog, n);
    return locs;
  }

  function drawAsciiQuad(gl, pr, vbo, tex, st, ys, t) {
    // The cropped canvas is scaled by CSS. On the full-size burst canvas
    // the same glow must occupy its actual pixel height, even below 100px.
    gl.viewport(0, 0, st.cw, st.ring ? M.round(st.fullCh * ys) : st.ch);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(pr.prog);
    if (pr.uAtlas && tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(pr.uAtlas, 0); }
    gl.uniform2f(pr.uRes, st.cw, st.fullCh);
    if (pr.uYScale) gl.uniform1f(pr.uYScale, ys);
    if (pr.uRiseH) gl.uniform1f(pr.uRiseH, st.riseH);
    gl.uniform2f(pr.uPointer, st.px, st.py);
    if (pr.uBurstOrigin) gl.uniform2f(pr.uBurstOrigin, st.bx || 0, st.by || 0);
    if (pr.uBurstRad) gl.uniform1f(pr.uBurstRad, st.br || 0);
    if (pr.uBurstBand) gl.uniform1f(pr.uBurstBand, st.bb || 0);
    if (pr.uBurstAmp) gl.uniform1f(pr.uBurstAmp, st.ba || 0);
    gl.uniform3f(pr.uC0, st.cols[0][0], st.cols[0][1], st.cols[0][2]);
    gl.uniform3f(pr.uC1, st.cols[1][0], st.cols[1][1], st.cols[1][2]);
    gl.uniform3f(pr.uC2, st.cols[2][0], st.cols[2][1], st.cols[2][2]);
    gl.uniform3f(pr.uC3, st.cols[3][0], st.cols[3][1], st.cols[3][2]);
    gl.uniform1f(pr.uTime, st.red ? 0 : t);
    gl.uniform1f(pr.uReduced, st.red ? 1 : 0);
    gl.uniform1f(pr.uCellSize, st.cs);
    gl.uniform1f(pr.uDensity, st.dens);
    gl.uniform1f(pr.uIntensity, st.amb);
    gl.uniform1f(pr.uSpeed, st.spd);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    if (pr.aPos >= 0) { gl.enableVertexAttribArray(pr.aPos); gl.vertexAttribPointer(pr.aPos, 2, gl.FLOAT, false, 0, 0); }
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    if (st.ring) {
      const cols = M.ceil(st.cw / st.cs);
      gl.uniform1f(pr.uCols, cols);
      gl.viewport(0, 0, st.cw, st.fullCh);
      gl.drawArraysInstanced(gl.POINTS, 0, 1, cols * M.ceil(st.fullCh / st.cs));
      gl.uniform1f(pr.uCols, 0);
    }
  }

  // Self-contained Worker source string (immune to minifySingleSource string-pool hoisting; never use fn.toString())
  function buildWorkerSource() {
    return `'use strict';
var GLYPHS=${JSON.stringify(GLYPHS)},VS=${JSON.stringify(VERT_SRC)},FS=${JSON.stringify(ASCII_FRAG_SRC)},UN=${JSON.stringify(UNIFORM_NAMES)};
var cv=null,gl=null,pr=null,vbo=null,tex=null,dead=0,cur=null,lastYs=-1,painted=0;
var drop=function(){if(gl){try{pr&&gl.deleteProgram(pr.prog);tex&&gl.deleteTexture(tex);vbo&&gl.deleteBuffer(vbo);gl.getExtension('WEBGL_lose_context')?.loseContext();}catch{}}pr=vbo=tex=gl=null;};
function mkPr(){
  var cp=function(t,s){var h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)){var l=gl.getShaderInfoLog(h)||'sh';gl.deleteShader(h);throw new Error(l);}return h;};
  var vs=cp(gl.VERTEX_SHADER,VS),fs=cp(gl.FRAGMENT_SHADER,FS),p=gl.createProgram();
  gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)||'link');
  var z={prog:p,aPos:gl.getAttribLocation(p,'aPos')};
  for(var i=0;i<UN.length;i++)z[UN[i]]=gl.getUniformLocation(p,UN[i]);
  return z;
}
function mkAtlas(){
  var ac=new OffscreenCanvas(1024,64),cx=ac.getContext('2d');if(!cx)throw new Error('no-atlas-2d');
  cx.clearRect(0,0,1024,64);cx.fillStyle='#ffffff';cx.textAlign='center';cx.textBaseline='middle';
  cx.font='600 44px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  for(var i=0;i<16;i++)cx.fillText(GLYPHS[i],i*64+32,34);
  tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ac);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
}
// The Worker owns this GL context. Resizing changes the buffer, not the program or uniforms.
function setState(s){
  cur=s;
  gl.uniform2f(pr.uRes,s.cw,s.fullCh);
  gl.uniform1f(pr.uYScale,s.riseH);gl.uniform1f(pr.uRiseH,s.riseH);
  var c=s.cols;
  gl.uniform3f(pr.uC0,c[0][0],c[0][1],c[0][2]);gl.uniform3f(pr.uC1,c[1][0],c[1][1],c[1][2]);
  gl.uniform3f(pr.uC2,c[2][0],c[2][1],c[2][2]);gl.uniform3f(pr.uC3,c[3][0],c[3][1],c[3][2]);
  gl.uniform1f(pr.uReduced,s.red?1:0);
  gl.uniform1f(pr.uCellSize,s.cs);gl.uniform1f(pr.uDensity,s.dens);
  gl.uniform1f(pr.uIntensity,s.amb);gl.uniform1f(pr.uSpeed,s.spd);
}
function paint(t,m){
  if(dead||!gl||!pr||!cur||!cv||gl.isContextLost?.())return;
  var rh=cur.riseH||0.2,ch=Math.round(cur.fullCh*rh);
  if(m.px!==undefined)gl.uniform2f(pr.uPointer,m.px,m.py);
  if(m.ba!==undefined){
    cur.ring=m.ring;
    gl.uniform2f(pr.uBurstOrigin,m.bx,m.by);
    gl.uniform1f(pr.uBurstRad,m.br);gl.uniform1f(pr.uBurstBand,m.bb);gl.uniform1f(pr.uBurstAmp,m.ba);
  }
  if(!cur.ring)ch=Math.max(100,ch);
  var height=cur.ring?cur.fullCh:ch,ys=cur.ring?1:rh;
  if(cv.width!==cur.cw)cv.width=cur.cw;
  if(cv.height!==height)cv.height=height;
  if(lastYs!==ys){lastYs=ys;self.postMessage({type:'crop',yScale:ys});}
  gl.viewport(0,0,cur.cw,ch);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(pr.uTime,cur.red?0:t);
  gl.drawArrays(gl.TRIANGLES,0,6);
  if(cur.ring){
    var cols=Math.ceil(cur.cw/cur.cs);
    gl.uniform1f(pr.uCols,cols);
    gl.viewport(0,0,cur.cw,cur.fullCh);
    gl.drawArraysInstanced(gl.POINTS,0,1,cols*Math.ceil(cur.fullCh/cur.cs));
    gl.uniform1f(pr.uCols,0);
  }
  if(!painted){painted=1;self.postMessage({type:'painted'});}
}
self.onmessage=function(ev){
  var m=ev&&ev.data;if(!m||dead)return;
  if(m.type==='init'){
    try{
      cv=m.canvas;cv.addEventListener('webglcontextlost',function(e){e&&e.preventDefault&&e.preventDefault();self.postMessage({type:'lost'});});
      gl=cv.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
      if(!gl||gl.isContextLost?.())throw new Error('webgl2-null');
      pr=mkPr();vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
      gl.useProgram(pr.prog);gl.clearColor(0,0,0,0);
      if(pr.aPos>=0){gl.enableVertexAttribArray(pr.aPos);gl.vertexAttribPointer(pr.aPos,2,gl.FLOAT,false,0,0);}
      gl.activeTexture(gl.TEXTURE0);mkAtlas();gl.uniform1i(pr.uAtlas,0);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      self.postMessage({type:'ready'});
    }catch(er){drop();self.postMessage({type:'error',reason:String(er&&er.message||er||'init-err')});}
    return;
  }
  if(m.type==='state'){setState(m.state);paint(m.t||0,cur);return;}
  if(m.type==='draw'){paint(m.t||0,m);return;}
  if(m.type==='clear'){if(gl&&cv&&!gl.isContextLost?.()){gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);}return;}
  if(m.type==='dispose'){dead=1;drop();try{self.close&&self.close();}catch{}}
};`;
  }

  const exported = { GLYPHS, FX_PALETTES, UNIFORM_NAMES, VERT_SRC, ASCII_FRAG_SRC, resolvePalette, buildGlyphAtlas, compileProgram, drawAsciiQuad, buildWorkerSource };
  G.__agPrismAmbientFxShader = exported;
  if (typeof window !== 'undefined') window.__agPrismAmbientFxShader = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
