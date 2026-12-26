const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');

let mainWindow;
let backendProcess;
const isDev = process.env.NODE_ENV === 'development';

function getBackendPath() {
  if (isDev) {
    return {
      exe: path.join(__dirname, '../../backend/venv/Scripts/python.exe'),
      args: [path.join(__dirname, '../../backend/main.py')],
    };
  } else {
    return {
      exe: path.join(process.resourcesPath, 'backend', 'backend.exe'),
      args: [],
    };
  }
}

function startBackend() {
  const { exe, args } = getBackendPath();
  backendProcess = spawn(exe, args, { cwd: path.dirname(exe) });

  backendProcess.stdout.on('data', (data) => {
    console.log('[Backend]', data.toString());
  });

  backendProcess.stderr.on('data', (data) => {
    console.error('[Backend ERR]', data.toString());
  });

  backendProcess.on('error', (err) => {
    console.error('[Backend Failed to start]', err);
    dialog.showErrorBox(
      'Backend Error',
      'Failed to start the backend server. Make sure the app is installed correctly.\n\n' + err.message
    );
  });
}

function waitForBackend(url, retries, delay, callback) {
  http.get(url, (res) => {
    if (res.statusCode === 200) {
      callback(null);
    } else {
      retry();
    }
  }).on('error', () => {
    retry();
  });

  function retry() {
    if (retries <= 0) {
      callback(new Error('Backend did not start in time.'));
    } else {
      setTimeout(() => waitForBackend(url, retries - 1, delay, callback), delay);
    }
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 768,
    minWidth: 1024,
    minHeight: 700,
    autoHideMenuBar: true,
    title: 'Pharmacy Manager',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  startBackend();

  // Wait until backend health check passes (max ~30 seconds)
  waitForBackend('http://127.0.0.1:8000/', 30, 1000, (err) => {
    if (err) {
      dialog.showErrorBox('Startup Error', 'Could not connect to the backend after 30 seconds. Try restarting the app.');
    }
    createWindow();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (backendProcess) {
    backendProcess.kill();
  }
});
