const crypto = require('crypto');
const { getDb } = require('../config/firebase');
const { NotFoundError, ValidationError } = require('../utils/errors');

const ORDERS_COLLECTION = 'orders';
const ORDER_ITEMS_COLLECTION = 'order_items';

function generateOrderReference() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomInt(1000, 9999);
  return `CC-${y}${m}${d}-${rand}`;
}

async function createOrderTransactional({
  customer_name,
  customer_phone,
  office_number = '',
  instructions,
  payment_method = 'pay_at_cafe',
  items,
}) {
  const db = getDb();

  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError('Order must contain at least one item.');
  }

  const mergedQuantities = new Map();
  for (const item of items) {
    const productId = String(item.productId || item.product_id || '').trim();
    const quantity = Number(item.quantity);
    if (!productId) {
      throw new ValidationError('Each order item must specify a productId.');
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      throw new ValidationError('Item quantity must be an integer between 1 and 50.');
    }
    mergedQuantities.set(productId, (mergedQuantities.get(productId) || 0) + quantity);
  }

  const result = await db.runTransaction(async (tx) => {
    const productEntries = [];

    for (const [productId, quantity] of mergedQuantities.entries()) {
      const productRef = db.collection('products').doc(productId);
      const productSnap = await tx.get(productRef);

      if (!productSnap.exists) {
        throw new ValidationError(`Menu item (${productId}) was not found.`);
      }

      const product = productSnap.data();
      if (product.is_available === false) {
        throw new ValidationError(`"${product.name}" is currently unavailable.`);
      }

      const unitPrice = Math.round(Number(product.price) * 100) / 100;
      const lineTotal = Math.round(unitPrice * quantity * 100) / 100;

      productEntries.push({
        product_id: productSnap.id,
        product_name: product.name,
        unit_price: unitPrice,
        quantity,
        line_total: lineTotal,
      });
    }

    const subtotal =
      Math.round(productEntries.reduce((sum, item) => sum + item.line_total, 0) * 100) / 100;
    const totalAmount = subtotal;
    const now = new Date().toISOString();

    const orderRef = db.collection(ORDERS_COLLECTION).doc();
    const orderRecord = {
      id: orderRef.id,
      order_reference: generateOrderReference(),
      customer_name,
      customer_phone,
      office_number: office_number || '',
      instructions: instructions || '',
      payment_method,
      subtotal,
      total_amount: totalAmount,
      status: 'new',
      confirmation_note:
        'Order submitted and saved. Please send via WhatsApp — Chai Chaska must confirm availability and preparation time.',
      order_channel: 'web_whatsapp',
      whatsapp_prefilled: true,
      created_at: now,
      updated_at: now,
    };

    tx.set(orderRef, orderRecord);

    const savedItems = [];
    for (const entry of productEntries) {
      const itemRef = db.collection(ORDER_ITEMS_COLLECTION).doc();
      const itemRecord = {
        id: itemRef.id,
        order_id: orderRef.id,
        product_id: entry.product_id,
        product_name: entry.product_name,
        unit_price: entry.unit_price,
        quantity: entry.quantity,
        line_total: entry.line_total,
        created_at: now,
      };
      tx.set(itemRef, itemRecord);
      savedItems.push(itemRecord);
    }

    return { order: orderRecord, items: savedItems };
  });

  return result;
}

async function listOrders({ status, search } = {}) {
  const db = getDb();
  const [ordersSnap, itemsSnap] = await Promise.all([
    db.collection(ORDERS_COLLECTION).get(),
    db.collection(ORDER_ITEMS_COLLECTION).get(),
  ]);

  const itemsByOrder = new Map();
  itemsSnap.docs.forEach((doc) => {
    const item = { id: doc.id, ...doc.data() };
    const list = itemsByOrder.get(item.order_id) || [];
    list.push(item);
    itemsByOrder.set(item.order_id, list);
  });

  let orders = ordersSnap.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      items: itemsByOrder.get(doc.id) || [],
    };
  });

  if (status && status !== 'all') {
    orders = orders.filter((o) => o.status === status);
  }

  if (search) {
    const term = String(search).trim().toLowerCase();
    orders = orders.filter(
      (o) =>
        (o.order_reference || '').toLowerCase().includes(term) ||
        (o.customer_name || '').toLowerCase().includes(term) ||
        (o.customer_phone || '').toLowerCase().includes(term) ||
        (o.office_number || '').toLowerCase().includes(term)
    );
  }

  orders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return orders;
}

async function findOrderById(id) {
  const db = getDb();
  const orderDoc = await db.collection(ORDERS_COLLECTION).doc(String(id)).get();
  if (!orderDoc.exists) return null;

  const itemsSnap = await db
    .collection(ORDER_ITEMS_COLLECTION)
    .where('order_id', '==', orderDoc.id)
    .get();

  return {
    id: orderDoc.id,
    ...orderDoc.data(),
    items: itemsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  };
}

async function updateOrderStatus(id, status) {
  const db = getDb();
  const ref = db.collection(ORDERS_COLLECTION).doc(String(id));
  const snap = await ref.get();
  if (!snap.exists) {
    throw new NotFoundError('Order not found.');
  }

  const updated = {
    ...snap.data(),
    id: snap.id,
    status,
    updated_at: new Date().toISOString(),
  };

  await ref.set(updated);
  return findOrderById(snap.id);
}

module.exports = {
  createOrderTransactional,
  listOrders,
  findOrderById,
  updateOrderStatus,
};
