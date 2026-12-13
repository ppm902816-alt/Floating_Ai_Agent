const { app, BrowserWindow } = require('electron');

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    show: true,
    x: 40,
    y: 40,
    title: 'Ganpat Demo Video Renderer',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false
    }
  });
  win.setMenuBarVisibility(false);
  win.webContents.on('console-message', (_e, level, msg, line) => {
    console.log(`[Renderer:${level}@${line}] ${msg}`);
  });
  win.webContents.on('did-fail-load', (_e, code, desc, url) => {
    console.error(`[did-fail-load] ${code} ${desc} ${url}`);
  });
  win.webContents.on('render-process-gone', (_e, details) => {
    console.error('[render-process-gone]', details);
  });
  win.loadURL('http://127.0.0.1:47911/demo-video.html');
});

app.on('window-all-closed', () => {
  app.quit();
});
