import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../app.js';
import { pool } from '../db.js';
import { resetDatabase, seedCategory, seedProduct, closePool } from './helpers.js';

const app = createApp();
const request = supertest(app);

before(resetDatabase);
beforeEach(resetDatabase);
after(closePool);

async function createAdminToken() {
  const passwordHash = await bcrypt.hash('adminpass123', 12);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ('Admin', 'admin@example.com', $1, 'admin')`,
    [passwordHash]
  );
  const login = await request.post('/api/auth/login').send({ email: 'admin@example.com', password: 'adminpass123' });
  return login.body.token;
}

test('product listing filters by category', async () => {
  const unstitched = await seedCategory('unstitched', 'Unstitched');
  const stitched = await seedCategory('stitched', 'Stitched');
  await seedProduct({ categoryId: unstitched.id, name: 'Lawn Suit' });
  await seedProduct({ categoryId: stitched.id, name: 'Kurta' });

  const res = await request.get('/api/products?category=stitched');
  assert.equal(res.status, 200);
  assert.equal(res.body.products.length, 1);
  assert.equal(res.body.products[0].name, 'Kurta');
});

test('product listing filters by min/max price', async () => {
  const category = await seedCategory();
  await seedProduct({ categoryId: category.id, name: 'Cheap Item', priceCents: 100000 });
  await seedProduct({ categoryId: category.id, name: 'Expensive Item', priceCents: 900000 });

  const res = await request.get('/api/products?minPrice=5000&maxPrice=10000');
  assert.equal(res.status, 200);
  assert.equal(res.body.products.length, 1);
  assert.equal(res.body.products[0].name, 'Expensive Item');
});

test('product listing search matches product name case-insensitively', async () => {
  const category = await seedCategory();
  await seedProduct({ categoryId: category.id, name: 'Rosewood Embroidered Lawn' });

  const res = await request.get('/api/products?q=rosewood');
  assert.equal(res.status, 200);
  assert.equal(res.body.products.length, 1);
});

test('product listing paginates correctly', async () => {
  const category = await seedCategory();
  for (let i = 0; i < 5; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await seedProduct({ categoryId: category.id, name: `Product ${i}` });
  }

  const page1 = await request.get('/api/products?limit=2&page=1');
  const page2 = await request.get('/api/products?limit=2&page=2');

  assert.equal(page1.body.products.length, 2);
  assert.equal(page2.body.products.length, 2);
  assert.equal(page1.body.pagination.total, 5);
  assert.notDeepEqual(page1.body.products.map((p) => p.id), page2.body.products.map((p) => p.id));
});

test('a non-admin cannot create a product', async () => {
  const customer = await request.post('/api/auth/register').send({ name: 'Customer', email: 'c@example.com', password: 'password123' });

  const res = await request
    .post('/api/products')
    .set('Authorization', `Bearer ${customer.body.token}`)
    .send({ name: 'Hack Attempt', priceCents: 100, variants: [{ size: 'M', stockQuantity: 1 }] });

  assert.equal(res.status, 403);
});

test('soft delete deactivates a product without removing it', async () => {
  const adminToken = await createAdminToken();
  const category = await seedCategory();
  const { product } = await seedProduct({ categoryId: category.id });

  const res = await request.delete(`/api/products/${product.id}`).set('Authorization', `Bearer ${adminToken}`);
  assert.equal(res.status, 204);

  const { rows } = await pool.query('SELECT is_active FROM products WHERE id = $1', [product.id]);
  assert.equal(rows[0].is_active, false);

  // Deactivated products must disappear from the public listing.
  const listing = await request.get('/api/products');
  assert.equal(listing.body.products.find((p) => p.id === product.id), undefined);
});

test('hard delete is rejected by the database once a product has order history', async () => {
  const adminToken = await createAdminToken();
  const category = await seedCategory();
  const { product, variant } = await seedProduct({ categoryId: category.id, priceCents: 300000, stockQuantity: 5 });

  const customer = await request.post('/api/auth/register').send({ name: 'Customer', email: 'c2@example.com', password: 'password123' });
  await request.post('/api/cart').set('Authorization', `Bearer ${customer.body.token}`).send({ variantId: variant.id, quantity: 1 });
  const checkout = await request
    .post('/api/orders/checkout')
    .set('Authorization', `Bearer ${customer.body.token}`)
    .send({ fullName: 'Customer', phone: '03001234567', addressLine1: 'Street 1', city: 'Lahore' });
  assert.equal(checkout.status, 201, 'setup checkout must succeed for this test to be meaningful');

  const res = await request.delete(`/api/products/${product.id}?hard=true`).set('Authorization', `Bearer ${adminToken}`);

  // The FK from order_items to product_variants has no ON DELETE action,
  // so Postgres itself refuses this, and errorHandler.js turns that into a 409.
  assert.equal(res.status, 409);

  const { rows } = await pool.query('SELECT id FROM products WHERE id = $1', [product.id]);
  assert.equal(rows.length, 1, 'product must still exist after the rejected hard delete');
});
