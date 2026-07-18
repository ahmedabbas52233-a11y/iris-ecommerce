import { AppError } from './AppError.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function requireString(value, fieldName, { min = 1, max = 500 } = {}) {
  if (typeof value !== 'string' || value.trim().length < min || value.length > max) {
    throw new AppError(`${fieldName} must be text between ${min} and ${max} characters.`, 422);
  }
  return value.trim();
}

export function requireEmail(value) {
  if (typeof value !== 'string' || !EMAIL_RE.test(value.trim())) {
    throw new AppError('Enter a valid email address.', 422);
  }
  return value.trim().toLowerCase();
}

export function requirePassword(value) {
  if (typeof value !== 'string' || value.length < 8) {
    throw new AppError('Password must be at least 8 characters.', 422);
  }
  return value;
}

export function requirePositiveInt(value, fieldName) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    throw new AppError(`${fieldName} must be a positive whole number.`, 422);
  }
  return n;
}

export function requireNonNegativeInt(value, fieldName) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) {
    throw new AppError(`${fieldName} must be zero or a positive whole number.`, 422);
  }
  return n;
}

export function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
