-- Database schema for the pizza shop.
-- Safe to run repeatedly: every statement uses IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email         TEXT        NOT NULL UNIQUE,
  password_hash TEXT        NOT NULL,
  name          TEXT        NOT NULL,
  role          TEXT        NOT NULL DEFAULT 'customer'
                CHECK (role IN ('customer', 'admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS pizzas (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title       TEXT    NOT NULL,
  price       INTEGER NOT NULL CHECK (price > 0),
  image_url   TEXT    NOT NULL,
  rating      INTEGER NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 10),
  category_id INTEGER NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- A pizza is offered in several sizes and dough types. Storing them as
-- rows (instead of an array column) keeps the schema in first normal form.
-- Each size has its own price: the price depends on the pizza AND the size.
-- pizzas.price above is kept as the cheapest size ("from ..." on the menu).
CREATE TABLE IF NOT EXISTS pizza_sizes (
  pizza_id INTEGER  NOT NULL REFERENCES pizzas (id) ON DELETE CASCADE,
  size_cm  SMALLINT NOT NULL CHECK (size_cm > 0),
  price    INTEGER  NOT NULL CHECK (price > 0),
  PRIMARY KEY (pizza_id, size_cm)
);

-- Upgrade for databases created before sizes had their own price.
-- CREATE TABLE IF NOT EXISTS does not change an existing table, so the column
-- is added here, filled from the pizza's base price, then made required.
-- Every statement is safe to run again.
ALTER TABLE pizza_sizes ADD COLUMN IF NOT EXISTS price INTEGER CHECK (price > 0);
UPDATE pizza_sizes s
SET price = ROUND(p.price * CASE
                              WHEN s.size_cm <= 20 THEN 0.8
                              WHEN s.size_cm <= 26 THEN 1.0
                              WHEN s.size_cm <= 30 THEN 1.25
                              WHEN s.size_cm <= 35 THEN 1.45
                              ELSE 1.6
                            END / 1000) * 1000
FROM pizzas p
WHERE p.id = s.pizza_id AND s.price IS NULL;
ALTER TABLE pizza_sizes ALTER COLUMN price SET NOT NULL;

-- dough_type: 0 = thin, 1 = traditional (same codes as the frontend).
CREATE TABLE IF NOT EXISTS pizza_dough_types (
  pizza_id   INTEGER  NOT NULL REFERENCES pizzas (id) ON DELETE CASCADE,
  dough_type SMALLINT NOT NULL CHECK (dough_type IN (0, 1)),
  PRIMARY KEY (pizza_id, dough_type)
);

CREATE TABLE IF NOT EXISTS orders (
  id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  status           TEXT    NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'preparing', 'delivering', 'completed', 'cancelled')),
  total_price      INTEGER NOT NULL CHECK (total_price >= 0),
  delivery_address TEXT    NOT NULL,
  phone            TEXT    NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- unit_price is copied from the pizza at the moment of ordering, so a later
-- price change does not rewrite the history of old orders.
CREATE TABLE IF NOT EXISTS order_items (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id   INTEGER  NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  pizza_id   INTEGER  NOT NULL REFERENCES pizzas (id) ON DELETE RESTRICT,
  size_cm    SMALLINT NOT NULL,
  dough_type SMALLINT NOT NULL,
  quantity   INTEGER  NOT NULL CHECK (quantity BETWEEN 1 AND 50),
  unit_price INTEGER  NOT NULL CHECK (unit_price > 0),
  UNIQUE (order_id, pizza_id, size_cm, dough_type)
);

CREATE INDEX IF NOT EXISTS pizzas_category_id_idx ON pizzas (category_id);
CREATE INDEX IF NOT EXISTS orders_user_id_idx ON orders (user_id);
CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items (order_id);
CREATE INDEX IF NOT EXISTS order_items_pizza_id_idx ON order_items (pizza_id);
