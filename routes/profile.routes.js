import { Router } from 'express';
import { body } from 'express-validator';
import {
  getProfile,
  updateProfile,
  updateProfilePhoto,
} from '../controllers/profile.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/upload.middleware.js';
import { validate } from '../middleware/validation.middleware.js';

const router = Router();

// Semua endpoint profil memerlukan autentikasi
router.use(authenticate);

// GET /api/profile
router.get('/', getProfile);

// PUT /api/profile
router.put(
  '/',
  [
    body('name')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Nama tidak boleh kosong.')
      .isLength({ max: 100 })
      .withMessage('Nama maksimal 100 karakter.'),
    body('email')
      .optional()
      .trim()
      .isEmail()
      .withMessage('Format email tidak valid.')
      .normalizeEmail({ gmail_remove_dots: false, gmail_remove_subaddress: false }),
    validate,
  ],
  updateProfile
);

// PUT /api/profile/photo
router.put('/photo', upload.single('photo'), updateProfilePhoto);

export default router;
