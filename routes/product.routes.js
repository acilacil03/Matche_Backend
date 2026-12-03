import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  getProducts,
  getProductDetail,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/product.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRole } from '../middleware/role.middleware.js';
import { upload } from '../middleware/upload.middleware.js';
import { validate } from '../middleware/validation.middleware.js';

const router = Router();

// GET /api/products - Akses Customer & Admin
router.get(
  '/',
  [
    query('category_id').optional().isInt({ min: 1 }).withMessage('Category ID harus berupa angka bulat positif.'),
    validate,
  ],
  getProducts
);

// GET /api/products/:id - Detail Produk
router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('ID produk harus berupa angka bulat positif.'), validate],
  getProductDetail
);

// POST /api/products - Khusus Admin
router.post(
  '/',
  authenticate,
  authorizeRole('admin'),
  upload.single('image'),
  [
    body('category_id')
      .notEmpty()
      .withMessage('Kategori produk (category_id) wajib dipilih.')
      .isInt({ min: 1 })
      .withMessage('category_id harus berupa angka bulat positif.'),
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Nama produk wajib diisi.')
      .isLength({ max: 150 })
      .withMessage('Nama produk maksimal 150 karakter.'),
    body('price')
      .notEmpty()
      .withMessage('Harga produk wajib diisi.')
      .isFloat({ min: 0 })
      .withMessage('Harga produk harus berupa angka positif.'),
    validate,
  ],
  createProduct
);

// PUT /api/products/:id - Khusus Admin
router.put(
  '/:id',
  authenticate,
  authorizeRole('admin'),
  upload.single('image'),
  [
    param('id').isInt({ min: 1 }).withMessage('ID produk harus berupa angka bulat positif.'),
    body('category_id')
      .optional()
      .isInt({ min: 1 })
      .withMessage('category_id harus berupa angka bulat positif.'),
    body('name')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Nama produk tidak boleh kosong.')
      .isLength({ max: 150 })
      .withMessage('Nama produk maksimal 150 karakter.'),
    body('price')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Harga produk harus berupa angka positif.'),
    validate,
  ],
  updateProduct
);

// DELETE /api/products/:id - Khusus Admin
router.delete(
  '/:id',
  authenticate,
  authorizeRole('admin'),
  [param('id').isInt({ min: 1 }).withMessage('ID produk harus berupa angka bulat positif.'), validate],
  deleteProduct
);

export default router;
