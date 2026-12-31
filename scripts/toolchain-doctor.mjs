#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url);

function run(command, args, timeout = 5000) {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout, windowsHide: true });
  return {
    ok: result.status === 0,
    detail: result.status === 0
      ? String(result.stdout || '').trim().split(/\r?\n/)[0] || 'available'
      : String(result.stderr || result.error?.message || 'unavailable').trim().split(/\r?\n/)[0],
  };
}

function inspectMacos(platform, runCommand) {
  if (platform !== 'darwin') {
    return { available: false, reason: 'requires macOS with Xcode Command Line Tools', tools: {}, targets: {} };
  }
  const tools = {};
  for (const name of ['swiftc', 'lipo', 'codesign', 'hdiutil']) {
    const found = runCommand('xcrun', ['--find', name]);
    tools[name] = { available: found.ok, detail: found.ok ? name : found.detail };
  }
  const sdk = runCommand('xcrun', ['--show-sdk-path', '--sdk', 'macosx']);
  tools.macosSdk = { available: sdk.ok, detail: sdk.ok ? path.basename(sdk.detail) : sdk.detail };
  return { available: Object.values(tools).every((tool) => tool.available), tools, targets: {} };
}

function compileSwiftTarget(target) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-toolchain-probe-'));
  try {
    const source = path.join(dir, 'main.swift');
    const output = path.join(dir, 'probe');
    fs.writeFileSync(source, 'print("prism-toolchain-probe")\n');
    const result = spawnSync('xcrun', [
      'swiftc', '-swift-version', '5', '-target', target, source, '-o', output,
    ], { encoding: 'utf8', timeout: 30000, windowsHide: true });
    return {
      ok: result.status === 0,
      detail: result.status === 0 ? 'compiled and linked' : String(result.stderr || result.error?.message || 'failed').trim().split(/\r?\n/).slice(0, 2).join(' | '),
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function compileCSharpProbe(csc) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-toolchain-probe-'));
  try {
    const source = path.join(dir, 'Probe.cs');
    const output = path.join(dir, 'Probe.exe');
    fs.writeFileSync(source, [
      'public static class PrismToolchainProbe {',
      '  public static int Main() { return 0; }',
      '}',
      '',
    ].join('\n'));
    const result = spawnSync(csc, [
      '/nologo', '/target:exe', `/out:${output}`, source,
    ], { encoding: 'utf8', timeout: 30000, windowsHide: true });
    return {
      ok: result.status === 0 && fs.existsSync(output),
      detail: result.status === 0 && fs.existsSync(output)
        ? 'compiled probe'
        : String(result.stderr || result.error?.message || 'failed').trim().split(/\r?\n/).slice(0, 2).join(' | '),
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function inspectWindows(platform, arch, env, exists, runCommand, options) {
  if (platform !== 'win32') {
    return {
      compileAvailable: false,
      compilerFound: false,
      reason: 'requires Windows with .NET Framework 4.x csc.exe',
      probe: null,
      signing: 'SignPath steps run in release workflow',
    };
  }
  const windir = env.WINDIR || 'C:\\Windows';
  const candidates = [
    path.join(windir, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe'),
    path.join(windir, 'Microsoft.NET', 'Framework', 'v4.0.30319', 'csc.exe'),
  ];
  const csc = candidates.find((file) => exists(file));
  const dotnet = runCommand('dotnet', ['--version']);
  const probe = csc && options.compileProbes ? options.compileProbe(csc) : null;
  const compileAvailable = Boolean(probe?.ok);
  return {
    compileAvailable,
    compilerFound: Boolean(csc),
    reason: !csc
      ? 'csc.exe (.NET Framework 4.x) not found'
      : !options.compileProbes
        ? 'csc.exe found; compile probe disabled'
        : probe.ok
          ? 'C# compile probe succeeded'
          : `C# compile probe failed: ${probe.detail}`,
    probe,
    arch,
    csc: csc ? path.basename(path.dirname(csc)) + '/csc.exe' : null,
    dotnet: { available: dotnet.ok, detail: dotnet.detail },
    signing: 'SignPath steps run in release workflow; local unsigned build does not prove signing',
  };
}

export function inspectToolchains(options = {}) {
  const platform = options.platform || process.platform;
  const arch = options.arch || process.arch;
  const env = options.env || process.env;
  const exists = options.exists || fs.existsSync;
  const runCommand = options.runCommand || run;
  const nodeMajor = Number(String(options.nodeVersion || process.versions.node).split('.')[0]);
  const git = runCommand('git', ['--version']);
  const macos = inspectMacos(platform, runCommand);
  if (macos.available && options.compileProbes !== false) {
    macos.targets.arm64Macos11 = compileSwiftTarget('arm64-apple-macos11.0');
    macos.targets.x86_64Macos11 = compileSwiftTarget('x86_64-apple-macos11.0');
    macos.universalBuildAvailable = Object.values(macos.targets).every((target) => target.ok);
  } else {
    macos.universalBuildAvailable = false;
  }
  const windows = inspectWindows(platform, arch, env, exists, runCommand, {
    compileProbes: options.compileProbes !== false,
    compileProbe: options.compileCSharpProbe || compileCSharpProbe,
  });
  return {
    platform,
    arch,
    node: { version: options.nodeVersion || process.version, supported: nodeMajor >= 22 },
    git: { available: git.ok, detail: git.detail },
    macos,
    windows,
    liveHostChecks: {
      status: 'not run by doctor',
      commands: ['npm run compat:probe -- --live --json', 'node scripts/profile-live-perf.mjs --duration 4000 --json'],
      note: 'Live measurements require the Antigravity window and a serialized benchmark guard.',
    },
  };
}

export function unavailableReason(report, target) {
  if (target === 'macos') {
    if (report.macos.available && report.macos.universalBuildAvailable) return null;
    if (!report.macos.available) return report.macos.reason || 'macOS build tools are incomplete';
    const failed = Object.entries(report.macos.targets || {}).filter(([, result]) => !result.ok).map(([name, result]) => `${name}: ${result.detail}`);
    return failed.length ? failed.join('; ') : 'set up macOS tools and allow compile probes to verify both architectures';
  }
  if (target === 'windows') return report.windows.compileAvailable ? null : report.windows.reason;
  return null;
}

function printReport(report) {
  const row = (label, ok, detail) => process.stdout.write(`${ok ? 'OK  ' : 'MISS'}  ${label.padEnd(26)} ${detail}\n`);
  row('node', report.node.supported, `${report.node.version} (requires >=22)`);
  row('git', report.git.available, report.git.detail);
  process.stdout.write(`\nmacOS (${report.platform})\n`);
  if (report.macos.available) {
    row('Command Line Tools', true, Object.keys(report.macos.tools).join(', '));
    const targets = Object.entries(report.macos.targets);
    if (targets.length) for (const [name, result] of targets) row(name, result.ok, result.detail);
    else row('universal build probe', false, 'not run; allow compile probes to verify both architectures');
  } else row('macOS build', false, report.macos.reason || 'toolchain incomplete');
  process.stdout.write('\nWindows\n');
  row('local csc build', report.windows.compileAvailable, `${report.windows.reason}; ${report.windows.signing}`);
  process.stdout.write('\nLive checks: not run by this doctor. Use the compatibility probe and read-only profiler separately.\n');
}

function parseArgs(argv) {
  const options = { json: false, compileProbes: true, target: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') options.json = true;
    else if (arg === '--no-compile-probe') options.compileProbes = false;
    else if (arg === '--for') {
      const target = argv[++i];
      if (!target) throw new Error('--for expects macos or windows');
      options.target = target;
    }
    else if (arg === '--help' || arg === '-h') options.help = true;
    else throw new Error(`unknown option: ${arg}`);
  }
  if (options.target && !['macos', 'windows'].includes(options.target)) throw new Error('--for expects macos or windows');
  return options;
}

if (path.resolve(process.argv[1] || '') === path.resolve(SELF)) {
  try {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) {
      process.stdout.write('Usage: node scripts/toolchain-doctor.mjs [--json] [--no-compile-probe] [--for macos|windows]\n');
    } else {
      const report = inspectToolchains({ compileProbes: options.compileProbes });
      if (options.json) process.stdout.write(JSON.stringify(report, null, 2) + '\n');
      else printReport(report);
      const reason = options.target ? unavailableReason(report, options.target) : null;
      if (reason) {
        process.stderr.write(`\nUnavailable for ${options.target}: ${reason}\n`);
        process.exitCode = 2;
      } else if (!report.node.supported) process.exitCode = 1;
    }
  } catch (error) {
    process.stderr.write(`[toolchain-doctor] ${error.message}\n`);
    process.exitCode = 2;
  }
}
