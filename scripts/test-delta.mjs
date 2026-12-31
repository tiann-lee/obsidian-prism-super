#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = path.join(ROOT, 'test', 'full-suite-baseline.json');

export function parseTap(text) {
  const failures = [];
  const counts = {};
  let current = null;
  for (const line of String(text).split(/\r?\n/)) {
    const failed = line.match(/^not ok \d+ - (.*)$/);
    if (failed) {
      current = { name: failed[1], detail: '', type: '', location: '' };
      failures.push(current);
      continue;
    }
    if (/^(?:ok \d+ - |not ok \d+ - )/.test(line)) {
      current = null;
      continue;
    }
    const count = line.match(/^# (tests|pass|fail|cancelled|skipped) (\d+)\s*$/);
    if (count) {
      counts[count[1]] = Number(count[2]);
      continue;
    }
    if (!current) continue;
    if (/^\s+failureType:/.test(line)) {
      current.type = line.replace(/^\s+failureType:\s*/, '').trim().replace(/^['"]|['"]$/g, '');
      continue;
    }
    if (/^\s+location:/.test(line)) {
      current.location = line.replace(/^\s+location:\s*/, '').trim().replace(/^['"]|['"]$/g, '');
      continue;
    }
    if (current.detail) continue;
    const error = line.match(/^\s+error: (.*)$/);
    if (error) {
      current.detail = error[1] === '|-' ? '' : error[1].trim();
      continue;
    }
    if (/^\s+[^-]/.test(line) && current.detail === '' && /^\s{4,}\S/.test(line) && !/^\s+(?:code|stack|name|expected|actual|operator):/.test(line)) {
      const value = line.trim();
      if (value && value !== '...' && value !== '---') current.detail = value;
    }
  }
  return {
    failures,
    counts,
    complete: Number.isFinite(counts.tests) && Number.isFinite(counts.pass) && Number.isFinite(counts.fail),
  };
}

export function compareFailures(baselineEntries, currentFailures) {
  const known = new Map((baselineEntries || []).map((entry) => [typeof entry === 'string' ? entry : entry.name, entry]));
  const current = new Map(currentFailures.map((entry) => [entry.name, entry]));
  return {
    newFailures: currentFailures.filter((entry) => !known.has(entry.name)),
    resolved: [...known.keys()].filter((name) => !current.has(name)).sort(),
    knownPersisting: [...current.keys()].filter((name) => known.has(name)).sort(),
  };
}

export function deltaExitCode({ complete, newFailures = [], suiteCode = 0 }) {
  if (!complete) return suiteCode || 1;
  if (newFailures.length) return 1;
  return 0;
}

export function redactPaths(value) {
  const replacements = new Map([
    [ROOT, '<REPO>'],
    [ROOT.replace(/\\/g, '/'), '<REPO>'],
    [os.homedir(), '<USER_HOME>'],
    [os.homedir().replace(/\\/g, '/'), '<USER_HOME>'],
  ]);
  const strings = [...replacements.entries()]
    .filter(([from]) => from)
    .sort(([left], [right]) => right.length - left.length);
  const visit = (item) => {
    if (typeof item === 'string') {
      let output = item;
      for (const [from, to] of strings) output = output.split(from).join(to);
      return output;
    }
    if (Array.isArray(item)) return item.map(visit);
    if (item && typeof item === 'object') {
      return Object.fromEntries(Object.entries(item).map(([key, child]) => [key, visit(child)]));
    }
    return item;
  };
  return visit(value);
}

function collectFullSuite() {
  const files = [];
  for (const dir of ['test', path.join('test', 'gates')]) {
    for (const name of fs.readdirSync(path.join(ROOT, dir)).sort()) {
      if (name.endsWith('.test.mjs')) files.push(path.join(dir, name));
    }
  }
  return files;
}

function runFullSuite(quiet) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [
      '--max-old-space-size=1536', '--test', '--test-concurrency=4', ...collectFullSuite(),
    ], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      if (!quiet) process.stdout.write(chunk);
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
      if (!quiet) process.stderr.write(chunk);
    });
    child.once('error', reject);
    child.once('close', (code, signal) => resolve({ stdout, stderr, code, signal }));
  });
}

function parseArgs(argv) {
  const options = { baseline: BASELINE, log: '', save: '', json: false, showKnown: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--baseline' || arg === '--log' || arg === '--save') {
      const value = argv[++i];
      if (!value) throw new Error(`${arg} requires a path`);
      options[arg.slice(2)] = path.resolve(value);
    }
    else if (arg === '--json') options.json = true;
    else if (arg === '--show-known') options.showKnown = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else throw new Error(`unknown option: ${arg}`);
  }
  return options;
}

async function main(argv) {
  const options = parseArgs(argv);
  if (options.help) {
    process.stdout.write([
      'Obsidian Prism full-suite delta reporter',
      '',
      '  node scripts/test-delta.mjs [--log <tap>] [--save <tap>] [--baseline <json>] [--json] [--show-known]',
      '',
      'With no --log, runs the same file set as npm test and reports only departures',
      'from the recorded baseline. Known failures remain failures; this command does',
      'not replace npm run test:gates or turn a red suite into a pass.',
      '',
    ].join('\n'));
    return 0;
  }
  const baseline = JSON.parse(fs.readFileSync(options.baseline, 'utf8'));
  if (!Array.isArray(baseline.knownFailures)) throw new Error('baseline must contain knownFailures[]');
  let output;
  let exitCode = 0;
  if (options.log) {
    output = fs.readFileSync(options.log, 'utf8');
  } else {
    const execution = await runFullSuite(options.json);
    output = execution.stdout;
    if (options.save) fs.writeFileSync(options.save, output);
    exitCode = execution.code ?? 1;
    if (execution.signal) throw new Error(`test process ended with ${execution.signal}`);
  }
  const tap = parseTap(output);
  const delta = compareFailures(baseline.knownFailures, tap.failures);
  const report = redactPaths({
    ...tap,
    ...delta,
    baseline: { path: options.baseline, recordedAt: baseline.recordedAt, commit: baseline.commit },
  });
  if (options.json) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  } else {
    const counts = report.counts;
    process.stdout.write(`\n[test-delta] tests=${counts.tests ?? '?'} pass=${counts.pass ?? '?'} fail=${counts.fail ?? '?'} cancelled=${counts.cancelled ?? 0} skipped=${counts.skipped ?? 0}\n`);
    process.stdout.write(`[test-delta] new=${report.newFailures.length} resolved=${report.resolved.length} known-persisting=${report.knownPersisting.length}\n`);
    for (const failure of report.newFailures) {
      process.stdout.write(`  NEW  ${failure.name}${failure.detail ? ` -- ${failure.detail}` : ''}\n`);
    }
    for (const name of report.resolved) process.stdout.write(`  FIXED  ${name}\n`);
    if (options.showKnown) for (const name of report.knownPersisting) process.stdout.write(`  KNOWN  ${name}\n`);
  }
  if (!tap.complete && !options.json) process.stderr.write('[test-delta] TAP output is incomplete; treating the run as failed\n');
  return deltaExitCode({ complete: tap.complete, newFailures: report.newFailures, suiteCode: exitCode });
}

if (path.resolve(process.argv[1] || '') === path.resolve(fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`[test-delta] ${error.message}\n`);
    process.exitCode = 2;
  }
}
