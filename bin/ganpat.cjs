#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const PROJECT_DIR = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const cmd = (args[0] && !args[0].startsWith('-')) ? args[0].toLowerCase() : 'launch';
const flags = new Set(args.filter((a) => a.startsWith('-')));

function log(msg) {
  console.log(`[ganpat] ${msg}`);
}

function fail(msg) {
  console.error(`[ganpat] ERROR: ${msg}`);
  process.exit(1);
}

function checkNodeVersion() {
  const major = Number((process.versions.node || '0').split('.')[0]);
  if (major < 18) {
    fail(`Node.js 18+ is required (detected v${process.versions.node}). Install LTS from https://nodejs.org`);
  }
}

function ensureWindowsNpmDir() {
  if (process.platform === 'win32' && process.env.APPDATA) {
    const npmDir = path.join(process.env.APPDATA, 'npm');
    if (!fs.existsSync(npmDir)) {
      fs.mkdirSync(npmDir, { recursive: true });
    }
  }
}

function runNpm(npmArgs) {
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const res = spawnSync(npmCmd, npmArgs, {
    cwd: PROJECT_DIR,
    stdio: 'inherit',
    shell: process.platform === 'win32'
  });
  if (res.status !== 0) {
    fail(`Command "${npmCmd} ${npmArgs.join(' ')}" exited with code ${res.status}`);
  }
}

function resolveElectronBinary() {
  try {
    const bin = require('electron');
    if (typeof bin === 'string' && fs.existsSync(bin)) return bin;
  } catch {
    // Fall back to local node_modules check
  }
  const winExe = path.join(PROJECT_DIR, 'node_modules', 'electron', 'dist', 'electron.exe');
  if (fs.existsSync(winExe)) return winExe;
  return null;
}

function ensureDependencies() {
  const hasVite = fs.existsSync(path.join(PROJECT_DIR, 'node_modules', 'vite', 'bin', 'vite.js'));
  const electronBin = resolveElectronBinary();
  if (!hasVite || !electronBin) {
    log('Installing dependencies (Electron, Vite, Three.js, TalkingHead)...');
    runNpm(['install']);
  }
}

function ensureBuild(forceRebuild = false) {
  const distIndex = path.join(PROJECT_DIR, 'dist', 'index.html');
  if (forceRebuild || !fs.existsSync(distIndex)) {
    log('Building production UI bundle into dist/...');
    const viteJs = path.join(PROJECT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
    if (fs.existsSync(viteJs)) {
      const res = spawnSync(process.execPath, [viteJs, 'build'], {
        cwd: PROJECT_DIR,
        stdio: 'inherit'
      });
      if (res.status !== 0) fail(`Vite build failed with code ${res.status}`);
    } else {
      runNpm(['run', 'build']);
    }
  }
}

function toggleLiteMode(enable) {
  const perfPath = path.join(PROJECT_DIR, 'public', 'local-perf.json');
  if (!enable) {
    if (fs.existsSync(perfPath)) fs.unlinkSync(perfPath);
    log('Disabled local lightweight mode (restored full 24fps / 1.0x quality).');
  } else {
    fs.writeFileSync(
      perfPath,
      JSON.stringify(
        {
          liteMode: true,
          modelFPS: 15,
          modelPixelRatio: 0.65,
          screenIntervalMs: 6500
        },
        null,
        2
      ) + '\n',
      'utf8'
    );
    log('Enabled local lightweight mode (15fps, 0.65x pixelRatio, 6.5s screen cadence -> public/local-perf.json).');
  }
}

function createDesktopShortcut() {
  if (process.platform !== 'win32') return;
  const script = path.join(PROJECT_DIR, 'scripts', 'install-shortcuts.ps1');
  if (!fs.existsSync(script)) return;
  log('Creating Windows Desktop shortcut (J.A.R.V.I.S.lnk, no Windows boot auto-start)...');
  spawnSync(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script],
    { cwd: PROJECT_DIR, stdio: 'inherit' }
  );
}

function launchApp() {
  const electronBin = resolveElectronBinary();
  if (!electronBin) {
    fail('Electron binary could not be resolved even after npm install.');
  }
  log('Launching Ganpat Desktop Companion...');
  log('Tip: Click "+" -> Settings & API Key on first run to enter your Gemini key.');
  log('Global mic mute/unmute shortcut: Ctrl + Shift + M');

  const child = spawn(electronBin, ['.'], {
    cwd: PROJECT_DIR,
    stdio: 'inherit'
  });
  child.on('exit', (code) => process.exit(code == null ? 0 : code));
  child.on('error', (err) => fail(err.message));
}

function printHelp() {
  console.log(`
Ganpat CLI Tool (Easy GitHub-to-Laptop Launcher)

Usage:
  npm run setup                 Install deps, build dist/, create Desktop shortcut & launch
  npm start                     Ensure deps + dist/ build, then launch Ganpat
  npm run lite                  Enable local low-CPU/GPU mode on this PC & rebuild
  npm run lite -- --off         Disable local lightweight mode & rebuild
  npx github:ppm902816-alt/Floating_Ai_Agent
                                Run directly from GitHub on another laptop

Flags:
  --lite                        Enable local lightweight mode before launching
  --rebuild                     Force Vite production rebuild before launching
  --shortcut                    Create Windows Desktop shortcut (Ctrl+Alt+J)
  --no-launch                   Finish setup/build without opening Ganpat window
  --help                        Show this help message
`);
}

function main() {
  checkNodeVersion();
  ensureWindowsNpmDir();

  if (cmd === 'help' || flags.has('--help') || flags.has('-h')) {
    printHelp();
    return;
  }

  ensureDependencies();

  if (cmd === 'lite') {
    toggleLiteMode(!flags.has('--off'));
    ensureBuild(true);
    if (flags.has('--launch')) launchApp();
    return;
  }

  if (flags.has('--lite')) {
    toggleLiteMode(true);
  }

  const isSetup = cmd === 'setup';
  ensureBuild(isSetup || flags.has('--rebuild'));

  if (isSetup || flags.has('--shortcut') || cmd === 'shortcut') {
    createDesktopShortcut();
  }

  if (!flags.has('--no-launch') && cmd !== 'build') {
    launchApp();
  } else {
    log('Setup complete. Run "npm start" anytime to launch Ganpat.');
  }
}

main();
