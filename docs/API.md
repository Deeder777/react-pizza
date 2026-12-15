# React Pizza – REST API

Base URL: `https://react-pizza-0yoy.onrender.com/api` in production, `http://localhost:3000/api` locally.

* All request and response bodies are JSON (`Content-Type: application/json`).
* Protected endpoints need the header `Authorization: Bearer <token>`. The token is returned by
  register and login and is valid for 1 day (`JWT_EXPIRES_IN`).
* Errors always look like `{ "error": "message", "details": [{ "field": "...", "message": "..." }] }`.
  `details` is only present for validation errors (400).

## Endpoints

| Method | Path | Access | Purpose | Success |
|---|---|---|---|---|
| GET | `/api/health` | public | Service and database check | 200 |
| POST | `/api/auth/register` | public | Create a customer account | 201 |
| POST | `/api/auth/login` | public | Log in | 200 |
| GET | `/api/auth/me` | user | Own profile | 200 |
| PATCH | `/api/auth/me` | user | Change display name | 200 |
| GET | `/api/categories` | public | List categories | 200 |
| GET | `/api/pizzas` | public | List / filter / search / sort pizzas | 200 |
| GET | `/api/pizzas/:id` | public | One pizza | 200 |
| POST | `/api/pizzas` | admin | Create a pizza | 201 |
| PUT | `/api/pizzas/:id` | admin | Replace a pizza | 200 |
| DELETE | `/api/pizzas/:id` | admin | Delete a pizza that was never ordered | 204 |
| POST | `/api/orders` | user | Place an order | 201 |
| GET | `/api/orders` | user | Own orders (admin: all orders) | 200 |
| GET | `/api/orders/:id` | user | One order (own only, admin: any) | 200 |
| PATCH | `/api/orders/:id/status` | admin | Change order status | 200 |
| DELETE | `/api/orders/:id` | user | Cancel own *pending* order (admin: any order) | 204 |

## Status codes

| Code | Meaning |
|---|---|
| 200 / 201 / 204 | OK / created (with a `Location` header) / deleted, no body |
| 400 | Validation failed – `details` lists each wrong field |
| 401 | Missing, invalid or expired token, or wrong email/password |
| 403 | Logged in, but not an admin |
| 404 | Not found. Also returned for *another user's* order, so order ids cannot be probed |
| 409 | Conflict: email already registered, pizza is part of an order, order no longer pending |
| 413 | Body larger than 100 kB |
| 429 | Rate limit: 300 requests / 15 min per IP; 20 login or register attempts / 15 min |
| 500 | Unexpected server error (details are logged, never sent to the client) |

## Auth

### POST /api/auth/register

```json
{ "name": "Aziz", "email": "aziz@example.com", "password": "pizzalover1" }
```

Rules: `name` 1–100 characters; valid `email` (stored in lower case); `password` 8–72 characters
with at least one letter and one number. Every new account gets the role `customer`.

**201**

```json
{
  "user": { "id": 3, "email": "aziz@example.com", "name": "Aziz", "role": "customer", "createdAt": "2026-12-04T16:54:00.000Z" },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**400** invalid fields · **409** email already registered · **429** too many attempts

### POST /api/auth/login

```json
{ "email": "aziz@example.com", "password": "pizzalover1" }
```

**200** same shape as register · **401** `{ "error": "Invalid email or password" }` (the same message
whether the email or the password was wrong).

### GET /api/auth/me · PATCH /api/auth/me

`PATCH` body: `{ "name": "Aziz Karimov" }`. Both return `{ "user": { ... } }`.

## Menu

### GET /api/categories

```json
[{ "id": 1, "name": "Meat" }, { "id": 2, "name": "Vegetarian" }]
```

### GET /api/pizzas

Query parameters (all optional):

| Name | Values | Default |
|---|---|---|
| `category` | category id | all |
| `search` | text, max 100 chars, case-insensitive match on the title | – |
| `sort` | `rating`, `price`, `title` | `rating` |
| `order` | `asc`, `desc` | `desc` for rating, `asc` otherwise |

Example: `GET /api/pizzas?category=1&search=cheese&sort=price`

```json
[
  {
    "id": 2, "title": "Cheeseburger Pizza", "price": 79000, "imageUrl": "/pizzas/cheeseburger.png",
    "rating": 8, "categoryId": 1,
    "sizes": [{ "size": 26, "price": 79000 }, { "size": 30, "price": 99000 }, { "size": 40, "price": 126000 }],
    "types": [0, 1]
  }
]
```

Each entry in `sizes` is a size in centimetres with its own `price` in whole UZS. The top-level
`price` is the cheapest size (shown as "from …" and used for sorting). `types` are dough codes: `0` = thin, `1` = traditional.

### POST /api/pizzas · PUT /api/pizzas/:id (admin)

```json
{
  "title": "Margherita", "imageUrl": "/pizzas/cheese.png",
  "rating": 5, "categoryId": 2,
  "sizes": [{ "size": 26, "price": 55000 }, { "size": 30, "price": 69000 }], "types": [0, 1]
}
```

Rules: `title` 1–100 chars; `imageUrl` 1–500 chars; `rating` 0–10 (optional, default 0);
`categoryId` must exist; 1–10 `sizes`, each a distinct `size` between 10 and 100 with a `price`
integer 1–1,000,000; 1–2 `types`. No top-level `price` is sent: the server takes the cheapest size.

**201** / **200** the saved pizza · **400** invalid · **401** no token · **403** not admin · **404** unknown id

### DELETE /api/pizzas/:id (admin)

**204** deleted · **409** the pizza appears in an order and is kept for order history.

## Orders

### POST /api/orders

```http
POST /api/orders HTTP/1.1
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{
  "address": "Tashkent, Amir Temur street 15, apt 4",
  "phone": "+998 90 123-45-67",
  "items": [
    { "pizzaId": 4, "size": 26, "type": 0, "quantity": 2 },
    { "pizzaId": 5, "size": 30, "type": 0, "quantity": 1 }
  ]
}
```

The client never sends prices: the server reads them from the database inside a transaction and
stores them in `order_items.unit_price`, so later price changes do not change old orders.
Rules: `address` 5–300 chars; `phone` matches `^\+?[0-9 ()-]{7,20}$`; 1–50 items; `quantity` 1–50;
the size and dough must be offered for that pizza.

**201** (with `Location: /api/orders/7`)

```json
{
  "id": 7, "userId": 3, "customerName": "Aziz", "customerEmail": "aziz@example.com",
  "status": "pending", "totalPrice": 175000,
  "address": "Tashkent, Amir Temur street 15, apt 4", "phone": "+998 90 123-45-67",
  "createdAt": "2026-12-04T16:54:00.000Z",
  "items": [
    { "pizzaId": 4, "title": "Four Cheese", "imageUrl": "/pizzas/cheese.png", "size": 26, "type": 0, "quantity": 2, "unitPrice": 49000 },
    { "pizzaId": 5, "title": "Cheesy Chicken", "imageUrl": "/pizzas/chicken.png", "size": 30, "type": 0, "quantity": 1, "unitPrice": 77000 }
  ]
}
```

**400** invalid body or pizza not offered in that size/dough · **401** not logged in

### GET /api/orders · GET /api/orders/:id

A customer sees only their own orders; an admin sees all, newest first.

### PATCH /api/orders/:id/status (admin)

`{ "status": "preparing" }` – status values are `pending`, `preparing`, `delivering`, `completed`, `cancelled`. The API enforces this lifecycle: `pending → preparing` or `cancelled`; `preparing → delivering` or `cancelled`; `delivering → completed` or `cancelled`. `completed` and `cancelled` are terminal. Invalid transitions return **409**; unknown ids return **404**. The admin interface only offers the current status and valid next statuses.

### DELETE /api/orders/:id

**204** cancelled · **404** not found / not yours · **409** a customer can only cancel a `pending` order.

## Trying it with curl

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"aziz@example.com","password":"pizzalover1"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')

curl -i http://localhost:3000/api/orders -H "Authorization: Bearer $TOKEN"
```
