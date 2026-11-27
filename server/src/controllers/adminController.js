const adminService = require('../services/adminService');
const orderModel = require('../models/orderModel');
const productModel = require('../models/productModel');
const categoryModel = require('../models/categoryModel');
const contactModel = require('../models/contactModel');
const { ValidationError } = require('../utils/errors');
const {
  sanitizeText,
  slugify,
  parseBoolean,
  parsePrice,
  parseNonNegativeInt,
  validateOrderStatus,
} = require('../utils/validators');

async function login(req, res, next) {
  try {
    const result = await adminService.loginAdmin(req.body);
    res.json({
      success: true,
      message: 'Logged in successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    await adminService.logoutAdmin(req.tokenPayload);
    res.json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (err) {
    next(err);
  }
}

async function me(req, res) {
  res.json({
    success: true,
    data: { admin: req.admin },
  });
}

async function getDashboard(req, res, next) {
  try {
    const stats = await adminService.getDashboardStats();
    res.json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
}

async function getOrders(req, res, next) {
  try {
    const { status, search } = req.query;
    const orders = await orderModel.listOrders({ status, search });
    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const status = validateOrderStatus(req.body.status);
    const updated = await orderModel.updateOrderStatus(req.params.id, status);
    res.json({
      success: true,
      message: `Order status updated to "${status}".`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function getProducts(req, res, next) {
  try {
    const { category, search, available } = req.query;
    const products = await productModel.listProducts({ category, search, available });
    res.json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const name = sanitizeText(req.body.name, 150);
    if (name.length < 2) {
      throw new ValidationError('Product name must be at least 2 characters.');
    }

    const categoryId = sanitizeText(req.body.category_id || req.body.categoryId, 120);
    if (!categoryId) {
      throw new ValidationError('Category is required.');
    }

    const price = parsePrice(req.body.price, 'Product price');
    const description = sanitizeText(req.body.description || '', 800);
    const badge = sanitizeText(req.body.badge || '', 50);
    const isAvailable = parseBoolean(req.body.is_available, true);
    const isFeatured = parseBoolean(req.body.is_featured, false);
    const displayOrder = parseNonNegativeInt(req.body.display_order, 0);

    const imageUrl = req.file
      ? `/uploads/products/${req.file.filename}`
      : sanitizeText(req.body.image_url || '', 500);

    const slug = slugify(req.body.slug || name);
    if (!slug) {
      throw new ValidationError('Could not generate a valid slug from product name.');
    }

    const created = await productModel.createProduct({
      category_id: categoryId,
      name,
      slug,
      description,
      price,
      image_url: imageUrl,
      is_available: isAvailable,
      is_featured: isFeatured,
      badge,
      display_order: displayOrder,
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const updates = {};

    if (req.body.name !== undefined) {
      const name = sanitizeText(req.body.name, 150);
      if (name.length < 2) {
        throw new ValidationError('Product name must be at least 2 characters.');
      }
      updates.name = name;
      if (req.body.slug === undefined) {
        updates.slug = slugify(name);
      }
    }

    if (req.body.slug !== undefined) {
      const slug = slugify(req.body.slug);
      if (!slug) throw new ValidationError('Invalid slug.');
      updates.slug = slug;
    }

    if (req.body.category_id !== undefined || req.body.categoryId !== undefined) {
      const categoryId = sanitizeText(req.body.category_id || req.body.categoryId, 120);
      if (!categoryId) throw new ValidationError('Category cannot be empty.');
      updates.category_id = categoryId;
    }

    if (req.body.price !== undefined) {
      updates.price = parsePrice(req.body.price, 'Product price');
    }

    if (req.body.description !== undefined) {
      updates.description = sanitizeText(req.body.description, 800);
    }

    if (req.body.badge !== undefined) {
      updates.badge = sanitizeText(req.body.badge, 50);
    }

    if (req.body.is_available !== undefined) {
      updates.is_available = parseBoolean(req.body.is_available, true);
    }

    if (req.body.is_featured !== undefined) {
      updates.is_featured = parseBoolean(req.body.is_featured, false);
    }

    if (req.body.display_order !== undefined) {
      updates.display_order = parseNonNegativeInt(req.body.display_order, 0);
    }

    if (req.file) {
      updates.image_url = `/uploads/products/${req.file.filename}`;
    } else if (req.body.image_url !== undefined) {
      updates.image_url = sanitizeText(req.body.image_url, 500);
    }

    const updated = await productModel.updateProduct(req.params.id, updates);
    res.json({
      success: true,
      message: 'Product updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const result = await productModel.deleteProduct(req.params.id);
    res.json({
      success: true,
      message: 'Product deleted successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function getCategories(req, res, next) {
  try {
    const categories = await categoryModel.listCategories({ activeOnly: false });
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const name = sanitizeText(req.body.name, 100);
    if (name.length < 2) {
      throw new ValidationError('Category name must be at least 2 characters.');
    }
    const slug = slugify(req.body.slug || name);
    if (!slug) {
      throw new ValidationError('Invalid category slug.');
    }

    const created = await categoryModel.createCategory({
      name,
      slug,
      description: sanitizeText(req.body.description || '', 500),
      note: sanitizeText(req.body.note || '', 255),
      display_order: parseNonNegativeInt(req.body.display_order, 0),
      is_active: parseBoolean(req.body.is_active, true),
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const updates = {};
    if (req.body.name !== undefined) {
      const name = sanitizeText(req.body.name, 100);
      if (name.length < 2) throw new ValidationError('Category name must be at least 2 characters.');
      updates.name = name;
      if (req.body.slug === undefined) {
        updates.slug = slugify(name);
      }
    }
    if (req.body.slug !== undefined) {
      const slug = slugify(req.body.slug);
      if (!slug) throw new ValidationError('Invalid category slug.');
      updates.slug = slug;
    }
    if (req.body.description !== undefined) {
      updates.description = sanitizeText(req.body.description, 500);
    }
    if (req.body.note !== undefined) {
      updates.note = sanitizeText(req.body.note, 255);
    }
    if (req.body.display_order !== undefined) {
      updates.display_order = parseNonNegativeInt(req.body.display_order, 0);
    }
    if (req.body.is_active !== undefined) {
      updates.is_active = parseBoolean(req.body.is_active, true);
    }

    const updated = await categoryModel.updateCategory(req.params.id, updates);
    res.json({
      success: true,
      message: 'Category updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const result = await categoryModel.deleteCategory(req.params.id);
    res.json({
      success: true,
      message: 'Category deleted successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function getContacts(req, res, next) {
  try {
    const contacts = await contactModel.listContactSubmissions();
    res.json({ success: true, data: contacts });
  } catch (err) {
    next(err);
  }
}

async function updateContactStatus(req, res, next) {
  try {
    const status = sanitizeText(req.body.status, 30).toLowerCase();
    if (!['new', 'read', 'resolved'].includes(status)) {
      throw new ValidationError('Invalid contact status. Allowed: new, read, resolved');
    }
    const updated = await contactModel.updateContactStatus(req.params.id, status);
    res.json({
      success: true,
      message: 'Contact status updated.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  login,
  logout,
  me,
  getDashboard,
  getOrders,
  updateOrderStatus,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getContacts,
  updateContactStatus,
};
