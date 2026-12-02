import { sendError } from '../utils/response.js';

/**
 * Role Authorization Middleware
 * @param  {...string} allowedRoles - Contoh: authorizeRole('admin') atau authorizeRole('admin', 'customer')
 */
export const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, 'Harap login terlebih dahulu.');
    }

    if (!allowedRoles.includes(req.user.role)) {
      return sendError(
        res,
        403,
        `Akses ditolak: Fitur ini hanya dapat diakses oleh role [${allowedRoles.join(', ')}].`
      );
    }

    next();
  };
};

export default authorizeRole;
