import { Router } from 'express';
import { pool, withTransaction } from '../db/pool.js';
import { HttpError } from '../errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParams, orderBody, orderStatusBody } from '../schemas.js';

export const ordersRouter = Router();

// Every order route needs a logged-in user.
ordersRouter.use(requireAuth);

// An order together with its items as a JSON array.
const ORDER_SELECT = `
  SELECT o.id,
         o.user_id          AS "userId",
         (SELECT name  FROM users WHERE id = o.user_id) AS "customerName",
         (SELECT email FROM users WHERE id = o.user_id) AS "customerEmail",
         o.status,
         o.total_price      AS "totalPrice",
         o.delivery_address AS address,
         o.phone,
         o.created_at       AS "createdAt",
         COALESCE(
           json_agg(
             json_build_object(
               'pizzaId',   i.pizza_id,
               'title',     p.title,
               'imageUrl',  p.image_url,
               'size',      i.size_cm,
               'type',      i.dough_type,
               'quantity',  i.quantity,
               'unitPrice', i.unit_price
             ) ORDER BY i.id
           ) FILTER (WHERE i.id IS NOT NULL),
           '[]'
         ) AS items
  FROM orders o
  LEFT JOIN order_items i ON i.order_id = o.id
  LEFT JOIN pizzas p      ON p.id = i.pizza_id`;

// Finds one order, but only if `user` is allowed to see it: customers see
// their own orders, admins see all. Someone else's order looks exactly like
// a missing one (404), so order ids cannot be probed.
async function findOrderFor(db, id, user) {
  const { rows } = await db.query(
    `${ORDER_SELECT}
     WHERE o.id = $1 AND (o.user_id = $2 OR $3)
     GROUP BY o.id`,
    [id, user.id, user.role === 'admin'],
  );
  if (rows.length === 0) throw new HttpError(404, 'Order not found');
  return rows[0];
}

// POST /api/orders — place an order from the cart.
ordersRouter.post('/', validate({ body: orderBody }), async (req, res) => {
  const { address, phone, items } = req.valid.body;

  // The same pizza + size + dough sent twice becomes one line.
  const lines = new Map();
  for (const item of items) {
    const key = `${item.pizzaId}_${item.type}_${item.size}`;
    const existing = lines.get(key);
    if (existing) existing.quantity += item.quantity;
    else lines.set(key, { ...item });
  }

  const order = await withTransaction(async (client) => {
    // Prices come from the database. The client only says WHAT it wants;
    // it is never trusted to say how much that costs.
    const pizzaIds = [...new Set(items.map((item) => item.pizzaId))];
    const { rows: pizzas } = await client.query(
      `SELECT p.id,
              (SELECT json_object_agg(size_cm, price) FROM pizza_sizes WHERE pizza_id = p.id) AS prices,
              ARRAY(SELECT dough_type FROM pizza_dough_types WHERE pizza_id = p.id) AS types
       FROM pizzas p
       WHERE p.id = ANY($1::int[])`,
      [pizzaIds],
    );
    const pizzaById = new Map(pizzas.map((pizza) => [pizza.id, pizza]));

    let totalPrice = 0;
    for (const line of lines.values()) {
      const pizza = pizzaById.get(line.pizzaId);
      if (!pizza) {
        throw new HttpError(400, `Pizza ${line.pizzaId} does not exist`);
      }
      // prices maps size (cm) to that size's price, e.g. { "26": 79000, "30": 99000 }.
      const sizePrice = pizza.prices?.[line.size];
      if (sizePrice === undefined || !pizza.types.includes(line.type)) {
        throw new HttpError(400, `Pizza ${line.pizzaId} is not offered in this size or dough type`);
      }
      if (line.quantity > 50) {
        throw new HttpError(400, `Too many of pizza ${line.pizzaId} in one order (maximum 50)`);
      }
      line.unitPrice = sizePrice;
      totalPrice += sizePrice * line.quantity;
    }

    const { rows } = await client.query(
      `INSERT INTO orders (user_id, total_price, delivery_address, phone)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [req.user.id, totalPrice, address, phone],
    );
    const orderId = rows[0].id;

    for (const line of lines.values()) {
      await client.query(
        `INSERT INTO order_items (order_id, pizza_id, size_cm, dough_type, quantity, unit_price)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [orderId, line.pizzaId, line.size, line.type, line.quantity, line.unitPrice],
      );
    }

    return findOrderFor(client, orderId, req.user);
  });

  res.status(201).location(`/api/orders/${order.id}`).json(order);
});

// GET /api/orders — own orders; an admin gets everyone's.
ordersRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `${ORDER_SELECT}
     WHERE o.user_id = $1 OR $2
     GROUP BY o.id
     ORDER BY o.created_at DESC, o.id DESC`,
    [req.user.id, req.user.role === 'admin'],
  );
  res.json(rows);
});

// GET /api/orders/:id
ordersRouter.get('/:id', validate({ params: idParams }), async (req, res) => {
  res.json(await findOrderFor(pool, req.valid.params.id, req.user));
});

// Allowed lifecycle transitions. Terminal states cannot be reopened.
const STATUS_TRANSITIONS = {
  pending: ['preparing', 'cancelled'],
  preparing: ['delivering', 'cancelled'],
  delivering: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

// PATCH /api/orders/:id/status — admin moves an order through its stages.
ordersRouter.patch(
  '/:id/status',
  requireRole('admin'),
  validate({ params: idParams, body: orderStatusBody }),
  async (req, res) => {
    const { id } = req.valid.params;
    const { status: nextStatus } = req.valid.body;
    const { rows } = await pool.query('SELECT status FROM orders WHERE id = $1', [id]);
    if (rows.length === 0) throw new HttpError(404, 'Order not found');

    const currentStatus = rows[0].status;
    if (!STATUS_TRANSITIONS[currentStatus].includes(nextStatus)) {
      throw new HttpError(409, `Cannot change order status from ${currentStatus} to ${nextStatus}`);
    }

    // Include the old status in the UPDATE to prevent two simultaneous admin
    // requests from both advancing the same order based on stale status.
    const { rowCount } = await pool.query(
      'UPDATE orders SET status = $1 WHERE id = $2 AND status = $3',
      [nextStatus, id, currentStatus],
    );
    if (rowCount === 0) throw new HttpError(409, 'Order status changed; reload and try again');
    res.json(await findOrderFor(pool, id, req.user));
  },
);

// DELETE /api/orders/:id — a customer may withdraw an order only while it
// is still pending; an admin may delete any order.
ordersRouter.delete('/:id', validate({ params: idParams }), async (req, res) => {
  const order = await findOrderFor(pool, req.valid.params.id, req.user);

  // The status is checked again inside the DELETE itself, so an order that
  // an admin starts preparing at this very moment is not deleted.
  const { rowCount } = await pool.query(
    `DELETE FROM orders WHERE id = $1 AND (status = 'pending' OR $2)`,
    [order.id, req.user.role === 'admin'],
  );
  if (rowCount === 0) {
    throw new HttpError(409, 'Only pending orders can be cancelled');
  }
  res.status(204).end();
});
