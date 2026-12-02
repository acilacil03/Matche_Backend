import jwt from 'jsonwebtoken';
import { findUserById } from '../models/user.model.js';
import { sendError } from '../utils/response.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 401, 'Akses ditolak. Token otentikasi tidak ditemukan.');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return sendError(res, 401, 'Format token tidak valid.');
    }

    const secret = process.env.JWT_SECRET || 'matche_secret_fallback_key';

    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return sendError(res, 401, 'Sesi telah berakhir (Token Expired). Silakan login kembali.');
      }
      return sendError(res, 401, 'Token tidak valid.');
    }

    // Ambil data user terkini dari database
    const user = await findUserById(decoded.id);
    if (!user) {
      return sendError(res, 401, 'Pengguna yang terkait dengan token ini sudah tidak ditemukan.');
    }

    // Lampirkan data user ke request
    req.user = user;
    next();
  } catch (error) {
    return sendError(res, 500, 'Terjadi kesalahan pada proses autentikasi.', error.message);
  }
};

export default authenticate;
