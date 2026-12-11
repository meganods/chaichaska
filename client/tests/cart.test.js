import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartSummary,
  formatINR,
  reconcileCartWithProducts,
} from '../src/services/cartStorage.js';

test('calculateCartSummary computes itemCount and decimal-safe subtotal', () => {
  const items = [
    { id: '1', name: 'Normal Tea', price: 20, quantity: 3 },
    { id: '2', name: 'Paneer Paratha', price: 100, quantity: 2 },
    { id: '3', name: 'Aloo Tikki Burger', price: 59, quantity: 1 },
  ];

  const summary = calculateCartSummary(items);
  assert.equal(summary.itemCount, 6);
  assert.equal(summary.subtotal, 319);
});

test('calculateCartSummary handles empty cart and decimals', () => {
  assert.deepEqual(calculateCartSummary([]), { itemCount: 0, subtotal: 0 });
  const dec = calculateCartSummary([{ id: 'x', price: 19.99, quantity: 3 }]);
  assert.equal(dec.subtotal, 59.97);
  assert.equal(formatINR(59.97), '₹59.97');
  assert.equal(formatINR(120), '₹120');
});

test('reconcileCartWithProducts upgrades stale IDs, merges duplicates, and flags unavailable items', () => {
  const staleCart = [
    { id: 'c9809bcc788f4e9f9f7b', name: 'Green Tea', price: 25, quantity: 1 },
    { id: 'old-random-chai', name: 'Normal Tea (Adrak + Elaichi)', price: 20, quantity: 2 },
    { id: 'prod-masala-tea', slug: 'normal-tea-adrak-elaichi', name: 'Masala Tea', price: 20, quantity: 1 },
    { id: 'dead-id', name: 'Discontinued Pastry', price: 50, quantity: 1 },
  ];

  const liveProducts = [
    { id: 'prod-green-tea', slug: 'green-tea', name: 'Green Tea', price: 30, is_available: true },
    { id: 'prod-masala-tea', slug: 'normal-tea-adrak-elaichi', name: 'Masala Tea', price: 20, is_available: true },
  ];

  const result = reconcileCartWithProducts(staleCart, liveProducts);
  assert.equal(result.changed, true);
  assert.deepEqual(result.unavailableItems, ['Discontinued Pastry']);
  assert.equal(result.items.length, 3);
  assert.equal(result.items[0].id, 'prod-green-tea');
  assert.equal(result.items[0].price, 30);
  assert.equal(result.items[1].id, 'prod-masala-tea');
  assert.equal(result.items[1].quantity, 3);
  assert.equal(result.items[2].unavailable, true);
});
