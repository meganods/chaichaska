const { initFirebase, testDatabaseConnection, getDb } = require('../config/firebase');

async function initDatabase() {
  initFirebase();
  const connected = await testDatabaseConnection();
  if (!connected) {
    throw new Error('Failed to verify Firebase Firestore connection.');
  }

  const db = getDb();
  await db.collection('_meta').doc('schema').set(
    {
      application: 'Chai Chaska',
      collections: [
        'admins',
        'categories',
        'products',
        'orders',
        'order_items',
        'contact_submissions',
        'revoked_tokens',
      ],
      initialized_at: new Date().toISOString(),
    },
    { merge: true }
  );

  console.log('[DB Init] Firebase Firestore collections metadata verified.');
}

if (require.main === module) {
  initDatabase()
    .then(() => {
      console.log('[DB Init] Complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[DB Init] Error:', err.message);
      process.exit(1);
    });
}

module.exports = { initDatabase };
