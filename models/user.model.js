import pool from '../config/db.js';

export const createUser = async ({ name, email, password, role = 'customer', photo_url = null, photo_public_id = null }) => {
  const query = `
    INSERT INTO users (name, email, password, role, photo_url, photo_public_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  const [result] = await pool.query(query, [name, email, password, role, photo_url, photo_public_id]);
  return { id: result.insertId, name, email, role, photo_url, photo_public_id };
};

export const findUserByEmail = async (email) => {
  const query = `
    SELECT id, name, email, password, role, photo_url, photo_public_id, created_at, updated_at
    FROM users
    WHERE email = ?
    LIMIT 1
  `;
  const [rows] = await pool.query(query, [email]);
  return rows[0] || null;
};

export const findUserById = async (id) => {
  const query = `
    SELECT id, name, email, role, photo_url, photo_public_id, created_at, updated_at
    FROM users
    WHERE id = ?
    LIMIT 1
  `;
  const [rows] = await pool.query(query, [id]);
  return rows[0] || null;
};

export const getAllUsers = async () => {
  const query = `
    SELECT id, name, email, role, photo_url, photo_public_id, created_at, updated_at
    FROM users
    ORDER BY created_at DESC
  `;
  const [rows] = await pool.query(query);
  return rows;
};

export const updateUser = async (id, { name, email }) => {
  const query = `
    UPDATE users
    SET name = ?, email = ?
    WHERE id = ?
  `;
  await pool.query(query, [name, email, id]);
  return findUserById(id);
};

export const updateUserPhoto = async (id, { photo_url, photo_public_id }) => {
  const query = `
    UPDATE users
    SET photo_url = ?, photo_public_id = ?
    WHERE id = ?
  `;
  await pool.query(query, [photo_url, photo_public_id, id]);
  return findUserById(id);
};

export default {
  createUser,
  findUserByEmail,
  findUserById,
  getAllUsers,
  updateUser,
  updateUserPhoto,
};
