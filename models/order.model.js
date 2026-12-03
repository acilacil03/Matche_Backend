import pool from '../config/db.js';

export const createOrder = async (
  { user_id, order_number, total_price, payment_method, payment_status = 'unpaid', order_status = 'pending', shipping_address },
  connection = null
) => {
  const db = connection || pool;
  const query = `
    INSERT INTO orders (user_id, order_number, total_price, payment_method, payment_status, order_status, shipping_address)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  const [result] = await db.query(query, [
    user_id,
    order_number,
    total_price,
    payment_method,
    payment_status,
    order_status,
    shipping_address,
  ]);
  return result.insertId;
};

export const getOrderById = async (id, connection = null) => {
  const db = connection || pool;
  const query = `
    SELECT o.id, o.user_id, u.name AS user_name, u.email AS user_email,
           o.order_number, o.total_price, o.payment_method, o.payment_status,
           o.order_status, o.shipping_address, o.created_at, o.updated_at
    FROM orders o
    JOIN users u ON o.user_id = u.id
    WHERE o.id = ?
    LIMIT 1
  `;
  const [rows] = await db.query(query, [id]);
  return rows[0] || null;
};

export const getOrdersByUserId = async (userId) => {
  const query = `
    SELECT o.id, o.user_id, o.order_number, o.total_price, o.payment_method,
           o.payment_status, o.order_status, o.shipping_address, o.created_at, o.updated_at,
           COUNT(od.id) AS total_items
    FROM orders o
    LEFT JOIN order_details od ON o.id = od.order_id
    WHERE o.user_id = ?
    GROUP BY o.id, o.user_id, o.order_number, o.total_price, o.payment_method,
             o.payment_status, o.order_status, o.shipping_address, o.created_at, o.updated_at
    ORDER BY o.created_at DESC
  `;
  const [rows] = await pool.query(query, [userId]);
  return rows;
};

export const getAllOrders = async () => {
  const query = `
    SELECT o.id, o.user_id, u.name AS user_name, u.email AS user_email,
           o.order_number, o.total_price, o.payment_method, o.payment_status,
           o.order_status, o.shipping_address, o.created_at, o.updated_at,
           COUNT(od.id) AS total_items
    FROM orders o
    JOIN users u ON o.user_id = u.id
    LEFT JOIN order_details od ON o.id = od.order_id
    GROUP BY o.id, o.user_id, u.name, u.email, o.order_number, o.total_price,
             o.payment_method, o.payment_status, o.order_status, o.shipping_address,
             o.created_at, o.updated_at
    ORDER BY o.created_at DESC
  `;
  const [rows] = await pool.query(query);
  return rows;
};

export const updateOrderStatus = async (id, { order_status, payment_status = null }) => {
  let query = `UPDATE orders SET order_status = ?`;
  const params = [order_status];

  if (payment_status) {
    query += `, payment_status = ?`;
    params.push(payment_status);
  }

  query += ` WHERE id = ?`;
  params.push(id);

  const [result] = await pool.query(query, params);
  return result.affectedRows > 0;
};

export default {
  createOrder,
  getOrderById,
  getOrdersByUserId,
  getAllOrders,
  updateOrderStatus,
};
