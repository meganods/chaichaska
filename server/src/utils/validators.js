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

function validateCustomerName(name, label = 'Your name') {
  const clean = sanitizeText(name, 120).replace(/\s+/g, ' ');
  if (clean.length < 2 || clean.length > 80) {
    throw new ValidationError(`${label} must be between 2 and 80 characters.`);
  }
  if (/\d/.test(clean)) {
    throw new ValidationError('Please enter a valid name using letters only (no numbers).');
  }
  if (!/^[\p{L}][\p{L}\p{M} .'-]{1,79}$/u.test(clean) || (clean.match(/\p{L}/gu) || []).length < 2) {
    throw new ValidationError('Please enter a valid name with at least 2 letters (e.g. Aarav Sharma).');
  }
  return clean;
}

function validatePhone(phone) {
  const raw = sanitizeText(phone, 30);
  if (!raw) {
    throw new ValidationError('Please enter your 10-digit WhatsApp / mobile number.');
  }
  if (/[A-Za-z]/.test(raw) || !/^[+\d\s()-]+$/.test(raw)) {
    throw new ValidationError(
      'Phone number must contain digits only (letters or special symbols are not allowed).'
    );
  }

  const compact = raw.replace(/[\s()-]/g, '');
  if (compact.startsWith('+')) {
    if (/^\+91[6-9]\d{9}$/.test(compact)) {
      return compact.slice(3);
    }
    throw new ValidationError(
      'Please enter a valid 10-digit Indian mobile / WhatsApp number (e.g. 9876543210).'
    );
  }
  if (/^91[6-9]\d{9}$/.test(compact)) {
    return compact.slice(2);
  }
  if (/^0[6-9]\d{9}$/.test(compact)) {
    return compact.slice(1);
  }
  if (/^[6-9]\d{9}$/.test(compact)) {
    return compact;
  }

  throw new ValidationError(
    'Please enter a valid 10-digit mobile / WhatsApp number starting with 6, 7, 8, or 9.'
  );
}

function validateOfficeNumber(value) {
  const clean = sanitizeText(value, 80).replace(/\s+/g, ' ');
  if (!clean) return '';
  if (!/^[A-Za-z0-9\s,./#()-]{1,80}$/.test(clean) || !/\d/.test(clean)) {
    throw new ValidationError(
      'Please include a valid office/unit or floor number (e.g. TF-42, 3rd Floor).'
    );
  }
  return clean;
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
  validateCustomerName,
  validatePhone,
  validateOfficeNumber,
  ALLOWED_ORDER_STATUSES,
  validateOrderStatus,
};
