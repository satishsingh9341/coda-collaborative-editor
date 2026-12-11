require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { setMongoConnected } = require('./store');

let mongoPromise = null;
function connectMongoOnce() {
  if (mongoPromise) return mongoPromise;
  const uri = process.env.MONGODB_URI;
  // On Vercel/serverless, avoid hanging on localhost if MONGODB_URI is not configured
  if (!uri && process.env.VERCEL) {
    mongoPromise = Promise.resolve(false);
    return mongoPromise;
  }
  mongoPromise = mongoose
    .connect(uri || 'mongodb://localhost:27017/coda', {
      serverSelectionTimeoutMS: 2000,
    })
    .then(() => {
      setMongoConnected(true);
      console.log('[server] MongoDB connected — using persistent storage');
      return true;
    })
    .catch(() => {
      console.log('[server] MongoDB unavailable — using in-memory storage');
      return false;
    });
  return mongoPromise;
}

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use(async (_, __, next) => {
  await connectMongoOnce();
  next();
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/rooms', require('./routes/rooms'));
app.use('/api/execute', require('./routes/execute'));
app.use('/api/ai', require('./routes/ai'));
app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

module.exports = app;
module.exports.connectMongoOnce = connectMongoOnce;
