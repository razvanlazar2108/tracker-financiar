const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

let mainWindow = null;
let serverProcess = null;
const logPath = path.join(app.getPath('desktop'), 'eroare_badger.txt');

function logError(title, err) {
  const text = err && (err.stack || err.message) ? (err.stack || err.message) : String(err);
  const content = `[${new Date().toISOString()}] ${title}:\n${text}\n\n`;
  try {
    fs.appendFileSync(logPath, content);
  } catch (e) {}
  try {
    dialog.showErrorBox(title, text);
  } catch (e) {}
}

process.on('uncaughtException', (err) => logError('uncaughtException Electron', err));
process.on('unhandledRejection', (reason) => logError('unhandledRejection Electron', reason));

function getBasePath() {
  if (app.isPackaged) {
    const appDir = path.join(process.resourcesPath, 'app');
    return fs.existsSync(appDir) ? appDir : process.resourcesPath;
  }
  return __dirname;
}

function startBackendServer() {
  const basePath = getBasePath();
  const serverPath = path.join(basePath, 'backend', 'server.js');

  if (!fs.existsSync(serverPath)) {
    logError('Lipsește fișierul backend', `Nu s-a găsit: ${serverPath}`);
    return;
  }

  const nodeExecutable = process.execPath;

  serverProcess = spawn(nodeExecutable, [serverPath], {
    env: {
      ...process.env,
      PORT: '5000',
      ELECTRON_APP_DATA: app.getPath('userData'),
      ELECTRON_RUN_AS_NODE: '1'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  serverProcess.stdout.on('data', (data) => {
    console.log(`[Backend]: ${data}`);
  });

  serverProcess.stderr.on('data', (data) => {
    const msg = data.toString();
    console.error(`[Backend Error]: ${msg}`);
    fs.appendFileSync(logPath, `[Backend Stderr]: ${msg}\n`);
  });

  serverProcess.on('exit', (code, signal) => {
    if (code !== 0 && code !== null) {
      logError('Serverul s-a oprit neașteptat', `Cod ieșire backend: ${code}, semnal: ${signal}`);
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 1024,
    minHeight: 700,
    title: 'BADGER - Management Financiar Personal',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  const basePath = getBasePath();
  const htmlPath = path.join(basePath, 'frontend', 'dist', 'index.html');

  if (fs.existsSync(htmlPath)) {
    mainWindow.loadFile(htmlPath);
  } else {
    logError('Lipsește index.html', `Nu a fost găsit la: ${htmlPath}`);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // 1. Asigurăm crearea folderului de date
  try {
    const dataFolder = app.getPath('userData');
    if (!fs.existsSync(dataFolder)) {
      fs.mkdirSync(dataFolder, { recursive: true });
    }
  } catch (err) {}

  // 2. Pornim serverul backend
  startBackendServer();

  // 3. Deschidem fereastra după 1.5 secunde ca backend-ul și baza SQLite să fie 100% pregătite
  setTimeout(() => {
    createWindow();
  }, 10);
});

// Oprim backend-ul la ieșire
app.on('before-quit', () => {
  if (serverProcess) {
    try {
      serverProcess.kill();
    } catch (e) {}
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});