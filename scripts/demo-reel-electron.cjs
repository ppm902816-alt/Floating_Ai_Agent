const { app, BrowserWindow } = require('electron');

app.disableHardwareAcceleration();

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 380,
    height: 680,
    show: false,
    title: 'Ganpat Instagram Setup Reel Renderer',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      backgroundThrottling: false
    }
  });
  win.setMenuBarVisibility(false);
  win.on('close', () => {
    console.log('[BrowserWindow close event]');
  });
  win.webContents.on('console-message', (_e, level, msg, line) => {
    console.log(`[ReelRenderer:${level}@${line}] ${msg}`);
  });
  win.webContents.on('did-fail-load', (_e, code, desc, url) => {
    console.error(`[did-fail-load] ${code} ${desc} ${url}`);
  });
  win.webContents.on('render-process-gone', (_e, details) => {
    console.error('[render-process-gone]', details.reason, details.exitCode);
  });
  win.on('closed', () => {
    console.log('[BrowserWindow closed]');
  });
  win.loadURL('http://127.0.0.1:47913/demo-reel.html');
});

app.on('will-quit', () => {
  console.log('[Electron app will-quit]');
});

app.on('window-all-closed', () => {
  console.log('[Electron window-all-closed]');
  app.quit();
});
