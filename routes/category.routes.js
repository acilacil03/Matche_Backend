import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  getCategories,
  getCategoryDetail,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRole } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validation.middleware.js';

const router = Router();

// GET /api/categories - Dapat diakses publik/customer/admin
router.get('/', getCategories);

// GET /api/categories/:id
router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('ID kategori harus berupa angka bulat positif.'), validate],
  getCategoryDetail
);

// POST /api/categories - Khusus Admin
router.post(
  '/',
  authenticate,
  authorizeRole('admin'),
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Nama kategori wajib diisi.')
      .isLength({ max: 100 })
      .withMessage('Nama kategori maksimal 100 karakter.'),
    validate,
  ],
  createCategory
);

// PUT /api/categories/:id - Khusus Admin
router.put(
  '/:id',
  authenticate,
  authorizeRole('admin'),
  [
    param('id').isInt({ min: 1 }).withMessage('ID kategori harus berupa angka bulat positif.'),
    body('name')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Nama kategori tidak boleh kosong jika dikirim.')
      .isLength({ max: 100 })
      .withMessage('Nama kategori maksimal 100 karakter.'),
    validate,
  ],
  updateCategory
);

// DELETE /api/categories/:id - Khusus Admin
router.delete(
  '/:id',
  authenticate,
  authorizeRole('admin'),
  [param('id').isInt({ min: 1 }).withMessage('ID kategori harus berupa angka bulat positif.'), validate],
  deleteCategory
);

export default router;
