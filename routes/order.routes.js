import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderDetail,
  updateOrderStatus,
} from '../controllers/order.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRole } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validation.middleware.js';

const router = Router();

// Semua rute order memerlukan autentikasi
router.use(authenticate);

// POST /api/orders - Khusus Customer membuat pesanan
router.post(
  '/',
  authorizeRole('customer'),
  [
    body('items')
      .isArray({ min: 1 })
      .withMessage('Daftar pesanan (items) harus berupa array dan minimal berisi 1 item.'),
    body('items.*.product_id')
      .notEmpty()
      .withMessage('product_id wajib disertakan.')
      .isInt({ min: 1 })
      .withMessage('product_id harus berupa angka bulat positif.'),
    body('items.*.quantity')
      .notEmpty()
      .withMessage('quantity wajib disertakan.')
      .isInt({ min: 1 })
      .withMessage('quantity harus berupa bilangan bulat positif minimal 1.'),
    body('payment_method')
      .notEmpty()
      .withMessage('Metode pembayaran wajib dipilih.'),
    body('shipping_address')
      .optional()
      .trim(),
    body('delivery_address')
      .optional()
      .trim(),
    validate,
  ],
  createOrder
);

// GET /api/orders/my - Riwayat pesanan milik customer yang sedang login
router.get('/my', authorizeRole('customer'), getMyOrders);

// GET /api/orders - Khusus Admin melihat seluruh pesanan
router.get('/', authorizeRole('admin'), getAllOrders);

// GET /api/orders/:id - Detail pesanan (Customer hanya miliknya, Admin semua)
router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('ID pesanan harus berupa angka bulat positif.'), validate],
  getOrderDetail
);

// PATCH /api/orders/:id/status - Khusus Admin mengubah status
router.patch(
  '/:id/status',
  authorizeRole('admin'),
  [
    param('id').isInt({ min: 1 }).withMessage('ID pesanan harus berupa angka bulat positif.'),
    body('order_status')
      .optional()
      .isIn(['pending', 'processing', 'ready', 'completed', 'cancelled'])
      .withMessage('Status pesanan harus salah satu dari: pending, processing, ready, completed, cancelled.'),
    body('status')
      .optional()
      .isIn(['pending', 'processing', 'ready', 'completed', 'cancelled'])
      .withMessage('Status pesanan harus salah satu dari: pending, processing, ready, completed, cancelled.'),
    body('payment_status')
      .optional()
      .isIn(['unpaid', 'paid'])
      .withMessage('Status pembayaran hanya boleh: unpaid atau paid.'),
    validate,
  ],
  updateOrderStatus
);

export default router;
