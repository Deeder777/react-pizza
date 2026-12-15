// Integration tests: a real PostgreSQL server is started in a temporary
// folder, the real Express app listens on a free port, and every test
// talks to it over HTTP exactly as the frontend would.
//
//   npm test

import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import EmbeddedPostgres from 'embedded-postgres';

const DB_PORT = 54329;
const ADMIN = { email: 'admin@test.local', password: 'admin-password-1' };
const ANNA = { email: 'anna@test.local', name: 'Anna', password: 'anna-password-1' };
const BORIS = { email: 'boris@test.local', name: 'Boris', password: 'boris-password-1' };

let postgres;
let databaseDir;
let server;
let pool;
let baseUrl;
const tokens = {};

// Small helper around fetch: sends JSON, returns status + parsed body.
async function api(method, path, { body, token } = {}) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null };
}

before(async () => {
  databaseDir = await mkdtemp(join(tmpdir(), 'pizza-test-db-'));
  // A stand-in for the built React app, to test that the API serves it.
  await mkdir(databaseDir + '-frontend');
  await writeFile(join(databaseDir + '-frontend', 'index.html'), '<div id="root"></div>');
  postgres = new EmbeddedPostgres({
    databaseDir,
    user: 'postgres',
    password: 'postgres',
    port: DB_PORT,
    persistent: false,
    onLog: () => {},
  });
  await postgres.initialise();
  await postgres.start();
  await postgres.createDatabase('pizza_test');

  // Environment must be set BEFORE the app is imported: config.js reads it once.
  Object.assign(process.env, {
    DATABASE_URL: `postgres://postgres:postgres@localhost:${DB_PORT}/pizza_test`,
    JWT_SECRET: 'test-secret-test-secret-test-secret-1234',
    BCRYPT_ROUNDS: '4',
    RATE_LIMIT_ENABLED: 'false',
    CORS_ORIGIN: 'http://localhost:5173',
    FRONTEND_DIR: databaseDir + '-frontend',
    ADMIN_EMAIL: ADMIN.email,
    ADMIN_PASSWORD: ADMIN.password,
  });

  const { migrate } = await import('../src/db/migrate.js');
  const { seed } = await import('../src/db/seed.js');
  ({ pool } = await import('../src/db/pool.js'));
  const { app } = await import('../src/app.js');

  await migrate();
  await migrate(); // running twice must be harmless
  await seed();
  await seed();

  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server?.close(resolve));
  await pool?.end();
  await postgres?.stop();
  await rm(databaseDir, { recursive: true, force: true });
  await rm(databaseDir + '-frontend', { recursive: true, force: true });
});

test('health check reports ok and security headers are set', async () => {
  const res = await api('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: 'ok' });
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-powered-by'), null);
});

test('CORS allows the configured origin and no other', async () => {
  const allowed = await fetch(`${baseUrl}/api/pizzas`, { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  const refused = await fetch(`${baseUrl}/api/pizzas`, { headers: { Origin: 'http://evil.example' } });
  assert.equal(refused.headers.get('access-control-allow-origin'), null);
});

test('unknown route answers 404 as JSON', async () => {
  const res = await api('GET', '/api/nope');
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'Route not found');
});

test('malformed JSON answers 400', async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{not json',
  });
  assert.equal(response.status, 400);
});

test('seed data: five categories and five pizzas, seeded once', async () => {
  const categories = await api('GET', '/api/categories');
  assert.equal(categories.body.length, 5);
  const pizzas = await api('GET', '/api/pizzas');
  assert.equal(pizzas.status, 200);
  assert.equal(pizzas.body.length, 5);
});

test('a pizza has the shape the frontend expects', async () => {
  const { body } = await api('GET', '/api/pizzas?search=Four');
  assert.equal(body.length, 1);
  assert.deepEqual(Object.keys(body[0]).sort(), [
    'categoryId', 'id', 'imageUrl', 'price', 'rating', 'sizes', 'title', 'types',
  ]);
  assert.equal(body[0].price, 49000); // cheapest size, shown as "from ..."
  assert.deepEqual(body[0].sizes, [
    { size: 26, price: 49000 },
    { size: 30, price: 61000 },
  ]);
  assert.deepEqual(body[0].types, [0, 1]);
});

test('pizzas can be filtered, searched and sorted', async () => {
  const categories = (await api('GET', '/api/categories')).body;
  const meat = categories.find((category) => category.name === 'Meat');

  const filtered = await api('GET', `/api/pizzas?category=${meat.id}`);
  assert.equal(filtered.body.length, 2);
  assert.ok(filtered.body.every((pizza) => pizza.categoryId === meat.id));

  const byPrice = (await api('GET', '/api/pizzas?sort=price')).body.map((pizza) => pizza.price);
  assert.deepEqual(byPrice, [49000, 77000, 79000, 89000, 95000]);

  const byPriceDesc = (await api('GET', '/api/pizzas?sort=price&order=desc')).body.map((p) => p.price);
  assert.deepEqual(byPriceDesc, [95000, 89000, 79000, 77000, 49000]);

  const byRating = (await api('GET', '/api/pizzas')).body.map((pizza) => pizza.rating);
  assert.deepEqual(byRating, [9, 8, 7, 6, 5]);

  // "%" must be treated as plain text, not as a wildcard matching everything.
  assert.equal((await api('GET', '/api/pizzas?search=%25')).body.length, 0);
});

test('invalid query and ids are rejected with 400, missing pizza with 404', async () => {
  assert.equal((await api('GET', '/api/pizzas?sort=password_hash')).status, 400);
  assert.equal((await api('GET', '/api/pizzas/abc')).status, 400);
  assert.equal((await api('GET', "/api/pizzas/1;DROP TABLE users")).status, 400);
  assert.equal((await api('GET', '/api/pizzas/999999')).status, 404);
});

test('SQL injection through search returns nothing and harms nothing', async () => {
  const res = await api('GET', `/api/pizzas?search=${encodeURIComponent("' OR '1'='1")}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 0);
  assert.equal((await api('GET', '/api/pizzas')).body.length, 5);
});

test('registration validates input', async () => {
  const bad = await api('POST', '/api/auth/register', {
    body: { email: 'not-an-email', name: '', password: 'short' },
  });
  assert.equal(bad.status, 400);
  const fields = new Set(bad.body.details.map((detail) => detail.field));
  assert.deepEqual([...fields].sort(), ['email', 'name', 'password']);
});

test('registration rejects passwords whose UTF-8 encoding exceeds bcrypt’s 72-byte limit', async () => {
  // 3 ASCII bytes + 35 two-byte characters = 73 bytes, but only 38 characters.
  const res = await api('POST', '/api/auth/register', {
    body: { email: 'unicode@test.local', name: 'Unicode', password: `Aa1${'é'.repeat(35)}` },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.details.some((detail) => detail.field === 'password'));
});

test('registration refuses a password without a number', async () => {
  const res = await api('POST', '/api/auth/register', {
    body: { email: 'weak@test.local', name: 'Weak', password: 'onlyletters' },
  });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body.details.map((detail) => detail.field), ['password']);
});

test('registration creates a customer, hashes the password, returns a token', async () => {
  const res = await api('POST', '/api/auth/register', {
    // An attacker adding role: admin must not become an admin.
    body: { ...ANNA, email: 'Anna@Test.Local', role: 'admin' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.email, ANNA.email);
  assert.equal(res.body.user.role, 'customer');
  assert.equal(res.body.user.password_hash, undefined);
  assert.equal(res.body.user.passwordHash, undefined);
  assert.ok(res.body.token);
  tokens.anna = res.body.token;

  const { rows } = await pool.query('SELECT password_hash FROM users WHERE email = $1', [ANNA.email]);
  assert.notEqual(rows[0].password_hash, ANNA.password);
  assert.match(rows[0].password_hash, /^\$2[aby]\$/);

  const boris = await api('POST', '/api/auth/register', { body: BORIS });
  tokens.boris = boris.body.token;
});

test('registering the same email twice answers 409', async () => {
  const res = await api('POST', '/api/auth/register', { body: ANNA });
  assert.equal(res.status, 409);
});

test('login works with the right password and fails identically otherwise', async () => {
  const ok = await api('POST', '/api/auth/login', { body: { email: ANNA.email, password: ANNA.password } });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);
  assert.equal(ok.body.user.password_hash, undefined);

  const wrongPassword = await api('POST', '/api/auth/login', { body: { email: ANNA.email, password: 'wrong-password' } });
  const unknownEmail = await api('POST', '/api/auth/login', { body: { email: 'nobody@test.local', password: 'wrong-password' } });
  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownEmail.status, 401);
  assert.deepEqual(wrongPassword.body, unknownEmail.body);

  const admin = await api('POST', '/api/auth/login', { body: ADMIN });
  assert.equal(admin.status, 200);
  assert.equal(admin.body.user.role, 'admin');
  tokens.admin = admin.body.token;
});

test('profile: requires a valid token, can be read and renamed', async () => {
  assert.equal((await api('GET', '/api/auth/me')).status, 401);
  assert.equal((await api('GET', '/api/auth/me', { token: 'garbage' })).status, 401);
  assert.equal((await api('GET', '/api/auth/me', { token: `${tokens.anna}x` })).status, 401);

  const me = await api('GET', '/api/auth/me', { token: tokens.anna });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, ANNA.email);

  const renamed = await api('PATCH', '/api/auth/me', { token: tokens.anna, body: { name: 'Anna K.' } });
  assert.equal(renamed.body.user.name, 'Anna K.');
});

test('a token signed with another secret is refused', async () => {
  const { default: jwt } = await import('jsonwebtoken');
  const forged = jwt.sign({ role: 'admin' }, 'some-other-secret-some-other-secret-1', { subject: '1' });
  assert.equal((await api('GET', '/api/orders', { token: forged })).status, 401);
});

let newPizzaId;

test('menu changes: 401 without token, 403 for customers', async () => {
  const pizza = { title: 'Margherita', imageUrl: '/pizzas/cheese.png', categoryId: 1, sizes: [{ size: 26, price: 300 }], types: [0] };
  assert.equal((await api('POST', '/api/pizzas', { body: pizza })).status, 401);
  assert.equal((await api('POST', '/api/pizzas', { body: pizza, token: tokens.anna })).status, 403);
  assert.equal((await api('PUT', '/api/pizzas/1', { body: pizza, token: tokens.anna })).status, 403);
  assert.equal((await api('DELETE', '/api/pizzas/1', { token: tokens.anna })).status, 403);
});

test('admin creates, updates and deletes a pizza', async () => {
  const categoryId = (await api('GET', '/api/categories')).body[1].id;

  const invalid = await api('POST', '/api/pizzas', {
    token: tokens.admin,
    body: { title: '', imageUrl: '/x.png', categoryId, sizes: [], types: [7] },
  });
  assert.equal(invalid.status, 400);

  const badCategory = await api('POST', '/api/pizzas', {
    token: tokens.admin,
    body: { title: 'X', imageUrl: '/x.png', categoryId: 99999, sizes: [{ size: 26, price: 100 }], types: [0] },
  });
  assert.equal(badCategory.status, 400);

  // A size without a valid price, or the same size twice, is refused.
  const badSizePrice = await api('POST', '/api/pizzas', {
    token: tokens.admin,
    body: { title: 'X', imageUrl: '/x.png', categoryId, sizes: [{ size: 26, price: -5 }], types: [0] },
  });
  assert.equal(badSizePrice.status, 400);
  const duplicateSize = await api('POST', '/api/pizzas', {
    token: tokens.admin,
    body: { title: 'X', imageUrl: '/x.png', categoryId, sizes: [{ size: 26, price: 300 }, { size: 26, price: 400 }], types: [0] },
  });
  assert.equal(duplicateSize.status, 400);

  const created = await api('POST', '/api/pizzas', {
    token: tokens.admin,
    body: {
      title: 'Margherita',
      imageUrl: '/pizzas/cheese.png',
      categoryId,
      sizes: [{ size: 30, price: 350 }, { size: 26, price: 300 }],
      types: [0],
    },
  });
  assert.equal(created.status, 201);
  // Sizes come back sorted, each with its own price; price = cheapest size.
  assert.deepEqual(created.body.sizes, [
    { size: 26, price: 300 },
    { size: 30, price: 350 },
  ]);
  assert.equal(created.body.price, 300);
  assert.equal(created.body.rating, 0);
  newPizzaId = created.body.id;
  assert.equal(created.headers.get('location'), `/api/pizzas/${newPizzaId}`);

  const updated = await api('PUT', `/api/pizzas/${newPizzaId}`, {
    token: tokens.admin,
    body: { title: 'Margherita XL', imageUrl: '/pizzas/cheese.png', rating: 4, categoryId, sizes: [{ size: 40, price: 450 }], types: [0, 1] },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.title, 'Margherita XL');
  assert.equal(updated.body.price, 450);
  assert.deepEqual(updated.body.sizes, [{ size: 40, price: 450 }]);
  assert.deepEqual(updated.body.types, [0, 1]);

  const fetched = await api('GET', `/api/pizzas/${newPizzaId}`);
  assert.deepEqual(fetched.body, updated.body);

  assert.equal((await api('PUT', '/api/pizzas/999999', { token: tokens.admin, body: { title: 'X', imageUrl: '/x.png', categoryId, sizes: [{ size: 26, price: 100 }], types: [0] } })).status, 404);

  assert.equal((await api('DELETE', `/api/pizzas/${newPizzaId}`, { token: tokens.admin })).status, 204);
  assert.equal((await api('GET', `/api/pizzas/${newPizzaId}`)).status, 404);
  assert.equal((await api('DELETE', `/api/pizzas/${newPizzaId}`, { token: tokens.admin })).status, 404);
});

let annaOrderId;

test('orders require login and valid input', async () => {
  const order = { address: 'Tashkent, Amir Temur 1', phone: '+998901234567', items: [{ pizzaId: 1, size: 26, type: 0, quantity: 1 }] };
  assert.equal((await api('POST', '/api/orders', { body: order })).status, 401);
  assert.equal((await api('GET', '/api/orders')).status, 401);

  const empty = await api('POST', '/api/orders', { token: tokens.anna, body: { ...order, items: [] } });
  assert.equal(empty.status, 400);
  const badPhone = await api('POST', '/api/orders', { token: tokens.anna, body: { ...order, phone: 'call me' } });
  assert.equal(badPhone.status, 400);
  const noSuchPizza = await api('POST', '/api/orders', { token: tokens.anna, body: { ...order, items: [{ pizzaId: 999999, size: 26, type: 0, quantity: 1 }] } });
  assert.equal(noSuchPizza.status, 400);

  // Individually valid lines must still respect the per-pizza limit after
  // duplicate pizza/size/dough combinations are merged by the order route.
  const tooManyCombined = await api('POST', '/api/orders', {
    token: tokens.anna,
    body: {
      ...order,
      items: [
        { pizzaId: 1, size: 26, type: 0, quantity: 30 },
        { pizzaId: 1, size: 26, type: 0, quantity: 21 },
      ],
    },
  });
  assert.equal(tooManyCombined.status, 400);
  assert.match(tooManyCombined.body.error, /maximum 50/);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM orders')).rows[0].n, 0);
});

test('an order is priced by the server per size, not by the client', async () => {
  const pizzas = (await api('GET', '/api/pizzas?sort=price')).body;
  const cheese = pizzas.find((pizza) => pizza.price === 49000); // sizes 26, 30
  const mexican = pizzas.find((pizza) => pizza.price === 89000); // traditional dough only; 40 cm costs 142000

  // Mexican pizza is not offered with thin dough; cheese not in 40 cm.
  const wrongDough = await api('POST', '/api/orders', {
    token: tokens.anna,
    body: { address: 'Tashkent, Amir Temur 1', phone: '+998901234567', items: [{ pizzaId: mexican.id, size: 26, type: 0, quantity: 1 }] },
  });
  assert.equal(wrongDough.status, 400);
  const wrongSize = await api('POST', '/api/orders', {
    token: tokens.anna,
    body: { address: 'Tashkent, Amir Temur 1', phone: '+998901234567', items: [{ pizzaId: cheese.id, size: 40, type: 0, quantity: 1 }] },
  });
  assert.equal(wrongSize.status, 400);
  // A failed order must leave nothing behind.
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM orders')).rows[0].n, 0);

  const res = await api('POST', '/api/orders', {
    token: tokens.anna,
    body: {
      address: 'Tashkent, Amir Temur 1',
      phone: '+998 90 123-45-67',
      items: [
        { pizzaId: cheese.id, size: 26, type: 0, quantity: 2, price: 1, unitPrice: 1 },
        { pizzaId: cheese.id, size: 26, type: 0, quantity: 1 }, // same line again: merged
        { pizzaId: mexican.id, size: 40, type: 1, quantity: 1 },
      ],
    },
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.status, 'pending');
  // 26 cm cheese at its 26 cm price, 40 cm Mexican at its (higher) 40 cm price.
  assert.equal(res.body.totalPrice, 49000 * 3 + 142000);
  assert.equal(res.body.items[1].unitPrice, 142000);
  assert.equal(res.body.items.length, 2);
  assert.deepEqual(res.body.items[0], {
    pizzaId: cheese.id, title: 'Four Cheese', imageUrl: '/pizzas/cheese.png', size: 26, type: 0, quantity: 3, unitPrice: 49000,
  });
  annaOrderId = res.body.id;
});

test('customers see only their own orders; admin sees all', async () => {
  const borisOrder = await api('POST', '/api/orders', {
    token: tokens.boris,
    body: { address: 'Samarkand, Registan 5', phone: '+998911112233', items: [{ pizzaId: 1, size: 26, type: 0, quantity: 1 }] },
  });
  assert.equal(borisOrder.status, 201);

  const annaList = await api('GET', '/api/orders', { token: tokens.anna });
  assert.deepEqual(annaList.body.map((order) => order.id), [annaOrderId]);

  const adminList = await api('GET', '/api/orders', { token: tokens.admin });
  assert.equal(adminList.body.length, 2);

  // Boris cannot read, cancel or re-status Anna's order.
  assert.equal((await api('GET', `/api/orders/${annaOrderId}`, { token: tokens.boris })).status, 404);
  assert.equal((await api('DELETE', `/api/orders/${annaOrderId}`, { token: tokens.boris })).status, 404);
  assert.equal((await api('PATCH', `/api/orders/${annaOrderId}/status`, { token: tokens.boris, body: { status: 'completed' } })).status, 403);

  assert.equal((await api('GET', `/api/orders/${annaOrderId}`, { token: tokens.anna })).status, 200);
  assert.equal((await api('GET', `/api/orders/${annaOrderId}`, { token: tokens.admin })).status, 200);
});

test('a pizza that has been ordered cannot be deleted', async () => {
  const res = await api('DELETE', '/api/pizzas/1', { token: tokens.admin });
  assert.equal(res.status, 409);
  assert.equal((await api('GET', '/api/pizzas/1')).status, 200);
});

test('a later price change does not alter an existing order', async () => {
  const before = (await api('GET', `/api/orders/${annaOrderId}`, { token: tokens.anna })).body;
  const cheese = (await api('GET', `/api/pizzas/${before.items[0].pizzaId}`)).body;
  const { id: _id, price: _price, ...fields } = cheese;
  const sizes = fields.sizes.map((option) => ({ ...option, price: 999 }));
  const raised = await api('PUT', `/api/pizzas/${cheese.id}`, { token: tokens.admin, body: { ...fields, sizes } });
  assert.equal(raised.status, 200);
  assert.equal(raised.body.price, 999);

  const afterwards = (await api('GET', `/api/orders/${annaOrderId}`, { token: tokens.anna })).body;
  assert.equal(afterwards.items[0].unitPrice, 49000);
  assert.equal(afterwards.totalPrice, before.totalPrice);
});

test('admin advances orders only through allowed status transitions', async () => {
  const invalid = await api('PATCH', `/api/orders/${annaOrderId}/status`, { token: tokens.admin, body: { status: 'eaten' } });
  assert.equal(invalid.status, 400);

  const preparing = await api('PATCH', `/api/orders/${annaOrderId}/status`, { token: tokens.admin, body: { status: 'preparing' } });
  assert.equal(preparing.status, 200);
  assert.equal(preparing.body.status, 'preparing');

  assert.equal((await api('DELETE', `/api/orders/${annaOrderId}`, { token: tokens.anna })).status, 409);

  // Moving backwards is forbidden; normal forward progression is allowed.
  const backwards = await api('PATCH', `/api/orders/${annaOrderId}/status`, { token: tokens.admin, body: { status: 'pending' } });
  assert.equal(backwards.status, 409);
  const delivering = await api('PATCH', `/api/orders/${annaOrderId}/status`, { token: tokens.admin, body: { status: 'delivering' } });
  assert.equal(delivering.status, 200);
  const completed = await api('PATCH', `/api/orders/${annaOrderId}/status`, { token: tokens.admin, body: { status: 'completed' } });
  assert.equal(completed.status, 200);

  // A completed order is terminal and cannot be reopened.
  const reopened = await api('PATCH', `/api/orders/${annaOrderId}/status`, { token: tokens.admin, body: { status: 'preparing' } });
  assert.equal(reopened.status, 409);

  // A separate pending order can still be cancelled by its owner.
  const pending = await api('POST', '/api/orders', {
    token: tokens.anna,
    body: { address: 'Tashkent, Amir Temur 1', phone: '+998 90 123-45-67', items: [{ pizzaId: 1, size: 26, type: 0, quantity: 1 }] },
  });
  assert.equal(pending.status, 201);
  assert.equal((await api('DELETE', `/api/orders/${pending.body.id}`, { token: tokens.anna })).status, 204);
  assert.equal((await api('GET', `/api/orders/${pending.body.id}`, { token: tokens.anna })).status, 404);
});

test('the built frontend is served for page URLs, but unknown API routes stay 404 JSON', async () => {
  const page = await fetch(`${baseUrl}/orders/5`);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type'), /text\/html/);
  assert.match(await page.text(), /id="root"/);
  assert.ok(page.headers.get('content-security-policy'));

  const missing = await api('GET', '/api/does-not-exist');
  assert.equal(missing.status, 404);
  assert.deepEqual(missing.body, { error: 'Route not found' });
});

test('re-seeding with a new ADMIN_PASSWORD resets the admin password', async () => {
  const { seed } = await import('../src/db/seed.js');
  const previous = process.env.ADMIN_PASSWORD;
  try {
    process.env.ADMIN_PASSWORD = 'brand-new-admin-1';
    await seed();
    const oldLogin = await api('POST', '/api/auth/login', { body: { email: ADMIN.email, password: previous } });
    assert.equal(oldLogin.status, 401);
    const newLogin = await api('POST', '/api/auth/login', { body: { email: ADMIN.email, password: 'brand-new-admin-1' } });
    assert.equal(newLogin.status, 200);
    assert.equal(newLogin.body.user.role, 'admin');
  } finally {
    process.env.ADMIN_PASSWORD = previous;
    await seed();
  }
});
