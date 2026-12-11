const bcrypt = require('bcrypt');
const env = require('../config/env');
const { initFirebase, getDb } = require('../config/firebase');
const { SEED_CATEGORIES, SEED_PRODUCTS } = require('./seedData');
const adminModel = require('../models/adminModel');

const LEGACY_PRODUCT_NAMES = {
  'normal-tea-adrak-elaichi': 'Normal Tea (Adrak + Elaichi)',
  'tea-namkeen-biscuit-combo': 'Tea + Namkeen + Biscuit Combo',
};

async function seedDatabase() {
  initFirebase();
  const db = getDb();
  const now = new Date().toISOString();

  // 1. Seed default Admin account if absent
  const existingAdmin = await adminModel.findAdminByEmail(env.adminEmail);
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(env.adminPassword, 12);
    await adminModel.createAdmin({
      name: env.adminName,
      email: env.adminEmail,
      password_hash: passwordHash,
      role: 'super_admin',
    });
    console.log(`[Seed] Created default admin: ${env.adminEmail}`);
  } else {
    console.log(`[Seed] Admin already exists: ${env.adminEmail}`);
  }

  // 2. Seed Categories idempotently by slug
  const categoryMap = new Map();
  const existingCatSnap = await db.collection('categories').get();
  existingCatSnap.docs.forEach((doc) => {
    const data = doc.data();
    categoryMap.set(data.slug, { id: doc.id, ...data });
  });

  for (const cat of SEED_CATEGORIES) {
    if (!categoryMap.has(cat.slug)) {
      const ref = db.collection('categories').doc(`cat-${cat.slug}`);
      const record = {
        id: ref.id,
        ...cat,
        created_at: now,
        updated_at: now,
      };
      await ref.set(record);
      categoryMap.set(cat.slug, record);
      console.log(`[Seed] Added category: ${cat.name}`);
    } else {
      const existingCat = categoryMap.get(cat.slug);
      if (
        cat.slug === 'bread-and-more' &&
        existingCat.note === 'Best paired with Normal Tea or Hot Coffee' &&
        existingCat.note !== cat.note
      ) {
        await db.collection('categories').doc(existingCat.id).update({
          note: cat.note,
          updated_at: now,
        });
      }
    }
  }

  // 3. Seed Products idempotently by slug (and upgrade default category SVG images when real photos exist)
  const existingProdSnap = await db.collection('products').get();
  const existingProdBySlug = new Map();
  existingProdSnap.docs.forEach((doc) => {
    const data = doc.data();
    existingProdBySlug.set(data.slug, doc);
  });

  for (const prod of SEED_PRODUCTS) {
    const existingDoc = existingProdBySlug.get(prod.slug);
    if (!existingDoc) {
      const category = categoryMap.get(prod.category_slug);
      if (!category) continue;
      const ref = db.collection('products').doc(`prod-${prod.slug}`);
      const record = {
        id: ref.id,
        category_id: category.id,
        category_name: category.name,
        category_slug: category.slug,
        name: prod.name,
        slug: prod.slug,
        description: prod.description,
        price: prod.price,
        image_url: prod.image_url || `/images/categories/${category.slug}.svg`,
        is_available: true,
        is_featured: Boolean(prod.is_featured),
        badge: prod.badge || '',
        display_order: prod.display_order,
        created_at: now,
        updated_at: now,
      };
      await ref.set(record);
      console.log(`[Seed] Added product: ${prod.name} (₹${prod.price})`);
    } else {
      const current = existingDoc.data();
      const updates = {};

      if (LEGACY_PRODUCT_NAMES[prod.slug] === current.name && current.name !== prod.name) {
        updates.name = prod.name;
      }

      if (prod.image_url) {
        const usesSeedManagedAsset =
          !current.image_url ||
          current.image_url.startsWith('/images/categories/') ||
          current.image_url.startsWith('/images/products/');
        if (usesSeedManagedAsset && current.image_url !== prod.image_url) {
          updates.image_url = prod.image_url;
        }
      }

      if (Object.keys(updates).length > 0) {
        await existingDoc.ref.update({
          ...updates,
          updated_at: now,
        });
        console.log(`[Seed] Synced seeded product: ${prod.name}`);
      }
    }
  }

  console.log('[Seed] Firebase Firestore seeding finished.');
}

async function ensureDatabaseSeeded() {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      initFirebase();
      const db = getDb();
      const [catSnap, prodSnap, adminSnap] = await Promise.all([
        db.collection('categories').limit(1).get(),
        db.collection('products').limit(1).get(),
        db.collection('admins').limit(1).get(),
      ]);

      if (catSnap.empty || prodSnap.empty || adminSnap.empty) {
        await seedDatabase();
      }
    })().catch((err) => {
      bootstrapPromise = null;
      throw err;
    });
  }

  return bootstrapPromise;
}

let bootstrapPromise = null;

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Error:', err.message);
      process.exit(1);
    });
}

module.exports = { seedDatabase, ensureDatabaseSeeded };
