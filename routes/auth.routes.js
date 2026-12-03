import { Router } from 'express';
import { body } from 'express-validator';
import { register, login, getMe } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/upload.middleware.js';
import { validate } from '../middleware/validation.middleware.js';

const router = Router();

// POST /api/auth/register
router.post(
  '/register',
  upload.single('photo'),
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Nama lengkap wajib diisi.')
      .isLength({ max: 100 })
      .withMessage('Nama maksimal 100 karakter.'),
    body('email')
      .trim()
      .isEmail()
      .withMessage('Format email tidak valid.')
      .normalizeEmail({ gmail_remove_dots: false, gmail_remove_subaddress: false }),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password minimal terdiri dari 6 karakter.'),
    body('confirmPassword')
      .optional()
      .custom((value, { req }) => {
        if (value && value !== req.body.password) {
          throw new Error('Konfirmasi password tidak cocok dengan password.');
        }
        return true;
      }),
    validate,
  ],
  register
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email')
      .trim()
      .isEmail()
      .withMessage('Format email tidak valid.')
      .normalizeEmail({ gmail_remove_dots: false, gmail_remove_subaddress: false }),
    body('password')
      .notEmpty()
      .withMessage('Password wajib diisi.'),
    validate,
  ],
  login
);

// GET /api/auth/me
router.get('/me', authenticate, getMe);

export default router;
