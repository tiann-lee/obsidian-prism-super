#!/usr/bin/env node
// One-step Obsidian Prism daemon hot-reload: stop recorded daemon, run remove.js, start fresh daemon, and wait for CDP inject.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PID_FILE = path.join(ROOT, '.daemon.pid');

function readAlivePid() {
  try {
    const raw = fs.readFileSync(PID_FILE, 'utf8').trim();
    const pid = Number(raw);
    if (!Number.isInteger(pid) || pid <= 0) return 0;
    process.kill(pid, 0);
    return pid;
  } catch {
    return 0;
  }
}

async function stopExistingDaemon() {
  const pid = readAlivePid();
  if (!pid) return 0;
  try {
    process.kill(pid, 'SIGTERM');
  } catch {
    return 0;
  }
  const deadline = Date.now() + 4000;
  while (Date.now() < deadline) {
    try {
      process.kill(pid, 0);
      await new Promise((r) => setTimeout(r, 100));
    } catch {
      return pid;
    }
  }
  return pid;
}

function discoverCdpPort() {
  const envPort = Number(process.env.AG_PRISM_CDP_PORT || '');
  if (Number.isInteger(envPort) && envPort > 0 && envPort <= 65535) return envPort;
  const home = os.homedir();
  const candidates = process.platform === 'darwin'
    ? [path.join(home, 'Library', 'Application Support', 'Antigravity', 'DevToolsActivePort')]
    : process.platform === 'win32'
      ? [process.env.LOCALAPPDATA, process.env.APPDATA].filter(Boolean).map((d) => path.join(d, 'Antigravity', 'DevToolsActivePort'))
      : [path.join(process.env.XDG_CONFIG_HOME || path.join(home, '.config'), 'Antigravity', 'DevToolsActivePort')];
  for (const pf of candidates) {
    try {
      const port = Number(fs.readFileSync(pf, 'utf8').split(/\r?\n/)[0]?.trim());
      if (Number.isInteger(port) && port > 0 && port <= 65535) return port;
    } catch {}
  }
  return 9222;
}

async function waitForInject(timeoutMs = 12000) {
  const port = discoverCdpPort();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const targets = await new Promise((resolve, reject) => {
        const req = http.get(`http://127.0.0.1:${port}/json/list`, (res) => {
          let body = '';
          res.on('data', (c) => { body += c; });
          res.on('end', () => resolve(JSON.parse(body)));
        });
        req.setTimeout(2000, () => req.destroy(new Error('timeout')));
        req.on('error', reject);
      });
      const page = targets.find((t) => t.type === 'page' && /^http:\/\/127\.0\.0\.1:\d+\//.test(t.url || ''));
      if (page?.webSocketDebuggerUrl) {
        const ok = await new Promise((resolve) => {
          const ws = new WebSocket(page.webSocketDebuggerUrl);
          const t = setTimeout(() => { try { ws.close(); } catch {} resolve(false); }, 1500);
          ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { returnByValue: true, expression: 'Boolean(window.__agPrism && document.documentElement.getAttribute("data-ag-cs-style")==="1")' } }));
          ws.onmessage = (ev) => { clearTimeout(t); const j = JSON.parse(ev.data); try { ws.close(); } catch {} resolve(Boolean(j.result?.result?.value)); };
          ws.onerror = () => { clearTimeout(t); resolve(false); };
        });
        if (ok) return { ok: true, port };
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  return { ok: false, port };
}

function findCompetingDaemons(excludePid) {
  if (process.platform === 'win32') return [];
  try {
    const out = spawnSync('ps', ['-ax', '-o', 'pid=,command='], { encoding: 'utf8', timeout: 3000 });
    if (out.status !== 0 || !out.stdout) return [];
    const matches = [];
    for (const line of out.stdout.split(/\r?\n/)) {
      const m = /^\s*(\d+)\s+(.*)$/.exec(line);
      if (!m) continue;
      const pid = Number(m[1]);
      const cmd = m[2];
      if (!pid || pid === process.pid || pid === excludePid) continue;
      if (/(?:sidecars[\\/])?daemon[\\/]main\.mjs\b/.test(cmd)) {
        matches.push({ pid, cmd: cmd.slice(0, 120) });
      }
    }
    return matches;
  } catch {
    return [];
  }
}

const noWait = process.argv.includes('--no-wait');
const force = process.argv.includes('--force');
const recordedPid = readAlivePid();
if (!force) {
  const competing = findCompetingDaemons(recordedPid);
  if (competing.length > 0) {
    console.error('[daemon:reload] Refusing to start a duplicate daemon; another daemon/main.mjs is already running:');
    for (const c of competing) console.error(`  - PID ${c.pid}: ${c.cmd}`);
    console.error('[daemon:reload] Use `npm run install:plugin` to sync the installed plugin safely, or pass --force to override.');
    process.exit(1);
  }
}
const stoppedPid = await stopExistingDaemon();
if (stoppedPid) console.log(`[daemon:reload] Stopped PID ${stoppedPid}`);

const removeRes = spawnSync(process.execPath, [path.join(ROOT, 'remove.js')], { cwd: ROOT, stdio: 'inherit', windowsHide: true });
if (removeRes.status !== 0) {
  console.warn(`[daemon:reload] remove.js exited with code ${removeRes.status}`);
}

const child = spawn(process.execPath, ['--max-old-space-size=768', path.join(ROOT, 'sidecars', 'daemon', 'main.mjs')], {
  cwd: ROOT,
  detached: true,
  stdio: 'ignore',
  windowsHide: true,
});
child.unref();
console.log(`[daemon:reload] Started daemon PID ${child.pid}`);

if (!noWait) {
  const status = await waitForInject();
  console.log(status.ok ? `[daemon:reload] Live inject verified (CDP ${status.port})` : `[daemon:reload] Daemon started; CDP inject not detected yet (port ${status.port})`);
}
