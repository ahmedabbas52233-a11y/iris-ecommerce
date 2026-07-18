import { Router } from 'express';
import { pool, withTransaction } from '../db.js';
import { AppError } from '../utils/AppError.js';
import { requireString, requireNonNegativeInt, slugify } from '../utils/validate.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// GET /api/products?category=stitched&q=embroidered&minPrice=2000&maxPrice=15000&page=1&limit=12
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 12));
    const offset = (page - 1) * limit;

    const conditions = ['p.is_active = true'];
    const params = [];

    if (req.query.category) {
      params.push(req.query.category);
      conditions.push(`c.slug = $${params.length}`);
    }
    if (req.query.q) {
      params.push(`%${req.query.q}%`);
      conditions.push(`p.name ILIKE $${params.length}`);
    }
    if (req.query.minPrice) {
      params.push(Number(req.query.minPrice) * 100);
      conditions.push(`p.price_cents >= $${params.length}`);
    }
    if (req.query.maxPrice) {
      params.push(Number(req.query.maxPrice) * 100);
      conditions.push(`p.price_cents <= $${params.length}`);
    }

    const whereClause = conditions.join(' AND ');

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS count
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${whereClause}`,
      params
    );

    params.push(limit, offset);
    const { rows } = await pool.query(
      `SELECT p.id, p.name, p.slug, p.price_cents, p.compare_at_price_cents,
              c.name AS category_name, c.slug AS category_slug,
              (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.position ASC LIMIT 1) AS image_url,
              EXISTS (
                SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.stock_quantity > 0
              ) AS in_stock
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${whereClause}
       ORDER BY p.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      products: rows,
      pagination: { page, limit, total: countResult.rows[0].count },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.slug = $1 AND p.is_active = true`,
      [req.params.slug]
    );
    const product = rows[0];
    if (!product) throw new AppError('Product not found.', 404);

    const [images, variants] = await Promise.all([
      pool.query(
        'SELECT id, url, alt_text FROM product_images WHERE product_id = $1 ORDER BY position ASC',
        [product.id]
      ),
      pool.query(
        'SELECT id, size, stock_quantity FROM product_variants WHERE product_id = $1 ORDER BY id ASC',
        [product.id]
      ),
    ]);

    res.json({ product: { ...product, images: images.rows, variants: variants.rows } });
  } catch (err) {
    next(err);
  }
});

// ---- Admin routes ----

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const name = requireString(req.body.name, 'Name', { min: 2, max: 200 });
    const description = typeof req.body.description === 'string' ? req.body.description : '';
    const priceCents = requireNonNegativeInt(req.body.priceCents, 'Price');
    const categoryId = req.body.categoryId ? Number(req.body.categoryId) : null;
    const sku = req.body.sku ? requireString(req.body.sku, 'SKU', { min: 1, max: 64 }) : null;
    const images = Array.isArray(req.body.images) ? req.body.images : [];
    const variants = Array.isArray(req.body.variants) ? req.body.variants : [];

    if (variants.length === 0) {
      throw new AppError('A product needs at least one size/stock variant.', 422);
    }

    const product = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO products (category_id, name, slug, description, price_cents, sku)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [categoryId, name, slugify(name), description, priceCents, sku]
      );
      const created = rows[0];

      for (let i = 0; i < images.length; i += 1) {
        await client.query(
          'INSERT INTO product_images (product_id, url, position, alt_text) VALUES ($1, $2, $3, $4)',
          [created.id, images[i].url, i, images[i].altText || name]
        );
      }

      for (const v of variants) {
        const size = requireString(v.size, 'Size', { min: 1, max: 20 });
        const stock = requireNonNegativeInt(v.stockQuantity, 'Stock quantity');
        await client.query(
          'INSERT INTO product_variants (product_id, size, stock_quantity) VALUES ($1, $2, $3)',
          [created.id, size, stock]
        );
      }

      return created;
    });

    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const name = requireString(req.body.name, 'Name', { min: 2, max: 200 });
    const description = typeof req.body.description === 'string' ? req.body.description : '';
    const priceCents = requireNonNegativeInt(req.body.priceCents, 'Price');
    const categoryId = req.body.categoryId ? Number(req.body.categoryId) : null;
    const isActive = req.body.isActive !== false;

    const { rows } = await pool.query(
      `UPDATE products
       SET name = $1, description = $2, price_cents = $3, category_id = $4, is_active = $5
       WHERE id = $6 RETURNING *`,
      [name, description, priceCents, categoryId, isActive, id]
    );
    if (!rows[0]) throw new AppError('Product not found.', 404);
    res.json({ product: rows[0] });
  } catch (err) {
    next(err);
  }
});

// Variant stock update -- the only thing an admin usually needs to touch day-to-day.
router.put('/variants/:variantId/stock', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const variantId = Number(req.params.variantId);
    const stockQuantity = requireNonNegativeInt(req.body.stockQuantity, 'Stock quantity');
    const { rows } = await pool.query(
      'UPDATE product_variants SET stock_quantity = $1 WHERE id = $2 RETURNING *',
      [stockQuantity, variantId]
    );
    if (!rows[0]) throw new AppError('Variant not found.', 404);
    res.json({ variant: rows[0] });
  } catch (err) {
    next(err);
  }
});

// Soft delete: real product catalogs almost never hard-delete, because past
// orders reference the product/variant. Hard delete is attempted only if
// nothing references it -- the FK constraint (order_items -> product_variants)
// will reject it otherwise, and errorHandler.js turns that into a clean 409.
router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const hardDelete = req.query.hard === 'true';

    if (hardDelete) {
      const { rowCount } = await pool.query('DELETE FROM products WHERE id = $1', [id]);
      if (rowCount === 0) throw new AppError('Product not found.', 404);
      return res.status(204).send();
    }

    const { rows } = await pool.query(
      'UPDATE products SET is_active = false WHERE id = $1 RETURNING id',
      [id]
    );
    if (!rows[0]) throw new AppError('Product not found.', 404);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
