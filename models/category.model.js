import pool from '../config/db.js';

export const getAllCategories = async () => {
  const query = `
    SELECT c.id, c.name, c.description, c.created_at, c.updated_at,
           COUNT(p.id) AS total_products
    FROM categories c
    LEFT JOIN products p ON c.id = p.category_id
    GROUP BY c.id, c.name, c.description, c.created_at, c.updated_at
    ORDER BY c.name ASC
  `;
  const [rows] = await pool.query(query);
  return rows;
};

export const getCategoryById = async (id) => {
  const query = `
    SELECT id, name, description, created_at, updated_at
    FROM categories
    WHERE id = ?
    LIMIT 1
  `;
  const [rows] = await pool.query(query, [id]);
  return rows[0] || null;
};

export const createCategory = async ({ name, description = null }) => {
  const query = `
    INSERT INTO categories (name, description)
    VALUES (?, ?)
  `;
  const [result] = await pool.query(query, [name, description]);
  return { id: result.insertId, name, description };
};

export const updateCategory = async (id, { name, description = null }) => {
  const query = `
    UPDATE categories
    SET name = ?, description = ?
    WHERE id = ?
  `;
  await pool.query(query, [name, description, id]);
  return getCategoryById(id);
};

export const deleteCategory = async (id) => {
  const query = `DELETE FROM categories WHERE id = ?`;
  const [result] = await pool.query(query, [id]);
  return result.affectedRows > 0;
};

export const countProductsByCategory = async (categoryId) => {
  const query = `SELECT COUNT(*) AS count FROM products WHERE category_id = ?`;
  const [rows] = await pool.query(query, [categoryId]);
  return rows[0].count;
};

export default {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  countProductsByCategory,
};
