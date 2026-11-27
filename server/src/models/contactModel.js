const { getDb } = require('../config/firebase');
const { NotFoundError } = require('../utils/errors');

const COLLECTION = 'contact_submissions';

async function createContactSubmission({ name, email, phone, subject, message }) {
  const db = getDb();
  const now = new Date().toISOString();
  const ref = db.collection(COLLECTION).doc();
  const record = {
    id: ref.id,
    name,
    email: email || '',
    phone,
    subject,
    message,
    status: 'new',
    created_at: now,
    updated_at: now,
  };
  await ref.set(record);
  return record;
}

async function listContactSubmissions() {
  const db = getDb();
  const snap = await db.collection(COLLECTION).get();
  const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return list;
}

async function updateContactStatus(id, status) {
  const db = getDb();
  const ref = db.collection(COLLECTION).doc(String(id));
  const snap = await ref.get();
  if (!snap.exists) {
    throw new NotFoundError('Contact submission not found.');
  }
  const updated = {
    ...snap.data(),
    id: snap.id,
    status,
    updated_at: new Date().toISOString(),
  };
  await ref.set(updated);
  return updated;
}

module.exports = {
  createContactSubmission,
  listContactSubmissions,
  updateContactStatus,
};
