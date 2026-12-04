import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { pool, withTransaction } from './pool.js';

// The categories offered in the menu filter.
const CATEGORIES = ['Meat', 'Vegetarian', 'Grill', 'Spicy', 'Calzone'];

// Starting menu. Prices are whole Uzbek so'm (UZS); images live in the
// frontend's public/pizzas folder.
const PIZZAS = [
  { title: 'Cheeseburger Pizza', price: 79000, imageUrl: '/pizzas/cheeseburger.png', sizes: [26, 30, 40], types: [0, 1], category: 'Meat', rating: 8 },
  { title: 'Four Cheese', price: 49000, imageUrl: '/pizzas/cheese.png', sizes: [26, 30], types: [0, 1], category: 'Vegetarian', rating: 6 },
  { title: 'Mexican', price: 89000, imageUrl: '/pizzas/mexican.png', sizes: [26, 30, 40], types: [1], category: 'Spicy', rating: 7 },
  { title: 'Asian Shrimp', price: 95000, imageUrl: '/pizzas/shrimp.png', sizes: [26, 30, 40], types: [0, 1], category: 'Meat', rating: 9 },
  { title: 'Cheesy Chicken', price: 77000, imageUrl: '/pizzas/chicken.png', sizes: [26, 30, 40], types: [0, 1], category: 'Grill', rating: 5 },
];

// Fills an empty database with categories, pizzas and one admin account.
// Running it again changes nothing: existing rows are left alone.
export async function seed() {
  await withTransaction(async (client) => {
    for (const name of CATEGORIES) {
      await client.query(
        'INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING',
        [name],
      );
    }

    const { rows } = await client.query('SELECT EXISTS (SELECT 1 FROM pizzas) AS "hasPizzas"');
    if (!rows[0].hasPizzas) {
      for (const pizza of PIZZAS) {
        const inserted = await client.query(
          `INSERT INTO pizzas (title, price, image_url, rating, category_id)
           VALUES ($1, $2, $3, $4, (SELECT id FROM categories WHERE name = $5))
           RETURNING id`,
          [pizza.title, pizza.price, pizza.imageUrl, pizza.rating, pizza.category],
        );
        const pizzaId = inserted.rows[0].id;
        await client.query(
          'INSERT INTO pizza_sizes (pizza_id, size_cm) SELECT $1, unnest($2::smallint[])',
          [pizzaId, pizza.sizes],
        );
        await client.query(
          'INSERT INTO pizza_dough_types (pizza_id, dough_type) SELECT $1, unnest($2::smallint[])',
          [pizzaId, pizza.types],
        );
      }
    }

    // The admin account comes from environment variables so that no
    // password is ever written in the source code. They are the source of
    // truth: on every seed (every deploy) the account gets exactly this
    // password and the admin role, so changing ADMIN_PASSWORD on the hosting
    // platform and redeploying resets it.
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (email && password) {
      const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
      await client.query(
        `INSERT INTO users (email, password_hash, name, role)
         VALUES ($1, $2, 'Admin', 'admin')
         ON CONFLICT (email) DO UPDATE
           SET password_hash = EXCLUDED.password_hash, role = 'admin'`,
        [email, passwordHash],
      );
    }
  });
}

// Run directly: `npm run db:seed`
if (import.meta.main) {
  await seed();
  console.log('Seed data is in place.');
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL?.trim() || !ADMIN_PASSWORD) {
    console.log('No admin created: set ADMIN_EMAIL and ADMIN_PASSWORD and run again.');
  } else {
    // The password itself is never printed, only facts that help debugging.
    console.log(`Admin account ready: ${ADMIN_EMAIL.trim().toLowerCase()} (password: ${ADMIN_PASSWORD.length} characters)`);
    if (ADMIN_PASSWORD !== ADMIN_PASSWORD.trim()) {
      console.log('Warning: ADMIN_PASSWORD starts or ends with a space. That space is part of the password.');
    }
  }
  await pool.end();
}
