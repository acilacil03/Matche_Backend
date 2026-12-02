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
  console.error('[Error Handler]:', err);

  // Tangani error dari Multer
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 400, 'Ukuran file melebihi batas maksimum 5 MB.');
    }
    return sendError(res, 400, err.message || 'Kesalahan saat mengunggah file.');
  }

  // Tangani error duplikasi database MySQL
  if (err.code === 'ER_DUP_ENTRY') {
    return sendError(res, 409, 'Data dengan nilai tersebut sudah terdaftar di sistem.');
  }

  // Tangani error Foreign Key constraint
  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return sendError(res, 400, 'Data tidak dapat dihapus karena masih digunakan oleh relasi data lainnya.');
  }

  // Tangani error JSON parser
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, 400, 'Format payload JSON tidak valid.');
  }

  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Terjadi kesalahan internal pada server MATCHÉ.';

  const isProduction = process.env.NODE_ENV === 'production';
  const responseErrors = isProduction ? null : [err.stack || err.toString()];

  return sendError(res, statusCode, message, responseErrors);
};

export default {
  notFoundHandler,
  errorHandler,
};
