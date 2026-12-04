import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../errors.js';

// HTTP is stateless, so the client proves who it is on every request by
// sending the token it received at login:  Authorization: Bearer <token>
export function signToken(user) {
  return jwt.sign({ role: user.role }, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: config.jwtExpiresIn,
    algorithm: 'HS256',
  });
}

// Rejects the request with 401 unless it carries a valid token.
// On success the user's id and role are available as req.user.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Authentication required');
  }

  let payload;
  try {
    // Pinning the algorithm stops a forged token from choosing its own.
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }

  req.user = { id: Number(payload.sub), role: payload.role };
  next();
}

// Use after requireAuth: 403 unless the logged-in user has the given role.
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      throw new HttpError(403, 'You do not have permission to do this');
    }
    next();
  };
}
