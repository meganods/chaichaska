const app = require('./app');
const env = require('./config/env');
const { initFirebase, testDatabaseConnection, getDatabaseMode } = require('./config/firebase');

async function startServer() {
  try {
    initFirebase();
    await testDatabaseConnection();
    console.log(`[Database] Connected (${getDatabaseMode()}).`);
  } catch (err) {
    console.error('[Database] Startup database check warning:', err.message);
    if (env.nodeEnv === 'production') {
      process.exit(1);
    }
  }

  app.listen(env.port, () => {
    console.log(`[Server] Chai Chaska API running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

startServer();
