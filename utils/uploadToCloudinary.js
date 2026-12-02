import { Readable } from 'stream';
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';

/**
 * Upload buffer to Cloudinary using upload_stream
 * @param {Buffer} buffer - File buffer from multer
 * @param {string} folder - Target folder in Cloudinary, e.g. 'matche/profiles' or 'matche/products'
 * @returns {Promise<{ url: string, public_id: string }>}
 */
export const uploadBufferToCloudinary = (buffer, folder = 'matche') => {
  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured()) {
      return reject(
        new Error('Konfigurasi Cloudinary belum lengkap. Silakan periksa CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET di file .env')
      );
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [
          { quality: 'auto', fetch_format: 'auto' }
        ],
      },
      (error, result) => {
        if (error) {
          return reject(new Error(`Gagal mengupload gambar ke Cloudinary: ${error.message}`));
        }
        resolve({
          url: result.secure_url,
          public_id: result.public_id,
        });
      }
    );

    const readable = new Readable();
    readable.push(buffer);
    readable.push(null);
    readable.pipe(uploadStream);
  });
};

/**
 * Delete image from Cloudinary by public_id
 * @param {string} publicId - Cloudinary public_id
 * @returns {Promise<any>}
 */
export const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return null;
  if (!isCloudinaryConfigured()) {
    console.warn(`[Cloudinary] Lewati penghapusan aset ${publicId} karena Cloudinary belum dikonfigurasi.`);
    return null;
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error) {
    console.error(`[Cloudinary] Gagal menghapus file ${publicId}:`, error.message);
    // Kita log error namun tidak mematikan request utama agar operasi DB tidak gagal
    return null;
  }
};
