const categoryModel = require('../models/categoryModel');
const productModel = require('../models/productModel');

async function getFullMenu({ includeUnavailable = false } = {}) {
  const [categories, products] = await Promise.all([
    categoryModel.listCategories({ activeOnly: !includeUnavailable }),
    productModel.listProducts(includeUnavailable ? {} : { available: true }),
  ]);

  const productsByCategory = new Map();
  for (const product of products) {
    const list = productsByCategory.get(product.category_id) || [];
    list.push(product);
    productsByCategory.set(product.category_id, list);
  }

  const sections = categories.map((category) => ({
    ...category,
    items: productsByCategory.get(category.id) || [],
  }));

  return {
    categories,
    products,
    sections,
    totalCategories: categories.length,
    totalProducts: products.length,
  };
}

module.exports = {
  getFullMenu,
};
