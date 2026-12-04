# React Pizza API

REST API for the pizza shop: Node.js, Express 5, PostgreSQL.

## Run locally

Requires Node.js 24.2 or newer. PostgreSQL does not need to be installed.

```bash
cd server
npm install
cp .env.example .env      # then fill in JWT_SECRET and ADMIN_PASSWORD
npm run db:local          # terminal 1: starts PostgreSQL on port 5433, leave running
npm run db:migrate        # terminal 2: creates the tables
npm run db:seed           # adds categories, pizzas and the admin account
npm run dev               # starts the API on http://localhost:3000
```

Run the tests with `npm test`. They start their own temporary database.

## Deploy

| Setting | Value |
|---|---|
| Root directory | `server` |
| Build command | `npm install && npm run db:migrate && npm run db:seed` |
| Start command | `npm start` |
| Environment | `NODE_ENV=production`, `DATABASE_URL`, `DATABASE_SSL=true`, `JWT_SECRET`, `CORS_ORIGIN` (the frontend URL), `ADMIN_EMAIL`, `ADMIN_PASSWORD` |

## Endpoints

All bodies are JSON. Protected routes need the header `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | public | Service and database check |
| POST | `/api/auth/register` | public | Create account: `{ email, name, password }` → `{ user, token }` |
| POST | `/api/auth/login` | public | `{ email, password }` → `{ user, token }` |
| GET | `/api/auth/me` | user | Own profile |
| PATCH | `/api/auth/me` | user | Change name: `{ name }` |
| GET | `/api/categories` | public | List categories |
| GET | `/api/pizzas` | public | List pizzas. Query: `category`, `search`, `sort` (`rating`, `price`, `title`), `order` (`asc`, `desc`) |
| GET | `/api/pizzas/:id` | public | One pizza |
| POST | `/api/pizzas` | admin | Create: `{ title, price, imageUrl, categoryId, sizes, types, rating? }` |
| PUT | `/api/pizzas/:id` | admin | Replace a pizza (same body as create) |
| DELETE | `/api/pizzas/:id` | admin | Delete a pizza that has never been ordered |
| POST | `/api/orders` | user | Place order: `{ address, phone, items: [{ pizzaId, size, type, quantity }] }` |
| GET | `/api/orders` | user | Own orders (admin: all orders) |
| GET | `/api/orders/:id` | user | One order |
| PATCH | `/api/orders/:id/status` | admin | `{ status }`: `pending`, `preparing`, `delivering`, `completed`, `cancelled` |
| DELETE | `/api/orders/:id` | user | Cancel own pending order (admin: any order) |

## Status codes

| Code | Meaning |
|---|---|
| 200, 201, 204 | Success (201 for created, 204 for deleted) |
| 400 | Validation failed; `details` lists each field |
| 401 | Missing, invalid or expired token; wrong login |
| 403 | Logged in, but not an admin |
| 404 | Not found (also returned for another user's order) |
| 409 | Conflict: email already registered, pizza already ordered, order no longer pending |
| 429 | Too many requests |

Errors have the shape `{ "error": "message", "details": [...] }`.
