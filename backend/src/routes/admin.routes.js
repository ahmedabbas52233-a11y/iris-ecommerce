
import { Router } from 'express';
import { pool } from '../db.js';
import { AppError } from '../utils/AppError.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireAdmin);

// Admin: list all products, including inactive products.
router.get('/products', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.id, p.name, p.slug, p.price_cents, p.is_active,
              c.name AS category_name, c.slug AS category_slug,
              (SELECT url FROM product_images pi
               WHERE pi.product_id = p.id
               ORDER BY pi.position ASC LIMIT 1) AS image_url,
              EXISTS (
                SELECT 1 FROM product_variants v
                WHERE v.product_id = p.id AND v.stock_quantity > 0
              ) AS in_stock
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.created_at DESC`
    );

    res.json({ products: rows });
  } catch (err) {
    next(err);
  }
});

// Admin: reactivate an inactive product.
router.put('/products/:id/reactivate', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid product ID.', 400);
    }

    const { rows } = await pool.query(
      `UPDATE products
       SET is_active = true
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    if (!rows[0]) throw new AppError('Product not found.', 404);

    res.json({ product: rows[0] });
  } catch (err) {
    next(err);
  }
});

// Only these transitions are legal. This is a real order lifecycle, not a
// free-form status field -- you cannot un-ship an order, and you cannot
// cancel one that has already shipped.
const ALLOWED_TRANSITIONS = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

router.get('/orders', async (req, res, next) => {
  try {
    const status = req.query.status;
    const params = [];
    let where = '';
    if (status) {
      params.push(status);
      where = 'WHERE status = $1';
    }
    const { rows } = await pool.query(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email
       FROM orders o JOIN users u ON u.id = o.user_id
       ${where}
       ORDER BY o.created_at DESC`,
      params
    );
    res.json({ orders: rows });
  } catch (err) {
    next(err);
  }
});

router.put('/orders/:id/status', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const nextStatus = req.body.status;

    const current = await pool.query('SELECT status FROM orders WHERE id = $1', [id]);
    if (!current.rows[0]) throw new AppError('Order not found.', 404);

    const currentStatus = current.rows[0].status;
    const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];

    if (!allowed.includes(nextStatus)) {
      throw new AppError(
        `Cannot move an order from "${currentStatus}" to "${nextStatus}". Allowed next steps: ${
          allowed.length ? allowed.join(', ') : 'none, this is a final state'
        }.`,
        422
      );
    }

    const { rows } = await pool.query('UPDATE orders SET status = $1 WHERE id = $2 RETURNING *', [
      nextStatus,
      id,
    ]);
    res.json({ order: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/stats', async (req, res, next) => {
  try {
    const [orderStats, lowStock] = await Promise.all([
      pool.query(
        `SELECT
           COUNT(*)::int AS total_orders,
           COALESCE(SUM(total_cents) FILTER (WHERE status != 'cancelled'), 0)::bigint AS revenue_cents,
           COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_orders
         FROM orders`
      ),
      pool.query(
        `SELECT p.name AS product_name, v.size, v.stock_quantity
         FROM product_variants v JOIN products p ON p.id = v.product_id
         WHERE v.stock_quantity <= 5 AND p.is_active = true
         ORDER BY v.stock_quantity ASC
         LIMIT 20`
      ),
    ]);

    res.json({
      totalOrders: orderStats.rows[0].total_orders,
      revenueCents: Number(orderStats.rows[0].revenue_cents),
      pendingOrders: orderStats.rows[0].pending_orders,
      lowStock: lowStock.rows,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
