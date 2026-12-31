import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { inspectToolchains, unavailableReason } from '../scripts/toolchain-doctor.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'scripts', 'toolchain-doctor.mjs');

function successfulMacCommands(command, args) {
  if (command === 'git') return { ok: true, detail: 'git version 2.50.0' };
  if (command === 'xcrun' && args[0] === '--find') return { ok: true, detail: args[1] };
  if (command === 'xcrun' && args[0] === '--show-sdk-path') {
    return { ok: true, detail: '/Applications/Xcode.app/SDKs/MacOSX.sdk' };
  }
  return { ok: false, detail: 'unexpected command' };
}

test('macOS inspection reports command line tools and withholds a universal-build claim when probes are disabled', () => {
  const report = inspectToolchains({
    platform: 'darwin',
    arch: 'arm64',
    nodeVersion: '22.10.0',
    compileProbes: false,
    runCommand: successfulMacCommands,
  });
  assert.equal(report.node.supported, true);
  assert.equal(report.git.available, true);
  assert.equal(report.macos.available, true);
  assert.equal(report.macos.tools.macosSdk.detail, 'MacOSX.sdk');
  assert.equal(report.macos.universalBuildAvailable, false);
  assert.match(unavailableReason(report, 'macos'), /allow compile probes/);
  assert.equal(report.windows.compileAvailable, false);
});

test('macOS inspection names the architecture probe that failed', () => {
  const report = {
    macos: {
      available: true,
      universalBuildAvailable: false,
      targets: {
        arm64Macos11: { ok: true, detail: 'compiled and linked' },
        x86_64Macos11: { ok: false, detail: 'libswiftCompatibilityConcurrency.a is missing' },
      },
    },
  };
  assert.match(unavailableReason(report, 'macos'), /x86_64Macos11:.*libswiftCompatibilityConcurrency/);
});

test('Windows inspection runs a compile probe without claiming signed release coverage', () => {
  const windir = 'C:\\Windows';
  const csc = path.join(windir, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');
  const report = inspectToolchains({
    platform: 'win32',
    arch: 'x64',
    env: { WINDIR: windir },
    exists: (file) => file === csc,
    compileCSharpProbe: (candidate) => {
      assert.equal(candidate, csc);
      return { ok: true, detail: 'compiled probe' };
    },
    runCommand: (command) => command === 'git'
      ? { ok: true, detail: 'git version 2.50.0' }
      : { ok: true, detail: '8.0.100' },
  });
  assert.equal(report.windows.compileAvailable, true);
  assert.equal(report.windows.csc, 'v4.0.30319/csc.exe');
  assert.match(report.windows.signing, /SignPath steps run in release workflow/);
  assert.equal(unavailableReason(report, 'windows'), null);

  const missing = inspectToolchains({
    platform: 'win32',
    arch: 'x64',
    env: { WINDIR: windir },
    exists: () => false,
    runCommand: (command) => command === 'git'
      ? { ok: true, detail: 'git version 2.50.0' }
      : { ok: false, detail: 'dotnet not found' },
  });
  assert.equal(missing.windows.compileAvailable, false);
  assert.match(unavailableReason(missing, 'windows'), /csc\.exe.*not found/);

  const broken = inspectToolchains({
    platform: 'win32',
    arch: 'x64',
    env: { WINDIR: windir },
    exists: (file) => file === csc,
    compileCSharpProbe: () => ({ ok: false, detail: 'reference assembly missing' }),
    runCommand: (command) => command === 'git'
      ? { ok: true, detail: 'git version 2.50.0' }
      : { ok: true, detail: '8.0.100' },
  });
  assert.equal(broken.windows.compilerFound, true);
  assert.equal(broken.windows.compileAvailable, false);
  assert.match(unavailableReason(broken, 'windows'), /compile probe failed.*reference assembly missing/);
});

test('toolchain doctor CLI emits JSON and help without compiling when probes are disabled', () => {
  const help = spawnSync(process.execPath, [SCRIPT, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /--no-compile-probe/);

  const report = spawnSync(process.execPath, [SCRIPT, '--json', '--no-compile-probe'], {
    encoding: 'utf8',
    timeout: 15000,
  });
  assert.equal(report.status, 0, report.stderr);
  const parsed = JSON.parse(report.stdout);
  assert.equal(parsed.node.supported, true);
  assert.equal(parsed.liveHostChecks.status, 'not run by doctor');
});
