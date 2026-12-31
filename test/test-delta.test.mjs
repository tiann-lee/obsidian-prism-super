import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { compareFailures, deltaExitCode, parseTap, redactPaths } from '../scripts/test-delta.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'scripts', 'test-delta.mjs');

function tapFor(failures = [], { complete = true } = {}) {
  const lines = ['TAP version 13'];
  failures.forEach((failure, index) => {
    lines.push(`not ok ${index + 1} - ${failure}`);
    lines.push('  ---');
    lines.push('  duration_ms: 1');
    lines.push(`  location: '/repo/${failure}.test.mjs:${index + 4}:1'`);
    lines.push("  failureType: 'testCodeFailure'");
    lines.push('  error: |-');
    lines.push(`    failure ${index + 1}`);
    lines.push('  ...');
  });
  if (complete) {
    lines.push('1..1');
    lines.push(`# tests ${failures.length || 1}`);
    lines.push('# pass 0');
    lines.push(`# fail ${failures.length}`);
    lines.push('# cancelled 0');
    lines.push('# skipped 0');
  }
  return lines.join('\n') + '\n';
}

function runDelta(args, env = process.env) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: ROOT,
    env,
    encoding: 'utf8',
  });
}

test('TAP parser retains failure names, source locations, and summary counts', () => {
  const parsed = parseTap(tapFor(['known failure']));
  assert.equal(parsed.complete, true);
  assert.deepEqual(parsed.counts, { tests: 1, pass: 0, fail: 1, cancelled: 0, skipped: 0 });
  assert.deepEqual(parsed.failures, [{
    name: 'known failure',
    detail: 'failure 1',
    type: 'testCodeFailure',
    location: '/repo/known failure.test.mjs:4:1',
  }]);
});

test('failure comparison separates new, fixed, and still-known failures', () => {
  const result = compareFailures(
    [{ name: 'known-a' }, { name: 'fixed-b' }, { name: 'known-c' }],
    [{ name: 'known-a' }, { name: 'new-d' }, { name: 'known-c' }],
  );
  assert.deepEqual(result.newFailures.map((entry) => entry.name), ['new-d']);
  assert.deepEqual(result.resolved, ['fixed-b']);
  assert.deepEqual(result.knownPersisting, ['known-a', 'known-c']);
});

test('delta exit policy ignores a red suite only when every failure is already known', () => {
  assert.equal(deltaExitCode({ complete: true, newFailures: [], suiteCode: 1 }), 0);
  assert.equal(deltaExitCode({
    complete: true,
    newFailures: [{ name: 'new failure' }],
    suiteCode: 1,
  }), 1);
  assert.equal(deltaExitCode({ complete: false, newFailures: [], suiteCode: 0 }), 1);
  assert.equal(deltaExitCode({ complete: false, newFailures: [], suiteCode: 7 }), 7);
});

test('reported benchmark paths use repository and home placeholders', () => {
  assert.equal(redactPaths(`${ROOT}/test/example.test.mjs`), '<REPO>/test/example.test.mjs');
  assert.equal(redactPaths({ nested: [`${ROOT}/docs/PERFORMANCE.md`] }).nested[0], '<REPO>/docs/PERFORMANCE.md');
});

test('test delta CLI distinguishes known failures, new failures, and incomplete TAP', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-test-delta-'));
  try {
    const baseline = path.join(dir, 'baseline.json');
    const knownLog = path.join(dir, 'known.tap');
    const newLog = path.join(dir, 'new.tap');
    const incompleteLog = path.join(dir, 'incomplete.tap');
    fs.writeFileSync(baseline, JSON.stringify({
      recordedAt: '2026-12-31',
      commit: 'test',
      knownFailures: [{ name: 'known failure' }],
    }));
    fs.writeFileSync(knownLog, tapFor(['known failure']));
    fs.writeFileSync(newLog, tapFor(['known failure', 'new failure']));
    fs.writeFileSync(incompleteLog, tapFor(['known failure'], { complete: false }));

    const known = runDelta(['--baseline', baseline, '--log', knownLog, '--json']);
    assert.equal(known.status, 0, known.stderr);
    const knownReport = JSON.parse(known.stdout);
    assert.equal(knownReport.newFailures.length, 0);
    assert.deepEqual(knownReport.knownPersisting, ['known failure']);

    const added = runDelta(['--baseline', baseline, '--log', newLog]);
    assert.equal(added.status, 1);
    assert.match(added.stdout, /NEW\s+new failure/);

    const incomplete = runDelta(['--baseline', baseline, '--log', incompleteLog]);
    assert.equal(incomplete.status, 1);
    assert.match(incomplete.stderr, /TAP output is incomplete/);

    const missingValue = runDelta(['--baseline', baseline, '--log']);
    assert.equal(missingValue.status, 2);
    assert.match(missingValue.stderr, /--log requires a path/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
