const express = require('express');
const publicController = require('../controllers/publicController');
const { submissionLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.get('/health', publicController.healthCheck);
router.get('/categories', publicController.getCategories);
router.get('/products', publicController.getProducts);
router.get('/products/:id', publicController.getProductById);
router.get('/menu', publicController.getMenu);
router.post('/orders', submissionLimiter, publicController.createOrder);
router.post('/contact', submissionLimiter, publicController.submitContact);

module.exports = router;
