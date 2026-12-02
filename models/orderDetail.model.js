import pool from '../config/db.js';

/**
 * Insert multiple order details in batch
 * @param {Array<{ order_id: number, product_id: number, product_name: string, price: number, quantity: number, subtotal: number }>} items
 * @param {import('mysql2/promise').Connection} [connection]
 */
export const createOrderDetails = async (items, connection = null) => {
  if (!items || items.length === 0) return [];
  const db = connection || pool;

  const values = items.map((item) => [
    item.order_id,
    item.product_id,
    item.product_name,
    item.price,
    item.quantity,
    item.subtotal,
  ]);

  const query = `
    INSERT INTO order_details (order_id, product_id, product_name, price, quantity, subtotal)
    VALUES ?
  `;
  await db.query(query, [values]);
  return items;
};

/**
 * Get all order details for a specific order
 * @param {number} orderId
 * @param {import('mysql2/promise').Connection} [connection]
 */
export const getOrderDetailsByOrderId = async (orderId, connection = null) => {
  const db = connection || pool;
  const query = `
    SELECT od.id, od.order_id, od.product_id, od.product_name, od.price, od.quantity, od.subtotal,
           p.image_url
    FROM order_details od
    LEFT JOIN products p ON od.product_id = p.id
    WHERE od.order_id = ?
    ORDER BY od.id ASC
  `;
  const [rows] = await db.query(query, [orderId]);
  return rows;
};

export default {
  createOrderDetails,
  getOrderDetailsByOrderId,
};
