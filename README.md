# React Pizza

A full-stack online pizza shop: customers browse the menu, fill a cart, sign up, place delivery
orders and follow their status; an admin manages the menu and moves orders through their stages.

Built for **UDE5007CM Web Development** (theme: *E-Commerce Store Prototype*).

* **Live site:** https://react-pizza-0yoy.onrender.com
* **API docs:** [docs/API.md](docs/API.md) · **Database / ER diagram:** [docs/DATABASE.md](docs/DATABASE.md)

## Features

| Customers | Admin |
|---|---|
| Menu with category filter, search and sorting | Add, edit and delete pizzas (with image picker) |
| Choose dough and size, add to cart (kept after refresh) | See every order with the customer's details |
| Sign up / log in (JWT) | Change order status (pending → preparing → delivering → completed) |
| Checkout with address and phone, prices calculated by the server | Delete orders |
| "My orders": history, status badges, cancel while pending | |
| Profile: change display name | |

## Technology

| Layer | Used |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, TanStack Query (server data), Redux Toolkit (cart, login, filters), Tailwind CSS + SCSS |
| Backend | Node.js 24, Express 5, Zod (validation), bcrypt (password hashing), jsonwebtoken (JWT), Helmet, CORS, express-rate-limit |
| Database | PostgreSQL (`pg` driver, parameterised SQL, transactions) |
| Testing | Node's built-in test runner, real PostgreSQL via `embedded-postgres` (27 API tests) |
| Hosting | Render (web service + managed PostgreSQL), HTTPS by Render |

## Project structure

```
react-pizza/
├── src/                  React app
│   ├── api/              fetch wrapper (adds JWT, turns errors into ApiError) + one file per resource
│   ├── components/       Header, PizzaBlock, Categories, Sort, Search, FormField, OrderCard, RequireAuth…
│   ├── pages/            Home, Cart, Checkout, Login, Register, Orders, Profile, admin/*
│   ├── store/            Redux slices: auth, cart, filter (auth + cart saved in localStorage)
│   ├── types/            TypeScript types matching the API
│   └── utils/            price/date formatting, client-side validation rules
├── public/pizzas/        pizza pictures
├── server/
│   ├── src/
│   │   ├── app.js        Express app: security middleware, routes, serves the built frontend
│   │   ├── config.js     the only place that reads environment variables
│   │   ├── db/           schema.sql, migrate, seed, connection pool
│   │   ├── middleware/   auth (JWT, roles), validate (Zod), errorHandler
│   │   ├── routes/       auth, categories, pizzas, orders
│   │   └── schemas.js    validation rules for every request
│   └── test/api.test.js  integration tests
├── docs/                 API.md, DATABASE.md
└── render.yaml           deployment blueprint
```

## Installation guide (run it on your computer)

You need **Node.js 24.2 or newer** and Git. PostgreSQL does **not** need to be installed: the
project can start its own local PostgreSQL.

```bash
git clone <your-repo-url> react-pizza
cd react-pizza
npm install                    # frontend packages
cd server
npm install                    # backend packages
cp .env.example .env           # then open .env and fill in JWT_SECRET and ADMIN_PASSWORD
```

Generate a JWT secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

Then use three terminals:

| Terminal | Folder | Command | What it does |
|---|---|---|---|
| 1 | `server` | `npm run db:local` | starts PostgreSQL on port 5433 (leave running) |
| 2 | `server` | `npm run db:migrate && npm run db:seed && npm run dev` | creates tables, adds the menu and admin, starts the API on port 3000 |
| 3 | project root | `npm run dev` | starts the website on http://localhost:5173 |

Open **http://localhost:5173**. Vite forwards every `/api` request to the API on port 3000.
Log in as the admin with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`.

To try the production build locally: `npm run build` in the root, then `npm start` in `server`, and open
http://localhost:3000 (Express serves the built site and the API together).

### Tests

```bash
cd server && npm test          # 27 integration tests against a temporary real PostgreSQL
npm run lint && npm run build  # in the root: lint + type-check + build the frontend
```

## Deployment (Vercel)

The same code also runs on Vercel: the React app is served as static files and the Express app
runs as one serverless function (`api/index.js`), configured in `vercel.json`.

1. Push this repository to GitHub.
2. In Vercel: **Add New → Project**, import the repository (framework: Vite; the settings come from `vercel.json`).
3. Add a PostgreSQL database: project **Storage → Create Database → Neon** (or any PostgreSQL),
   connected to the project. It adds `DATABASE_URL`.
4. In **Settings → Environment Variables** add: `DATABASE_SSL=true`, `DB_POOL_MAX=2`,
   `JWT_SECRET` (48+ random bytes, see above), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and
   `CORS_ORIGIN` = the project URL, e.g. `https://react-pizza.vercel.app`.
5. **Redeploy**. The build creates the tables and seeds the menu, then the site is live over HTTPS.

## Deployment (Render)

1. Push this repository to GitHub.
2. In the [Render Dashboard](https://dashboard.render.com): **New → Blueprint**, choose the repository.
   Render reads `render.yaml` and creates the PostgreSQL database and the web service.
3. When asked, fill in `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `CORS_ORIGIN`
   (the service URL, e.g. `https://react-pizza-0yoy.onrender.com`). `JWT_SECRET` is generated by Render.
4. The build runs `npm run build`, installs the server, creates the tables and seeds the menu. The site
   is then live at the service URL over HTTPS. `/api/health` is used as the health check.

Free-tier notes: the service sleeps after 15 minutes without traffic (the first visit then takes about a
minute), and a free Render database expires after 30 days. Open the site a few minutes before a demo.

## User guide

**Ordering a pizza**

1. On the **Menu**, filter by category, search by name, or sort by popularity, price or name.
2. On a pizza card choose the dough and size and press **Add**. The cart button in the header shows the total.
3. Open the **cart** to change quantities or remove pizzas, then press **Checkout**
   (you are asked to log in or sign up first if needed).
4. Enter the delivery address and phone number and press **Place order**.
5. **My orders** shows every order with its status. A *pending* order can still be cancelled.
6. Your name links to the **Profile**, where you can change your display name.

**Managing the shop (admin)**

1. Log in with the admin account; an **Admin** link appears in the header.
2. **Menu** tab: *Add pizza*, *Edit* or *Delete*. A pizza that has been ordered cannot be deleted,
   so old orders stay complete.
3. **Orders** tab: filter by status, change an order's status from the drop-down, or delete it.

## Security summary

* Passwords hashed with bcrypt (cost 12); never returned by the API.
* JWT (HS256, algorithm pinned, 1-day expiry) sent as `Authorization: Bearer`; role checks on the server
  for every admin route; customers can only see and cancel their own orders.
* Every request body, query and URL parameter validated with Zod; the frontend repeats the same rules
  for instant feedback.
* Parameterised SQL everywhere (no SQL injection); order prices always taken from the database.
* Helmet security headers incl. Content-Security-Policy and HSTS; CORS limited to `CORS_ORIGIN`;
  100 kB body limit; rate limiting (stricter on login/register); secrets only in environment variables.

## AI use

*(Fill in: which AI tools you used and for what, as required by the assignment brief.)*
