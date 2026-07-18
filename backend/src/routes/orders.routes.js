import { Router } from 'express';
import { pool, withTransaction } from '../db.js';
import { AppError } from '../utils/AppError.js';
import { requireString } from '../utils/validate.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const FREE_SHIPPING_THRESHOLD_CENTS = 500000; // Rs. 5,000
const FLAT_SHIPPING_CENTS = 25000; // Rs. 250

router.post('/checkout', async (req, res, next) => {
  try {
    const fullName = requireString(req.body.fullName, 'Full name', { min: 2, max: 150 });
    const phone = requireString(req.body.phone, 'Phone number', { min: 7, max: 30 });
    const addressLine1 = requireString(req.body.addressLine1, 'Address', { min: 3, max: 200 });
    const city = requireString(req.body.city, 'City', { min: 2, max: 100 });
    const postalCode = req.body.postalCode ? String(req.body.postalCode).trim() : null;

    const order = await withTransaction(async (client) => {
      // Lock the cart's underlying variant rows so a concurrent checkout
      // from a second tab (or a second customer buying the last piece)
      // cannot both succeed against stock that only exists once.
      const cartResult = await client.query(
        `SELECT ci.id AS cart_item_id, ci.quantity, v.id AS variant_id, v.size, v.stock_quantity,
                p.name AS product_name, p.price_cents
         FROM cart_items ci
         JOIN product_variants v ON v.id = ci.variant_id
         JOIN products p ON p.id = v.product_id
         WHERE ci.user_id = $1
         FOR UPDATE OF v`,
        [req.user.id]
      );

      const items = cartResult.rows;
      if (items.length === 0) {
        throw new AppError('Your cart is empty.', 422);
      }

      for (const item of items) {
        if (item.quantity > item.stock_quantity) {
          throw new AppError(
            `Only ${item.stock_quantity} left in stock for "${item.product_name}" (size ${item.size}). Please update your cart.`,
            409
          );
        }
      }

      const subtotalCents = items.reduce((sum, i) => sum + i.price_cents * i.quantity, 0);
      const shippingCents = subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : FLAT_SHIPPING_CENTS;
      const totalCents = subtotalCents + shippingCents;

      const addressResult = await client.query(
        `INSERT INTO addresses (user_id, full_name, phone, address_line1, city, postal_code)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [req.user.id, fullName, phone, addressLine1, city, postalCode]
      );

      const orderResult = await client.query(
        `INSERT INTO orders (user_id, subtotal_cents, shipping_cents, total_cents, shipping_address_id)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [req.user.id, subtotalCents, shippingCents, totalCents, addressResult.rows[0].id]
      );
      const createdOrder = orderResult.rows[0];

      for (const item of items) {
        await client.query(
          `INSERT INTO order_items (order_id, variant_id, product_name, size, unit_price_cents, quantity)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [createdOrder.id, item.variant_id, item.product_name, item.size, item.price_cents, item.quantity]
        );
        await client.query('UPDATE product_variants SET stock_quantity = stock_quantity - $1 WHERE id = $2', [
          item.quantity,
          item.variant_id,
        ]);
      }

      await client.query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);

      return createdOrder;
    });

    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json({ orders: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const orderResult = await pool.query('SELECT * FROM orders WHERE id = $1', [id]);
    const order = orderResult.rows[0];
    if (!order) throw new AppError('Order not found.', 404);
    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('Order not found.', 404);
    }

    const itemsResult = await pool.query('SELECT * FROM order_items WHERE order_id = $1', [id]);
    res.json({ order: { ...order, items: itemsResult.rows } });
  } catch (err) {
    next(err);
  }
});

export default router;
