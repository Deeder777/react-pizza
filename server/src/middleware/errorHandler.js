import { HttpError } from '../errors.js';

// Any request that matched no route.
export function notFound(req, res) {
  res.status(404).json({ error: 'Route not found' });
}

// The single place where errors become HTTP responses. Express 5 sends
// errors thrown in async handlers here automatically.
// (The unused `next` parameter is required: Express recognises an error
// handler by its four arguments.)
export function errorHandler(error, req, res, _next) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message, details: error.details });
  }

  // Malformed JSON or an oversized body, reported by express.json().
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large' });
  }

  // PostgreSQL constraint violations (error codes from the Postgres manual).
  if (error.code === '23505') {
    return res.status(409).json({ error: 'A record with this value already exists' });
  }
  if (error.code === '23503') {
    return res.status(409).json({ error: 'This record is referenced by other records' });
  }

  // Anything else is a bug. Log it for us, but never leak internals
  // (stack traces, SQL) to the client.
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
}
