const { app, BrowserWindow, ipcMain, session, desktopCapturer, screen, shell, clipboard, globalShortcut } = require('electron');
const http = require('http');
const https = require('https');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');

let mainWindow = null;
let localBackendPort = null;
let allowWindowClose = false;

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const DEFAULT_MODEL_CONFIG = {
  ownerName: 'Pranav',
  glassesShape: 'round',
  glassesFrameColor: '#050507',
  glassesLensColor: '#05070c',
  glassesLensOpacity: 0.86,
  jacketColor: '#d6dde8',
  lapelColor: '#ebf0f7',
  innerColor: '#090a0f',
  pantsColor: '#1e293b',
  backColor: '#cbd5e1',
  backAccentColor: '#38bdf8',
  backDesign: 'arc',
  skinTone: '#d89d76',
  hairDarkness: 0.86,
  showChain: true,
  chainStyle: 'layered',
  chainColor: '#f1f5f9',
  pendantColor: '#fbbf24',
  showRgbAura: true,
  cameraDistance: 0.62,
  viewAngle: 0,
  autoRotate: false,
  searchBarTheme: 'aurora',
  avatarMood: 'happy'
};

function getModelConfigPath() {
  return path.join(app.getPath('userData'), 'model-config.json');
}

function normalizeModelConfig(raw = {}) {
  const clampNum = (v, min, max, fallback) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };
  const validHex = (v, fallback) =>
    typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim() : fallback;
  const shape = ['round', 'square', 'none'].includes(raw.glassesShape)
    ? raw.glassesShape
    : DEFAULT_MODEL_CONFIG.glassesShape;
  const mood = ['happy', 'neutral', 'angry', 'sleepy', 'hungry'].includes(raw.avatarMood)
    ? raw.avatarMood
    : DEFAULT_MODEL_CONFIG.avatarMood;
  const backDesign = ['none', 'arc', 'stripes', 'cyber', 'crest'].includes(raw.backDesign)
    ? raw.backDesign
    : DEFAULT_MODEL_CONFIG.backDesign;
  const chainStyle = ['layered', 'cuban', 'single'].includes(raw.chainStyle)
    ? raw.chainStyle
    : DEFAULT_MODEL_CONFIG.chainStyle;
  const searchBarTheme = ['aurora', 'cyber', 'midnight', 'sunset', 'emerald', 'gold'].includes(raw.searchBarTheme)
    ? raw.searchBarTheme
    : DEFAULT_MODEL_CONFIG.searchBarTheme;
  const cleanOwnerName =
    typeof raw.ownerName === 'string' && raw.ownerName.trim()
      ? raw.ownerName.trim().slice(0, 32)
      : DEFAULT_MODEL_CONFIG.ownerName;

  return {
    ownerName: cleanOwnerName,
    glassesShape: shape,
    glassesFrameColor: validHex(raw.glassesFrameColor, DEFAULT_MODEL_CONFIG.glassesFrameColor),
    glassesLensColor: validHex(raw.glassesLensColor, DEFAULT_MODEL_CONFIG.glassesLensColor),
    glassesLensOpacity: clampNum(raw.glassesLensOpacity, 0.15, 0.96, DEFAULT_MODEL_CONFIG.glassesLensOpacity),
    jacketColor: validHex(raw.jacketColor, DEFAULT_MODEL_CONFIG.jacketColor),
    lapelColor: validHex(raw.lapelColor, DEFAULT_MODEL_CONFIG.lapelColor),
    innerColor: validHex(raw.innerColor, DEFAULT_MODEL_CONFIG.innerColor),
    pantsColor: validHex(raw.pantsColor, DEFAULT_MODEL_CONFIG.pantsColor),
    backColor: validHex(raw.backColor, DEFAULT_MODEL_CONFIG.backColor),
    backAccentColor: validHex(raw.backAccentColor, DEFAULT_MODEL_CONFIG.backAccentColor),
    backDesign,
    skinTone: validHex(raw.skinTone, DEFAULT_MODEL_CONFIG.skinTone),
    hairDarkness: clampNum(raw.hairDarkness, 0, 0.95, DEFAULT_MODEL_CONFIG.hairDarkness),
    showChain: typeof raw.showChain === 'boolean' ? raw.showChain : DEFAULT_MODEL_CONFIG.showChain,
    chainStyle,
    chainColor: validHex(raw.chainColor, DEFAULT_MODEL_CONFIG.chainColor),
    pendantColor: validHex(raw.pendantColor, DEFAULT_MODEL_CONFIG.pendantColor),
    showRgbAura: typeof raw.showRgbAura === 'boolean' ? raw.showRgbAura : DEFAULT_MODEL_CONFIG.showRgbAura,
    cameraDistance: clampNum(raw.cameraDistance, 0.4, 0.78, DEFAULT_MODEL_CONFIG.cameraDistance),
    viewAngle: clampNum(raw.viewAngle, 0, 360, DEFAULT_MODEL_CONFIG.viewAngle),
    autoRotate: typeof raw.autoRotate === 'boolean' ? raw.autoRotate : DEFAULT_MODEL_CONFIG.autoRotate,
    searchBarTheme,
    avatarMood: mood
  };
}

function readModelConfig() {
  try {
    const file = getModelConfigPath();
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      return normalizeModelConfig(parsed);
    }
  } catch (err) {
    console.warn('[ModelConfig] Could not read saved config:', err.message);
  }
  return { ...DEFAULT_MODEL_CONFIG };
}

function writeModelConfig(partial = {}) {
  const merged = normalizeModelConfig({ ...readModelConfig(), ...partial });
  try {
    fs.writeFileSync(getModelConfigPath(), JSON.stringify(merged, null, 2), 'utf8');
  } catch (err) {
    console.warn('[ModelConfig] Could not save config:', err.message);
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('model-config-updated', merged);
  }
  return merged;
}

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;

  const defaultWidth = 272;
  const defaultHeight = 374;

  mainWindow = new BrowserWindow({
    width: defaultWidth,
    height: defaultHeight,
    x: Math.max(0, screenWidth - defaultWidth - 24),
    y: Math.max(0, screenHeight - defaultHeight - 24),
    minWidth: 230,
    minHeight: 310,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: true,
    hasShadow: false,
    skipTaskbar: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false
    }
  });

  // Keep window above fullscreen / taskbar / normal windows reliably
  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  // Start with click-through enabled on transparent regions while forwarding mousemove
  mainWindow.setIgnoreMouseEvents(true, { forward: true });

  const isDev = !app.isPackaged && process.argv.includes('--dev');
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  mainWindow.on('close', (event) => {
    if (!allowWindowClose && mainWindow && !mainWindow.isDestroyed()) {
      event.preventDefault();
      mainWindow.webContents.send('request-sleep-shutdown');
      setTimeout(() => {
        if (!allowWindowClose && mainWindow && !mainWindow.isDestroyed()) {
          allowWindowClose = true;
          mainWindow.close();
        }
      }, 3900);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function configureMediaPermissions() {
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowed = ['media', 'audioCapture', 'videoCapture', 'display-capture'];
    callback(allowed.includes(permission));
  });

  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    const allowed = ['media', 'audioCapture', 'videoCapture', 'display-capture'];
    return allowed.includes(permission);
  });

  // Silent screen capture without system picker dialog (prefer primary display)
  session.defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: 1, height: 1 }
      });

      if (sources.length > 0) {
        const primaryId = String(screen.getPrimaryDisplay()?.id || '');
        const primary = sources.find((s) => String(s.display_id || '') === primaryId) || sources[0];
        callback({ video: primary });
      } else {
        callback({});
      }
    } catch (err) {
      console.error('[Main] Failed to get screen sources for display media:', err);
      callback({});
    }
  });
}

function runPowerShellScript(scriptFile, args = [], useSta = true) {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(__dirname, 'scripts', scriptFile);
    const psArgs = ['-NoProfile'];
    if (useSta) psArgs.push('-STA');
    psArgs.push('-ExecutionPolicy', 'Bypass', '-File', scriptPath, ...args);

    const ps = spawn('powershell.exe', psArgs, { windowsHide: true });

    let stdout = '';
    let stderr = '';
    ps.stdout?.on('data', (d) => {
      stdout += d.toString();
    });
    ps.stderr?.on('data', (d) => {
      stderr += d.toString();
    });

    ps.on('error', reject);
    ps.on('close', (code) => {
      if (code === 0) {
        resolve(stdout.trim());
      } else {
        reject(new Error(stderr.trim() || `Script ${scriptFile} exited with code ${code}`));
      }
    });
  });
}

function sendVirtualMediaKey(vkCode) {
  return new Promise((resolve, reject) => {
    const ps = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `(New-Object -ComObject WScript.Shell).SendKeys([char]${Number(vkCode)})`
      ],
      { windowsHide: true }
    );

    ps.on('error', reject);
    ps.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`PowerShell exited with code ${code}`));
    });
  });
}

function launchViaWindowsStart(target) {
  return new Promise((resolve, reject) => {
    const child = spawn('cmd.exe', ['/c', 'start', '', target], {
      windowsHide: true
    });

    let stderr = '';
    child.stderr?.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(stderr.trim() || `Windows start exited with code ${code}`));
      }
    });
  });
}

function launchDirectExe(exePath, args = []) {
  return new Promise((resolve, reject) => {
    const child = spawn(exePath, args, {
      detached: true,
      stdio: 'ignore',
      windowsHide: false
    });
    child.once('error', reject);
    setTimeout(() => {
      child.unref();
      resolve();
    }, 120);
  });
}

function getVsCodeExePath() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
  return (
    findExistingPath([
      path.join(localAppData, 'Programs', 'Microsoft VS Code', 'Code.exe'),
      path.join(programFiles, 'Microsoft VS Code', 'Code.exe'),
      'D:\\Microsoft VS Code\\Code.exe'
    ]) || ''
  );
}

function resolveTargetFileOrFolder(target) {
  const raw = String(target || '').trim();
  if (!raw) return null;

  const directCandidates = getCandidateFolders(raw);
  if (directCandidates.length > 0) {
    return directCandidates[0];
  }

  const searchRoots = dedupeExistingDirs([
    app.getPath('desktop'),
    path.join(os.homedir(), 'Desktop'),
    app.getPath('downloads'),
    app.getPath('documents'),
    app.getPath('pictures'),
    'D:\\'
  ]);

  for (const root of searchRoots) {
    const found = searchDirectoryMatches(root, raw, 4, 5);
    if (found.length > 0) {
      return found[0].path;
    }
  }
  return null;
}

async function openTargetInVsCode(targetPath) {
  const exe = getVsCodeExePath();
  if (exe) {
    await launchDirectExe(exe, [targetPath]);
    return;
  }
  await launchDirectExe('cmd.exe', ['/c', 'code', targetPath]);
}

async function openTargetInExplorer(targetPath) {
  try {
    const stat = fs.statSync(targetPath);
    if (stat.isDirectory()) {
      await launchDirectExe('explorer.exe', [targetPath]);
    } else {
      await launchDirectExe('explorer.exe', [`/select,${targetPath}`]);
    }
  } catch {
    await shell.openPath(targetPath);
  }
}

function launchStartMenuApp(query) {
  return new Promise((resolve) => {
    const safe = String(query || '').replace(/[^a-z0-9 _.-]/gi, '').trim();
    if (!safe) {
      resolve(null);
      return;
    }

    const ps = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `$app = Get-StartApps | Where-Object { $_.Name -like '*${safe}*' } | Select-Object -First 1; if ($app) { Start-Process 'explorer.exe' "shell:AppsFolder\\$($app.AppID)"; Write-Output $app.Name }`
      ],
      { windowsHide: true }
    );

    let out = '';
    ps.stdout?.on('data', (d) => {
      out += d.toString();
    });
    ps.on('error', () => resolve(null));
    ps.on('close', () => {
      const matched = out.trim();
      resolve(matched || null);
    });
  });
}

function findExistingPath(candidates) {
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return null;
}

function getChromeExePath() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
  const programFilesX86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';

  return (
    findExistingPath([
      path.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe')
    ]) || ''
  );
}

async function resolveFirstYouTubeVideoUrl(query) {
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  try {
    const res = await fetch(searchUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });
    if (!res.ok) return searchUrl;
    const html = await res.text();
    const match = /"videoId":"([a-zA-Z0-9_-]{11})"/.exec(html);
    if (match && match[1]) {
      return `https://www.youtube.com/watch?v=${match[1]}&autoplay=1`;
    }
  } catch (err) {
    console.warn('[Main] YouTube video lookup fallback to search page:', err.message);
  }
  return searchUrl;
}

function dedupeExistingDirs(paths) {
  const seen = new Set();
  const out = [];
  for (const p of paths) {
    if (!p) continue;
    const norm = path.resolve(p);
    const key = norm.toLowerCase();
    if (!seen.has(key) && fs.existsSync(norm)) {
      seen.add(key);
      out.push(norm);
    }
  }
  return out;
}

function getCandidateFolders(rawLocation) {
  const loc = String(rawLocation || '').trim();
  const lower = loc.toLowerCase();
  const home = os.homedir();

  if (!loc || lower === 'desktop') {
    return dedupeExistingDirs([
      app.getPath('desktop'),
      path.join(home, 'OneDrive', 'Desktop'),
      path.join(home, 'Desktop')
    ]);
  }
  if (lower === 'downloads' || lower === 'download') {
    return dedupeExistingDirs([
      app.getPath('downloads'),
      path.join(home, 'Downloads')
    ]);
  }
  if (lower === 'documents' || lower === 'docs') {
    return dedupeExistingDirs([
      app.getPath('documents'),
      path.join(home, 'OneDrive', 'Documents'),
      path.join(home, 'Documents')
    ]);
  }
  if (lower === 'pictures' || lower === 'screenshots') {
    return dedupeExistingDirs([
      app.getPath('pictures'),
      path.join(home, 'OneDrive', 'Pictures'),
      path.join(home, 'Pictures')
    ]);
  }
  if (lower === 'videos') return dedupeExistingDirs([app.getPath('videos'), path.join(home, 'Videos')]);
  if (lower === 'music') return dedupeExistingDirs([app.getPath('music'), path.join(home, 'Music')]);
  if (lower === 'home' || lower === 'user') return dedupeExistingDirs([home]);
  if (lower === 'd' || lower === 'd:' || lower === 'd:\\') return dedupeExistingDirs(['D:\\']);
  if (lower === 'c' || lower === 'c:' || lower === 'c:\\') return dedupeExistingDirs(['C:\\']);

  if (/^[a-zA-Z]:([\\/]|$)/.test(loc)) {
    return dedupeExistingDirs([path.resolve(loc)]);
  }

  return dedupeExistingDirs([
    path.join(app.getPath('desktop'), loc),
    path.join(home, 'Desktop', loc),
    path.join(app.getPath('documents'), loc),
    path.join(app.getPath('downloads'), loc),
    path.join('D:\\', loc)
  ]);
}

function resolveUserFolder(rawLocation) {
  const candidates = getCandidateFolders(rawLocation);
  if (candidates.length > 0) return candidates[0];

  const loc = String(rawLocation || '').trim();
  if (/^[a-zA-Z]:([\\/]|$)/.test(loc)) return path.resolve(loc);
  return path.join(app.getPath('desktop'), loc);
}

function isHiddenOrSystemEntry(name) {
  const lower = name.toLowerCase();
  if (lower === 'desktop.ini' || lower === 'thumbs.db' || lower === 'elevoc_dnn_kernel.log') {
    return true;
  }
  if (
    lower === '$recycle.bin' ||
    lower === 'system volume information' ||
    lower === 'node_modules' ||
    lower.startsWith('~$') ||
    lower.startsWith('.')
  ) {
    return true;
  }
  return false;
}

function searchDirectoryMatches(baseDir, query, maxDepth = 3, maxResults = 60) {
  const results = [];
  const qLower = (query || '').trim().toLowerCase();

  function walk(dir, depth) {
    if (results.length >= maxResults) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }

    // Sort folders first, then files alphabetically for clean deterministic output
    entries.sort((a, b) => {
      const ad = a.isDirectory() ? 0 : 1;
      const bd = b.isDirectory() ? 0 : 1;
      if (ad !== bd) return ad - bd;
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });

    for (const entry of entries) {
      if (results.length >= maxResults) break;
      const name = entry.name;
      if (isHiddenOrSystemEntry(name)) continue;

      const fullPath = path.join(dir, name);
      const isDir = entry.isDirectory();

      if (!qLower || name.toLowerCase().includes(qLower)) {
        results.push({
          name,
          type: isDir ? 'folder' : 'file',
          path: fullPath
        });
      }

      if (isDir && depth < maxDepth && qLower) {
        walk(fullPath, depth + 1);
      }
    }
  }

  walk(baseDir, 0);
  return results;
}

async function resolveAndLaunchApp(rawName) {
  const appName = String(rawName || '').trim().toLowerCase();
  const localAppData = process.env.LOCALAPPDATA || '';
  const appData = process.env.APPDATA || '';
  const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
  const programFilesX86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';

  if (!appName) {
    return { ok: false, error: 'No application name provided.' };
  }

  if (appName.includes('whatsapp')) {
    const launchedName = await launchStartMenuApp('WhatsApp');
    if (launchedName) {
      return { ok: true, message: 'Opened WhatsApp.' };
    }
    try {
      await launchViaWindowsStart('explorer.exe shell:AppsFolder\\5319275A.WhatsAppDesktop_cv1g1gvanyjgm!App');
      return { ok: true, message: 'Opened WhatsApp.' };
    } catch {
      await shell.openExternal('whatsapp:');
      return { ok: true, message: 'Opened WhatsApp.' };
    }
  }

  if (appName.includes('edge')) {
    const exe = findExistingPath([
      path.join(programFilesX86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
    ]);
    if (exe) {
      await launchDirectExe(exe);
      return { ok: true, message: 'Opened Microsoft Edge.' };
    }
    await shell.openExternal('microsoft-edge:');
    return { ok: true, message: 'Opened Microsoft Edge.' };
  }

  if (appName.includes('chrome')) {
    const exe = getChromeExePath();
    if (exe) {
      await launchDirectExe(exe);
      return { ok: true, message: 'Opened Google Chrome.' };
    }
    await launchViaWindowsStart('chrome');
    return { ok: true, message: 'Opened Google Chrome.' };
  }

  if (appName.includes('code') || appName.includes('vscode')) {
    const exe = getVsCodeExePath();
    if (exe) {
      await launchDirectExe(exe);
      return { ok: true, message: 'Opened VS Code.' };
    }
    await launchViaWindowsStart('code');
    return { ok: true, message: 'Opened VS Code.' };
  }

  if (appName.includes('spotify')) {
    const exe = findExistingPath([
      path.join(appData, 'Spotify', 'Spotify.exe'),
      path.join(localAppData, 'Microsoft', 'WindowsApps', 'Spotify.exe')
    ]);
    if (exe) {
      await launchDirectExe(exe);
    } else {
      await shell.openExternal('spotify:');
    }
    return { ok: true, message: 'Opened Spotify.' };
  }

  if (appName.includes('youtube')) {
    await shell.openExternal('https://www.youtube.com');
    return { ok: true, message: 'Opened YouTube in browser.' };
  }

  const systemApps = [
    { match: ['calc', 'calculator'], target: 'calc.exe', label: 'Calculator' },
    { match: ['notepad', 'note'], target: 'notepad.exe', label: 'Notepad' },
    { match: ['paint', 'mspaint'], target: 'mspaint.exe', label: 'Paint' },
    { match: ['explorer', 'file', 'files', 'folder'], target: 'explorer.exe', label: 'File Explorer' },
    { match: ['setting', 'settings'], uri: 'ms-settings:', label: 'Windows Settings' },
    { match: ['task manager', 'taskmgr', 'task_manager'], target: 'taskmgr.exe', label: 'Task Manager' },
    { match: ['terminal', 'wt'], target: 'wt.exe', label: 'Windows Terminal' },
    { match: ['powershell'], target: 'powershell.exe', label: 'PowerShell' },
    { match: ['cmd', 'command prompt'], target: 'cmd.exe', label: 'Command Prompt' }
  ];

  for (const entry of systemApps) {
    if (entry.match.some((m) => appName.includes(m))) {
      if (entry.uri) {
        await shell.openExternal(entry.uri);
      } else {
        await launchViaWindowsStart(entry.target);
      }
      return { ok: true, message: `Opened ${entry.label}.` };
    }
  }

  const startMatch = await launchStartMenuApp(appName);
  if (startMatch) {
    return { ok: true, message: `Opened ${startMatch}.` };
  }

  if (/^[a-z0-9._ -]{2,40}$/i.test(appName)) {
    await launchViaWindowsStart(appName);
    return { ok: true, message: `Opened ${rawName}.` };
  }

  return { ok: false, error: `Could not launch "${rawName}".` };
}

function closeProcessesByPattern(pattern, label) {
  return new Promise((resolve) => {
    const safePattern = String(pattern || '').replace(/[^a-z0-9_.* -]/gi, '').trim();
    if (!safePattern) {
      resolve({ ok: false, error: `Invalid app pattern for "${label}".` });
      return;
    }

    const psScript = `
      $procs = Get-Process -ErrorAction SilentlyContinue | Where-Object {
        ($_.ProcessName -like '${safePattern}' -or $_.MainWindowTitle -like '${safePattern}') -and
        $_.ProcessName -notmatch '^(explorer|svchost|csrss|wininit|services|lsass|dwm|electron|node|cmd|powershell|conhost)$'
      }
      if (-not $procs) {
        Write-Output 'NOT_RUNNING'
        exit 0
      }
      foreach ($p in $procs) {
        try { $null = $p.CloseMainWindow() } catch {}
      }
      Start-Sleep -Milliseconds 450
      $remaining = Get-Process -ErrorAction SilentlyContinue | Where-Object {
        ($_.ProcessName -like '${safePattern}' -or $_.MainWindowTitle -like '${safePattern}') -and
        $_.ProcessName -notmatch '^(explorer|svchost|csrss|wininit|services|lsass|dwm|electron|node|cmd|powershell|conhost)$'
      }
      foreach ($p in $remaining) {
        try { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue } catch {}
      }
      Write-Output 'CLOSED'
    `;

    const ps = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', psScript],
      { windowsHide: true }
    );

    let out = '';
    ps.stdout?.on('data', (d) => {
      out += d.toString();
    });
    ps.on('error', (err) => resolve({ ok: false, error: err.message }));
    ps.on('close', () => {
      if (out.includes('CLOSED')) {
        resolve({ ok: true, message: `Closed ${label}.` });
      } else if (out.includes('NOT_RUNNING')) {
        resolve({ ok: true, message: `${label} was not running.` });
      } else {
        resolve({ ok: false, error: `Could not close ${label}.` });
      }
    });
  });
}

async function closeWindowsApp(rawName) {
  const appName = String(rawName || '').trim().toLowerCase();
  if (!appName) {
    return { ok: false, error: 'Please specify which app to close.' };
  }

  const closeMap = [
    { match: ['whatsapp'], pattern: '*WhatsApp*', label: 'WhatsApp' },
    { match: ['edge', 'microsoft edge'], pattern: 'msedge*', label: 'Microsoft Edge' },
    { match: ['chrome', 'google chrome'], pattern: 'chrome*', label: 'Google Chrome' },
    { match: ['code', 'vscode', 'vs code'], pattern: 'Code*', label: 'VS Code' },
    { match: ['spotify'], pattern: 'Spotify*', label: 'Spotify' },
    { match: ['calc', 'calculator'], pattern: '*Calculator*', label: 'Calculator' },
    { match: ['notepad', 'note'], pattern: 'notepad*', label: 'Notepad' },
    { match: ['paint', 'mspaint'], pattern: 'mspaint*', label: 'Paint' },
    { match: ['task manager', 'taskmgr'], pattern: 'Taskmgr*', label: 'Task Manager' },
    { match: ['terminal', 'wt'], pattern: 'WindowsTerminal*', label: 'Windows Terminal' },
    { match: ['vlc'], pattern: 'vlc*', label: 'VLC' },
    { match: ['discord'], pattern: 'Discord*', label: 'Discord' },
    { match: ['telegram'], pattern: 'Telegram*', label: 'Telegram' }
  ];

  for (const entry of closeMap) {
    if (entry.match.some((m) => appName.includes(m))) {
      return await closeProcessesByPattern(entry.pattern, entry.label);
    }
  }

  const cleaned = appName.replace(/[^a-z0-9 _.-]/gi, '').trim();
  if (cleaned.length >= 2) {
    return await closeProcessesByPattern(`*${cleaned}*`, rawName);
  }

  return { ok: false, error: `Could not match app "${rawName}".` };
}

async function executeWindowsTask(name, args = {}) {
  switch (name) {
    case 'take_screenshot': {
      const folderArg = typeof args.folder === 'string' ? args.folder.trim() : '';
      const rawFilename = typeof args.filename === 'string' ? args.filename.trim() : '';
      const showInFolder = Boolean(args.showInFolder);

      const targetDir = folderArg
        ? resolveUserFolder(folderArg)
        : path.join(app.getPath('desktop'), 'JarvisScreenshots');
      fs.mkdirSync(targetDir, { recursive: true });

      let safeName = rawFilename.replace(/[<>:"/\\|?*]+/g, '_').trim();
      if (!safeName) {
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        safeName = `jarvis-shot-${stamp}.png`;
      } else if (!/\.png$/i.test(safeName)) {
        safeName = `${safeName}.png`;
      }

      const filePath = path.join(targetDir, safeName);
      await runPowerShellScript('capture-screen.ps1', ['-OutFile', filePath], true);

      if (!fs.existsSync(filePath) || fs.statSync(filePath).size === 0) {
        return { ok: false, error: 'Screenshot file was not created properly.' };
      }

      if (showInFolder) {
        shell.showItemInFolder(filePath);
      }

      return {
        ok: true,
        filePath,
        message: `Screenshot saved to ${filePath}`
      };
    }

    case 'search_in_chrome': {
      const query = typeof args.query === 'string' ? args.query.trim() : '';
      if (!query) {
        return { ok: false, error: 'Please specify what to type or search in Chrome.' };
      }
      const chromeExe = getChromeExePath();
      const psArgs = ['-Query', query];
      if (chromeExe) {
        psArgs.push('-ChromeExe', chromeExe);
      }
      await runPowerShellScript('chrome-search.ps1', psArgs, true);
      return {
        ok: true,
        message: `Typed "${query}" in Google Chrome search bar.`
      };
    }

    case 'play_youtube_video': {
      const query = typeof args.query === 'string' ? args.query.trim() : '';
      if (!query) {
        await shell.openExternal('https://www.youtube.com');
        return { ok: true, message: 'Opened YouTube.' };
      }
      const targetUrl = await resolveFirstYouTubeVideoUrl(query);
      await shell.openExternal(targetUrl);
      return {
        ok: true,
        opened: targetUrl,
        message: `Playing "${query}" on YouTube.`
      };
    }

    case 'open_website': {
      let rawUrl = typeof args.url === 'string' ? args.url.trim() : '';
      if (!rawUrl) {
        return { ok: false, error: 'Please provide a website URL.' };
      }
      const chromeUrlAliases = {
        google: 'https://www.google.com',
        youtube: 'https://www.youtube.com',
        'youtube music': 'https://music.youtube.com',
        gmail: 'https://mail.google.com',
        drive: 'https://drive.google.com',
        'google drive': 'https://drive.google.com',
        docs: 'https://docs.google.com',
        'google docs': 'https://docs.google.com',
        sheets: 'https://sheets.google.com',
        'google sheets': 'https://sheets.google.com',
        slides: 'https://slides.google.com',
        'google slides': 'https://slides.google.com',
        maps: 'https://maps.google.com',
        'google maps': 'https://maps.google.com',
        calendar: 'https://calendar.google.com',
        meet: 'https://meet.google.com',
        'google meet': 'https://meet.google.com',
        photos: 'https://photos.google.com',
        translate: 'https://translate.google.com',
        gemini: 'https://gemini.google.com',
        keep: 'https://keep.google.com',
        classroom: 'https://classroom.google.com',
        colab: 'https://colab.research.google.com',
        chatgpt: 'https://chatgpt.com',
        openai: 'https://chatgpt.com',
        claude: 'https://claude.ai',
        perplexity: 'https://www.perplexity.ai',
        github: 'https://github.com',
        gitlab: 'https://gitlab.com',
        stackoverflow: 'https://stackoverflow.com',
        leetcode: 'https://leetcode.com',
        codepen: 'https://codepen.io',
        replit: 'https://replit.com',
        vercel: 'https://vercel.com',
        netlify: 'https://app.netlify.com',
        figma: 'https://www.figma.com',
        canva: 'https://www.canva.com',
        notion: 'https://www.notion.so',
        trello: 'https://trello.com',
        whatsapp: 'https://web.whatsapp.com',
        instagram: 'https://www.instagram.com',
        facebook: 'https://www.facebook.com',
        twitter: 'https://x.com',
        x: 'https://x.com',
        linkedin: 'https://www.linkedin.com',
        reddit: 'https://www.reddit.com',
        telegram: 'https://web.telegram.org',
        discord: 'https://discord.com/app',
        zoom: 'https://zoom.us',
        teams: 'https://teams.microsoft.com',
        slack: 'https://app.slack.com',
        spotify: 'https://open.spotify.com',
        netflix: 'https://www.netflix.com',
        prime: 'https://www.primevideo.com',
        'prime video': 'https://www.primevideo.com',
        hotstar: 'https://www.hotstar.com',
        twitch: 'https://www.twitch.tv',
        amazon: 'https://www.amazon.in',
        flipkart: 'https://www.flipkart.com',
        myntra: 'https://www.myntra.com',
        swiggy: 'https://www.swiggy.com',
        zomato: 'https://www.zomato.com',
        wikipedia: 'https://www.wikipedia.org',
        pinterest: 'https://www.pinterest.com',
        quora: 'https://www.quora.com',
        word: 'https://www.office.com/launch/word',
        excel: 'https://www.office.com/launch/excel',
        powerpoint: 'https://www.office.com/launch/powerpoint'
      };
      let url = rawUrl;
      const lowerKey = rawUrl.toLowerCase().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
      if (chromeUrlAliases[lowerKey]) {
        url = chromeUrlAliases[lowerKey];
      } else if (!/^https?:\/\//i.test(url)) {
        url = url.includes('.') ? `https://${url}` : `https://www.${url}.com`;
      }
      await shell.openExternal(url);
      return {
        ok: true,
        opened: url,
        message: `Opened ${url}.`
      };
    }

    case 'open_gmail': {
      const sectionRaw = String(args.section || 'inbox').trim().toLowerCase();
      const sectionUrls = {
        inbox: 'https://mail.google.com/mail/u/0/#inbox',
        sent: 'https://mail.google.com/mail/u/0/#sent',
        drafts: 'https://mail.google.com/mail/u/0/#drafts',
        draft: 'https://mail.google.com/mail/u/0/#drafts',
        starred: 'https://mail.google.com/mail/u/0/#starred',
        important: 'https://mail.google.com/mail/u/0/#imp',
        spam: 'https://mail.google.com/mail/u/0/#spam',
        trash: 'https://mail.google.com/mail/u/0/#trash',
        bin: 'https://mail.google.com/mail/u/0/#trash',
        compose: 'https://mail.google.com/mail/u/0/#inbox?compose=new',
        all: 'https://mail.google.com/mail/u/0/#all'
      };

      const targetUrl = sectionUrls[sectionRaw] || sectionUrls.inbox;
      const chromeExe = getChromeExePath();
      if (chromeExe) {
        await runPowerShellScript('chrome-search.ps1', ['-Query', targetUrl, '-ChromeExe', chromeExe], true);
      } else {
        await shell.openExternal(targetUrl);
      }

      return {
        ok: true,
        opened: targetUrl,
        message: `Opened Gmail ${sectionRaw} folder.`
      };
    }

    case 'open_windows_app': {
      return await resolveAndLaunchApp(args.app);
    }

    case 'close_windows_app': {
      return await closeWindowsApp(args.app);
    }

    case 'open_whatsapp_chat': {
      const contact = typeof args.contact === 'string' ? args.contact.trim() : '';
      const message = typeof args.message === 'string' ? args.message.trim() : '';
      if (!contact) {
        return { ok: false, error: 'Please specify a contact name to open in WhatsApp.' };
      }
      await runPowerShellScript(
        'open-whatsapp-chat.ps1',
        message ? ['-Contact', contact, '-Message', message] : ['-Contact', contact],
        true
      );
      return {
        ok: true,
        message: `Opened WhatsApp chat for ${contact}.`
      };
    }

    case 'read_screen_content': {
      let restoredOpacity = false;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.setOpacity(0);
        restoredOpacity = true;
        await new Promise((r) => setTimeout(r, 45));
      }
      let out = '';
      try {
        out = await runPowerShellScript('read-screen-ocr.ps1', ['-ExcludePid', String(process.pid)], true);
      } finally {
        if (restoredOpacity && mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.setOpacity(1);
        }
      }
      const parsed = JSON.parse(out);
      const extracted = String(parsed.text || '').trim();
      const clipped = extracted.length > 4500 ? `${extracted.slice(0, 4500)}\n...(truncated)` : extracted;
      return {
        ok: true,
        activeWindow: parsed.activeWindow || 'Desktop',
        screenResolution: `${parsed.screenWidth}x${parsed.screenHeight}`,
        text: clipped || '(No readable text detected on screen)',
        message: clipped
          ? `Read screen text from "${parsed.activeWindow || 'screen'}".`
          : `Checked screen (${parsed.activeWindow || 'Desktop'}), no text lines found.`
      };
    }

    case 'scroll_window': {
      const direction = String(args.direction || 'down').trim().toLowerCase();
      const amount = typeof args.amount === 'number' && args.amount > 0 ? Math.min(25, Math.round(args.amount)) : 5;
      const target = typeof args.target === 'string' ? args.target.trim() : '';
      const psArgs = ['-Direction', direction, '-Amount', String(amount), '-ExcludePid', String(process.pid)];
      if (target) {
        psArgs.push('-Target', target);
      }
      const out = await runPowerShellScript('scroll-window.ps1', psArgs, true);
      return {
        ok: true,
        direction,
        amount,
        detail: out,
        message: `Scrolled ${direction}${target ? ` in ${target}` : ''}.`
      };
    }

    case 'list_or_find_files': {
      const location = typeof args.location === 'string' ? args.location.trim() : '';
      const query = typeof args.query === 'string' ? args.query.trim() : '';

      const baseDirs = location
        ? getCandidateFolders(location)
        : dedupeExistingDirs([
            app.getPath('desktop'),
            path.join(os.homedir(), 'Desktop'),
            app.getPath('downloads'),
            app.getPath('documents'),
            app.getPath('pictures'),
            'D:\\'
          ]);

      const matches = [];
      const perDirLimit = location ? 80 : 18;
      const depthLimit = query ? 4 : 0;

      for (const dir of baseDirs) {
        const found = searchDirectoryMatches(dir, query, depthLimit, perDirLimit);
        matches.push(...found);
      }

      return {
        ok: true,
        searchedLocations: baseDirs,
        count: matches.length,
        items: matches.slice(0, 80),
        message: `Found ${matches.length} items across ${baseDirs.join(', ')}.`
      };
    }

    case 'open_file_or_folder': {
      const target = typeof args.target === 'string' ? args.target.trim() : '';
      const openInRaw = String(args.openIn || (args.openInVscode ? 'vscode' : 'default')).trim().toLowerCase();
      if (!target) {
        return { ok: false, error: 'Please specify a file or folder name/path to open.' };
      }

      const openResolvedPath = async (resolvedPath) => {
        if (openInRaw === 'vscode' || openInRaw === 'code') {
          await openTargetInVsCode(resolvedPath);
          return { ok: true, path: resolvedPath, openIn: 'vscode', message: `Opened ${resolvedPath} in VS Code.` };
        }
        if (openInRaw === 'explorer') {
          await openTargetInExplorer(resolvedPath);
          return { ok: true, path: resolvedPath, openIn: 'explorer', message: `Opened ${resolvedPath} in File Explorer.` };
        }
        const errMsg = await shell.openPath(resolvedPath);
        if (errMsg) return { ok: false, error: errMsg };
        return { ok: true, path: resolvedPath, message: `Opened ${resolvedPath}` };
      };

      const directCandidates = getCandidateFolders(target);
      if (directCandidates.length > 0) {
        return await openResolvedPath(directCandidates[0]);
      }

      // Check if an open File Explorer or VS Code window already matches that title
      if (openInRaw !== 'vscode') {
        try {
          const focusOut = await runPowerShellScript(
            'focus-window.ps1',
            ['-Action', 'focus', '-Target', target, '-AppFilter', openInRaw === 'explorer' ? 'explorer' : 'all', '-ExcludePid', String(process.pid)],
            true
          );
          if (focusOut.startsWith('FOCUSED:')) {
            const focusedTitle = focusOut.slice('FOCUSED:'.length);
            return { ok: true, focused: focusedTitle, message: `Opened window "${focusedTitle}".` };
          }
        } catch {
          // Continue to filesystem search
        }
      }

      // Search standard locations recursively up to 4 levels
      const searchRoots = dedupeExistingDirs([
        app.getPath('desktop'),
        path.join(os.homedir(), 'Desktop'),
        app.getPath('downloads'),
        app.getPath('documents'),
        app.getPath('pictures'),
        'D:\\'
      ]);

      for (const root of searchRoots) {
        const found = searchDirectoryMatches(root, target, 4, 5);
        if (found.length > 0) {
          return await openResolvedPath(found[0].path);
        }
      }

      return { ok: false, error: `Could not find "${target}" in Desktop, Downloads, Documents, Pictures, D:\\, or open windows.` };
    }

    case 'open_in_vscode': {
      const target = typeof args.target === 'string' ? args.target.trim() : '';
      if (!target) {
        const exe = getVsCodeExePath();
        if (exe) {
          await launchDirectExe(exe);
        } else {
          await launchViaWindowsStart('code');
        }
        return { ok: true, message: 'Opened VS Code.' };
      }

      const resolved = resolveTargetFileOrFolder(target);
      if (resolved) {
        await openTargetInVsCode(resolved);
        return { ok: true, path: resolved, message: `Opened ${resolved} in VS Code.` };
      }

      try {
        const focusOut = await runPowerShellScript(
          'focus-window.ps1',
          ['-Action', 'focus', '-Target', target, '-AppFilter', 'vscode', '-ExcludePid', String(process.pid)],
          true
        );
        if (focusOut.startsWith('FOCUSED:')) {
          const focusedTitle = focusOut.slice('FOCUSED:'.length);
          return { ok: true, focused: focusedTitle, message: `Switched to VS Code window "${focusedTitle}".` };
        }
      } catch {
        // Ignore focus error
      }

      return { ok: false, error: `Could not find file, folder, or VS Code window matching "${target}".` };
    }

    case 'focus_window': {
      const target = typeof args.target === 'string' ? args.target.trim() : '';
      const source = typeof args.source === 'string' ? args.source.trim().toLowerCase() : 'all';
      const out = await runPowerShellScript(
        'focus-window.ps1',
        ['-Action', 'focus', '-Target', target, '-AppFilter', source || 'all', '-ExcludePid', String(process.pid)],
        true
      );
      if (out.startsWith('FOCUSED:')) {
        const label = out.slice('FOCUSED:'.length);
        return { ok: true, focused: label, message: `Opened window "${label}".` };
      }
      if (target) {
        const resolved = resolveTargetFileOrFolder(target);
        if (resolved) {
          if (source === 'vscode' || source === 'code') {
            await openTargetInVsCode(resolved);
            return { ok: true, path: resolved, message: `Opened ${resolved} in VS Code.` };
          }
          await openTargetInExplorer(resolved);
          return { ok: true, path: resolved, message: `Opened ${resolved} in File Explorer.` };
        }
      }
      return { ok: false, error: `No open window found matching "${target || source}".` };
    }

    case 'type_or_press_keys': {
      const action = typeof args.action === 'string' && args.action.trim() ? args.action.trim() : 'write';
      const text = typeof args.text === 'string' ? args.text : '';
      const findText = typeof args.findText === 'string' ? args.findText : '';
      const replaceText = typeof args.replaceText === 'string' ? args.replaceText : '';
      const shortcut = typeof args.shortcut === 'string' ? args.shortcut.trim() : '';
      const count = typeof args.count === 'number' && args.count > 0 ? Math.min(100, Math.round(args.count)) : 1;
      const pressEnter = Boolean(args.pressEnter);

      const psArgs = ['-Action', action, '-Count', String(count), '-ExcludePid', String(process.pid)];
      if (text) psArgs.push('-Text', text);
      if (findText) psArgs.push('-FindText', findText);
      if (replaceText) psArgs.push('-ReplaceText', replaceText);
      if (shortcut) psArgs.push('-Shortcut', shortcut);
      if (pressEnter) psArgs.push('-PressEnter');

      const out = await runPowerShellScript('keyboard-type.ps1', psArgs, true);
      return {
        ok: true,
        action,
        message: text
          ? `${action}: "${text}"`
          : findText
            ? `Replaced "${findText}" with "${replaceText}".`
            : `Executed "${action}" (${shortcut || count}).`,
        detail: out
      };
    }

    case 'vscode_edit_code': {
      const action = typeof args.action === 'string' && args.action.trim() ? args.action.trim() : 'write';
      const lowerAction = action.toLowerCase();
      if (lowerAction === 'open' || lowerAction === 'open_file' || lowerAction === 'open_folder') {
        const target = String(args.target || args.path || args.text || '').trim();
        if (!target) {
          return { ok: false, error: 'Specify target path or folder name to open in VS Code.' };
        }
        const resolved = resolveTargetFileOrFolder(target);
        if (!resolved) {
          return { ok: false, error: `Could not find "${target}" to open in VS Code.` };
        }
        await openTargetInVsCode(resolved);
        return { ok: true, action: lowerAction, path: resolved, message: `VS Code: opened ${resolved}` };
      }
      if (lowerAction === 'focus') {
        const target = String(args.target || args.text || '').trim();
        await runPowerShellScript(
          'focus-window.ps1',
          ['-Action', 'focus', '-Target', target, '-AppFilter', 'vscode', '-ExcludePid', String(process.pid)],
          true
        );
        return { ok: true, action: 'focus', message: target ? `Focused VS Code (${target})` : 'Focused VS Code.' };
      }
      const line = typeof args.line === 'number' && args.line > 0 ? Math.round(args.line) : 0;
      const count = typeof args.count === 'number' && args.count > 0 ? Math.min(100, Math.round(args.count)) : 1;
      const text = typeof args.text === 'string' ? args.text : '';
      const findText = typeof args.findText === 'string' ? args.findText : '';
      const replaceText = typeof args.replaceText === 'string' ? args.replaceText : '';
      const save = Boolean(args.save);
      const after = Boolean(args.after);

      const psArgs = ['-Action', action, '-Count', String(count), '-ExcludePid', String(process.pid)];
      if (line > 0) psArgs.push('-Line', String(line));
      if (text) psArgs.push('-Text', text);
      if (findText) psArgs.push('-FindText', findText);
      if (replaceText) psArgs.push('-ReplaceText', replaceText);
      if (save) psArgs.push('-Save');
      if (after) psArgs.push('-After');

      const out = await runPowerShellScript('vscode-edit.ps1', psArgs, true);
      return {
        ok: true,
        action,
        line,
        message: findText
          ? `VS Code: replaced "${findText}" -> "${replaceText}"`
          : line > 0
            ? `VS Code: ${action} at line ${line}`
            : `VS Code: ${action} completed.`,
        detail: out
      };
    }

    case 'control_media': {
      const action = String(args.action || '').trim().toLowerCase();
      const keyMap = {
        play_pause: 179,
        next: 176,
        previous: 177,
        volume_up: 175,
        volume_down: 174,
        mute: 173
      };

      const vk = keyMap[action];
      if (!vk) {
        return {
          ok: false,
          error: `Unknown media action "${action}". Use play_pause, next, previous, volume_up, volume_down, or mute.`
        };
      }

      await sendVirtualMediaKey(vk);
      return { ok: true, message: `Executed media control: ${action}` };
    }

    case 'capture_open_window': {
      const psArgs = ['-CaptureOnly', '-ExcludePid', String(process.pid)];
      if (args.fromScreen !== false && !args.targetName) {
        psArgs.push('-FromScreen');
      }
      if (typeof args.targetName === 'string' && args.targetName.trim()) {
        psArgs.push('-TargetName', args.targetName.trim());
      }

      // Briefly fade Ganpat to 0 opacity for ~40ms so Ganpat does not cover the image on screen
      let restoredOpacity = false;
      if (mainWindow && !mainWindow.isDestroyed() && psArgs.includes('-FromScreen')) {
        mainWindow.setOpacity(0);
        restoredOpacity = true;
        await new Promise((r) => setTimeout(r, 45));
      }

      let out = '';
      try {
        out = await runPowerShellScript('modify-image.ps1', psArgs, true);
      } finally {
        if (restoredOpacity && mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.setOpacity(1);
        }
      }

      const cap = JSON.parse(out);
      const buf = fs.readFileSync(cap.inputPath);
      return {
        ok: true,
        inputPath: cap.inputPath,
        desktopDir: cap.desktopDir,
        imageBase64: buf.toString('base64'),
        mimeType: 'image/png'
      };
    }

    case 'modify_desktop_image': {
      return await processImageWithLocalBackend(args);
    }

    case 'generate_ai_image': {
      return await processGenerateAiImage(args);
    }

    case 'read_or_copy_clipboard': {
      const action = String(args.action || 'read').trim().toLowerCase();
      if (action === 'copy' || action === 'write') {
        const text = typeof args.text === 'string' ? args.text : '';
        if (!text) {
          return { ok: false, error: 'Provide text to copy to clipboard.' };
        }
        clipboard.writeText(text);
        return { ok: true, action: 'copied', length: text.length, message: 'Copied text to clipboard.' };
      }

      const current = clipboard.readText() || '';
      return {
        ok: true,
        action: 'read',
        text: current.slice(0, 4000),
        isEmpty: !current,
        message: current ? `Read ${current.length} characters from clipboard.` : 'Clipboard is currently empty.'
      };
    }

    case 'get_system_info': {
      const primary = screen.getPrimaryDisplay();
      const totalGb = (os.totalmem() / (1024 ** 3)).toFixed(1);
      const freeGb = (os.freemem() / (1024 ** 3)).toFixed(1);
      return {
        ok: true,
        localTime: new Date().toLocaleString(),
        platform: `${os.type()} ${os.release()} (${os.arch()})`,
        screenResolution: `${primary.size.width}x${primary.size.height}`,
        memory: `${freeGb} GB free / ${totalGb} GB total`
      };
    }

    default:
      return { ok: false, error: `Unknown tool "${name}".` };
  }
}

function registerIpcHandlers() {
  ipcMain.on('set-ignore-mouse-events', (event, ignore, options) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || win.isDestroyed()) return;

    if (ignore) {
      win.setIgnoreMouseEvents(true, options || { forward: true });
    } else {
      win.setIgnoreMouseEvents(false);
    }
  });

  ipcMain.handle('get-window-bounds', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || win.isDestroyed()) return null;
    return win.getBounds();
  });

  ipcMain.handle('get-screen-work-area', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win && !win.isDestroyed()) {
      return screen.getDisplayMatching(win.getBounds()).workArea;
    }
    return screen.getPrimaryDisplay().workArea;
  });

  ipcMain.on('set-window-position', (event, { x, y, width, height }) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || win.isDestroyed()) return;

    const bounds = win.getBounds();
    win.setBounds({
      x: Math.round(x),
      y: Math.round(y),
      width: typeof width === 'number' ? Math.round(width) : bounds.width,
      height: typeof height === 'number' ? Math.round(height) : bounds.height
    });
  });

  ipcMain.handle('get-backend-url', () => {
    return localBackendPort ? `http://127.0.0.1:${localBackendPort}` : '';
  });

  ipcMain.handle('get-model-config', () => {
    return readModelConfig();
  });

  ipcMain.handle('save-model-config', (_event, partial) => {
    return writeModelConfig(partial || {});
  });

  ipcMain.handle('open-model-studio', async () => {
    if (!localBackendPort) {
      return { ok: false, error: 'Model Studio server is not ready yet.' };
    }
    const url = `http://127.0.0.1:${localBackendPort}/model-studio`;
    await shell.openExternal(url);
    return { ok: true, url };
  });

  ipcMain.on('shutdown-app', () => {
    allowWindowClose = true;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.close();
    }
    app.quit();
  });

  ipcMain.handle('run-windows-task', async (_event, { name, args }) => {
    try {
      return await executeWindowsTask(name, args);
    } catch (err) {
      console.error(`[Main] Windows task "${name}" failed:`, err);
      return { ok: false, error: err.message || 'Task execution failed.' };
    }
  });
}

function postJsonHttps(urlString, bodyObj, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlString);
    const bodyStr = JSON.stringify(bodyObj);

    const req = https.request(
      {
        hostname: parsed.hostname,
        path: parsed.pathname + parsed.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(bodyStr)
        },
        timeout: timeoutMs
      },
      (res) => {
        let chunks = '';
        res.on('data', (chunk) => {
          chunks += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(chunks);
          } catch {
            // Non-JSON response
          }
          if (res.statusCode >= 200 && res.statusCode < 300 && json) {
            resolve(json);
          } else {
            const msg = json?.error?.message || `HTTP ${res.statusCode}`;
            reject(new Error(msg));
          }
        });
      }
    );

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('Image editing request timed out.'));
    });
    req.write(bodyStr);
    req.end();
  });
}

const cachedImageModelsByKey = new Map();
const geminiImageQuotaBlockedKeys = new Set();
let cachedWorkingImageModel = '';

function getBinaryHttps(urlString, timeoutMs = 15000, redirectsLeft = 3) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      urlString,
      {
        timeout: timeoutMs,
        headers: { 'User-Agent': 'GanpatDesktopAssistant/1.0' }
      },
      (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && redirectsLeft > 0) {
          const nextUrl = new URL(res.headers.location, urlString).toString();
          res.resume();
          getBinaryHttps(nextUrl, timeoutMs, redirectsLeft - 1).then(resolve, reject);
          return;
        }
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          const contentType = String(res.headers['content-type'] || 'image/jpeg').split(';')[0].trim();
          if (res.statusCode >= 200 && res.statusCode < 300 && buf.length > 512 && contentType.startsWith('image/')) {
            resolve({ buffer: buf, mimeType: contentType });
          } else {
            reject(new Error(`HTTP ${res.statusCode} (${contentType})`));
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('Image download timed out.')));
  });
}

async function fetchPollinationsImage(prompt) {
  const seed = Math.floor(Math.random() * 1000000);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=512&height=512&nologo=true&seed=${seed}`;
  const { buffer, mimeType } = await getBinaryHttps(url, 12000);
  return {
    data: buffer.toString('base64'),
    mimeType,
    modelUsed: 'pollinations-flux'
  };
}

function getJsonHttps(urlString, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const req = https.get(urlString, { timeout: timeoutMs }, (res) => {
      let chunks = '';
      res.on('data', (chunk) => {
        chunks += chunk;
      });
      res.on('end', () => {
        try {
          resolve(JSON.parse(chunks));
        } catch {
          reject(new Error(`Invalid JSON (HTTP ${res.statusCode})`));
        }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('Model lookup timed out.')));
  });
}

async function discoverImageModels(apiKey) {
  if (cachedImageModelsByKey.has(apiKey)) {
    return cachedImageModelsByKey.get(apiKey);
  }

  const genContentDefaults = [
    'gemini-2.5-flash-image',
    'gemini-2.0-flash-exp-image-generation'
  ];
  const imagenDefaults = [
    'imagen-3.0-generate-002'
  ];

  try {
    const data = await getJsonHttps(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      7000
    );
    const models = Array.isArray(data?.models) ? data.models : [];
    const discoveredGen = [];
    const discoveredPredict = [];

    for (const m of models) {
      const shortName = String(m.name || '').replace(/^models\//, '');
      const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      if (/image|banana/i.test(shortName) && methods.includes('generateContent')) {
        discoveredGen.push(shortName);
      }
      if (/imagen/i.test(shortName) && methods.includes('predict')) {
        discoveredPredict.push(shortName);
      }
    }

    const result = {
      genContentModels: [...new Set([...discoveredGen, ...genContentDefaults])].slice(0, 2),
      predictModels: [...new Set([...discoveredPredict, ...imagenDefaults])].slice(0, 1)
    };
    cachedImageModelsByKey.set(apiKey, result);
    return result;
  } catch {
    return {
      genContentModels: genContentDefaults,
      predictModels: imagenDefaults
    };
  }
}

function extractInlineImageFromResponse(result) {
  const candidates = result?.candidates || [];
  for (const cand of candidates) {
    const parts = cand?.content?.parts || [];
    for (const part of parts) {
      const inline = part?.inlineData || part?.inline_data;
      if (inline?.data) {
        return {
          data: inline.data,
          mimeType: inline.mimeType || inline.mime_type || 'image/png'
        };
      }
    }
  }
  return null;
}

async function callGeminiImageModel({ prompt, inputBase64 = '', mimeType = 'image/png', apiKey }) {
  if (!apiKey || !prompt) {
    return { image: null, error: 'Missing Gemini API key or prompt.' };
  }
  if (geminiImageQuotaBlockedKeys.has(apiKey)) {
    return { image: null, error: 'Gemini image quota unavailable for this key; using fast fallback.' };
  }

  // Try the primary model directly without blocking on a ListModels REST roundtrip
  const tryGenModels = cachedWorkingImageModel
    ? [cachedWorkingImageModel]
    : ['gemini-2.5-flash-image'];

  let lastError = 'No image generation model succeeded on this API key.';

  for (const model of tryGenModels) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const parts = [];
      if (inputBase64) {
        parts.push({
          inlineData: {
            mimeType: mimeType || 'image/png',
            data: inputBase64
          }
        });
        parts.push({
          text: `Edit this image cleanly according to this instruction and output the edited image: ${prompt}`
        });
      } else {
        parts.push({
          text: `Generate a high-quality, detailed image for: ${prompt}`
        });
      }

      const result = await postJsonHttps(
        url,
        {
          contents: [{ role: 'user', parts }],
          generationConfig: {
            responseModalities: ['IMAGE', 'TEXT']
          }
        },
        6500
      );

      const extracted = extractInlineImageFromResponse(result);
      if (extracted) {
        cachedWorkingImageModel = model;
        return {
          image: {
            ...extracted,
            modelUsed: model
          },
          error: null
        };
      }
    } catch (err) {
      lastError = `${model}: ${err.message}`;
      console.warn(`[Backend] ${lastError}`);
      if (/429|403|404|quota|billing|limit:\s*0|not found|not supported/i.test(err.message || '')) {
        geminiImageQuotaBlockedKeys.add(apiKey);
      }
    }
  }

  return { image: null, error: lastError };
}

async function processGenerateAiImage(payload = {}) {
  const prompt = String(payload.prompt || '').trim();
  const apiKey = String(payload.apiKey || '').trim();
  if (!prompt) return { ok: false, error: 'Image prompt is required.' };

  const desktopDir = dedupeExistingDirs([
    app.getPath('desktop'),
    path.join(os.homedir(), 'Desktop')
  ])[0] || app.getPath('desktop');

  let finalImage = null;
  let geminiErr = '';

  if (apiKey) {
    const { image, error } = await callGeminiImageModel({ prompt, apiKey });
    if (image?.data) finalImage = image;
    if (error) geminiErr = error;
  }

  // Fast fallback generator when Gemini image quota is 0 so spoken image generation works instantly
  if (!finalImage) {
    try {
      finalImage = await fetchPollinationsImage(prompt);
    } catch (polyErr) {
      return {
        ok: false,
        error: `AI image generation failed (${geminiErr || polyErr.message}).`
      };
    }
  }

  const ext = finalImage.mimeType.includes('jpeg') ? 'jpg' : 'png';
  const stamp = new Date().toTimeString().slice(0, 8).replace(/:/g, '');
  const outPath = path.join(desktopDir, `ganpat_ai_${stamp}.${ext}`);
  fs.writeFileSync(outPath, Buffer.from(finalImage.data, 'base64'));

  return {
    ok: true,
    outputPath: outPath,
    modelUsed: finalImage.modelUsed,
    prompt,
    previewDataUrl: `data:${finalImage.mimeType};base64,${finalImage.data}`,
    message: `Generated AI image via ${finalImage.modelUsed} -> ${outPath}`
  };
}

async function describeImageForAiEdit(inputBase64, mimeType, editPrompt, apiKey) {
  if (!apiKey || !inputBase64 || !editPrompt) return null;
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await postJsonHttps(
        url,
        {
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType: mimeType || 'image/png',
                    data: inputBase64
                  }
                },
                {
                  text: `Look at the main image visible in this screenshot (ignore any desktop icons/taskbar). Write ONE concise descriptive image-generation prompt (under 45 words) preserving the main subject, pose, composition, and colors, while applying this exact edit: "${editPrompt}". Output ONLY the final prompt text.`
                }
              ]
            }
          ]
        },
        6000
      );
      const text = res?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return text.replace(/^["']|["']$/g, '');
    } catch (err) {
      console.warn(`[Backend] Vision prompt (${model}) failed:`, err.message);
    }
  }
  return null;
}

async function processImageWithLocalBackend(payload = {}) {
  const args = payload || {};
  const desktopDir = dedupeExistingDirs([
    app.getPath('desktop'),
    path.join(os.homedir(), 'Desktop')
  ])[0] || app.getPath('desktop');

  let inputPath = typeof args.inputPath === 'string' ? args.inputPath : '';
  let inputBase64 = typeof args.imageBase64 === 'string' ? args.imageBase64 : '';
  let mimeType = typeof args.mimeType === 'string' ? args.mimeType : 'image/png';

  // Step 1: Directly screenshot open image/desktop (hiding Ganpat briefly) if raw image wasn't supplied
  if (!inputBase64) {
    const capArgs = ['-CaptureOnly', '-ExcludePid', String(process.pid)];
    if (typeof args.targetName === 'string' && args.targetName.trim()) {
      capArgs.push('-TargetName', args.targetName.trim());
    }
    if (args.fromScreen !== false && !(typeof args.targetName === 'string' && args.targetName.trim())) {
      capArgs.push('-FromScreen');
    }

    let restoredOpacity = false;
    if (mainWindow && !mainWindow.isDestroyed() && capArgs.includes('-FromScreen')) {
      mainWindow.setOpacity(0);
      restoredOpacity = true;
      await new Promise((r) => setTimeout(r, 45));
    }

    let capOut = '';
    try {
      capOut = await runPowerShellScript('modify-image.ps1', capArgs, true);
    } finally {
      if (restoredOpacity && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.setOpacity(1);
      }
    }

    const cap = JSON.parse(capOut);
    inputPath = cap.inputPath;
    inputBase64 = fs.readFileSync(inputPath).toString('base64');
  }

  const editPrompt = typeof args.editPrompt === 'string' ? args.editPrompt.trim() : '';
  const apiKey = typeof args.apiKey === 'string' ? args.apiKey.trim() : '';
  const hasGeometricTransform =
    [90, 180, 270].includes(args.rotate) ||
    args.flip === 'horizontal' ||
    args.flip === 'vertical' ||
    args.cropSquare === true ||
    (typeof args.resizeWidth === 'number' && args.resizeWidth > 16);

  let aiFallbackError = '';

  // Step 2: Run Gemini image editing model when an AI edit prompt & API key are available
  if (apiKey && !hasGeometricTransform && (editPrompt || (args.effect && args.effect !== 'none'))) {
    const promptForModel =
      editPrompt ||
      `Apply a clean, natural ${args.effect.replace(/_/g, ' ')} photographic look to this image.`;

    const { image, error } = await callGeminiImageModel({
      prompt: promptForModel,
      inputBase64,
      mimeType,
      apiKey
    });
    if (image?.data) {
      const ext = image.mimeType.includes('jpeg') ? 'jpg' : 'png';
      const baseName = inputPath ? path.basename(inputPath, path.extname(inputPath)) : 'ganpat_window';
      const stamp = new Date().toTimeString().slice(0, 8).replace(/:/g, '');
      const outPath = path.join(desktopDir, `${baseName}_edited_${stamp}.${ext}`);
      fs.writeFileSync(outPath, Buffer.from(image.data, 'base64'));

      return {
        ok: true,
        inputPath,
        outputPath: outPath,
        modelUsed: image.modelUsed,
        effectsApplied: editPrompt || args.effect || 'ai_edit',
        previewDataUrl: `data:${image.mimeType};base64,${image.data}`,
        message: `Edited image via ${image.modelUsed} -> ${outPath}`
      };
    }
    if (error) {
      aiFallbackError = error;
    }

    // Step 2b: Vision-guided AI edit fallback when Gemini native image-edit quota is 0
    const isSimpleLocalFilter =
      !editPrompt ||
      /^(grayscale|black\s*and\s*white|sepia|warm|cool|blur|brighter|darker|invert|vintage|auto_enhance)$/i.test(
        editPrompt
      );
    if (!isSimpleLocalFilter) {
      try {
        const visionPrompt = await describeImageForAiEdit(inputBase64, mimeType, promptForModel, apiKey);
        const reimagined = await fetchPollinationsImage(visionPrompt || promptForModel);
        if (reimagined?.data) {
          const ext = reimagined.mimeType.includes('jpeg') ? 'jpg' : 'png';
          const stamp = new Date().toTimeString().slice(0, 8).replace(/:/g, '');
          const outPath = path.join(desktopDir, `ganpat_ai_edited_${stamp}.${ext}`);
          fs.writeFileSync(outPath, Buffer.from(reimagined.data, 'base64'));

          return {
            ok: true,
            inputPath,
            outputPath: outPath,
            modelUsed: visionPrompt ? 'gemini-vision+pollinations' : reimagined.modelUsed,
            effectsApplied: editPrompt,
            previewDataUrl: `data:${reimagined.mimeType};base64,${reimagined.data}`,
            message: `AI modified image -> ${outPath}`
          };
        }
      } catch (aiErr) {
        aiFallbackError = aiFallbackError ? `${aiFallbackError}; ${aiErr.message}` : aiErr.message;
      }
    }
  }

  // Step 3: Local GDI filter fallback (fast, offline-safe, non-intrusive via -NoOpen)
  const psArgs = ['-NoOpen', '-ExcludePid', String(process.pid)];
  if (inputPath && fs.existsSync(inputPath)) {
    psArgs.push('-TargetName', inputPath);
  } else {
    psArgs.push('-FromScreen');
  }
  if (typeof args.effect === 'string' && args.effect.trim()) {
    psArgs.push('-Effect', args.effect.trim());
  } else if (editPrompt) {
    // Infer sensible fallback effect if AI model was unavailable
    const p = editPrompt.toLowerCase();
    if (/black.?white|grayscale|mono/.test(p)) psArgs.push('-Effect', 'grayscale');
    else if (/sepia|retro|old/.test(p)) psArgs.push('-Effect', 'sepia');
    else if (/warm|golden|sunset/.test(p)) psArgs.push('-Effect', 'warm');
    else if (/cool|blue|cyber/.test(p)) psArgs.push('-Effect', 'cool');
    else if (/blur|soft/.test(p)) psArgs.push('-Effect', 'blur');
    else if (/bright/.test(p)) psArgs.push('-Effect', 'brighter');
    else if (/dark|night/.test(p)) psArgs.push('-Effect', 'darker');
    else psArgs.push('-Effect', 'auto_enhance');
  }
  if (typeof args.brightness === 'number' && !Number.isNaN(args.brightness)) {
    psArgs.push('-Brightness', String(args.brightness));
  }
  if (typeof args.contrast === 'number' && !Number.isNaN(args.contrast)) {
    psArgs.push('-Contrast', String(args.contrast));
  }
  if (typeof args.rotate === 'number' && [90, 180, 270].includes(args.rotate)) {
    psArgs.push('-Rotate', String(args.rotate));
  }
  if (typeof args.flip === 'string' && args.flip.trim()) {
    psArgs.push('-Flip', args.flip.trim());
  }
  if (typeof args.resizeWidth === 'number' && args.resizeWidth > 16) {
    psArgs.push('-ResizeWidth', String(Math.round(args.resizeWidth)));
  }
  if (args.cropSquare === true) {
    psArgs.push('-CropSquare');
  }
  if (args.overwrite === true) {
    psArgs.push('-Overwrite');
  }

  const out = await runPowerShellScript('modify-image.ps1', psArgs, true);
  const parsed = JSON.parse(out);
  const previewB64 = fs.readFileSync(parsed.outputPath).toString('base64');

  return {
    ...parsed,
    modelUsed: 'local-image-processor',
    aiError: aiFallbackError || null,
    previewDataUrl: `data:image/png;base64,${previewB64}`,
    message: aiFallbackError
      ? `Local filter applied (${parsed.effectsApplied}); AI model note: ${aiFallbackError}`
      : `Edited image locally (${parsed.effectsApplied}) -> ${parsed.outputPath}`
  };
}

function startLocalBackendServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      const reqPath = (req.url || '/').split('?')[0];

      if (req.method === 'GET' && (reqPath === '/model-studio' || reqPath === '/model-studio.html')) {
        const candidates = [
          path.join(__dirname, 'public', 'model-studio.html'),
          path.join(__dirname, 'dist', 'model-studio.html')
        ];
        const studioPath = candidates.find((p) => fs.existsSync(p));
        if (!studioPath) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Model Studio page not found.');
          return;
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(fs.readFileSync(studioPath, 'utf8'));
        return;
      }

      if (req.method === 'GET' && reqPath === '/api/model-config') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, config: readModelConfig() }));
        return;
      }

      if (req.method === 'POST' && reqPath === '/api/model-config') {
        const chunks = [];
        req.on('data', (chunk) => chunks.push(chunk));
        req.on('end', () => {
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            const payload = raw ? JSON.parse(raw) : {};
            const saved = writeModelConfig(payload);
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: true, config: saved }));
          } catch (err) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: err.message || 'Invalid model config.' }));
          }
        });
        return;
      }

      if (req.method === 'POST' && reqPath === '/api/model-action') {
        const chunks = [];
        req.on('data', (chunk) => chunks.push(chunk));
        req.on('end', () => {
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            const payload = raw ? JSON.parse(raw) : {};
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('model-action', payload);
            }
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: true }));
          } catch (err) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: err.message || 'Invalid action payload.' }));
          }
        });
        return;
      }

      if (req.method === 'POST' && (reqPath === '/api/edit-image' || reqPath === '/api/generate-image')) {
        const chunks = [];
        req.on('data', (chunk) => chunks.push(chunk));
        req.on('end', async () => {
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            const payload = raw ? JSON.parse(raw) : {};
            const result = reqPath === '/api/generate-image'
              ? await processGenerateAiImage(payload)
              : await processImageWithLocalBackend(payload);
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(result));
          } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: err.message || 'Image request failed.' }));
          }
        });
        return;
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Not found' }));
    });

    const finishListen = () => {
      const addr = server.address();
      localBackendPort = addr && typeof addr === 'object' ? addr.port : null;
      resolve();
    };
    server.once('error', () => {
      server.listen(0, '127.0.0.1', finishListen);
    });
    server.listen(47832, '127.0.0.1', finishListen);
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    await startLocalBackendServer();
    // Pre-compile the shared native Win32 assembly once in background so PS1 tools run in ~15ms
    runPowerShellScript('native-loader.ps1', [], false).catch(() => {});
    configureMediaPermissions();
    registerIpcHandlers();
    createWindow();

    const micShortcutRegistered = globalShortcut.register('CommandOrControl+Shift+M', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('toggle-mic-mute');
      }
    });
    if (!micShortcutRegistered) {
      console.warn('[shortcut] Could not register CommandOrControl+Shift+M global mic shortcut.');
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
