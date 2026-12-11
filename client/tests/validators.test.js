import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizePhoneInput,
  validateCheckoutForm,
  validateCustomerName,
  validateOfficeNumber,
  validatePhone,
} from '../src/services/validators.js';

test('validateCustomerName rejects digits-only or invalid names and accepts real names', () => {
  assert.equal(validateCustomerName('2222').valid, false);
  assert.equal(validateCustomerName('Rahul123').valid, false);
  assert.equal(validateCustomerName('A').valid, false);
  assert.equal(validateCustomerName('...').valid, false);

  const ok = validateCustomerName('  Aarav   Sharma ');
  assert.equal(ok.valid, true);
  assert.equal(ok.value, 'Aarav Sharma');
  assert.equal(validateCustomerName('R. K. Jain').valid, true);
});

test('validatePhone rejects letters, wrong digit counts, and invalid prefixes', () => {
  assert.equal(normalizePhoneInput('+91 65657677667jhjmjm'), '+91 65657677667');
  assert.equal(validatePhone('65657677667jhjmjm').valid, false);
  assert.equal(validatePhone('65657677667').valid, false);
  assert.equal(validatePhone('1234567890').valid, false);

  const ok1 = validatePhone('9876543210');
  assert.equal(ok1.valid, true);
  assert.equal(ok1.value, '9876543210');

  const ok2 = validatePhone('+91 98765-43210');
  assert.equal(ok2.valid, true);
  assert.equal(ok2.value, '9876543210');

  const ok3 = validatePhone('09811223344');
  assert.equal(ok3.valid, true);
  assert.equal(ok3.value, '9811223344');
});

test('validateOfficeNumber allows blank or numbered units and rejects random letters without numbers', () => {
  assert.equal(validateOfficeNumber('').valid, true);
  assert.equal(validateOfficeNumber('bhny').valid, false);
  assert.equal(validateOfficeNumber('@@@').valid, false);
  assert.equal(validateOfficeNumber('TF-42, 3rd Floor').valid, true);
  assert.equal(validateOfficeNumber('304').valid, true);
});

test('validateCheckoutForm validates screenshot invalid sample accurately', () => {
  const bad = validateCheckoutForm({
    customerName: '2222',
    customerPhone: '65657677667jhjmjm',
    officeNumber: 'bhny',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.customerName);
  assert.ok(bad.errors.customerPhone);
  assert.ok(bad.errors.officeNumber);
});
