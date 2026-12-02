import { getAllUsers as getAllUsersModel, findUserById } from '../models/user.model.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * Mendapatkan daftar seluruh pengguna (Khusus Admin)
 * Password tidak disertakan dalam query/respons
 */
export const getUsers = async (req, res, next) => {
  try {
    const users = await getAllUsersModel();
    return sendSuccess(res, 200, 'Berhasil mengambil daftar seluruh pengguna.', users);
  } catch (error) {
    next(error);
  }
};

/**
 * Mendapatkan detail pengguna berdasarkan ID (Khusus Admin)
 */
export const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await findUserById(id);
    if (!user) {
      return sendError(res, 404, 'Pengguna tidak ditemukan.');
    }
    return sendSuccess(res, 200, 'Berhasil mengambil detail pengguna.', user);
  } catch (error) {
    next(error);
  }
};

export default {
  getUsers,
  getUserById,
};
