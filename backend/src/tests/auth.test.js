import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import { createApp } from '../app.js';
import { resetDatabase, closePool } from './helpers.js';

const app = createApp();
const request = supertest(app);

before(resetDatabase);
beforeEach(resetDatabase);
after(closePool);

test('rejects registration with a short password', async () => {
  const res = await request
    .post('/api/auth/register')
    .send({ name: 'Ali', email: 'ali@example.com', password: '123' });

  assert.equal(res.status, 422);
  assert.match(res.body.error, /at least 8 characters/i);
});

test('rejects registration with a malformed email', async () => {
  const res = await request
    .post('/api/auth/register')
    .send({ name: 'Ali', email: 'not-an-email', password: 'password123' });

  assert.equal(res.status, 422);
});

test('registers successfully and returns a usable token', async () => {
  const res = await request
    .post('/api/auth/register')
    .send({ name: 'Ali Khan', email: 'ali@example.com', password: 'password123' });

  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'ali@example.com');
  assert.equal(res.body.user.role, 'customer');
  assert.equal(res.body.user.password_hash, undefined, 'password hash must never be returned');
});

test('rejects a second registration with the same email', async () => {
  await request.post('/api/auth/register').send({ name: 'Ali', email: 'dup@example.com', password: 'password123' });

  const res = await request
    .post('/api/auth/register')
    .send({ name: 'Someone Else', email: 'dup@example.com', password: 'password123' });

  assert.equal(res.status, 409);
});

test('login fails with the same generic message for unknown email and wrong password', async () => {
  await request.post('/api/auth/register').send({ name: 'Ali', email: 'ali@example.com', password: 'correct-password' });

  const wrongPassword = await request.post('/api/auth/login').send({ email: 'ali@example.com', password: 'wrong-password' });
  const unknownEmail = await request.post('/api/auth/login').send({ email: 'nobody@example.com', password: 'whatever123' });

  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownEmail.status, 401);
  assert.equal(wrongPassword.body.error, unknownEmail.body.error, 'must not leak which case occurred');
});

test('login succeeds with correct credentials and /me returns the profile', async () => {
  await request.post('/api/auth/register').send({ name: 'Ali Khan', email: 'ali@example.com', password: 'password123' });

  const login = await request.post('/api/auth/login').send({ email: 'ali@example.com', password: 'password123' });
  assert.equal(login.status, 200);

  const me = await request.get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, 'ali@example.com');
});

test('protected routes reject requests with no token', async () => {
  const res = await request.get('/api/auth/me');
  assert.equal(res.status, 401);
});

test('protected routes reject a garbage token', async () => {
  const res = await request.get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token');
  assert.equal(res.status, 401);
});
