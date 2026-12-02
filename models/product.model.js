import pool from '../config/db.js';

export const getAllProducts = async ({ category_id = null, search = null } = {}) => {
  let query = `
    SELECT p.id, p.category_id, c.name AS category_name, p.name, p.description,
           p.price, p.image_url, p.image_public_id, p.created_at, p.updated_at
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE 1=1
  `;
  const params = [];

  if (category_id) {
    query += ` AND p.category_id = ?`;
    params.push(category_id);
  }

  if (search) {
    query += ` AND (p.name LIKE ? OR p.description LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`);
  }

  query += ` ORDER BY p.created_at DESC`;

  const [rows] = await pool.query(query, params);
  return rows;
};

export const getProductById = async (id) => {
  const query = `
    SELECT p.id, p.category_id, c.name AS category_name, p.name, p.description,
           p.price, p.image_url, p.image_public_id, p.created_at, p.updated_at
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.id = ?
    LIMIT 1
  `;
  const [rows] = await pool.query(query, [id]);
  return rows[0] || null;
};

export const createProduct = async ({ category_id, name, description, price, image_url = null, image_public_id = null }) => {
  const query = `
    INSERT INTO products (category_id, name, description, price, image_url, image_public_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  const [result] = await pool.query(query, [category_id, name, description, price, image_url, image_public_id]);
  return getProductById(result.insertId);
};

export const updateProduct = async (id, { category_id, name, description, price, image_url, image_public_id }) => {
  const query = `
    UPDATE products
    SET category_id = ?, name = ?, description = ?, price = ?,
        image_url = COALESCE(?, image_url),
        image_public_id = COALESCE(?, image_public_id)
    WHERE id = ?
  `;
  await pool.query(query, [category_id, name, description, price, image_url, image_public_id, id]);
  return getProductById(id);
};

export const deleteProduct = async (id) => {
  const query = `DELETE FROM products WHERE id = ?`;
  const [result] = await pool.query(query, [id]);
  return result.affectedRows > 0;
};

export const getProductsByIds = async (ids) => {
  if (!ids || ids.length === 0) return [];
  const placeholders = ids.map(() => '?').join(',');
  const query = `
    SELECT id, category_id, name, description, price, image_url, image_public_id
    FROM products
    WHERE id IN (${placeholders})
  `;
  const [rows] = await pool.query(query, ids);
  return rows;
};

export default {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductsByIds,
};
