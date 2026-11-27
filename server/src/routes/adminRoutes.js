const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticateAdmin, requireAdminRole } = require('../middleware/authMiddleware');
const { loginLimiter } = require('../middleware/rateLimiter');
const { uploadProductImage } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post('/login', loginLimiter, adminController.login);

router.use(authenticateAdmin, requireAdminRole);

router.post('/logout', adminController.logout);
router.get('/me', adminController.me);
router.get('/dashboard', adminController.getDashboard);

router.get('/orders', adminController.getOrders);
router.patch('/orders/:id/status', adminController.updateOrderStatus);

router.get('/products', adminController.getProducts);
router.post('/products', uploadProductImage.single('image'), adminController.createProduct);
router.put('/products/:id', uploadProductImage.single('image'), adminController.updateProduct);
router.delete('/products/:id', adminController.deleteProduct);

router.get('/categories', adminController.getCategories);
router.post('/categories', adminController.createCategory);
router.put('/categories/:id', adminController.updateCategory);
router.delete('/categories/:id', adminController.deleteCategory);

router.get('/contacts', adminController.getContacts);
router.patch('/contacts/:id/status', adminController.updateContactStatus);

module.exports = router;
