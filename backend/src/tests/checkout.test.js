import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import { createApp } from '../app.js';
import { pool } from '../db.js';
import { resetDatabase, seedCategory, seedProduct, closePool } from './helpers.js';

const app = createApp();
const request = supertest(app);

before(resetDatabase);
beforeEach(resetDatabase);
after(closePool);

async function registerAndLogin(email = 'buyer@example.com') {
  const res = await request
    .post('/api/auth/register')
    .send({ name: 'Buyer', email, password: 'password123' });
  return res.body.token;
}

test('adding more than available stock clamps to what is in stock', async () => {
  const category = await seedCategory();
  const { variant } = await seedProduct({ categoryId: category.id, stockQuantity: 3 });
  const token = await registerAndLogin();

  const res = await request
    .post('/api/cart')
    .set('Authorization', `Bearer ${token}`)
    .send({ variantId: variant.id, quantity: 10 });

  assert.equal(res.status, 201);
  assert.equal(res.body.items[0].quantity, 3);
});

test('updating a cart item quantity also clamps to stock', async () => {
  const category = await seedCategory();
  const { variant } = await seedProduct({ categoryId: category.id, stockQuantity: 4 });
  const token = await registerAndLogin();

  const added = await request
    .post('/api/cart')
    .set('Authorization', `Bearer ${token}`)
    .send({ variantId: variant.id, quantity: 1 });
  const cartItemId = added.body.items[0].cart_item_id;

  const updated = await request
    .put(`/api/cart/${cartItemId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ quantity: 999 });

  assert.equal(updated.body.items[0].quantity, 4);
});

test('checkout rejects an empty cart', async () => {
  const token = await registerAndLogin();

  const res = await request
    .post('/api/orders/checkout')
    .set('Authorization', `Bearer ${token}`)
    .send({ fullName: 'Buyer', phone: '03001234567', addressLine1: 'Street 1', city: 'Lahore' });

  assert.equal(res.status, 422);
  assert.match(res.body.error, /cart is empty/i);
});

test('checkout computes total from the database price, ignoring any price the client sends', async () => {
  const category = await seedCategory();
  const { variant } = await seedProduct({ categoryId: category.id, priceCents: 500000, stockQuantity: 5 });
  const token = await registerAndLogin();

  await request.post('/api/cart').set('Authorization', `Bearer ${token}`).send({ variantId: variant.id, quantity: 2 });

  // Attempt to smuggle a fake price in the checkout payload -- the route
  // doesn't even read a price field, so this should have zero effect.
  const res = await request
    .post('/api/orders/checkout')
    .set('Authorization', `Bearer ${token}`)
    .send({
      fullName: 'Buyer',
      phone: '03001234567',
      addressLine1: 'Street 1',
      city: 'Lahore',
      priceCents: 1, // ignored
    });

  assert.equal(res.status, 201);
  assert.equal(res.body.order.subtotal_cents, 1000000); // 2 x 500000, not 2 x 1
});

test('checkout decrements stock and empties the cart on success', async () => {
  const category = await seedCategory();
  const { variant } = await seedProduct({ categoryId: category.id, priceCents: 200000, stockQuantity: 5 });
  const token = await registerAndLogin();

  await request.post('/api/cart').set('Authorization', `Bearer ${token}`).send({ variantId: variant.id, quantity: 3 });
  await request
    .post('/api/orders/checkout')
    .set('Authorization', `Bearer ${token}`)
    .send({ fullName: 'Buyer', phone: '03001234567', addressLine1: 'Street 1', city: 'Lahore' });

  const { rows } = await pool.query('SELECT stock_quantity FROM product_variants WHERE id = $1', [variant.id]);
  assert.equal(rows[0].stock_quantity, 2);

  const cart = await request.get('/api/cart').set('Authorization', `Bearer ${token}`);
  assert.equal(cart.body.items.length, 0);
});

test('two concurrent checkouts for the last unit: exactly one succeeds, stock never goes negative', async () => {
  const category = await seedCategory();
  const { variant } = await seedProduct({ categoryId: category.id, priceCents: 300000, stockQuantity: 1 });

  const tokenA = await registerAndLogin('buyer-a@example.com');
  const tokenB = await registerAndLogin('buyer-b@example.com');

  await request.post('/api/cart').set('Authorization', `Bearer ${tokenA}`).send({ variantId: variant.id, quantity: 1 });
  await request.post('/api/cart').set('Authorization', `Bearer ${tokenB}`).send({ variantId: variant.id, quantity: 1 });

  const checkoutPayload = { fullName: 'Buyer', phone: '03001234567', addressLine1: 'Street 1', city: 'Lahore' };

  const [resA, resB] = await Promise.all([
    request.post('/api/orders/checkout').set('Authorization', `Bearer ${tokenA}`).send(checkoutPayload),
    request.post('/api/orders/checkout').set('Authorization', `Bearer ${tokenB}`).send(checkoutPayload),
  ]);

  const statuses = [resA.status, resB.status].sort();
  assert.deepEqual(statuses, [201, 409], 'exactly one checkout must succeed and one must be rejected for lack of stock');

  const { rows } = await pool.query('SELECT stock_quantity FROM product_variants WHERE id = $1', [variant.id]);
  assert.equal(rows[0].stock_quantity, 0, 'stock must never go negative');
});
