const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { ValidationError } = require('../utils/errors');

const uploadDir = process.env.VERCEL
  ? path.join('/tmp', 'uploads', 'products')
  : path.resolve(__dirname, '../../uploads/products');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadDir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext) ? ext : '.jpg';
    const base = path
      .basename(file.originalname || 'product', ext)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    cb(null, `${Date.now()}-${base || 'item'}${safeExt}`);
  },
});

function fileFilter(req, file, cb) {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (!allowedMimes.includes(file.mimetype)) {
    return cb(new ValidationError('Only JPG, PNG, and WebP images are allowed.'));
  }
  return cb(null, true);
}

const uploadProductImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 3 * 1024 * 1024,
  },
});

module.exports = {
  uploadProductImage,
  uploadDir,
};
