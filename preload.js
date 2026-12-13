const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  setIgnoreMouseEvents: (ignore, options) => {
    ipcRenderer.send('set-ignore-mouse-events', ignore, options);
  },
  getWindowBounds: () => ipcRenderer.invoke('get-window-bounds'),
  getScreenWorkArea: () => ipcRenderer.invoke('get-screen-work-area'),
  setWindowPosition: (bounds) => {
    ipcRenderer.send('set-window-position', bounds);
  },
  runWindowsTask: (name, args) => ipcRenderer.invoke('run-windows-task', { name, args }),
  getBackendUrl: () => ipcRenderer.invoke('get-backend-url'),
  getModelConfig: () => ipcRenderer.invoke('get-model-config'),
  saveModelConfig: (partial) => ipcRenderer.invoke('save-model-config', partial),
  openModelStudio: () => ipcRenderer.invoke('open-model-studio'),
  shutdownApp: () => ipcRenderer.send('shutdown-app'),
  onModelConfigUpdated: (callback) => {
    const handler = (_event, config) => callback(config);
    ipcRenderer.on('model-config-updated', handler);
    return () => ipcRenderer.removeListener('model-config-updated', handler);
  },
  onModelAction: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('model-action', handler);
    return () => ipcRenderer.removeListener('model-action', handler);
  },
  onToggleMicShortcut: (callback) => {
    const handler = () => callback();
    ipcRenderer.on('toggle-mic-mute', handler);
    return () => ipcRenderer.removeListener('toggle-mic-mute', handler);
  },
  onRequestSleepShutdown: (callback) => {
    const handler = () => callback();
    ipcRenderer.on('request-sleep-shutdown', handler);
    return () => ipcRenderer.removeListener('request-sleep-shutdown', handler);
  }
});
