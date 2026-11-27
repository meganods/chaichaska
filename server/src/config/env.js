const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter(Boolean)
  .map((host) => `https://${host.replace(/^https?:\/\//, '')}`);

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isVercel: Boolean(process.env.VERCEL),
  port: Number(process.env.PORT) || 5000,
  corsOrigin: Array.from(
    new Set([
      ...(process.env.CORS_ORIGIN || 'http://localhost:5173')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
      ...vercelOrigins,
    ])
  ),
  jwtSecret:
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === 'production'
      ? ''
      : 'chai_chaska_dev_only_secret_change_in_production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  dbMode: (process.env.DB_MODE || 'auto').toLowerCase(),
  localDbPath:
    process.env.LOCAL_DB_PATH ||
    (process.env.VERCEL ? '/tmp/chai-chaska-db.json' : './data/db.json'),
  firebaseServiceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '',
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
  firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
  firebasePrivateKey: process.env.FIREBASE_PRIVATE_KEY
    ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
    : '',
  firebaseStorageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
  firestoreEmulatorHost: process.env.FIRESTORE_EMULATOR_HOST || '',
  adminName: process.env.ADMIN_NAME || 'Chai Chaska Admin',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@chaichaska.co.in',
  adminPassword: process.env.ADMIN_PASSWORD || 'ChaiChaska@2026',
  whatsappNumber: (process.env.WHATSAPP_NUMBER || '919667623123').replace(/\D/g, ''),
  cafeName: process.env.CAFE_NAME || 'Chai Chaska',
};

if (env.nodeEnv === 'production' && !env.jwtSecret) {
  throw new Error('JWT_SECRET must be set in production environment.');
}

module.exports = env;
