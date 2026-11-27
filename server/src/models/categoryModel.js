const { getDb } = require('../config/firebase');
const { ConflictError, NotFoundError } = require('../utils/errors');

const COLLECTION = 'categories';

function sortCategories(list) {
  return [...list].sort((a, b) => {
    if (a.display_order !== b.display_order) {
      return a.display_order - b.display_order;
    }
    return a.name.localeCompare(b.name);
  });
}

async function listCategories({ activeOnly = false } = {}) {
  const db = getDb();
  const snapshot = await db.collection(COLLECTION).get();
  const categories = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  const filtered = activeOnly ? categories.filter((c) => c.is_active !== false) : categories;
  return sortCategories(filtered);
}

async function findCategoryById(id) {
  const db = getDb();
  const doc = await db.collection(COLLECTION).doc(String(id)).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

async function findCategoryBySlug(slug) {
  const db = getDb();
  const snap = await db.collection(COLLECTION).where('slug', '==', slug).limit(1).get();
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return { id: doc.id, ...doc.data() };
}

async function createCategory(data) {
  const db = getDb();
  const existing = await findCategoryBySlug(data.slug);
  if (existing) {
    throw new ConflictError(`Category "${data.name}" already exists.`);
  }

  const now = new Date().toISOString();
  const ref = db.collection(COLLECTION).doc();
  const record = {
    id: ref.id,
    name: data.name,
    slug: data.slug,
    description: data.description || '',
    note: data.note || '',
    display_order: data.display_order ?? 0,
    is_active: data.is_active !== false,
    created_at: now,
    updated_at: now,
  };

  await ref.set(record);
  return record;
}

async function updateCategory(id, updates) {
  const db = getDb();
  const ref = db.collection(COLLECTION).doc(String(id));
  const snap = await ref.get();
  if (!snap.exists) {
    throw new NotFoundError('Category not found.');
  }

  const current = snap.data();
  if (updates.slug && updates.slug !== current.slug) {
    const duplicate = await findCategoryBySlug(updates.slug);
    if (duplicate && duplicate.id !== id) {
      throw new ConflictError(`Category slug "${updates.slug}" is already in use.`);
    }
  }

  const nextRecord = {
    ...current,
    ...updates,
    id: snap.id,
    updated_at: new Date().toISOString(),
  };

  await ref.set(nextRecord);

  if (updates.name || updates.slug) {
    const prodSnap = await db.collection('products').where('category_id', '==', snap.id).get();
    if (!prodSnap.empty) {
      const batch = db.batch();
      prodSnap.docs.forEach((doc) => {
        batch.update(doc.ref, {
          category_name: nextRecord.name,
          category_slug: nextRecord.slug,
          updated_at: nextRecord.updated_at,
        });
      });
      await batch.commit();
    }
  }

  return nextRecord;
}

async function deleteCategory(id) {
  const db = getDb();
  const ref = db.collection(COLLECTION).doc(String(id));
  const snap = await ref.get();
  if (!snap.exists) {
    throw new NotFoundError('Category not found.');
  }

  const linkedProducts = await db
    .collection('products')
    .where('category_id', '==', snap.id)
    .limit(1)
    .get();

  if (!linkedProducts.empty) {
    throw new ConflictError(
      'Cannot delete category while products belong to it. Reassign or delete those products first.'
    );
  }

  await ref.delete();
  return { id: snap.id, deleted: true };
}

module.exports = {
  listCategories,
  findCategoryById,
  findCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
};
