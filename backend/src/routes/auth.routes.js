import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { AppError } from '../utils/AppError.js';
import { requireString, requireEmail, requirePassword } from '../utils/validate.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const HASH_ROUNDS = 12;

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function publicUser(row) {
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}

router.post('/register', async (req, res, next) => {
  try {
    const name = requireString(req.body.name, 'Name', { min: 2, max: 120 });
    const email = requireEmail(req.body.email);
    const password = requirePassword(req.body.password);

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rowCount > 0) {
      throw new AppError('An account with that email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'customer')
       RETURNING id, name, email, role`,
      [name, email, passwordHash]
    );

    const user = rows[0];
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = requireEmail(req.body.email);
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];

    // Deliberately generic message for both "no such user" and "wrong password" --
    // telling an attacker which one is true is a real information leak.
    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      throw new AppError('Invalid email or password.', 401);
    }

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [req.user.id]
    );
    if (!rows[0]) throw new AppError('User no longer exists.', 401);
    res.json({ user: publicUser(rows[0]) });
  } catch (err) {
    next(err);
  }
});

export default router;
