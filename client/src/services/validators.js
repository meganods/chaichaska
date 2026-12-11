function collapseText(value, maxLength = 120) {
  return String(value ?? '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Strips disallowed characters from mobile number input while keeping formatting helpers.
 */
export function normalizePhoneInput(value) {
  const raw = String(value ?? '');
  const normalizedPlus = raw.startsWith('+')
    ? `+${raw.slice(1).replace(/\+/g, '')}`
    : raw.replace(/\+/g, '');
  return normalizedPlus.replace(/[^\d+\s()-]/g, '').slice(0, 16);
}

export function validateCustomerName(value) {
  const clean = collapseText(value, 120);
  if (clean.length < 2 || clean.length > 80) {
    return {
      valid: false,
      value: clean,
      error: 'Please enter your name (2 to 80 characters).',
    };
  }
  if (/\d/.test(clean)) {
    return {
      valid: false,
      value: clean,
      error: 'Please enter a valid name using letters only (no numbers).',
    };
  }
  if (
    !/^[\p{L}][\p{L}\p{M} .'-]{1,79}$/u.test(clean) ||
    (clean.match(/\p{L}/gu) || []).length < 2
  ) {
    return {
      valid: false,
      value: clean,
      error: 'Please enter a valid name with at least 2 letters (e.g. Aarav Sharma).',
    };
  }
  return { valid: true, value: clean, error: '' };
}

export function validatePhone(value) {
  const raw = collapseText(value, 30);
  if (!raw) {
    return {
      valid: false,
      value: '',
      error: 'Please enter your 10-digit WhatsApp / mobile number.',
    };
  }
  if (/[A-Za-z]/.test(raw) || !/^[+\d\s()-]+$/.test(raw)) {
    return {
      valid: false,
      value: raw,
      error: 'Phone number must contain digits only (no letters or symbols).',
    };
  }

  const compact = raw.replace(/[\s()-]/g, '');
  let normalized = '';
  if (/^\+91[6-9]\d{9}$/.test(compact)) {
    normalized = compact.slice(3);
  } else if (/^91[6-9]\d{9}$/.test(compact)) {
    normalized = compact.slice(2);
  } else if (/^0[6-9]\d{9}$/.test(compact)) {
    normalized = compact.slice(1);
  } else if (/^[6-9]\d{9}$/.test(compact)) {
    normalized = compact;
  }

  if (!normalized) {
    return {
      valid: false,
      value: raw,
      error: 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
    };
  }

  return { valid: true, value: normalized, error: '' };
}

export function validateOfficeNumber(value) {
  const clean = collapseText(value, 80);
  if (!clean) {
    return { valid: true, value: '', error: '' };
  }
  if (!/^[A-Za-z0-9\s,./#()-]{1,80}$/.test(clean) || !/\d/.test(clean)) {
    return {
      valid: false,
      value: clean,
      error: 'Please include an office/unit or floor number (e.g. TF-42, 3rd Floor).',
    };
  }
  return { valid: true, value: clean, error: '' };
}

export function validateCheckoutForm({ customerName, customerPhone, officeNumber }) {
  const nameRes = validateCustomerName(customerName);
  const phoneRes = validatePhone(customerPhone);
  const officeRes = validateOfficeNumber(officeNumber);

  const errors = {};
  if (!nameRes.valid) errors.customerName = nameRes.error;
  if (!phoneRes.valid) errors.customerPhone = phoneRes.error;
  if (!officeRes.valid) errors.officeNumber = officeRes.error;

  return {
    valid: Object.keys(errors).length === 0,
    values: {
      customerName: nameRes.value,
      customerPhone: phoneRes.value,
      officeNumber: officeRes.value,
    },
    errors,
  };
}

export function validateContactForm({ name, phone, email, message }) {
  const nameRes = validateCustomerName(name);
  const phoneRes = validatePhone(phone);
  const cleanEmail = collapseText(email, 150).toLowerCase();
  const cleanMessage = collapseText(message, 2000);

  const errors = {};
  if (!nameRes.valid) errors.name = nameRes.error;
  if (!phoneRes.valid) errors.phone = phoneRes.error;
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (cleanMessage.length < 5) {
    errors.message = 'Please enter a message (at least 5 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    values: {
      name: nameRes.value,
      phone: phoneRes.value,
      email: cleanEmail,
      message: cleanMessage,
    },
    errors,
  };
}
