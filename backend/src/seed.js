import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool } from './db.js';
import { slugify } from './utils/validate.js';

const CATEGORIES = [
  { name: 'Unstitched', slug: 'unstitched' },
  { name: 'Stitched', slug: 'stitched' },
  { name: 'Ready to Wear', slug: 'ready-to-wear' },
  { name: 'Essentials', slug: 'essentials' },
];

// Placeholder imagery only -- picsum.photos, not any brand's real product photography.
const PRODUCTS = [
  {
    category: 'unstitched',
    name: 'Rosewood Embroidered Lawn 3PC',
    description: 'Three-piece unstitched lawn suit with embroidered neckline and printed dupatta.',
    priceCents: 649000,
    sku: 'IRS-UNS-001',
    images: ['https://picsum.photos/seed/irs1/800/1067', 'https://picsum.photos/seed/irs1b/800/1067'],
    variants: [{ size: 'Unstitched', stockQuantity: 40 }],
  },
  {
    category: 'unstitched',
    name: 'Marigold Printed Lawn 2PC',
    description: 'Two-piece printed lawn shirt and trouser set.',
    priceCents: 429000,
    sku: 'IRS-UNS-002',
    images: ['https://picsum.photos/seed/irs2/800/1067'],
    variants: [{ size: 'Unstitched', stockQuantity: 3 }],
  },
  {
    category: 'stitched',
    name: 'Ivory Chikankari Kurta',
    description: 'Fully stitched chikankari kurta with side slits.',
    priceCents: 559000,
    sku: 'IRS-STI-001',
    images: ['https://picsum.photos/seed/irs3/800/1067'],
    variants: [
      { size: 'S', stockQuantity: 8 },
      { size: 'M', stockQuantity: 12 },
      { size: 'L', stockQuantity: 5 },
      { size: 'XL', stockQuantity: 0 },
    ],
  },
  {
    category: 'ready-to-wear',
    name: 'Slate Blue Co-ord Set',
    description: 'Relaxed-fit shirt and wide-leg trouser co-ord.',
    priceCents: 719000,
    sku: 'IRS-RTW-001',
    images: ['https://picsum.photos/seed/irs4/800/1067'],
    variants: [
      { size: 'S', stockQuantity: 6 },
      { size: 'M', stockQuantity: 6 },
      { size: 'L', stockQuantity: 4 },
    ],
  },
  {
    category: 'essentials',
    name: 'Chiffon Dupatta - Dusty Rose',
    description: 'Hand-finished chiffon dupatta with pico edging.',
    priceCents: 189000,
    sku: 'IRS-ESS-001',
    images: ['https://picsum.photos/seed/irs5/800/1067'],
    variants: [{ size: 'One Size', stockQuantity: 25 }],
  },
];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const categoryIds = {};
    for (const cat of CATEGORIES) {
      const { rows } = await client.query(
        `INSERT INTO categories (name, slug) VALUES ($1, $2)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [cat.name, cat.slug]
      );
      categoryIds[cat.slug] = rows[0].id;
    }

    for (const p of PRODUCTS) {
      const { rows } = await client.query(
        `INSERT INTO products (category_id, name, slug, description, price_cents, sku)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (slug) DO NOTHING
         RETURNING id`,
        [categoryIds[p.category], p.name, slugify(p.name), p.description, p.priceCents, p.sku]
      );
      if (rows.length === 0) continue; // already seeded

      const productId = rows[0].id;
      for (let i = 0; i < p.images.length; i += 1) {
        await client.query(
          'INSERT INTO product_images (product_id, url, position, alt_text) VALUES ($1, $2, $3, $4)',
          [productId, p.images[i], i, p.name]
        );
      }
      for (const v of p.variants) {
        await client.query(
          'INSERT INTO product_variants (product_id, size, stock_quantity) VALUES ($1, $2, $3)',
          [productId, v.size, v.stockQuantity]
        );
      }
    }

    const adminPasswordHash = await bcrypt.hash('Admin1234!', 12);
    await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Store Admin', 'admin@iris.test', $1, 'admin')
       ON CONFLICT (email) DO NOTHING`,
      [adminPasswordHash]
    );

    await client.query('COMMIT');
    console.log('Seed complete.');
    console.log('Admin login: admin@iris.test / Admin1234!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
