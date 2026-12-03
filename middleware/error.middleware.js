import multer from 'multer';
import { sendError } from '../utils/response.js';

/**
 * 404 Route Not Found Middleware
 */
export const notFoundHandler = (req, res, next) => {
  return sendError(
    res,
    404,
    `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan pada server MATCHÉ.`
  );
};

/**
 * Global Centralized Error Handler Middleware
 */
export const errorHandler = (err, req, res, next) => {
  console.error('[Error Handler]:', err.code || err.name, err.message);

  // Tangani error dari Multer
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 400, 'Ukuran file melebihi batas maksimum 5 MB.');
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE' && err.message === 'Unexpected field') {
      return sendError(res, 400, 'Nama field upload file tidak sesuai (gunakan "image" untuk produk atau "photo" untuk profil).');
    }
    return sendError(res, 400, err.message || 'Kesalahan saat mengunggah file.');
  }

  // Tangani error koneksi / skema database MySQL tanpa membocorkan kredensial
  const dbConnectionErrors = [
    'ECONNREFUSED',
    'ETIMEDOUT',
    'ENOTFOUND',
    'EHOSTUNREACH',
    'PROTOCOL_CONNECTION_LOST',
    'ER_ACCESS_DENIED_ERROR',
    'HANDSHAKE_NO_SSL_SUPPORT',
  ];
  if (dbConnectionErrors.includes(err.code)) {
    return sendError(
      res,
      503,
      'Koneksi ke database MySQL gagal. Periksa konfigurasi DATABASE_URL / DB_HOST / DB_SSL pada environment server.'
    );
  }

  if (err.code === 'ER_BAD_DB_ERROR') {
    return sendError(res, 500, 'Database MySQL yang dikonfigurasi tidak ditemukan.');
  }

  if (err.code === 'ER_NO_SUCH_TABLE') {
    return sendError(res, 500, 'Tabel database belum tersedia. Silakan jalankan import/seed database/db_matche.sql terlebih dahulu.');
  }

  // Tangani error duplikasi database MySQL
  if (err.code === 'ER_DUP_ENTRY') {
    return sendError(res, 409, 'Data dengan nilai tersebut sudah terdaftar di sistem.');
  }

  // Tangani error Foreign Key constraint
  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return sendError(res, 400, 'Data tidak dapat dihapus karena masih digunakan oleh relasi data lainnya.');
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return sendError(res, 400, 'Data referensi (foreign key) tidak ditemukan di database.');
  }

  // Tangani error JSON parser
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, 400, 'Format payload JSON tidak valid.');
  }

  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Terjadi kesalahan internal pada server MATCHÉ.';

  const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const responseErrors = isProduction ? null : [err.stack || err.toString()];

  return sendError(res, statusCode, message, responseErrors);
};

export default {
  notFoundHandler,
  errorHandler,
};
