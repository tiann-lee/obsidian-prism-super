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

function pickWorkbenchTarget(targets) {
  const pages = targets.filter((t) => t.type === 'page' && t.webSocketDebuggerUrl);
  return (
    pages.find((t) => /^http:\/\/127\.0\.0\.1:\d+\//.test(t.url || '') && !/devtools/i.test(t.title || '')) ||
    pages.find((t) => /Antigravity/i.test(t.title || '') && !/data:/i.test(t.url || '')) ||
    null
  );
}

function evalInTarget(wsUrl, expression) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => {
      try { ws.close(); } catch {}
      reject(new Error('CDP Runtime.evaluate timed out'));
    }, 10000);
    ws.onopen = () => {
      ws.send(JSON.stringify({
        id: 1,
        method: 'Runtime.evaluate',
        params: { expression, returnByValue: true, awaitPromise: true },
      }));
    };
    ws.onmessage = (event) => {
      clearTimeout(timer);
      const msg = JSON.parse(event.data);
      try { ws.close(); } catch {}
      if (msg.result?.exceptionDetails) {
        reject(new Error(msg.result.exceptionDetails.exception?.description || msg.result.exceptionDetails.text || 'Evaluation failed'));
        return;
      }
      resolve(msg.result?.result?.value);
    };
    ws.onerror = (err) => {
      clearTimeout(timer);
      reject(err);
    };
  });
}

function parseArgs(argv) {
  const opts = { list: false, expr: '', file: '', port: 0 };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--list') opts.list = true;
    else if (arg === '--expr' && argv[i + 1]) opts.expr = argv[++i];
    else if (arg === '--file' && argv[i + 1]) opts.file = argv[++i];
    else if (arg === '--port' && argv[i + 1]) opts.port = Number(argv[++i]) || 0;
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

const expr = opts.file ? fs.readFileSync(path.resolve(opts.file), 'utf8') : opts.expr;
if (!expr.trim()) {
  console.error('Usage: node scripts/cdp-inspect.mjs [--list | --expr "<js>" | --file <path>] [--port <n>]');
  process.exit(1);
}

const target = pickWorkbenchTarget(targets);
if (!target) {
  console.error(`No Antigravity workbench page found on CDP port ${port}. Run with --list to inspect targets.`);
  process.exit(1);
}

const value = await evalInTarget(target.webSocketDebuggerUrl, expr);
console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
