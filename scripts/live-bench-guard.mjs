#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url);
const LOCK_FILE = 'guard.json';
const POLL_MS = 200;
const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'];

class GuardError extends Error {
  constructor(message, exitCode = 2) {
    super(message);
    this.exitCode = exitCode;
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function defaultStateDir() {
  const owner = typeof process.getuid === 'function' ? process.getuid() : os.userInfo().username;
  return path.join(os.tmpdir(), `obsidian-prism-live-bench-${owner}`);
}

function ensureStateDir(dir) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const info = fs.lstatSync(dir);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new GuardError(`benchmark state path is not a private directory: ${dir}`);
}

function lockPath(dir) {
  return path.join(dir, LOCK_FILE);
}

function loadState(dir) {
  let text;
  try {
    text = fs.readFileSync(lockPath(dir), 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
  try {
    const state = JSON.parse(text);
    const validPid = (pid) => Number.isSafeInteger(pid) && pid > 1;
    const validTargets = Array.isArray(state.targets) && state.targets.every((target) => (
      target && validPid(target.pid)
      && typeof target.label === 'string'
      && typeof target.start === 'string'
    ));
    const validWorker = Array.isArray(state.worker) && state.worker.every((part) => typeof part === 'string');
    const validPhase = state.phase === undefined || ['starting', 'pausing', 'running'].includes(state.phase);
    const validWorkerPid = state.workerPid === undefined || validPid(state.workerPid);
    if (
      !state || state.version !== 1 || !validPid(state.ownerPid)
      || (state.ownerStart !== undefined && typeof state.ownerStart !== 'string')
      || (state.targets !== undefined && !validTargets)
      || (state.worker !== undefined && !validWorker)
      || (state.workerStart !== undefined && typeof state.workerStart !== 'string')
      || !validPhase || !validWorkerPid
    ) throw new Error('invalid schema');
    return state;
  } catch {
    throw new GuardError(`cannot parse benchmark state ${lockPath(dir)}; inspect it before retrying`);
  }
}

function writeStateAtomic(dir, state) {
  const next = `${lockPath(dir)}.${process.pid}.tmp`;
  fs.writeFileSync(next, JSON.stringify(state, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(next, lockPath(dir));
}

function acquireLock(dir, state) {
  ensureStateDir(dir);
  let fd;
  try {
    fd = fs.openSync(lockPath(dir), 'wx', 0o600);
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  }
  try {
    fs.writeFileSync(fd, JSON.stringify(state, null, 2) + '\n');
  } finally {
    fs.closeSync(fd);
  }
  return true;
}

function releaseLock(dir) {
  try {
    fs.unlinkSync(lockPath(dir));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function processExists(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 1) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

function processInfo(pid) {
  if (!processExists(pid)) return null;
  const result = spawnSync('ps', ['-o', 'stat=', '-o', 'lstart=', '-p', String(pid)], {
    encoding: 'utf8',
    timeout: 3000,
  });
  if (result.status !== 0) return null;
  const line = result.stdout.trim().split(/\r?\n/)[0]?.trim();
  if (!line) return null;
  const [state, ...start] = line.split(/\s+/);
  return { pid, state, start: start.join(' '), stopped: state.includes('T') };
}

function processCommand(pid) {
  if (!processExists(pid)) return '';
  const result = spawnSync('ps', ['-o', 'command=', '-p', String(pid)], {
    encoding: 'utf8',
    timeout: 3000,
  });
  return result.status === 0 ? result.stdout.trim() : '';
}

export function matchesDefaultTarget(kind, command) {
  const normalized = String(command || '').replace(/\\/g, '/');
  if (kind === 'daemon') {
    return normalized.includes('register_loader.js') && normalized.includes('daemon/main.mjs');
  }
  if (kind === 'watcher') {
    return normalized.includes('obsidian-prism-watcher') && normalized.includes('--watch');
  }
  return false;
}

function ownerAlive(state) {
  if (!processExists(state.ownerPid)) return false;
  if (!state.ownerStart) return true;
  const current = processInfo(state.ownerPid);
  return current ? current.start === state.ownerStart : true;
}

function readPidFile(file, label) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8').trim();
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw new GuardError(`cannot read ${label} PID file: ${file}`);
  }
  if (!raw) return null;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = raw;
  }
  const pid = Number(typeof parsed === 'object' && parsed ? parsed.pid : parsed);
  if (!Number.isSafeInteger(pid) || pid <= 1) throw new GuardError(`invalid PID in ${label} PID file: ${file}`);
  return { pid, label, source: file };
}

function defaultPidFiles() {
  const home = os.homedir();
  const entries = [{
    label: 'daemon',
    kind: 'daemon',
    file: path.join(home, '.gemini', 'config', 'plugins', 'obsidian-prism', '.daemon.pid'),
  }];
  if (process.platform === 'darwin') {
    entries.push({
      label: 'watcher',
      kind: 'watcher',
      file: path.join(home, 'Library', 'Application Support', 'obsidian-prism', '.watch.pid'),
    });
  }
  return entries;
}

function parseGuardArgs(args) {
  const options = { stateDir: defaultStateDir(), pids: [], pidFiles: [], noDefaultPids: false, json: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--state-dir') {
      const dir = args[++i];
      if (!dir) throw new GuardError('--state-dir requires a path');
      options.stateDir = path.resolve(dir);
    }
    else if (arg === '--pid') {
      const pid = Number(args[++i]);
      if (!Number.isSafeInteger(pid) || pid <= 1) throw new GuardError('--pid requires a positive process ID');
      options.pids.push(pid);
    } else if (arg === '--pid-file') {
      const file = args[++i];
      if (!file) throw new GuardError('--pid-file requires a path');
      options.pidFiles.push(path.resolve(file));
    } else if (arg === '--no-default-pids') options.noDefaultPids = true;
    else if (arg === '--json') options.json = true;
    else throw new GuardError(`unknown guard option: ${arg}`);
  }
  if (!options.stateDir) throw new GuardError('--state-dir requires a path');
  return options;
}

function resolveTargets(options) {
  if (process.platform === 'win32') throw new GuardError('live benchmark pause/resume requires a POSIX platform', 2);
  const candidates = options.pids.map((pid) => ({ pid, label: `pid ${pid}` }));
  for (const file of options.pidFiles) {
    const entry = readPidFile(file, path.basename(file));
    if (entry) candidates.push(entry);
  }
  if (!options.noDefaultPids) {
    for (const entry of defaultPidFiles()) {
      const found = readPidFile(entry.file, entry.label);
      if (found) candidates.push({ ...found, kind: entry.kind });
    }
  }
  const unique = new Map();
  for (const entry of candidates) {
    if (entry.pid === process.pid || entry.pid === process.ppid) throw new GuardError(`refusing to pause the benchmark runner: ${entry.pid}`);
    if (!unique.has(entry.pid)) unique.set(entry.pid, entry);
  }
  if (!unique.size) throw new GuardError('no background PIDs found; pass --pid or --pid-file');
  return [...unique.values()].map((entry) => {
    const current = processInfo(entry.pid);
    if (!current) throw new GuardError(`${entry.label} process ${entry.pid} is not running`);
    if (current.stopped) throw new GuardError(`${entry.label} process ${entry.pid} is already stopped; run status/resume before measuring`);
    if (entry.kind) {
      const command = processCommand(entry.pid);
      if (!matchesDefaultTarget(entry.kind, command)) {
        throw new GuardError(`refusing to pause ${entry.label} PID ${entry.pid}: its command does not match the installed Prism process`);
      }
    }
    return { ...entry, start: current.start };
  });
}

function sameTarget(target) {
  const current = processInfo(target.pid);
  return current && current.start === target.start ? current : null;
}

function resumeTargets(targets = []) {
  const resumed = [];
  const skipped = [];
  for (const target of targets) {
    const current = sameTarget(target);
    if (!current) {
      skipped.push(target.pid);
      continue;
    }
    try {
      process.kill(target.pid, 'SIGCONT');
      resumed.push(target.pid);
    } catch {
      skipped.push(target.pid);
    }
  }
  return { resumed, skipped };
}

function signalWorker(pid, signal, allowLeaderFallback = true) {
  if (!pid) return false;
  if (process.platform !== 'win32') {
    try {
      process.kill(-pid, signal);
      return true;
    } catch {}
  }
  if (!allowLeaderFallback) return false;
  try {
    process.kill(pid, signal);
    return true;
  } catch {
    return false;
  }
}

async function stopOrphanWorker(state) {
  if (!state.workerPid) return;
  const target = { pid: state.workerPid, start: state.workerStart };
  if (!sameTarget(target)) return;
  signalWorker(state.workerPid, 'SIGTERM');
  await wait(300);
  signalWorker(state.workerPid, 'SIGKILL', Boolean(sameTarget(target)));
}

async function watchdogLoop(dir) {
  for (;;) {
    let state;
    try {
      state = loadState(dir);
    } catch {
      await wait(POLL_MS);
      continue;
    }
    if (!state || state.phase === 'released') return;
    if (!ownerAlive(state)) {
      await stopOrphanWorker(state);
      resumeTargets(state.targets);
      releaseLock(dir);
      return;
    }
    await wait(POLL_MS);
  }
}

function startWatchdog(dir) {
  const child = spawn(process.execPath, [SELF, '_watchdog', dir], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.unref();
  return child;
}

function stopWatchdog(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  try {
    child.kill('SIGTERM');
  } catch {}
}

function formatStatus(state) {
  if (!state) return { state: 'idle', targets: [] };
  return {
    state: ownerAlive(state) ? state.phase || 'running' : 'owner-gone',
    ownerPid: state.ownerPid,
    worker: state.worker,
    targets: (state.targets || []).map((target) => {
      const current = sameTarget(target);
      return { pid: target.pid, label: target.label, state: current?.state || 'gone' };
    }),
  };
}

async function runGuarded(options, workerArgs) {
  if (process.platform === 'win32') throw new GuardError('live benchmark pause/resume requires a POSIX platform', 2);
  if (!workerArgs.length) throw new GuardError('run requires a worker after --');
  const dir = options.stateDir;
  const selfInfo = processInfo(process.pid);
  if (!selfInfo) throw new GuardError('cannot identify the benchmark runner process');
  const baseState = {
    version: 1,
    ownerPid: process.pid,
    ownerStart: selfInfo.start,
    startedAt: new Date().toISOString(),
    worker: workerArgs,
    phase: 'starting',
    targets: [],
  };
  if (!acquireLock(dir, baseState)) {
    await wait(500);
    if (fs.existsSync(lockPath(dir))) throw new GuardError(`another live benchmark owns ${lockPath(dir)}; run status or resume first`);
    if (!acquireLock(dir, baseState)) throw new GuardError(`another live benchmark owns ${lockPath(dir)}`);
  }

  let state = baseState;
  let watchdog = null;
  let worker = null;
  let workerError = null;
  let signalName = null;
  let signalTimer = null;
  const signalHandlers = new Map();
  try {
    state = { ...state, phase: 'pausing', targets: resolveTargets(options) };
    writeStateAtomic(dir, state);
    watchdog = startWatchdog(dir);
    for (const target of state.targets) {
      if (!sameTarget(target)) throw new GuardError(`${target.label} process changed before pause: ${target.pid}`);
      process.kill(target.pid, 'SIGSTOP');
    }
    state = { ...state, phase: 'running' };
    writeStateAtomic(dir, state);

    worker = spawn(workerArgs[0], workerArgs.slice(1), {
      detached: true,
      stdio: 'inherit',
      env: { ...process.env, PRISM_BENCH_SUPERVISED: '1', PRISM_BENCH_STATE_DIR: dir },
      windowsHide: true,
    });
    const workerInfo = processInfo(worker.pid);
    state = { ...state, workerPid: worker.pid, workerStart: workerInfo?.start || '' };
    writeStateAtomic(dir, state);
    for (const sig of SIGNALS) {
      const handler = () => {
        signalName = sig;
        if (worker && worker.exitCode === null && worker.signalCode === null) signalWorker(worker.pid, 'SIGTERM');
        signalTimer ||= setTimeout(() => {
          if (worker && worker.exitCode === null && worker.signalCode === null) signalWorker(worker.pid, 'SIGKILL');
        }, 1500);
      };
      signalHandlers.set(sig, handler);
      process.on(sig, handler);
    }
    const result = await new Promise((resolve) => {
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };
      worker.once('error', (error) => {
        workerError = error;
        finish({ code: 127, signal: null });
      });
      worker.once('close', (code, signal) => finish({ code, signal }));
    });
    if (workerError) throw new GuardError(`cannot start benchmark worker: ${workerError.message}`, 127);
    if (signalName) return 128 + (os.constants.signals[signalName] || 1);
    if (result.signal) return 128 + (os.constants.signals[result.signal] || 1);
    return result.code ?? 1;
  } finally {
    if (signalTimer) clearTimeout(signalTimer);
    for (const [sig, handler] of signalHandlers) process.removeListener(sig, handler);
    if (worker && worker.exitCode === null && worker.signalCode === null) {
      signalWorker(worker.pid, 'SIGTERM');
      await wait(300);
      if (worker.exitCode === null && worker.signalCode === null) {
        signalWorker(worker.pid, 'SIGKILL');
      }
    }
    resumeTargets(state.targets);
    try {
      releaseLock(dir);
    } catch {}
    stopWatchdog(watchdog);
  }
}

function statusCommand(options) {
  const state = loadState(options.stateDir);
  const result = formatStatus(state);
  if (options.json) {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    return 0;
  }
  if (result.state === 'idle') {
    process.stdout.write('live benchmark: idle\n');
    return 0;
  }
  process.stdout.write(`live benchmark: ${result.state} (runner ${result.ownerPid})\n`);
  for (const target of result.targets) process.stdout.write(`  ${target.label} pid ${target.pid}: ${target.state}\n`);
  return 0;
}

async function resumeCommand(options) {
  const state = loadState(options.stateDir);
  if (!state) {
    process.stdout.write('live benchmark: idle; nothing to resume\n');
    return 0;
  }
  if (ownerAlive(state)) throw new GuardError(`benchmark runner ${state.ownerPid} is still active; stop it before resuming`, 3);
  await stopOrphanWorker(state);
  const result = resumeTargets(state.targets);
  releaseLock(options.stateDir);
  process.stdout.write(`resumed ${result.resumed.length} process(es)${result.skipped.length ? `; ${result.skipped.length} gone or changed PID skipped` : ''}\n`);
  return 0;
}

async function holdCommand(args) {
  const at = args.indexOf('--duration');
  const duration = at >= 0 ? Math.max(1, Number(args[at + 1]) || 30000) : 30000;
  const timer = setTimeout(() => process.exit(0), duration);
  const stop = () => {
    clearTimeout(timer);
    process.exit(0);
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

function printHelp() {
  process.stdout.write([
    'Obsidian Prism live benchmark guard',
    '',
    'Usage:',
    '  node scripts/live-bench-guard.mjs run [options] -- <worker> [args...]',
    '  node scripts/live-bench-guard.mjs status [--json] [--state-dir <dir>]',
    '  node scripts/live-bench-guard.mjs resume [--state-dir <dir>]',
    '',
    'The run command takes an exclusive lock, pauses only the installed Prism',
    'daemon/watcher, and resumes the same verified processes on every exit path.',
    'A detached watchdog performs the same recovery if the runner is killed.',
    'Workers receive PRISM_BENCH_SUPERVISED=1 and must not pause or resume the',
    'background processes themselves.',
    '',
    'Options for run:',
    '  --state-dir <dir>    lock and recovery state (default: per-user temp dir)',
    '  --pid <pid>          pause an explicit background process (repeatable)',
    '  --pid-file <file>    read a PID or {"pid": n} from a file (repeatable)',
    '  --no-default-pids    use only explicit PIDs/files',
    '',
  ].join('\n'));
}

async function main(argv) {
  const command = argv[0] || '--help';
  if ((command === 'run' || command === 'resume') && process.env.PRISM_BENCH_SUPERVISED === '1') {
    throw new GuardError('a supervised benchmark worker cannot pause or resume background processes', 2);
  }
  if (command === '--help' || command === '-h' || command === 'help') {
    printHelp();
    return 0;
  }
  if (command === '_watchdog') {
    await watchdogLoop(path.resolve(argv[1] || ''));
    return 0;
  }
  if (command === '_hold') {
    await holdCommand(argv.slice(1));
    return 0;
  }
  if (command === 'status') return statusCommand(parseGuardArgs(argv.slice(1)));
  if (command === 'resume') return await resumeCommand(parseGuardArgs(argv.slice(1)));
  if (command === 'run') {
    const rest = argv.slice(1);
    const split = rest.indexOf('--');
    if (split < 0) throw new GuardError('run requires -- before the worker command');
    return await runGuarded(parseGuardArgs(rest.slice(0, split)), rest.slice(split + 1));
  }
  throw new GuardError(`unknown command: ${command}`);
}

if (path.resolve(process.argv[1] || '') === path.resolve(SELF)) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`[live-bench-guard] ${error.message}\n`);
    process.exitCode = error instanceof GuardError ? error.exitCode : 1;
  }
}

export { GuardError, parseGuardArgs, processInfo, resolveTargets, resumeTargets };
