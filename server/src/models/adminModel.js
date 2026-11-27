const { getDb } = require('../config/firebase');

const COLLECTION = 'admins';
const REVOKED_COLLECTION = 'revoked_tokens';

async function findAdminByEmail(email) {
  const db = getDb();
  const snap = await db
    .collection(COLLECTION)
    .where('email', '==', String(email).toLowerCase())
    .limit(1)
    .get();
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return { id: doc.id, ...doc.data() };
}

async function findAdminById(id) {
  const db = getDb();
  const doc = await db.collection(COLLECTION).doc(String(id)).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

async function createAdmin({ name, email, password_hash, role = 'admin' }) {
  const db = getDb();
  const now = new Date().toISOString();
  const ref = db.collection(COLLECTION).doc();
  const record = {
    id: ref.id,
    name,
    email: String(email).toLowerCase(),
    password_hash,
    role,
    is_active: true,
    created_at: now,
    updated_at: now,
  };
  await ref.set(record);
  return record;
}

async function revokeToken(jti, expiresAt) {
  if (!jti) return;
  const db = getDb();
  await db.collection(REVOKED_COLLECTION).doc(jti).set({
    jti,
    expires_at: expiresAt,
    created_at: new Date().toISOString(),
  });
}

async function isTokenRevoked(jti) {
  if (!jti) return false;
  const db = getDb();
  const doc = await db.collection(REVOKED_COLLECTION).doc(jti).get();
  return doc.exists;
}

module.exports = {
  findAdminByEmail,
  findAdminById,
  createAdmin,
  revokeToken,
  isTokenRevoked,
};
