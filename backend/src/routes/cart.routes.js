import { Router } from 'express';
import { pool } from '../db.js';
import { AppError } from '../utils/AppError.js';
import { requirePositiveInt, requireNonNegativeInt } from '../utils/validate.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

async function getCartWithTotals(userId) {
  const { rows } = await pool.query(
    `SELECT ci.id AS cart_item_id, ci.quantity,
            v.id AS variant_id, v.size, v.stock_quantity,
            p.id AS product_id, p.name AS product_name, p.slug AS product_slug, p.price_cents,
            (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.position ASC LIMIT 1) AS image_url
     FROM cart_items ci
     JOIN product_variants v ON v.id = ci.variant_id
     JOIN products p ON p.id = v.product_id
     WHERE ci.user_id = $1
     ORDER BY ci.id ASC`,
    [userId]
  );

  const items = rows.map((r) => ({ ...r, line_total_cents: r.price_cents * r.quantity }));
  const subtotalCents = items.reduce((sum, i) => sum + i.line_total_cents, 0);
  return { items, subtotalCents };
}

router.get('/', async (req, res, next) => {
  try {
    res.json(await getCartWithTotals(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const variantId = requirePositiveInt(req.body.variantId, 'Variant');
    const quantity = requirePositiveInt(req.body.quantity ?? 1, 'Quantity');

    const { rows } = await pool.query(
      `SELECT v.stock_quantity, p.is_active
       FROM product_variants v JOIN products p ON p.id = v.product_id
       WHERE v.id = $1`,
      [variantId]
    );
    const variant = rows[0];
    if (!variant || !variant.is_active) throw new AppError('That item is no longer available.', 404);

    // Upsert, but never let the requested quantity push past what's left in stock.
    // Explicit ::int casts because LEAST() with untyped parameters defeats
    // Postgres's type inference and it defaults them to text.
    await pool.query(
      `INSERT INTO cart_items (user_id, variant_id, quantity)
       VALUES ($1, $2, LEAST($3::int, $4::int))
       ON CONFLICT (user_id, variant_id)
       DO UPDATE SET quantity = LEAST(cart_items.quantity + $3::int, $4::int)`,
      [req.user.id, variantId, quantity, variant.stock_quantity]
    );

    if (variant.stock_quantity === 0) {
      throw new AppError('That size is out of stock.', 409);
    }

    res.status(201).json(await getCartWithTotals(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.put('/:cartItemId', async (req, res, next) => {
  try {
    const cartItemId = requirePositiveInt(req.params.cartItemId, 'Cart item');
    const quantity = requireNonNegativeInt(req.body.quantity, 'Quantity');

    const owns = await pool.query('SELECT variant_id FROM cart_items WHERE id = $1 AND user_id = $2', [
      cartItemId,
      req.user.id,
    ]);
    if (!owns.rows[0]) throw new AppError('Cart item not found.', 404);

    if (quantity === 0) {
      await pool.query('DELETE FROM cart_items WHERE id = $1', [cartItemId]);
      return res.json(await getCartWithTotals(req.user.id));
    }

    const { rows } = await pool.query('SELECT stock_quantity FROM product_variants WHERE id = $1', [
      owns.rows[0].variant_id,
    ]);
    const clamped = Math.min(quantity, rows[0].stock_quantity);
    await pool.query('UPDATE cart_items SET quantity = $1 WHERE id = $2', [clamped, cartItemId]);

    res.json(await getCartWithTotals(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.delete('/:cartItemId', async (req, res, next) => {
  try {
    const cartItemId = requirePositiveInt(req.params.cartItemId, 'Cart item');
    const { rowCount } = await pool.query('DELETE FROM cart_items WHERE id = $1 AND user_id = $2', [
      cartItemId,
      req.user.id,
    ]);
    if (rowCount === 0) throw new AppError('Cart item not found.', 404);
    res.json(await getCartWithTotals(req.user.id));
  } catch (err) {
    next(err);
  }
});

export default router;
