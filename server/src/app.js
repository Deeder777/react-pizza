import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { config } from './config.js';
import { pool } from './db/pool.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.js';
import { categoriesRouter } from './routes/categories.js';
import { ordersRouter } from './routes/orders.js';
import { pizzasRouter } from './routes/pizzas.js';

export const app = express();

// On Render/Railway the app sits behind the platform's reverse proxy, which
// terminates TLS. Trusting one proxy hop makes req.ip the real client
// address (needed for rate limiting) instead of the proxy's.
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Security headers (HSTS, no MIME sniffing, frame blocking, ...).
app.use(helmet());

// Only the listed frontend origins may call the API from a browser.
app.use(cors({ origin: config.corsOrigins }));

// Parse JSON bodies, refusing anything larger than 100 kB.
app.use(express.json({ limit: '100kb' }));

if (config.rateLimitEnabled) {
  const windowMs = 15 * 60 * 1000;
  // General limit for the whole API, per IP address.
  app.use('/api', rateLimit({ windowMs, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }));
  // Much stricter limit on login and registration to slow password guessing.
  app.use(
    ['/api/auth/login', '/api/auth/register'],
    rateLimit({ windowMs, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false }),
  );
}

// Used by the hosting platform to check the service (and its database) is up.
app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/pizzas', pizzasRouter);
app.use('/api/orders', ordersRouter);

app.use(notFound);
app.use(errorHandler);
