require('dotenv').config();
const app = require('../src/app');
const connectDB = require('../src/config/database');

// One shared connection per warm instance. If the attempt fails, forget it so
// the next request retries instead of the instance staying broken.
let dbReady = null;
const ensureDb = () => {
  if (!dbReady) {
    dbReady = connectDB().catch((err) => {
      dbReady = null;
      throw err;
    });
  }
  return dbReady;
};

// Start connecting during cold start, before the first request is routed.
ensureDb().catch(() => {});

module.exports = async (req, res) => {
  try {
    await ensureDb();
  } catch {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Retry-After', '2');
    return res.end(JSON.stringify({ success: false, message: 'Database temporarily unavailable, please retry' }));
  }
  return app(req, res);
};
