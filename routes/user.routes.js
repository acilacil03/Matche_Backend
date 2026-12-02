import { Router } from 'express';
import { getUsers, getUserById } from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRole } from '../middleware/role.middleware.js';

const router = Router();

// GET /api/users - Khusus Admin
router.get('/', authenticate, authorizeRole('admin'), getUsers);

// GET /api/users/:id - Khusus Admin
router.get('/:id', authenticate, authorizeRole('admin'), getUserById);

export default router;
