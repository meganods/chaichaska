const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_chai_chaska_1234567890abcdef';

const { setTestDb, resetDb, testDatabaseConnection } = require('../src/config/firebase');
const { seedDatabase } = require('../src/utils/seedDb');
const app = require('../src/app');

function createInMemoryFirestore() {
  const store = new Map();

  function ensureCol(name) {
    if (!store.has(name)) store.set(name, new Map());
    return store.get(name);
  }

  function makeDocSnapshot(id, data) {
    return {
      id,
      exists: data !== undefined,
      data: () => (data === undefined ? undefined : structuredClone(data)),
    };
  }

  function makeDocRef(colName, docId) {
    const col = ensureCol(colName);
    const id = docId || crypto.randomUUID();
    return {
      id,
      _colName: colName,
      async get() {
        return makeDocSnapshot(id, col.get(id));
      },
      async set(data, options) {
        if (options && options.merge && col.has(id)) {
          col.set(id, { ...col.get(id), ...structuredClone(data) });
        } else {
          col.set(id, structuredClone(data));
        }
      },
      async update(data) {
        const current = col.get(id) || {};
        col.set(id, { ...current, ...structuredClone(data) });
      },
      async delete() {
        col.delete(id);
      },
    };
  }

  function makeQuery(colName, filters = [], limitCount = null) {
    return {
      where(field, op, value) {
        return makeQuery(colName, [...filters, { field, op, value }], limitCount);
      },
      limit(n) {
        return makeQuery(colName, filters, n);
      },
      async get() {
        const col = ensureCol(colName);
        let docs = [];
        for (const [id, data] of col.entries()) {
          const matches = filters.every((f) => {
            if (f.op === '==') return data[f.field] === f.value;
            return false;
          });
          if (matches) {
            docs.push({
              id,
              ref: makeDocRef(colName, id),
              data: () => structuredClone(data),
            });
          }
        }
        if (limitCount !== null) {
          docs = docs.slice(0, limitCount);
        }
        return {
          empty: docs.length === 0,
          size: docs.length,
          docs,
        };
      },
    };
  }

  return {
    collection(name) {
      return {
        doc(id) {
          return makeDocRef(name, id);
        },
        where(field, op, value) {
          return makeQuery(name, [{ field, op, value }], null);
        },
        limit(n) {
          return makeQuery(name, [], n);
        },
        async get() {
          return makeQuery(name, [], null).get();
        },
      };
    },
    batch() {
      const ops = [];
      return {
        update(ref, data) {
          ops.push(() => ref.update(data));
        },
        set(ref, data) {
          ops.push(() => ref.set(data));
        },
        delete(ref) {
          ops.push(() => ref.delete());
        },
        async commit() {
          for (const fn of ops) await fn();
        },
      };
    },
    async runTransaction(fn) {
      const pendingWrites = [];
      const tx = {
        async get(ref) {
          return ref.get();
        },
        set(ref, data) {
          pendingWrites.push(() => ref.set(data));
        },
        update(ref, data) {
          pendingWrites.push(() => ref.update(data));
        },
        delete(ref) {
          pendingWrites.push(() => ref.delete());
        },
      };
      const result = await fn(tx);
      for (const write of pendingWrites) {
        await write();
      }
      return result;
    },
  };
}

let server;
let baseUrl;
let adminToken;
let seededProducts = [];
let seededCategories = [];
let createdOrderId;
let createdCategoryId;
let createdProductId;

async function apiRequest(endpoint, { method = 'GET', body, token, headers = {} } = {}) {
  const reqHeaders = { ...headers };
  if (token) reqHeaders.Authorization = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) {
    reqHeaders['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: reqHeaders,
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });
  const json = await res.json();
  return { status: res.status, json };
}

test.before(async () => {
  setTestDb(createInMemoryFirestore());
  await seedDatabase();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  resetDb();
});

test('1. Database connectivity and health check', async () => {
  const connected = await testDatabaseConnection();
  assert.equal(connected, true);

  const { status, json } = await apiRequest('/health');
  assert.equal(status, 200);
  assert.equal(json.success, true);
  assert.equal(json.data.database, 'test-memory-connected');
});

test('2. Public menu, categories, and products endpoints', async () => {
  const catRes = await apiRequest('/categories');
  assert.equal(catRes.status, 200);
  seededCategories = catRes.json.data;
  assert.equal(seededCategories.length, 11);
  assert.equal(
    seededCategories.some((c) => c.slug === 'combos'),
    false
  );

  const menuRes = await apiRequest('/menu');
  assert.equal(menuRes.status, 200);
  assert.equal(menuRes.json.data.totalCategories, 11);
  assert.equal(menuRes.json.data.totalProducts, 36);
  assert.equal(
    menuRes.json.data.products.some((p) => p.slug === 'mix-veg-rice'),
    false
  );
  const thaliSection = menuRes.json.data.sections.find((s) => s.slug === 'thali');
  assert.ok(thaliSection);
  assert.deepEqual(
    thaliSection.items.map((item) => item.name),
    ['Normal Thali', 'Special Thali', 'Kadi Rice', 'Chole Rice', 'Dal Rice']
  );

  const prodRes = await apiRequest('/products?search=Paratha');
  assert.equal(prodRes.status, 200);
  assert.ok(prodRes.json.data.length >= 5);

  const allProdRes = await apiRequest('/products');
  seededProducts = allProdRes.json.data;
  const first = seededProducts[0];
  const detailRes = await apiRequest(`/products/${first.id}`);
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.json.data.name, first.name);
});

test('3. Order creation ignores tampered prices, stores items transactionally, and generates WhatsApp link', async () => {
  const chai = seededProducts.find((p) => p.slug === 'normal-tea-adrak-elaichi');
  const paneerParatha = seededProducts.find((p) => p.slug === 'paneer-paratha');
  assert.ok(chai && paneerParatha);

  const { status, json } = await apiRequest('/orders', {
    method: 'POST',
    body: {
      customer_name: 'Aarav Sharma',
      customer_phone: '9876543210',
      office_number: 'TF-108',
      payment_method: 'upi_qr',
      instructions: 'Less sugar in chai',
      items: [
        { productId: chai.id, quantity: 2, price: 1 },
        { productId: paneerParatha.id, quantity: 1, price: 1 },
      ],
    },
  });

  assert.equal(status, 201);
  assert.equal(json.success, true);
  const { order, whatsapp } = json.data;
  createdOrderId = order.id;

  assert.match(order.order_reference, /^CC-\d{8}-\d{4}$/);
  assert.equal(order.subtotal, 140); // 2*20 + 1*100 computed strictly on server
  assert.equal(order.total_amount, 140);
  assert.equal(order.office_number, 'TF-108');
  assert.equal(order.payment_method, 'upi_qr');
  assert.equal(order.status, 'new');
  assert.equal(order.items.length, 2);

  assert.ok(whatsapp.url.startsWith('https://wa.me/919667623123?text='));
  assert.ok(whatsapp.message.includes(order.order_reference));
  assert.ok(whatsapp.message.includes('Office No: TF-108'));
  assert.ok(whatsapp.message.includes('UPI QR Payment'));
  assert.ok(whatsapp.message.includes('Pending Cafe Confirmation'));
});

test('4. Public contact submission validation and persistence', async () => {
  const badRes = await apiRequest('/contact', {
    method: 'POST',
    body: { name: 'A', phone: '123', message: 'hi' },
  });
  assert.equal(badRes.status, 400);

  const okRes = await apiRequest('/contact', {
    method: 'POST',
    body: {
      name: 'Priya Verma',
      phone: '9811223344',
      email: 'priya@example.com',
      subject: 'Office Chai Order',
      message: 'Need 25 cups of Adrak Elaichi Chai at 4 PM.',
    },
  });
  assert.equal(okRes.status, 201);
  assert.equal(okRes.json.data.status, 'new');
});

test('5. Admin authentication protects admin routes and logs in with bcrypt + JWT', async () => {
  const unauthRes = await apiRequest('/admin/dashboard');
  assert.equal(unauthRes.status, 401);

  const wrongLogin = await apiRequest('/admin/login', {
    method: 'POST',
    body: { email: 'admin@chaichaska.co.in', password: 'WrongPassword!' },
  });
  assert.equal(wrongLogin.status, 401);

  const loginRes = await apiRequest('/admin/login', {
    method: 'POST',
    body: {
      email: process.env.ADMIN_EMAIL || 'admin@chaichaska.co.in',
      password: process.env.ADMIN_PASSWORD || 'ChaiChaska@2026',
    },
  });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.json.data.token);
  adminToken = loginRes.json.data.token;

  const dashRes = await apiRequest('/admin/dashboard', { token: adminToken });
  assert.equal(dashRes.status, 200);
  assert.equal(dashRes.json.data.metrics.totalOrders, 1);
  assert.equal(dashRes.json.data.metrics.newOrders, 1);
  assert.equal(dashRes.json.data.metrics.totalRevenue, 140);
});

test('6. Admin category & product CRUD (including image upload) and order status updates', async () => {
  // Create category
  const catCreate = await apiRequest('/admin/categories', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Winter Specials',
      description: 'Seasonal hot beverages',
      note: 'Limited seasonal menu',
      display_order: 13,
    },
  });
  assert.equal(catCreate.status, 201);
  createdCategoryId = catCreate.json.data.id;

  // Create product with multipart image upload
  const tinyPng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
  );
  const fd = new FormData();
  fd.append('name', 'Kesar Badam Milk');
  fd.append('category_id', createdCategoryId);
  fd.append('price', '85');
  fd.append('description', 'Warm saffron almond milk.');
  fd.append('is_available', 'true');
  fd.append('image', new Blob([tinyPng], { type: 'image/png' }), 'kesar.png');

  const prodCreate = await apiRequest('/admin/products', {
    method: 'POST',
    token: adminToken,
    body: fd,
  });
  assert.equal(prodCreate.status, 201);
  createdProductId = prodCreate.json.data.id;
  assert.ok(prodCreate.json.data.image_url.startsWith('/uploads/products/'));

  // Clean up uploaded test image file
  const uploadedPath = path.resolve(__dirname, '..', prodCreate.json.data.image_url.replace(/^\//, ''));
  if (fs.existsSync(uploadedPath)) fs.unlinkSync(uploadedPath);

  // Update product price and availability
  const prodUpdate = await apiRequest(`/admin/products/${createdProductId}`, {
    method: 'PUT',
    token: adminToken,
    body: { price: 95, is_available: false },
  });
  assert.equal(prodUpdate.status, 200);
  assert.equal(prodUpdate.json.data.price, 95);
  assert.equal(prodUpdate.json.data.is_available, false);

  // Attempting to delete category with products returns 409 conflict
  const blockedCatDelete = await apiRequest(`/admin/categories/${createdCategoryId}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(blockedCatDelete.status, 409);

  // Delete product, then delete category
  const prodDel = await apiRequest(`/admin/products/${createdProductId}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(prodDel.status, 200);

  const catDel = await apiRequest(`/admin/categories/${createdCategoryId}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(catDel.status, 200);

  // Update order status to completed and verify dashboard revenue & counts
  const orderPatch = await apiRequest(`/admin/orders/${createdOrderId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'completed' },
  });
  assert.equal(orderPatch.status, 200);
  assert.equal(orderPatch.json.data.status, 'completed');

  const dashAfter = await apiRequest('/admin/dashboard', { token: adminToken });
  assert.equal(dashAfter.json.data.metrics.completedOrders, 1);
  assert.equal(dashAfter.json.data.metrics.completedRevenue, 140);
});

test('7. Admin logout revokes JWT token', async () => {
  const logoutRes = await apiRequest('/admin/logout', {
    method: 'POST',
    token: adminToken,
  });
  assert.equal(logoutRes.status, 200);

  const afterLogout = await apiRequest('/admin/dashboard', { token: adminToken });
  assert.equal(afterLogout.status, 401);
});

test('8. Deterministic seeded IDs, stale cart fallback, and strict name/phone/office validation', async () => {
  // Re-seeding stays idempotent with deterministic prod-<slug> IDs
  await seedDatabase();
  const menuRes = await apiRequest('/menu');
  assert.equal(menuRes.status, 200);
  const greenTea = menuRes.json.data.products.find((p) => p.slug === 'green-tea');
  assert.equal(greenTea.id, 'prod-green-tea');

  // Invalid name ("2222"), phone with letters ("65657677667jhjmjm"), and invalid office ("bhny") rejected
  const invalidNameRes = await apiRequest('/orders', {
    method: 'POST',
    body: {
      customer_name: '2222',
      customer_phone: '9876543210',
      items: [{ productId: greenTea.id, quantity: 1 }],
    },
  });
  assert.equal(invalidNameRes.status, 400);

  const invalidPhoneRes = await apiRequest('/orders', {
    method: 'POST',
    body: {
      customer_name: 'Aarav Sharma',
      customer_phone: '65657677667jhjmjm',
      items: [{ productId: greenTea.id, quantity: 1 }],
    },
  });
  assert.equal(invalidPhoneRes.status, 400);

  const elevenDigitPhoneRes = await apiRequest('/orders', {
    method: 'POST',
    body: {
      customer_name: 'Aarav Sharma',
      customer_phone: '65657677667',
      items: [{ productId: greenTea.id, quantity: 1 }],
    },
  });
  assert.equal(elevenDigitPhoneRes.status, 400);

  const optionalOfficeRes = await apiRequest('/orders', {
    method: 'POST',
    body: {
      customer_name: 'Aarav Sharma',
      customer_phone: '9876543210',
      office_number: 'po',
      items: [{ productId: greenTea.id, quantity: 1 }],
    },
  });
  assert.equal(optionalOfficeRes.status, 201);
  assert.equal(optionalOfficeRes.json.data.order.office_number, 'po');

  // Stale old random cart ID with product name still resolves cleanly and computes server price
  const staleIdFallbackRes = await apiRequest('/orders', {
    method: 'POST',
    body: {
      customer_name: 'Riya Gupta',
      customer_phone: '+91 98765-43210',
      office_number: 'TF-42',
      payment_method: 'upi_qr',
      items: [{ productId: 'c9809bcc788f4e9f9f7b', name: 'Green Tea', quantity: 2, price: 1 }],
    },
  });
  assert.equal(staleIdFallbackRes.status, 201);
  assert.equal(staleIdFallbackRes.json.data.order.customer_phone, '9876543210');
  assert.equal(staleIdFallbackRes.json.data.order.total_amount, 60);

  // Non-existent item rejects with friendly name message (not raw hex ID)
  const missingItemRes = await apiRequest('/orders', {
    method: 'POST',
    body: {
      customer_name: 'Riya Gupta',
      customer_phone: '9876543210',
      items: [{ productId: 'c9809bcc788f4e9f9f7b', name: 'Imaginary Item', quantity: 1 }],
    },
  });
  assert.equal(missingItemRes.status, 400);
  assert.match(missingItemRes.json.error.message, /Imaginary Item/);
  assert.doesNotMatch(missingItemRes.json.error.message, /c9809bcc788f4e9f9f7b/);

  // Contact form also enforces name & phone validation
  const badContact = await apiRequest('/contact', {
    method: 'POST',
    body: {
      name: '2222',
      phone: '65657677667jhjmjm',
      message: 'Need 20 cups of masala tea.',
    },
  });
  assert.equal(badContact.status, 400);
});
