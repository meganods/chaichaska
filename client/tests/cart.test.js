import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCartSummary, formatINR } from '../src/services/cartStorage.js';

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
