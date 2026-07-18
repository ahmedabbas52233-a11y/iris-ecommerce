import { Router } from 'express';
import { pool } from '../db.js';
import { requireEmail } from '../utils/validate.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const email = requireEmail(req.body.email);
    const stylePreference = req.body.stylePreference ? String(req.body.stylePreference).slice(0, 50) : null;

    await pool.query(
      `INSERT INTO newsletter_subscribers (email, style_preference)
       VALUES ($1, $2)
       ON CONFLICT (email) DO UPDATE SET style_preference = EXCLUDED.style_preference`,
      [email, stylePreference]
    );

    res.status(201).json({ message: 'Subscribed. Your 5% off code: WELCOME5' });
  } catch (err) {
    next(err);
  }
});

export default router;
