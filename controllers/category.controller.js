import {
  getAllCategories,
  getCategoryById,
  createCategory as createCatModel,
  updateCategory as updateCatModel,
  deleteCategory as deleteCatModel,
  countProductsByCategory,
} from '../models/category.model.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const getCategories = async (req, res, next) => {
  try {
    const categories = await getAllCategories();
    return sendSuccess(res, 200, 'Berhasil mengambil daftar kategori.', categories);
  } catch (error) {
    next(error);
  }
};

export const getCategoryDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const category = await getCategoryById(id);
    if (!category) {
      return sendError(res, 404, 'Kategori tidak ditemukan.');
    }
    return sendSuccess(res, 200, 'Detail kategori berhasil diambil.', category);
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const newCategory = await createCatModel({ name, description });
    return sendSuccess(res, 201, 'Kategori berhasil ditambahkan.', newCategory);
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await getCategoryById(id);
    if (!existing) {
      return sendError(res, 404, 'Kategori tidak ditemukan.');
    }

    const { name, description } = req.body;
    const updated = await updateCatModel(id, {
      name: name || existing.name,
      description: description !== undefined ? description : existing.description,
    });

    return sendSuccess(res, 200, 'Kategori berhasil diperbarui.', updated);
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await getCategoryById(id);
    if (!existing) {
      return sendError(res, 404, 'Kategori tidak ditemukan.');
    }

    // Periksa apakah masih ada produk yang menggunakan kategori ini
    const productCount = await countProductsByCategory(id);
    if (productCount > 0) {
      return sendError(
        res,
        400,
        `Kategori tidak dapat dihapus karena masih digunakan oleh ${productCount} produk. Pindahkan atau hapus produk terlebih dahulu.`
      );
    }

    await deleteCatModel(id);
    return sendSuccess(res, 200, 'Kategori berhasil dihapus.', { id: Number(id) });
  } catch (error) {
    next(error);
  }
};

export default {
  getCategories,
  getCategoryDetail,
  createCategory,
  updateCategory,
  deleteCategory,
};
