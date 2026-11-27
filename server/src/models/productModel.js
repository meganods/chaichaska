const { getDb } = require('../config/firebase');
const { ConflictError, NotFoundError, ValidationError } = require('../utils/errors');

const COLLECTION = 'products';

function sortProducts(list) {
  return [...list].sort((a, b) => {
    if ((a.display_order ?? 0) !== (b.display_order ?? 0)) {
      return (a.display_order ?? 0) - (b.display_order ?? 0);
    }
    return a.name.localeCompare(b.name);
  });
}

async function listProducts({ category, search, available, featured } = {}) {
  const db = getDb();
  const snapshot = await db.collection(COLLECTION).get();
  let items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

  if (category && category !== 'all') {
    const normalized = String(category).trim().toLowerCase();
    items = items.filter(
      (item) =>
        String(item.category_id).toLowerCase() === normalized ||
        String(item.category_slug || '').toLowerCase() === normalized
    );
  }

  if (available === 'true' || available === true) {
    items = items.filter((item) => item.is_available === true);
  } else if (available === 'false' || available === false) {
    items = items.filter((item) => item.is_available === false);
  }

  if (featured === 'true' || featured === true) {
    items = items.filter((item) => item.is_featured === true);
  }

  if (search) {
    const term = String(search).trim().toLowerCase();
    items = items.filter(
      (item) =>
        item.name.toLowerCase().includes(term) ||
        (item.description || '').toLowerCase().includes(term) ||
        (item.category_name || '').toLowerCase().includes(term)
    );
  }

  return sortProducts(items);
}

async function findProductById(id) {
  const db = getDb();
  const doc = await db.collection(COLLECTION).doc(String(id)).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

async function findProductBySlug(slug) {
  const db = getDb();
  const snap = await db.collection(COLLECTION).where('slug', '==', slug).limit(1).get();
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return { id: doc.id, ...doc.data() };
}

async function createProduct(data) {
  const db = getDb();
  const categoryDoc = await db.collection('categories').doc(String(data.category_id)).get();
  if (!categoryDoc.exists) {
    throw new ValidationError('Selected category does not exist.');
  }
  const category = categoryDoc.data();

  const existing = await findProductBySlug(data.slug);
  if (existing) {
    throw new ConflictError(`A product with slug "${data.slug}" already exists.`);
  }

  const now = new Date().toISOString();
  const ref = db.collection(COLLECTION).doc();
  const record = {
    id: ref.id,
    category_id: categoryDoc.id,
    category_name: category.name,
    category_slug: category.slug,
    name: data.name,
    slug: data.slug,
    description: data.description || '',
    price: Number(data.price),
    image_url: data.image_url || '',
    is_available: data.is_available !== false,
    is_featured: Boolean(data.is_featured),
    badge: data.badge || '',
    display_order: data.display_order ?? 0,
    created_at: now,
    updated_at: now,
  };

  await ref.set(record);
  return record;
}

async function updateProduct(id, updates) {
  const db = getDb();
  const ref = db.collection(COLLECTION).doc(String(id));
  const snap = await ref.get();
  if (!snap.exists) {
    throw new NotFoundError('Product not found.');
  }

  const current = snap.data();
  let categoryFields = {};

  if (updates.category_id && updates.category_id !== current.category_id) {
    const categoryDoc = await db.collection('categories').doc(String(updates.category_id)).get();
    if (!categoryDoc.exists) {
      throw new ValidationError('Selected category does not exist.');
    }
    const category = categoryDoc.data();
    categoryFields = {
      category_id: categoryDoc.id,
      category_name: category.name,
      category_slug: category.slug,
    };
  }

  if (updates.slug && updates.slug !== current.slug) {
    const duplicate = await findProductBySlug(updates.slug);
    if (duplicate && duplicate.id !== id) {
      throw new ConflictError(`Product slug "${updates.slug}" is already in use.`);
    }
  }

  const nextRecord = {
    ...current,
    ...updates,
    ...categoryFields,
    id: snap.id,
    updated_at: new Date().toISOString(),
  };

  await ref.set(nextRecord);
  return nextRecord;
}

async function deleteProduct(id) {
  const db = getDb();
  const ref = db.collection(COLLECTION).doc(String(id));
  const snap = await ref.get();
  if (!snap.exists) {
    throw new NotFoundError('Product not found.');
  }
  await ref.delete();
  return { id: snap.id, deleted: true };
}

module.exports = {
  listProducts,
  findProductById,
  findProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
};
