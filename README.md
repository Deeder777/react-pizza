diff --git a/README.md b/README.md
index 129a3df..f3d49d2 100644
--- a/README.md
+++ b/README.md
@@ -5,16 +5,16 @@ orders and follow their status; an admin manages the menu and moves orders throu
 
 Built for **UDE5007CM Web Development** (theme: *E-Commerce Store Prototype*).
 
-* **Live site:** https://react-pizza-0yoy.onrender.com
+* **Live site:** https://react-pizza-iota-lemon.vercel.app
 * **API docs:** [docs/API.md](docs/API.md) · **Database / ER diagram:** [docs/DATABASE.md](docs/DATABASE.md)
 
 ## Features
 
 | Customers | Admin |
 |---|---|
-| Menu with category filter, search and sorting | Add, edit and delete pizzas (with image picker) |
-| Choose dough and size, add to cart (kept after refresh) | See every order with the customer's details |
-| Sign up / log in (JWT) | Change order status (pending → preparing → delivering → completed) |
+| Menu with category filter, search and sorting | Add, edit and delete pizzas (with image picker and a price per size) |
+| Choose dough and size (each size has its own price), add to cart (kept after refresh) | See every order with the customer's details |
+| Sign up / log in (JWT) | Move orders forward only: pending → preparing → delivering → completed, or cancel |
 | Checkout with address and phone, prices calculated by the server | Delete orders |
 | "My orders": history, status badges, cancel while pending | |
 | Profile: change display name | |
@@ -27,7 +27,7 @@ Built for **UDE5007CM Web Development** (theme: *E-Commerce Store Prototype*).
 | Backend | Node.js 24, Express 5, Zod (validation), bcrypt (password hashing), jsonwebtoken (JWT), Helmet, CORS, express-rate-limit |
 | Database | PostgreSQL (`pg` driver, parameterised SQL, transactions) |
 | Testing | Node's built-in test runner, real PostgreSQL via `embedded-postgres` (27 API tests) |
-| Hosting | Render (web service + managed PostgreSQL), HTTPS by Render |
+| Hosting | Vercel (static site + serverless function for the API) with Neon PostgreSQL; Render blueprint kept as an alternative |
 
 ## Project structure
 
@@ -50,8 +50,10 @@ react-pizza/
 │   │   ├── routes/       auth, categories, pizzas, orders
 │   │   └── schemas.js    validation rules for every request
 │   └── test/api.test.js  integration tests
+├── api/index.js          Vercel serverless entry: exports the same Express app
 ├── docs/                 API.md, DATABASE.md
-└── render.yaml           deployment blueprint
+├── vercel.json           Vercel build, migrations and routing
+└── render.yaml           Render deployment blueprint (alternative)
 ```
 
 ## Installation guide (run it on your computer)
@@ -91,10 +93,11 @@ cd server && npm test          # 27 integration tests against a temporary real P
 npm run lint && npm run build  # in the root: lint + type-check + build the frontend
 ```
 
-## Deployment (Vercel)
+## Deployment (Vercel) — live site
 
-The same code also runs on Vercel: the React app is served as static files and the Express app
-runs as one serverless function (`api/index.js`), configured in `vercel.json`.
+The live site runs on Vercel: the React app is served as static files from Vercel's CDN and the
+Express app runs as one serverless function (`api/index.js`), configured in `vercel.json`. Every
+push to `main` deploys automatically; each build also runs the database migration and seed.
 
 1. Push this repository to GitHub.
 2. In Vercel: **Add New → Project**, import the repository (framework: Vite; the settings come from `vercel.json`).
@@ -102,10 +105,13 @@ runs as one serverless function (`api/index.js`), configured in `vercel.json`.
    connected to the project. It adds `DATABASE_URL`.
 4. In **Settings → Environment Variables** add: `DATABASE_SSL=true`, `DB_POOL_MAX=2`,
    `JWT_SECRET` (48+ random bytes, see above), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and
-   `CORS_ORIGIN` = the project URL, e.g. `https://react-pizza.vercel.app`.
+   `CORS_ORIGIN` = the project URL, e.g. `https://react-pizza-iota-lemon.vercel.app`.
 5. **Redeploy**. The build creates the tables and seeds the menu, then the site is live over HTTPS.
 
-## Deployment (Render)
+## Deployment (Render) — alternative
+
+The project was first deployed on Render and still includes the blueprint. The free Render database
+expires after 30 days, which is why the live site moved to Vercel with Neon.
 
 1. Push this repository to GitHub.
 2. In the [Render Dashboard](https://dashboard.render.com): **New → Blueprint**, choose the repository.
@@ -123,7 +129,8 @@ minute), and a free Render database expires after 30 days. Open the site a few m
 **Ordering a pizza**
 
 1. On the **Menu**, filter by category, search by name, or sort by popularity, price or name.
-2. On a pizza card choose the dough and size and press **Add**. The cart button in the header shows the total.
+2. On a pizza card choose the dough and size — the price shown is the price of the chosen size — and
+   press **Add**. The cart button in the header shows the total.
 3. Open the **cart** to change quantities or remove pizzas, then press **Checkout**
    (you are asked to log in or sign up first if needed).
 4. Enter the delivery address and phone number and press **Place order**.
@@ -133,9 +140,10 @@ minute), and a free Render database expires after 30 days. Open the site a few m
 **Managing the shop (admin)**
 
 1. Log in with the admin account; an **Admin** link appears in the header.
-2. **Menu** tab: *Add pizza*, *Edit* or *Delete*. A pizza that has been ordered cannot be deleted,
-   so old orders stay complete.
-3. **Orders** tab: filter by status, change an order's status from the drop-down, or delete it.
+2. **Menu** tab: *Add pizza*, *Edit* or *Delete*. Tick the sizes a pizza is offered in and enter a price
+   for each size. A pizza that has been ordered cannot be deleted, so old orders stay complete.
+3. **Orders** tab: filter by status, move an order to its next status from the drop-down (the list only
+   offers allowed steps; completed and cancelled orders are final), or delete it.
 
 ## Security summary
 
@@ -144,7 +152,8 @@ minute), and a free Render database expires after 30 days. Open the site a few m
   for every admin route; customers can only see and cancel their own orders.
 * Every request body, query and URL parameter validated with Zod; the frontend repeats the same rules
   for instant feedback.
-* Parameterised SQL everywhere (no SQL injection); order prices always taken from the database.
+* Parameterised SQL everywhere (no SQL injection); order prices always taken from the database,
+  per pizza size.
 * Helmet security headers incl. Content-Security-Policy and HSTS; CORS limited to `CORS_ORIGIN`;
   100 kB body limit; rate limiting (stricter on login/register); secrets only in environment variables.
 
diff --git a/docs/DATABASE.md b/docs/DATABASE.md
index 64db718..3d9e895 100644
--- a/docs/DATABASE.md
+++ b/docs/DATABASE.md
@@ -30,7 +30,7 @@ erDiagram
     PIZZAS {
         int id PK
         text title
-        int price "UZS, > 0"
+        int price "UZS, cheapest size (for 'from' and sorting)"
         text image_url
         int rating "0-10"
         int category_id FK
@@ -39,6 +39,7 @@ erDiagram
     PIZZA_SIZES {
         int pizza_id PK, FK
         smallint size_cm PK
+        int price "UZS, > 0, price of this size"
     }
     PIZZA_DOUGH_TYPES {
         int pizza_id PK, FK
@@ -78,6 +79,8 @@ erDiagram
 
 * Sizes and dough types are separate tables (composite primary keys), not array columns, so every
   column holds a single value (1NF).
+* The price depends on the pizza **and** the size, so it lives in `pizza_sizes` (one price per
+  pizza + size). `pizzas.price` only keeps the cheapest size for the menu's "from" label and sorting.
 * `order_items.unit_price` copies the price at order time on purpose: it is a historical fact,
   not duplicated data, so a later price change does not rewrite old orders.
 * `CHECK` constraints enforce valid roles, statuses, ratings, prices and quantities in the database
