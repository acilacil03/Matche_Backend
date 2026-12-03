import crypto from 'crypto';
import pool from '../config/db.js';
import {
  createOrder as createOrderModel,
  getOrderById as getOrderByIdModel,
  getOrdersByUserId,
  getAllOrders as getAllOrdersModel,
  updateOrderStatus as updateStatusModel,
} from '../models/order.model.js';
import {
  createOrderDetails,
  getOrderDetailsByOrderId,
} from '../models/orderDetail.model.js';
import { getProductsByIds } from '../models/product.model.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * Generate unique order number (e.g. MTC-20261111-482910)
 */
const generateOrderNumber = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = crypto.randomInt(100000, 999999);
  return `MTC-${dateStr}-${randomSuffix}`;
};

export const createOrder = async (req, res, next) => {
  let connection;
  let transactionStarted = false;

  try {
    let { items, payment_method, shipping_address, delivery_address } = req.body;
    const userId = req.user.id;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return sendError(res, 400, 'Pesanan harus memiliki minimal satu item produk.');
    }

    // Normalize shipping_address
    let finalShippingAddress = (shipping_address || delivery_address || 'Ambil di Gerai MATCHÉ').toString().trim();
    if (!finalShippingAddress) {
      finalShippingAddress = 'Ambil di Gerai MATCHÉ';
    }

    // Normalize payment_method to MySQL enum ('cash','bank_transfer','e_wallet','qris')
    let normalizedPayment = (payment_method || 'cash').toString().toLowerCase().trim();
    if (normalizedPayment.includes('transfer') || normalizedPayment === 'transfer_bank' || normalizedPayment === 'bank transfer') {
      normalizedPayment = 'bank_transfer';
    } else if (normalizedPayment.includes('wallet') || normalizedPayment === 'e-wallet') {
      normalizedPayment = 'e_wallet';
    } else if (normalizedPayment === 'qris') {
      normalizedPayment = 'qris';
    } else {
      normalizedPayment = 'cash';
    }

    // Ambil semua ID produk yang dipesan
    const productIds = [...new Set(items.map((i) => Number(i.product_id)))];
    const productsInDb = await getProductsByIds(productIds);

    const productMap = new Map();
    productsInDb.forEach((p) => productMap.set(p.id, p));

    // Validasi bahwa semua produk ada di database
    for (const item of items) {
      if (!productMap.has(Number(item.product_id))) {
        return sendError(res, 404, `Produk dengan ID ${item.product_id} tidak ditemukan di katalog.`);
      }
    }

    // Hitung total harga murni dari database (tidak mempercayai harga dari client)
    let calculatedTotal = 0;
    const orderItemsSnapshot = [];

    for (const item of items) {
      const product = productMap.get(Number(item.product_id));
      const quantity = parseInt(item.quantity, 10);

      if (isNaN(quantity) || quantity <= 0) {
        return sendError(res, 400, `Jumlah pesanan untuk produk ${product.name} harus bilangan bulat positif.`);
      }

      const price = parseFloat(product.price);
      const subtotal = price * quantity;
      calculatedTotal += subtotal;

      orderItemsSnapshot.push({
        product_id: product.id,
        product_name: product.name,
        price,
        quantity,
        subtotal,
      });
    }

    const orderNumber = generateOrderNumber();

    // Jalankan Database Transaction
    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const orderId = await createOrderModel(
      {
        user_id: userId,
        order_number: orderNumber,
        total_price: calculatedTotal,
        payment_method: normalizedPayment,
        payment_status: 'unpaid',
        order_status: 'pending',
        shipping_address: finalShippingAddress,
      },
      connection
    );

    const itemsToInsert = orderItemsSnapshot.map((item) => ({
      ...item,
      order_id: orderId,
    }));

    await createOrderDetails(itemsToInsert, connection);

    await connection.commit();
    transactionStarted = false;

    const createdOrder = await getOrderByIdModel(orderId, connection);
    const details = await getOrderDetailsByOrderId(orderId, connection);

    return sendSuccess(res, 201, 'Pesanan berhasil dibuat.', {
      ...createdOrder,
      status: createdOrder.order_status,
      customer_name: createdOrder.user_name,
      customer_email: createdOrder.user_email,
      delivery_address: createdOrder.shipping_address,
      items: details.map((d) => ({
        ...d,
        unit_price: d.price,
      })),
    });
  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch {
        // Abaikan error rollback jika koneksi sudah terputus
      }
    }
    next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await getOrdersByUserId(req.user.id);
    const mapped = orders.map((o) => ({
      ...o,
      status: o.order_status,
      delivery_address: o.shipping_address,
      item_count: o.total_items,
    }));
    return sendSuccess(res, 200, 'Berhasil mengambil riwayat pesanan Anda.', mapped);
  } catch (error) {
    next(error);
  }
};

export const getAllOrders = async (req, res, next) => {
  try {
    const orders = await getAllOrdersModel();
    const mapped = orders.map((o) => ({
      ...o,
      status: o.order_status,
      customer_name: o.user_name,
      customer_email: o.user_email,
      delivery_address: o.shipping_address,
      item_count: o.total_items,
    }));
    return sendSuccess(res, 200, 'Berhasil mengambil seluruh daftar pesanan pelanggan.', mapped);
  } catch (error) {
    next(error);
  }
};

export const getOrderDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const order = await getOrderByIdModel(id);

    if (!order) {
      return sendError(res, 404, 'Pesanan tidak ditemukan.');
    }

    // Otorisasi: Customer hanya boleh melihat pesanannya sendiri
    if (req.user.role === 'customer' && order.user_id !== req.user.id) {
      return sendError(res, 403, 'Akses ditolak: Anda tidak memiliki akses ke rincian pesanan pengguna lain.');
    }

    const items = await getOrderDetailsByOrderId(id);

    return sendSuccess(res, 200, 'Detail pesanan berhasil diambil.', {
      ...order,
      status: order.order_status,
      customer_name: order.user_name,
      customer_email: order.user_email,
      delivery_address: order.shipping_address,
      items: items.map((d) => ({
        ...d,
        unit_price: d.price,
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { order_status, status, payment_status } = req.body;

    const existingOrder = await getOrderByIdModel(id);
    if (!existingOrder) {
      return sendError(res, 404, 'Pesanan tidak ditemukan.');
    }

    if (!order_status && !status && !payment_status) {
      return sendError(res, 422, 'Minimal satu field status (order_status atau payment_status) harus dikirim.');
    }

    const newOrderStatus = order_status || status || existingOrder.order_status;

    await updateStatusModel(id, {
      order_status: newOrderStatus,
      payment_status: payment_status || existingOrder.payment_status,
    });

    const updated = await getOrderByIdModel(id);
    const items = await getOrderDetailsByOrderId(id);

    return sendSuccess(res, 200, 'Status pesanan berhasil diperbarui.', {
      ...updated,
      status: updated.order_status,
      customer_name: updated.user_name,
      customer_email: updated.user_email,
      delivery_address: updated.shipping_address,
      items: items.map((d) => ({
        ...d,
        unit_price: d.price,
      })),
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderDetail,
  updateOrderStatus,
};
