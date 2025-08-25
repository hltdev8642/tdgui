import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';

const isDev = process.env.NODE_ENV === 'development';
let lastProjectPath: string | undefined;
let lastLuaExportPath: string | undefined;

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    }
  });

  if (isDev) {
    win.loadURL('http://localhost:5173');
  } else {
    const indexPath = path.join(__dirname, '..', '..', 'index.html');
    win.loadFile(indexPath);
  }
}

ipcMain.handle('project:save', async (_e, data: string) => {
  try {
    const json = data; // already stringified
    const file = lastProjectPath || (await dialog.showSaveDialog({
      title: 'Save Project',
      filters: [{ name: 'Teardown UI Project', extensions: ['tdproj.json'] }]
    })).filePath;
    if (!file) return { canceled: true };
    await fs.writeFile(file, json, 'utf8');
    lastProjectPath = file;
    return { ok: true, path: file };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('project:load', async () => {
  try {
    const res = await dialog.showOpenDialog({
      title: 'Open Project',
      filters: [{ name: 'Teardown UI Project', extensions: ['tdproj.json'] }],
      properties: ['openFile']
    });
    if (res.canceled || !res.filePaths[0]) return { canceled: true };
    const file = res.filePaths[0];
    const content = await fs.readFile(file, 'utf8');
    lastProjectPath = file;
    return { ok: true, path: file, content };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('project:exportLua', async (_e, lua: string) => {
  try {
    const file = lastLuaExportPath || (await dialog.showSaveDialog({
      title: 'Export Lua',
      filters: [{ name: 'Lua Script', extensions: ['lua'] }]
    })).filePath;
    if (!file) return { canceled: true };
    await fs.writeFile(file, lua, 'utf8');
    lastLuaExportPath = file;
    return { ok: true, path: file };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
