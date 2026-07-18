import { AppError } from '../utils/AppError.js';

// Postgres unique_violation and foreign_key_violation codes
const PG_UNIQUE_VIOLATION = '23505';
const PG_FK_VIOLATION = '23503';
const PG_CHECK_VIOLATION = '23514';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `No route ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  if (err.code === PG_UNIQUE_VIOLATION) {
    return res.status(409).json({ error: 'That value is already in use.' });
  }

  if (err.code === PG_FK_VIOLATION) {
    return res.status(409).json({
      error: 'This record is referenced elsewhere and cannot be deleted. Deactivate it instead.',
    });
  }

  if (err.code === PG_CHECK_VIOLATION) {
    return res.status(422).json({ error: 'One of the submitted values is not allowed.' });
  }

  // Unexpected error: log full detail server-side, tell the client nothing specific.
  console.error(err);
  return res.status(500).json({ error: 'Something went wrong on our end. Please try again.' });
}
