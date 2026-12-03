import {
  getAllProducts as getAllProdModel,
  getProductById as getProdByIdModel,
  createProduct as createProdModel,
  updateProduct as updateProdModel,
  deleteProduct as deleteProdModel,
} from '../models/product.model.js';
import { getCategoryById } from '../models/category.model.js';
import { uploadBufferToCloudinary, deleteFromCloudinary } from '../utils/uploadToCloudinary.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const getProducts = async (req, res, next) => {
  try {
    const { category_id, search } = req.query;
    const products = await getAllProdModel({
      category_id: category_id ? Number(category_id) : null,
      search: search ? String(search).trim() : null,
    });
    return sendSuccess(res, 200, 'Berhasil mengambil daftar produk MATCHÉ.', products);
  } catch (error) {
    next(error);
  }
};

export const getProductDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await getProdByIdModel(id);
    if (!product) {
      return sendError(res, 404, 'Produk tidak ditemukan.');
    }
    return sendSuccess(res, 200, 'Detail produk berhasil diambil.', product);
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const { category_id, name, description, price } = req.body;

    // Pastikan kategori tersedia di database
    const category = await getCategoryById(category_id);
    if (!category) {
      return sendError(res, 404, 'Kategori yang dipilih tidak ditemukan.');
    }

    let imageUrl = null;
    let imagePublicId = null;

    if (req.file) {
      try {
        const uploadResult = await uploadBufferToCloudinary(req.file.buffer, 'matche/products');
        imageUrl = uploadResult.url;
        imagePublicId = uploadResult.public_id;
      } catch (uploadErr) {
        return sendError(res, 500, uploadErr.message || 'Gagal mengunggah gambar produk ke Cloudinary.');
      }
    }

    const newProduct = await createProdModel({
      category_id: Number(category_id),
      name,
      description: description || null,
      price: parseFloat(price),
      image_url: imageUrl,
      image_public_id: imagePublicId,
    });

    return sendSuccess(res, 201, 'Produk berhasil ditambahkan.', newProduct);
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await getProdByIdModel(id);
    if (!existing) {
      return sendError(res, 404, 'Produk tidak ditemukan.');
    }

    const { category_id, name, description, price } = req.body;

    // Jika category_id diubah, pastikan kategori baru ada
    if (category_id) {
      const category = await getCategoryById(category_id);
      if (!category) {
        return sendError(res, 404, 'Kategori yang dipilih tidak ditemukan.');
      }
    }

    let newImageUrl = existing.image_url;
    let newImagePublicId = existing.image_public_id;
    let shouldDeleteOldImage = false;

    if (req.file) {
      try {
        const uploadResult = await uploadBufferToCloudinary(req.file.buffer, 'matche/products');
        newImageUrl = uploadResult.url;
        newImagePublicId = uploadResult.public_id;
        shouldDeleteOldImage = Boolean(existing.image_public_id);
      } catch (uploadErr) {
        return sendError(res, 500, uploadErr.message || 'Gagal mengunggah gambar baru ke Cloudinary.');
      }
    }

    const updated = await updateProdModel(id, {
      category_id: category_id ? Number(category_id) : existing.category_id,
      name: name || existing.name,
      description: description !== undefined ? description : existing.description,
      price: price !== undefined && price !== '' ? parseFloat(price) : existing.price,
      image_url: newImageUrl,
      image_public_id: newImagePublicId,
    });

    // Jika pergantian gambar berhasil di database, hapus gambar lama di Cloudinary
    if (shouldDeleteOldImage && existing.image_public_id) {
      await deleteFromCloudinary(existing.image_public_id);
    }

    return sendSuccess(res, 200, 'Produk berhasil diperbarui.', updated);
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await getProdByIdModel(id);
    if (!existing) {
      return sendError(res, 404, 'Produk tidak ditemukan.');
    }

    await deleteProdModel(id);

    // Hapus file gambar dari Cloudinary jika ada
    if (existing.image_public_id) {
      await deleteFromCloudinary(existing.image_public_id);
    }

    return sendSuccess(res, 200, 'Produk berhasil dihapus.', { id: Number(id) });
  } catch (error) {
    next(error);
  }
};

export default {
  getProducts,
  getProductDetail,
  createProduct,
  updateProduct,
  deleteProduct,
};
