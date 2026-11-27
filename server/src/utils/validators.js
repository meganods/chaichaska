const { ValidationError } = require('./errors');

function sanitizeText(value, maxLength = 500) {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function slugify(value) {
  return sanitizeText(value, 160)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseBoolean(value, defaultValue = true) {
  if (value === undefined || value === null || value === '') return defaultValue;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return defaultValue;
}

function parsePrice(value, fieldName = 'price') {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0 || num > 100000) {
    throw new ValidationError(`${fieldName} must be a valid positive amount.`);
  }
  return Math.round(num * 100) / 100;
}

function parseNonNegativeInt(value, defaultValue = 0) {
  if (value === undefined || value === null || value === '') return defaultValue;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new ValidationError('Value must be a non-negative integer.');
  }
  return num;
}

function validateEmail(email) {
  const clean = sanitizeText(email, 150).toLowerCase();
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(clean)) {
    throw new ValidationError('Please provide a valid email address.');
  }
  return clean;
}

function validatePhone(phone) {
  const raw = sanitizeText(phone, 25);
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    throw new ValidationError('Please provide a valid 10 to 15 digit phone number.');
  }
  return raw;
}

const ALLOWED_ORDER_STATUSES = [
  'new',
  'pending_confirmation',
  'confirmed',
  'preparing',
  'ready',
  'completed',
  'cancelled',
];

function validateOrderStatus(status) {
  const clean = sanitizeText(status, 40).toLowerCase();
  if (!ALLOWED_ORDER_STATUSES.includes(clean)) {
    throw new ValidationError(
      `Invalid order status. Allowed values: ${ALLOWED_ORDER_STATUSES.join(', ')}`
    );
  }
  return clean;
}

module.exports = {
  sanitizeText,
  slugify,
  parseBoolean,
  parsePrice,
  parseNonNegativeInt,
  validateEmail,
  validatePhone,
  ALLOWED_ORDER_STATUSES,
  validateOrderStatus,
};
