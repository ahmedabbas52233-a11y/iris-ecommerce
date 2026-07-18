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

async function createAdminAndLogin() {
  const passwordHash = await bcrypt.hash('adminpass123', 12);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ('Admin', 'admin@example.com', $1, 'admin')`,
    [passwordHash]
  );
  const login = await request.post('/api/auth/login').send({ email: 'admin@example.com', password: 'adminpass123' });
  return login.body.token;
}

async function placeOrder() {
  const category = await seedCategory();
  const { variant } = await seedProduct({ categoryId: category.id, priceCents: 400000, stockQuantity: 5 });

  const customer = await request
    .post('/api/auth/register')
    .send({ name: 'Customer', email: 'customer@example.com', password: 'password123' });
  const customerToken = customer.body.token;

  await request.post('/api/cart').set('Authorization', `Bearer ${customerToken}`).send({ variantId: variant.id, quantity: 1 });
  const order = await request
    .post('/api/orders/checkout')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ fullName: 'Customer', phone: '03001234567', addressLine1: 'Street 1', city: 'Lahore' });

  return order.body.order;
}

test('a customer cannot access admin endpoints', async () => {
  const customer = await request
    .post('/api/auth/register')
    .send({ name: 'Customer', email: 'customer@example.com', password: 'password123' });

  const res = await request.get('/api/admin/stats').set('Authorization', `Bearer ${customer.body.token}`);
  assert.equal(res.status, 403);
});

test('admin cannot skip an order straight from pending to delivered', async () => {
  const adminToken = await createAdminAndLogin();
  const order = await placeOrder();

  const res = await request
    .put(`/api/admin/orders/${order.id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'delivered' });

  assert.equal(res.status, 422);
  assert.match(res.body.error, /cannot move/i);
});

test('admin can walk an order through its legal lifecycle', async () => {
  const adminToken = await createAdminAndLogin();
  const order = await placeOrder();

  for (const nextStatus of ['processing', 'shipped', 'delivered']) {
    const res = await request
      .put(`/api/admin/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: nextStatus });
    assert.equal(res.status, 200, `expected transition to ${nextStatus} to succeed`);
    assert.equal(res.body.order.status, nextStatus);
  }
});

test('a delivered order cannot be cancelled', async () => {
  const adminToken = await createAdminAndLogin();
  const order = await placeOrder();

  for (const nextStatus of ['processing', 'shipped', 'delivered']) {
    await request
      .put(`/api/admin/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: nextStatus });
  }

  const res = await request
    .put(`/api/admin/orders/${order.id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'cancelled' });

  assert.equal(res.status, 422);
});
