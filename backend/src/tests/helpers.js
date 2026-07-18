import { pool } from '../db.js';

const TABLES = [
  'order_items',
  'orders',
  'addresses',
  'cart_items',
  'product_variants',
  'product_images',
  'products',
  'categories',
  'newsletter_subscribers',
  'users',
];

/**
 * Wipes every table and resets identity sequences, so each test file starts
 * from a known-empty state instead of depending on execution order.
 * Only ever point this at a database whose name contains "test" -- see the
 * guard below.
 */
export async function resetDatabase() {
  if (!process.env.PGDATABASE?.includes('test')) {
    throw new Error(
      `Refusing to TRUNCATE database "${process.env.PGDATABASE}" -- it doesn't look like a test database. ` +
        'Set PGDATABASE to something containing "test" before running the test suite.'
    );
  }
  await pool.query(`TRUNCATE TABLE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`);
}

export async function seedCategory(slug = 'unstitched', name = 'Unstitched') {
  const { rows } = await pool.query(
    'INSERT INTO categories (name, slug) VALUES ($1, $2) RETURNING *',
    [name, slug]
  );
  return rows[0];
}

export async function seedProduct({ categoryId, name = 'Test Kurta', priceCents = 500000, stockQuantity = 5, size = 'M' }) {
  const { rows } = await pool.query(
    `INSERT INTO products (category_id, name, slug, description, price_cents)
     VALUES ($1, $2, $3, 'A test product.', $4) RETURNING *`,
    [categoryId, name, `${name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`, priceCents]
  );
  const product = rows[0];

  const variantResult = await pool.query(
    'INSERT INTO product_variants (product_id, size, stock_quantity) VALUES ($1, $2, $3) RETURNING *',
    [product.id, size, stockQuantity]
  );

  return { product, variant: variantResult.rows[0] };
}

export async function closePool() {
  await pool.end();
}
