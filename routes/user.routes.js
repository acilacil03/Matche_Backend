import { Router } from 'express';
import { param } from 'express-validator';
import { getUsers, getUserById } from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRole } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validation.middleware.js';

const router = Router();

// GET /api/users - Khusus Admin
router.get('/', authenticate, authorizeRole('admin'), getUsers);

// GET /api/users/:id - Khusus Admin
router.get(
  '/:id',
  authenticate,
  authorizeRole('admin'),
  [param('id').isInt({ min: 1 }).withMessage('ID pengguna harus berupa angka bulat positif.'), validate],
  getUserById
);

export default router;
