const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const adminModel = require('../models/adminModel');
const orderModel = require('../models/orderModel');
const productModel = require('../models/productModel');
const categoryModel = require('../models/categoryModel');
const contactModel = require('../models/contactModel');
const { AuthError, ValidationError } = require('../utils/errors');
const { validateEmail, sanitizeText } = require('../utils/validators');

async function loginAdmin({ email, password }) {
  const cleanEmail = validateEmail(email);
  const rawPassword = typeof password === 'string' ? password : '';

  if (!rawPassword) {
    throw new ValidationError('Password is required.');
  }

  const admin = await adminModel.findAdminByEmail(cleanEmail);
  if (!admin || !admin.is_active) {
    throw new AuthError('Invalid email or password.', 401);
  }

  const isMatch = await bcrypt.compare(rawPassword, admin.password_hash);
  if (!isMatch) {
    throw new AuthError('Invalid email or password.', 401);
  }

  const jti = crypto.randomUUID();
  const token = jwt.sign(
    {
      sub: admin.id,
      email: admin.email,
      role: admin.role,
      jti,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  return {
    token,
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
  };
}

async function logoutAdmin(tokenPayload) {
  if (tokenPayload && tokenPayload.jti) {
    const expiresAt = tokenPayload.exp
      ? new Date(tokenPayload.exp * 1000).toISOString()
      : new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
    await adminModel.revokeToken(tokenPayload.jti, expiresAt);
  }
  return { loggedOut: true };
}

async function getDashboardStats() {
  const [orders, products, categories, contacts] = await Promise.all([
    orderModel.listOrders(),
    productModel.listProducts(),
    categoryModel.listCategories(),
    contactModel.listContactSubmissions(),
  ]);

  const totalOrders = orders.length;
  const newOrders = orders.filter((o) => o.status === 'new').length;
  const pendingOrders = orders.filter((o) =>
    ['new', 'pending_confirmation', 'confirmed', 'preparing', 'ready'].includes(o.status)
  ).length;
  const completedOrders = orders.filter((o) => o.status === 'completed').length;
  const cancelledOrders = orders.filter((o) => o.status === 'cancelled').length;

  const activeOrdersForRevenue = orders.filter((o) => o.status !== 'cancelled');
  const totalRevenue =
    Math.round(
      activeOrdersForRevenue.reduce((sum, o) => sum + Number(o.total_amount || 0), 0) * 100
    ) / 100;
  const completedRevenue =
    Math.round(
      orders
        .filter((o) => o.status === 'completed')
        .reduce((sum, o) => sum + Number(o.total_amount || 0), 0) * 100
    ) / 100;

  return {
    metrics: {
      totalOrders,
      newOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue,
      completedRevenue,
      totalProducts: products.length,
      availableProducts: products.filter((p) => p.is_available).length,
      totalCategories: categories.length,
      newContacts: contacts.filter((c) => c.status === 'new').length,
      totalContacts: contacts.length,
    },
    recentOrders: orders.slice(0, 8),
  };
}

async function submitContact(payload) {
  const name = sanitizeText(payload.name, 120);
  const subject = sanitizeText(payload.subject || 'General Inquiry', 180);
  const message = sanitizeText(payload.message, 2000);
  const phone = sanitizeText(payload.phone, 25);
  const rawEmail = sanitizeText(payload.email || '', 150);

  if (name.length < 2) {
    throw new ValidationError('Please provide your name.');
  }
  if (phone.replace(/\D/g, '').length < 10) {
    throw new ValidationError('Please provide a valid 10-digit phone number.');
  }
  if (message.length < 5) {
    throw new ValidationError('Please enter a message (at least 5 characters).');
  }

  let email = '';
  if (rawEmail) {
    email = validateEmail(rawEmail);
  }

  return contactModel.createContactSubmission({
    name,
    email,
    phone,
    subject,
    message,
  });
}

module.exports = {
  loginAdmin,
  logoutAdmin,
  getDashboardStats,
  submitContact,
};
