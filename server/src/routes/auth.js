import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { config } from '../config.js';
import { pool } from '../db/pool.js';
import { HttpError } from '../errors.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginBody, registerBody, updateProfileBody } from '../schemas.js';

export const authRouter = Router();

// The columns it is safe to send to a client. password_hash is never selected.
const USER_COLUMNS = 'id, email, name, role, created_at AS "createdAt"';

// A hash of a random string. Login compares against it when the email is
// unknown, so a wrong email takes as long as a wrong password and the
// response time does not reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomUUID(), config.bcryptRounds);

// POST /api/auth/register — create a customer account and log it in.
authRouter.post('/register', validate({ body: registerBody }), async (req, res) => {
  const { email, name, password } = req.valid.body;
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);

  // Role is not taken from the request: every new account is a customer.
  const { rows } = await pool.query(
    `INSERT INTO users (email, password_hash, name)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING
     RETURNING ${USER_COLUMNS}`,
    [email, passwordHash, name],
  );
  if (rows.length === 0) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  res.status(201).json({ user: rows[0], token: signToken(rows[0]) });
});

// POST /api/auth/login — exchange email + password for a token.
authRouter.post('/login', validate({ body: loginBody }), async (req, res) => {
  const { email, password } = req.valid.body;

  const { rows } = await pool.query(
    `SELECT ${USER_COLUMNS}, password_hash FROM users WHERE email = $1`,
    [email],
  );
  const found = rows[0];
  const passwordMatches = await bcrypt.compare(password, found?.password_hash ?? DUMMY_HASH);

  // One message for both cases: never say which of the two was wrong.
  if (!found || !passwordMatches) {
    throw new HttpError(401, 'Invalid email or password');
  }

  const { password_hash: _passwordHash, ...user } = found;
  res.json({ user, token: signToken(user) });
});

// GET /api/auth/me — the profile of the logged-in user.
authRouter.get('/me', requireAuth, async (req, res) => {
  const { rows } = await pool.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [
    req.user.id,
  ]);
  if (rows.length === 0) {
    throw new HttpError(401, 'Account no longer exists');
  }
  res.json({ user: rows[0] });
});

// PATCH /api/auth/me — change the display name.
authRouter.patch('/me', requireAuth, validate({ body: updateProfileBody }), async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE users SET name = $1 WHERE id = $2 RETURNING ${USER_COLUMNS}`,
    [req.valid.body.name, req.user.id],
  );
  if (rows.length === 0) {
    throw new HttpError(401, 'Account no longer exists');
  }
  res.json({ user: rows[0] });
});
