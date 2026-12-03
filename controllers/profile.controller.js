import {
  findUserById,
  findUserByEmail,
  updateUser as updateUserModel,
  updateUserPhoto as updatePhotoModel,
} from '../models/user.model.js';
import { uploadBufferToCloudinary, deleteFromCloudinary } from '../utils/uploadToCloudinary.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * Melihat profil pengguna yang sedang login
 */
export const getProfile = async (req, res, next) => {
  try {
    const user = await findUserById(req.user.id);
    if (!user) {
      return sendError(res, 404, 'Data profil pengguna tidak ditemukan.');
    }
    return sendSuccess(res, 200, 'Berhasil mengambil profil pengguna.', user);
  } catch (error) {
    next(error);
  }
};

/**
 * Memperbarui data profil (nama, email)
 */
export const updateProfile = async (req, res, next) => {
  try {
    const { name, email } = req.body;
    const current = await findUserById(req.user.id);
    if (!current) {
      return sendError(res, 404, 'Data profil pengguna tidak ditemukan.');
    }

    if (email && email !== current.email) {
      const existingEmail = await findUserByEmail(email);
      if (existingEmail && existingEmail.id !== req.user.id) {
        return sendError(res, 409, 'Email sudah digunakan oleh akun lain.');
      }
    }

    const updatedUser = await updateUserModel(req.user.id, {
      name: name || current.name,
      email: email || current.email,
    });

    return sendSuccess(res, 200, 'Profil pengguna berhasil diperbarui.', updatedUser);
  } catch (error) {
    next(error);
  }
};

/**
 * Mengganti foto profil pengguna
 * Menghapus foto lama dari Cloudinary jika ada
 */
export const updateProfilePhoto = async (req, res, next) => {
  try {
    if (!req.file) {
      return sendError(res, 400, 'File foto profil wajib dilampirkan.');
    }

    const current = await findUserById(req.user.id);
    if (!current) {
      return sendError(res, 404, 'Data profil pengguna tidak ditemukan.');
    }

    // Upload foto baru ke folder 'matche/profiles'
    let uploadResult;
    try {
      uploadResult = await uploadBufferToCloudinary(req.file.buffer, 'matche/profiles');
    } catch (uploadErr) {
      return sendError(res, 500, uploadErr.message || 'Gagal mengunggah foto profil ke Cloudinary.');
    }

    const oldPublicId = current.photo_public_id;

    // Simpan data foto baru ke database
    const updatedUser = await updatePhotoModel(req.user.id, {
      photo_url: uploadResult.url,
      photo_public_id: uploadResult.public_id,
    });

    // Jika berhasil di database dan user memiliki foto lama, hapus aset lama di Cloudinary
    if (oldPublicId) {
      await deleteFromCloudinary(oldPublicId);
    }

    return sendSuccess(res, 200, 'Foto profil berhasil diperbarui.', updatedUser);
  } catch (error) {
    next(error);
  }
};

export default {
  getProfile,
  updateProfile,
  updateProfilePhoto,
};
