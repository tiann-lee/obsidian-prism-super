#!/usr/bin/env node
// Read-only CDP inspector for the live Antigravity workbench window.
// Auto-discovers DevToolsActivePort, picks the workbench page target, and runs Runtime.evaluate only.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

function getPortFileCandidates() {
  const home = os.homedir();
  const candidates = [];
  if (process.platform === 'darwin') {
    candidates.push(path.join(home, 'Library', 'Application Support', 'Antigravity', 'DevToolsActivePort'));
  } else if (process.platform === 'win32') {
    if (process.env.LOCALAPPDATA) candidates.push(path.join(process.env.LOCALAPPDATA, 'Antigravity', 'DevToolsActivePort'));
    if (process.env.APPDATA) candidates.push(path.join(process.env.APPDATA, 'Antigravity', 'DevToolsActivePort'));
  } else {
    const xdg = process.env.XDG_CONFIG_HOME || path.join(home, '.config');
    candidates.push(path.join(xdg, 'Antigravity', 'DevToolsActivePort'));
  }
  return candidates;
}

function discoverCdpPort() {
  const envPort = Number(process.env.AG_PRISM_CDP_PORT || '');
  if (Number.isInteger(envPort) && envPort > 0 && envPort <= 65535) return envPort;
  for (const pf of getPortFileCandidates()) {
    try {
      const firstLine = fs.readFileSync(pf, 'utf8').split(/\r?\n/)[0]?.trim() || '';
      const port = Number(firstLine);
      if (Number.isInteger(port) && port > 0 && port <= 65535) return port;
    } catch {}
  }
  return 9222;
}

function listTargets(port) {
  return new Promise((resolve, reject) => {
    const req = http.get(`http://127.0.0.1:${port}/json/list`, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (err) {
          reject(err);
        }
      });
    });
    req.setTimeout(3000, () => req.destroy(new Error(`CDP /json/list timed out on port ${port}`)));
    req.on('error', reject);
  });
}

function pickWorkbenchTarget(targets, match = '') {
  const pages = targets.filter((t) => t.type === 'page' && t.webSocketDebuggerUrl);
  if (match) {
    const lower = match.toLowerCase();
    const matched = pages.find((t) => `${t.title || ''}\n${t.url || ''}`.toLowerCase().includes(lower));
    if (matched) return matched;
  }
  return (
    pages.find((t) => /^http:\/\/127\.0\.0\.1:\d+\//.test(t.url || '') && !/devtools/i.test(t.title || '')) ||
    pages.find((t) => /Antigravity/i.test(t.title || '') && !/data:/i.test(t.url || '')) ||
    null
  );
}

function callCdp(wsUrl, method, params) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => {
      try { ws.close(); } catch {}
      reject(new Error(`CDP ${method} timed out`));
    }, 10000);
    ws.onopen = () => {
      ws.send(JSON.stringify({ id: 1, method, params }));
    };
    ws.onmessage = (event) => {
      clearTimeout(timer);
      const msg = JSON.parse(event.data);
      try { ws.close(); } catch {}
      if (msg.error) {
        reject(new Error(msg.error.message || `CDP ${method} error`));
        return;
      }
      if (msg.result?.exceptionDetails) {
        reject(new Error(msg.result.exceptionDetails.exception?.description || msg.result.exceptionDetails.text || 'Evaluation failed'));
        return;
      }
      resolve(msg.result);
    };
    ws.onerror = (err) => {
      clearTimeout(timer);
      reject(err);
    };
  });
}

function evalInTarget(wsUrl, expression) {
  return callCdp(wsUrl, 'Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    .then((res) => res?.result?.value);
}

function buildSelectorExpr(selector) {
  return `(() => {
    const nodes = [...document.querySelectorAll(${JSON.stringify(selector)})];
    return nodes.slice(0, 12).map((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const cv = el.querySelector(':scope > .ag-cs-prism-rim-cv');
      const cvR = cv ? cv.getBoundingClientRect() : null;
      const cvCs = cv ? getComputedStyle(cv) : null;
      return {
        tag: el.tagName,
        testid: el.getAttribute('data-testid'),
        rect: { x: +r.left.toFixed(2), y: +r.top.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) },
        bg: cs.backgroundColor,
        borderRadius: [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius],
        borderWidth: [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth],
        gap: cs.gap,
        padding: cs.padding,
        boxShadow: cs.boxShadow,
        rimCanvas: cv ? {
          attrW: cv.width,
          attrH: cv.height,
          display: cvCs.display,
          borderRadius: cvCs.borderTopLeftRadius,
          dx: +(cvR.left - r.left).toFixed(2),
          dy: +(cvR.top - r.top).toFixed(2),
          scaleX: cvR.width ? +(cv.width / cvR.width).toFixed(4) : 0,
          scaleY: cvR.height ? +(cv.height / cvR.height).toFixed(4) : 0,
        } : null,
      };
    });
  })()`;
}

function parseArgs(argv) {
  const opts = { list: false, expr: '', file: '', selector: '', clipShot: '', pad: 24, scale: 2, port: 0, match: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--list') opts.list = true;
    else if (arg === '--expr' && argv[i + 1]) opts.expr = argv[++i];
    else if (arg === '--file' && argv[i + 1]) opts.file = argv[++i];
    else if (arg === '--selector' && argv[i + 1]) opts.selector = argv[++i];
    else if (arg === '--clip-shot' && argv[i + 1]) opts.clipShot = argv[++i];
    else if (arg === '--pad' && argv[i + 1]) opts.pad = Math.max(0, Number(argv[++i]) || 0);
    else if (arg === '--scale' && argv[i + 1]) opts.scale = Math.max(1, Math.min(4, Number(argv[++i]) || 2));
    else if (arg === '--port' && argv[i + 1]) opts.port = Number(argv[++i]) || 0;
    else if (arg === '--match' && argv[i + 1]) opts.match = argv[++i];
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const port = opts.port > 0 ? opts.port : discoverCdpPort();
const targets = await listTargets(port);

if (opts.list) {
  const pages = targets.filter((t) => t.type === 'page').map((t) => ({ title: t.title, url: t.url }));
  console.log(JSON.stringify({ port, pages }, null, 2));
  process.exit(0);
}

const expr = opts.file ? fs.readFileSync(path.resolve(opts.file), 'utf8') : opts.selector ? buildSelectorExpr(opts.selector) : opts.expr;
if (!expr.trim()) {
  console.error('Usage: node scripts/cdp-inspect.mjs [--list | --expr "<js>" | --file <path> | --selector "<css>" [--clip-shot <out.png> --pad <px> --scale <n>]] [--port <n>]');
  process.exit(1);
}

const target = pickWorkbenchTarget(targets, opts.match);
if (!target) {
  console.error(`No Antigravity workbench page found on CDP port ${port}. Run with --list to inspect targets.`);
  process.exit(1);
}

const value = await evalInTarget(target.webSocketDebuggerUrl, expr);
if (opts.clipShot && opts.selector) {
  const first = Array.isArray(value) ? value[0] : null;
  if (!first || first.rect.w < 2 || first.rect.h < 2) {
    console.error(`No visible element matched selector: ${opts.selector}`);
    process.exit(1);
  }
  const clip = {
    x: Math.max(0, first.rect.x - opts.pad),
    y: Math.max(0, first.rect.y - opts.pad),
    width: first.rect.w + opts.pad * 2,
    height: first.rect.h + opts.pad * 2,
    scale: opts.scale,
  };
  const shot = await callCdp(target.webSocketDebuggerUrl, 'Page.captureScreenshot', { format: 'png', clip });
  const outPath = path.resolve(opts.clipShot);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
  console.log(JSON.stringify({ selector: opts.selector, count: value.length, saved: outPath, first }, null, 2));
  process.exit(0);
}
console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
