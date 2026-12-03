import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '.env') });
import { testDbConnection } from './config/db.js';

// Import Routes (ES Modules)
import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import categoryRoutes from './routes/category.routes.js';
import orderRoutes from './routes/order.routes.js';
import userRoutes from './routes/user.routes.js';
import profileRoutes from './routes/profile.routes.js';

// Import Middlewares
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for frontend integration (Flutter Web, Mobile, Desktop)
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root Healthcheck & API Info
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'MATCHÉ — Matcha & Coffee REST API is running!',
    app: 'MATCHÉ UMKM Backend',
    version: '1.0.0',
    institution: 'SMK Taruna Bhakti Depok — Uji Level Kompetensi RPL 2026/2027',
    endpoints: {
      auth: ['POST /api/auth/register', 'POST /api/auth/login', 'GET /api/auth/me'],
      categories: ['GET /api/categories', 'GET /api/categories/:id', 'POST /api/categories', 'PUT /api/categories/:id', 'DELETE /api/categories/:id'],
      products: ['GET /api/products', 'GET /api/products/:id', 'POST /api/products', 'PUT /api/products/:id', 'DELETE /api/products/:id'],
      orders: ['POST /api/orders', 'GET /api/orders/my', 'GET /api/orders/:id', 'GET /api/orders', 'PATCH /api/orders/:id/status'],
      profile: ['GET /api/profile', 'PUT /api/profile', 'PUT /api/profile/photo'],
      users: ['GET /api/users'],
    },
  });
});

// Healthcheck Database Endpoint (for Vercel & Postman diagnostics)
app.get('/api/health', async (req, res) => {
  const dbConnected = await testDbConnection();
  return res.status(dbConnected ? 200 : 503).json({
    success: dbConnected,
    message: dbConnected
      ? 'Server dan database MySQL terhubung dengan baik.'
      : 'Server berjalan, tetapi koneksi ke database MySQL gagal.',
    database: dbConnected ? 'connected' : 'disconnected',
  });
});

// API Routes Mount
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/users', userRoutes);

// 404 Route Handler
app.use(notFoundHandler);

// Centralized Error Handler
app.use(errorHandler);

// Start local HTTP server only when not running on Vercel serverless
if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', async () => {
    console.log(`MATCHÉ Backend REST API is running on port ${PORT}`);
    console.log(`Local URL  : http://localhost:${PORT}`);
    console.log(`Network URL: http://0.0.0.0:${PORT} (Akses via Flutter/LAN)`);
    await testDbConnection();
  });
}

export default app;
