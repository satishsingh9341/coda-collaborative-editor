const path = require('path');

// If started with plain `node electron/main.js` (e.g. on Render), run the web server instead
if (!process.versions.electron) {
  process.env.NODE_ENV = process.env.NODE_ENV || 'production';
  require(path.join(__dirname, '..', 'server', 'index.js'));
} else {
const { app, BrowserWindow, shell } = require('electron');
const net = require('net');

let mainWindow = null;

function isPortFree(port) {
  return new Promise((resolve) => {
    const tester = net.createServer()
      .once('error', () => resolve(false))
      .once('listening', () => tester.close(() => resolve(true)))
      .listen(port, '127.0.0.1');
  });
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

async function waitForHealth(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (res.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

async function createWindow() {
  const preferred = 3001;
  const port = (await isPortFree(preferred)) ? preferred : await getFreePort();

  process.env.PORT = String(port);
  process.env.NODE_ENV = 'production';

  require(path.join(__dirname, '..', 'server', 'index.js'));

  await waitForHealth(port);

  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 620,
    title: 'Coda — Collaborative Code Editor',
    backgroundColor: '#0d0d12',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(`http://127.0.0.1:${port}`) && !url.startsWith(`http://localhost:${port}`)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  await mainWindow.loadURL(`http://127.0.0.1:${port}`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});
}
