import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { matchesDefaultTarget, parseGuardArgs, processInfo } from '../scripts/live-bench-guard.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'scripts', 'live-bench-guard.mjs');
const POSIX_ONLY = { skip: process.platform === 'win32' };

function startNode(args, env = process.env) {
  const child = spawn(process.execPath, [SCRIPT, ...args], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env,
    windowsHide: true,
  });
  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  child.done = new Promise((resolve) => {
    child.once('close', (code, signal) => resolve({ code, signal }));
  });
  Object.defineProperty(child, 'errorText', { get: () => stderr });
  return child;
}

async function eventually(read, label, timeoutMs = 7000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = read();
    if (value) return value;
    if (Date.now() >= deadline) throw new Error(`timed out waiting for ${label}`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

function readState(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, 'guard.json'), 'utf8'));
  } catch {
    return null;
  }
}

function killQuietly(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  try {
    child.kill('SIGKILL');
  } catch {}
}

test('live benchmark guard holds one lock, pauses and resumes an explicit target, and exposes status', POSIX_ONLY, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-live-bench-guard-'));
  let target;
  let runner;
  try {
    target = startNode(['_hold', '--duration', '30000']);
    await eventually(() => processInfo(target.pid), 'dummy target startup');
    runner = startNode([
      'run', '--state-dir', dir, '--no-default-pids', '--pid', String(target.pid), '--',
      process.execPath, SCRIPT, '_hold', '--duration', '1600',
    ]);
    const running = await eventually(() => {
      const state = readState(dir);
      return state?.phase === 'running' && state.workerPid ? state : null;
    }, 'guard pause');
    assert.equal(running.ownerPid, runner.pid);
    assert.equal(running.targets[0].pid, target.pid);
    assert.equal(processInfo(target.pid)?.stopped, true, 'the target receives SIGSTOP');

    const status = spawnSync(process.execPath, [SCRIPT, 'status', '--state-dir', dir, '--json'], { encoding: 'utf8' });
    assert.equal(status.status, 0, status.stderr);
    const snapshot = JSON.parse(status.stdout);
    assert.equal(snapshot.state, 'running');
    assert.equal(snapshot.targets[0].pid, target.pid);
    assert.match(snapshot.targets[0].state, /T/);

    const activeResume = spawnSync(process.execPath, [SCRIPT, 'resume', '--state-dir', dir], { encoding: 'utf8' });
    assert.equal(activeResume.status, 3, 'manual resume refuses to race the active runner');
    assert.match(activeResume.stderr, /still active/);

    const second = spawnSync(process.execPath, [
      SCRIPT, 'run', '--state-dir', dir, '--no-default-pids', '--pid', String(target.pid), '--',
      process.execPath, SCRIPT, '_hold', '--duration', '50',
    ], { encoding: 'utf8' });
    assert.equal(second.status, 2, 'a second run cannot share the guard lock');
    assert.match(second.stderr, /another live benchmark/);

    const result = await runner.done;
    assert.equal(result.code, 0);
    await eventually(() => processInfo(target.pid)?.stopped === false && !fs.existsSync(path.join(dir, 'guard.json')), 'resume after worker exit');
    const idle = spawnSync(process.execPath, [SCRIPT, 'status', '--state-dir', dir, '--json'], { encoding: 'utf8' });
    assert.equal(JSON.parse(idle.stdout).state, 'idle');
  } finally {
    killQuietly(runner);
    killQuietly(target);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('live benchmark watchdog resumes a stopped target and terminates the worker if the runner is killed', POSIX_ONLY, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-live-bench-crash-'));
  const childPidFile = path.join(dir, 'worker-child.pid');
  let target;
  let runner;
  let workerChildPid = 0;
  try {
    target = startNode(['_hold', '--duration', '30000']);
    await eventually(() => processInfo(target.pid), 'dummy target startup');
    const workerSource = `
      const fs = require('node:fs');
      const { spawn } = require('node:child_process');
      const child = spawn(process.execPath, [
        '-e', 'process.on("SIGTERM", () => {}); setInterval(() => {}, 1000)',
      ], { stdio: 'ignore' });
      fs.writeFileSync(process.env.PRISM_TEST_CHILD_PID_FILE, String(child.pid));
      setInterval(() => {}, 1000);
    `;
    runner = startNode([
      'run', '--state-dir', dir, '--no-default-pids', '--pid', String(target.pid), '--',
      process.execPath, '-e', workerSource,
    ], { ...process.env, PRISM_TEST_CHILD_PID_FILE: childPidFile });
    const running = await eventually(() => {
      const state = readState(dir);
      return state?.phase === 'running' && state.workerPid ? state : null;
    }, 'guard pause');
    await eventually(() => processInfo(target.pid)?.stopped === true, 'target SIGSTOP');
    assert.ok(processInfo(running.workerPid), 'worker is running before the crash');
    workerChildPid = await eventually(() => {
      try {
        return Number(fs.readFileSync(childPidFile, 'utf8')) || 0;
      } catch {
        return 0;
      }
    }, 'worker child startup');
    assert.ok(processInfo(workerChildPid), 'worker child is running before the crash');

    process.kill(runner.pid, 'SIGKILL');
    const result = await runner.done;
    assert.equal(result.signal, 'SIGKILL');
    await eventually(
      () => processInfo(target.pid)?.stopped === false
        && !processInfo(running.workerPid)
        && !processInfo(workerChildPid)
        && !fs.existsSync(path.join(dir, 'guard.json')),
      'watchdog recovery',
    );
    assert.equal(processInfo(target.pid)?.stopped, false);
    assert.equal(processInfo(running.workerPid), null);
    assert.equal(processInfo(workerChildPid), null);
  } finally {
    killQuietly(runner);
    killQuietly(target);
    if (workerChildPid) {
      try {
        process.kill(workerChildPid, 'SIGKILL');
      } catch {}
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('live benchmark guard rejects missing option values and nested control from a supervised worker', () => {
  assert.throws(() => parseGuardArgs(['--state-dir']), /--state-dir requires a path/);
  const nested = spawnSync(process.execPath, [SCRIPT, 'resume', '--state-dir', os.tmpdir()], {
    encoding: 'utf8',
    env: { ...process.env, PRISM_BENCH_SUPERVISED: '1' },
  });
  assert.equal(nested.status, 2);
  assert.match(nested.stderr, /supervised benchmark worker cannot pause or resume/);
});

test('default PID files require an installed Prism command before the process can be paused', () => {
  assert.equal(
    matchesDefaultTarget(
      'daemon',
      '/usr/bin/node /plugin/sidecar_sdk/register_loader.js ../daemon/main.mjs',
    ),
    true,
  );
  assert.equal(
    matchesDefaultTarget(
      'watcher',
      '/Users/example/Library/Application Support/obsidian-prism/obsidian-prism-watcher --watch --dir /tmp/state',
    ),
    true,
  );
  assert.equal(matchesDefaultTarget('daemon', '/usr/bin/node unrelated-service.js'), false);
  assert.equal(matchesDefaultTarget('watcher', '/bin/sleep 9999'), false);
});

test('manual resume recovers a verified stopped target after the recorded runner has died', POSIX_ONLY, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-live-bench-resume-'));
  let target;
  let staleOwner;
  try {
    target = startNode(['_hold', '--duration', '30000']);
    staleOwner = startNode(['_hold', '--duration', '30000']);
    await eventually(() => processInfo(target.pid), 'resume target startup');
    await eventually(() => processInfo(staleOwner.pid), 'stale owner startup');
    process.kill(target.pid, 'SIGSTOP');
    await eventually(() => processInfo(target.pid)?.stopped, 'target stop');
    const targetInfo = processInfo(target.pid);

    const stalePid = staleOwner.pid;
    process.kill(stalePid, 'SIGKILL');
    await staleOwner.done;
    await eventually(() => processInfo(stalePid) === null, 'stale owner exit');
    fs.writeFileSync(path.join(dir, 'guard.json'), JSON.stringify({
      version: 1,
      ownerPid: stalePid,
      ownerStart: '',
      phase: 'running',
      targets: [{ pid: target.pid, label: 'manual resume target', start: targetInfo.start }],
    }));

    const resumed = spawnSync(process.execPath, [SCRIPT, 'resume', '--state-dir', dir], { encoding: 'utf8' });
    assert.equal(resumed.status, 0, resumed.stderr);
    assert.match(resumed.stdout, /resumed 1 process/);
    await eventually(() => processInfo(target.pid)?.stopped === false, 'manual resume');
    assert.equal(fs.existsSync(path.join(dir, 'guard.json')), false);
  } finally {
    killQuietly(target);
    killQuietly(staleOwner);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
