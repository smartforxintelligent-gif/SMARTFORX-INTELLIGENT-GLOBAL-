/**
 * SMARTFORX INTELLIGENT · C.E.O THE FOUNDER — Hardened Desktop Application Entry (Electron)
 * Packages the SMARTFORX platform into a standalone Windows (.exe), macOS (.dmg),
 * or Linux (.AppImage) desktop application.
 */
const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

const APP_ORIGIN = process.env.SMARTFORX_DESKTOP_URL || 'http://localhost:3000';

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
    backgroundColor: '#09090B',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  if (process.env.SMARTFORX_DESKTOP_URL || !app.isPackaged) {
    win.loadURL(APP_ORIGIN);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  // Enforce navigation allowlist and deny arbitrary popups
  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' && parsed.origin !== new URL(APP_ORIGIN).origin) {
        shell.openExternal(url);
      }
    } catch {
      // Ignore malformed URLs
    }
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
