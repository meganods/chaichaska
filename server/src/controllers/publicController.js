const categoryModel = require('../models/categoryModel');
const productModel = require('../models/productModel');
const menuService = require('../services/menuService');
const orderService = require('../services/orderService');
const adminService = require('../services/adminService');
const { testDatabaseConnection, getDatabaseMode } = require('../config/firebase');
const { NotFoundError } = require('../utils/errors');

async function healthCheck(req, res, next) {
  try {
    const dbConnected = await testDatabaseConnection();
    const mode = getDatabaseMode();
    res.json({
      success: true,
      data: {
        status: 'ok',
        service: 'chai-chaska-api',
        database: dbConnected ? `${mode}-connected` : 'disconnected',
        mode,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getCategories(req, res, next) {
  try {
    const categories = await categoryModel.listCategories({ activeOnly: true });
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
}

async function getProducts(req, res, next) {
  try {
    const { category, search, available, featured } = req.query;
    const products = await productModel.listProducts({
      category,
      search,
      available: available ?? 'true',
      featured,
    });
    res.json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
}

async function getProductById(req, res, next) {
  try {
    const product = await productModel.findProductById(req.params.id);
    if (!product) {
      throw new NotFoundError('Product not found.');
    }
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

async function getMenu(req, res, next) {
  try {
    const menu = await menuService.getFullMenu({ includeUnavailable: false });
    res.json({ success: true, data: menu });
  } catch (err) {
    next(err);
  }
}

async function createOrder(req, res, next) {
  try {
    const result = await orderService.placeCustomerOrder(req.body);
    res.status(201).json({
      success: true,
      message:
        'Order submitted successfully. Please send it on WhatsApp — Chai Chaska must confirm your order.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function submitContact(req, res, next) {
  try {
    const record = await adminService.submitContact(req.body);
    res.status(201).json({
      success: true,
      message: 'Thank you for reaching out! Our team at Chai Chaska will get back to you soon.',
      data: record,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  healthCheck,
  getCategories,
  getProducts,
  getProductById,
  getMenu,
  createOrder,
  submitContact,
};
