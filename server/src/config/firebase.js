const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const env = require('./env');
const { createLocalStorageDb } = require('./localStoreDb');

let firestoreInstance = null;
let overrideDb = null;
let activeBackendMode = 'uninitialized';

function resolveServiceAccount() {
  if (env.firebaseServiceAccountPath) {
    const resolvedPath = path.isAbsolute(env.firebaseServiceAccountPath)
      ? env.firebaseServiceAccountPath
      : path.resolve(__dirname, '../../', env.firebaseServiceAccountPath);

    if (fs.existsSync(resolvedPath)) {
      const raw = fs.readFileSync(resolvedPath, 'utf8');
      return JSON.parse(raw);
    }
  }

  if (
    env.firebaseProjectId &&
    env.firebaseClientEmail &&
    env.firebasePrivateKey &&
    !env.firebaseProjectId.includes('your-firebase-project-id')
  ) {
    return {
      projectId: env.firebaseProjectId,
      clientEmail: env.firebaseClientEmail,
      privateKey: env.firebasePrivateKey,
    };
  }

  return null;
}

function initFirebase() {
  if (overrideDb) {
    return overrideDb;
  }
  if (firestoreInstance) {
    return firestoreInstance;
  }

  const serviceAccount = resolveServiceAccount();
  const hasFirebaseConfig =
    Boolean(env.firestoreEmulatorHost) ||
    Boolean(serviceAccount) ||
    Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS);

  if (env.dbMode === 'local' || (env.dbMode === 'auto' && !hasFirebaseConfig)) {
    const dbFilePath = path.isAbsolute(env.localDbPath)
      ? env.localDbPath
      : path.resolve(__dirname, '../../', env.localDbPath);
    firestoreInstance = createLocalStorageDb(dbFilePath);
    activeBackendMode = 'local-storage';
    return firestoreInstance;
  }

  if (!admin.apps.length) {
    if (env.firestoreEmulatorHost) {
      process.env.FIRESTORE_EMULATOR_HOST = env.firestoreEmulatorHost;
      admin.initializeApp({
        projectId: env.firebaseProjectId || 'chai-chaska-local',
      });
    } else if (serviceAccount) {
      const appConfig = {
        credential: admin.credential.cert(serviceAccount),
      };
      if (env.firebaseStorageBucket) {
        appConfig.storageBucket = env.firebaseStorageBucket;
      }
      admin.initializeApp(appConfig);
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
      });
    } else {
      throw new Error(
        'Firebase credentials not configured. Provide server/serviceAccountKey.json, set FIREBASE_* env vars, or set DB_MODE=local.'
      );
    }
  }

  firestoreInstance = admin.firestore();
  firestoreInstance.settings({ ignoreUndefinedProperties: true });
  activeBackendMode = 'firebase-firestore';
  return firestoreInstance;
}

function getDb() {
  if (overrideDb) {
    return overrideDb;
  }
  return initFirebase();
}

function getDatabaseMode() {
  if (overrideDb) return 'test-memory';
  if (activeBackendMode === 'uninitialized') initFirebase();
  return activeBackendMode;
}

function setTestDb(customDb) {
  overrideDb = customDb;
  activeBackendMode = 'test-memory';
}

function resetDb() {
  overrideDb = null;
  firestoreInstance = null;
  activeBackendMode = 'uninitialized';
}

async function testDatabaseConnection() {
  const db = getDb();
  await db.collection('_health').doc('ping').set(
    {
      service: 'chai-chaska-api',
      mode: getDatabaseMode(),
      checked_at: new Date().toISOString(),
    },
    { merge: true }
  );
  const snap = await db.collection('_health').doc('ping').get();
  return snap.exists;
}

module.exports = {
  admin,
  initFirebase,
  getDb,
  getDatabaseMode,
  setTestDb,
  resetDb,
  testDatabaseConnection,
};
