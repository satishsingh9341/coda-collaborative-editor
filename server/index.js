require('dotenv').config();

// node-pty's WindowsPtyAgent.kill() calls an internal promise with no .catch()
// (fails with "AttachConsole failed" on some Windows/Node combos), which would
// otherwise crash the whole process — and every WebSocket in it — every time a
// terminal session ends. Log and keep running instead.
process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled rejection (ignored):', reason);
});
process.on('uncaughtException', (err) => {
  console.error('[server] Uncaught exception (ignored):', err);
});

const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const { setupWSConnection } = require('y-websocket/bin/utils');
const app = require('./app');
const { connectMongoOnce } = require('./app');
const handleTerminal = require('./terminal');
const handleLobby    = require('./lobby');

// Serve built frontend in production or on Render (when dist/ exists)
const distDir = path.join(__dirname, '..', 'dist');
if ((process.env.NODE_ENV === 'production' || process.env.RENDER) && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws') || req.path.startsWith('/lobby') || req.path.startsWith('/terminal')) {
      return next();
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true });

const SECRET = process.env.JWT_SECRET || 'coda_dev_secret_change_in_production';

// Separate WS server for terminals (no auth in the wss layer — terminal.js handles it)
const termWss  = new WebSocket.Server({ noServer: true });
const lobbyWss = new WebSocket.Server({ noServer: true });

termWss.on('connection', handleTerminal);
lobbyWss.on('connection', (ws, req) => {
  handleLobby(ws, req).catch((err) => {
    console.error('[lobby] unhandled error:', err);
    if (ws.readyState <= 1) ws.close(4000, 'Server error');
  });
});

server.on('upgrade', (req, socket, head) => {
  try {
    const parsed = new URL(req.url, 'http://localhost');

    if (parsed.pathname.startsWith('/terminal')) {
      termWss.handleUpgrade(req, socket, head, (ws) => termWss.emit('connection', ws, req));
      return;
    }

    if (parsed.pathname.startsWith('/lobby/')) {
      const token = parsed.searchParams.get('token');
      try { jwt.verify(token, SECRET); } catch {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }
      lobbyWss.handleUpgrade(req, socket, head, (ws) => lobbyWss.emit('connection', ws, req));
      return;
    }

    if (!parsed.pathname.startsWith('/ws/')) {
      socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
      socket.destroy();
      return;
    }

    // Yjs WS — verify JWT and check lobby approval
    const token = parsed.searchParams.get('token');
    let payload;
    try { payload = jwt.verify(token, SECRET); } catch {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    const userId   = String(payload.id || payload._id || payload.userId || '');
    const roomId   = parsed.pathname.slice(4);
    const approved = handleLobby.approvedUsers.get(roomId);

    if (approved && !approved.has(userId)) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  } catch {
    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
    socket.destroy();
  }
});

wss.on('connection', (conn, req) => {
  const parsed = new URL(req.url, 'http://localhost');
  const roomId = parsed.pathname.slice(4);
  setupWSConnection(conn, req, { docName: roomId, gc: true });
});

const PORT = process.env.PORT || 3001;

connectMongoOnce();

server.listen(PORT, () =>
  console.log(`[server] Listening on http://localhost:${PORT}`)
);
