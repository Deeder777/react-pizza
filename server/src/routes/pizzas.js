import { Router } from 'express';
import { pool, withTransaction } from '../db/pool.js';
import { HttpError } from '../errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParams, pizzaBody, pizzaListQuery } from '../schemas.js';

export const pizzasRouter = Router();

// One pizza in the shape the frontend's Pizza type expects. Sizes (each
// with its own price) and dough types live in their own tables and are
// folded back into arrays. p.price is the cheapest size, for "from ...".
const PIZZA_SELECT = `
  SELECT p.id,
         p.title,
         p.price,
         p.image_url   AS "imageUrl",
         p.rating,
         p.category_id AS "categoryId",
         COALESCE(
           (SELECT json_agg(json_build_object('size', size_cm, 'price', price) ORDER BY size_cm)
            FROM pizza_sizes WHERE pizza_id = p.id),
           '[]'
         ) AS sizes,
         ARRAY(SELECT dough_type FROM pizza_dough_types WHERE pizza_id = p.id ORDER BY dough_type) AS types
  FROM pizzas p`;

// Column names cannot be passed as $1 parameters, so the sort column is
// looked up in this fixed list. User input never becomes part of the SQL.
const SORT_COLUMNS = { rating: 'p.rating', price: 'p.price', title: 'p.title' };
const DEFAULT_ORDER = { rating: 'desc', price: 'asc', title: 'asc' };

async function findPizza(db, id) {
  const { rows } = await db.query(`${PIZZA_SELECT} WHERE p.id = $1`, [id]);
  return rows[0];
}

// The menu shows "from <cheapest size>", and sorting by price uses it too.
function fromPrice(sizes) {
  return Math.min(...sizes.map((entry) => entry.price));
}

async function replaceOptions(client, pizzaId, sizes, types) {
  await client.query('DELETE FROM pizza_sizes WHERE pizza_id = $1', [pizzaId]);
  await client.query('DELETE FROM pizza_dough_types WHERE pizza_id = $1', [pizzaId]);
  // Duplicate sizes are already refused by the schema.
  await client.query(
    `INSERT INTO pizza_sizes (pizza_id, size_cm, price)
     SELECT $1, unnest($2::smallint[]), unnest($3::int[])`,
    [pizzaId, sizes.map((entry) => entry.size), sizes.map((entry) => entry.price)],
  );
  await client.query(
    'INSERT INTO pizza_dough_types (pizza_id, dough_type) SELECT $1, unnest($2::smallint[])',
    [pizzaId, [...new Set(types)]],
  );
}

async function assertCategoryExists(client, categoryId) {
  const { rows } = await client.query('SELECT 1 FROM categories WHERE id = $1', [categoryId]);
  if (rows.length === 0) {
    throw new HttpError(400, 'Validation failed', [
      { field: 'categoryId', message: 'Category does not exist' },
    ]);
  }
}

// GET /api/pizzas?category=1&search=cheese&sort=price&order=desc
pizzasRouter.get('/', validate({ query: pizzaListQuery }), async (req, res) => {
  const { category, search, sort, order } = req.valid.query;

  const conditions = [];
  const values = [];
  if (category !== undefined) {
    values.push(category);
    conditions.push(`p.category_id = $${values.length}`);
  }
  if (search) {
    // Escape LIKE wildcards so "%" in the search box is treated as text.
    values.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`);
    conditions.push(`p.title ILIKE $${values.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const direction = (order ?? DEFAULT_ORDER[sort]) === 'desc' ? 'DESC' : 'ASC';

  const { rows } = await pool.query(
    `${PIZZA_SELECT} ${where} ORDER BY ${SORT_COLUMNS[sort]} ${direction}, p.id`,
    values,
  );
  res.json(rows);
});

// GET /api/pizzas/:id
pizzasRouter.get('/:id', validate({ params: idParams }), async (req, res) => {
  const pizza = await findPizza(pool, req.valid.params.id);
  if (!pizza) throw new HttpError(404, 'Pizza not found');
  res.json(pizza);
});

// Everything below changes the menu, so it is for admins only.
const adminOnly = [requireAuth, requireRole('admin')];

// POST /api/pizzas
pizzasRouter.post('/', adminOnly, validate({ body: pizzaBody }), async (req, res) => {
  const { title, imageUrl, rating, categoryId, sizes, types } = req.valid.body;

  const pizza = await withTransaction(async (client) => {
    await assertCategoryExists(client, categoryId);
    const { rows } = await client.query(
      `INSERT INTO pizzas (title, price, image_url, rating, category_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [title, fromPrice(sizes), imageUrl, rating, categoryId],
    );
    await replaceOptions(client, rows[0].id, sizes, types);
    return findPizza(client, rows[0].id);
  });

  res.status(201).location(`/api/pizzas/${pizza.id}`).json(pizza);
});

// PUT /api/pizzas/:id — replaces the whole pizza.
pizzasRouter.put(
  '/:id',
  adminOnly,
  validate({ params: idParams, body: pizzaBody }),
  async (req, res) => {
    const { id } = req.valid.params;
    const { title, imageUrl, rating, categoryId, sizes, types } = req.valid.body;

    const pizza = await withTransaction(async (client) => {
      await assertCategoryExists(client, categoryId);
      const { rowCount } = await client.query(
        `UPDATE pizzas
         SET title = $1, price = $2, image_url = $3, rating = $4, category_id = $5
         WHERE id = $6`,
        [title, fromPrice(sizes), imageUrl, rating, categoryId, id],
      );
      if (rowCount === 0) throw new HttpError(404, 'Pizza not found');
      await replaceOptions(client, id, sizes, types);
      return findPizza(client, id);
    });

    res.json(pizza);
  },
);

// DELETE /api/pizzas/:id
pizzasRouter.delete('/:id', adminOnly, validate({ params: idParams }), async (req, res) => {
  const { id } = req.valid.params;

  // A pizza that appears in an order cannot be deleted (the foreign key
  // would refuse anyway); answer with a clear message instead.
  const { rows } = await pool.query(
    'SELECT EXISTS (SELECT 1 FROM order_items WHERE pizza_id = $1) AS "isOrdered"',
    [id],
  );
  if (rows[0].isOrdered) {
    throw new HttpError(409, 'This pizza is part of existing orders and cannot be deleted');
  }

  const { rowCount } = await pool.query('DELETE FROM pizzas WHERE id = $1', [id]);
  if (rowCount === 0) throw new HttpError(404, 'Pizza not found');
  res.status(204).end();
});
