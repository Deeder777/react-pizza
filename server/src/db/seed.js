import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { pool, withTransaction } from './pool.js';

// Same order as CATEGORIES in the frontend (src/types/pizza.ts).
const CATEGORIES = ['Мясные', 'Вегетарианская', 'Гриль', 'Острые', 'Закрытые'];

// Same data as the frontend's public/pizzas.json.
const PIZZAS = [
  { title: 'Чизбургер-пицца', price: 395, imageUrl: '/pizzas/cheeseburger.png', sizes: [26, 30, 40], types: [0, 1], category: 'Мясные', rating: 8 },
  { title: 'Сырная', price: 245, imageUrl: '/pizzas/cheese.png', sizes: [26, 30], types: [0, 1], category: 'Вегетарианская', rating: 6 },
  { title: 'Мексиканская', price: 445, imageUrl: '/pizzas/mexican.png', sizes: [26, 30, 40], types: [1], category: 'Острые', rating: 7 },
  { title: 'Креветки по-азиатски', price: 450, imageUrl: '/pizzas/shrimp.png', sizes: [26, 30, 40], types: [0, 1], category: 'Мясные', rating: 9 },
  { title: 'Сырный цыпленок', price: 385, imageUrl: '/pizzas/chicken.png', sizes: [26, 30, 40], types: [0, 1], category: 'Мясные', rating: 5 },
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
    // password is ever written in the source code.
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (ADMIN_EMAIL && ADMIN_PASSWORD) {
      const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, config.bcryptRounds);
      await client.query(
        `INSERT INTO users (email, password_hash, name, role)
         VALUES ($1, $2, 'Admin', 'admin')
         ON CONFLICT (email) DO NOTHING`,
        [ADMIN_EMAIL.toLowerCase(), passwordHash],
      );
    }
  });
}

// Run directly: `npm run db:seed`
if (import.meta.main) {
  await seed();
  console.log('Seed data is in place.');
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    console.log('No admin created: set ADMIN_EMAIL and ADMIN_PASSWORD in .env and run again.');
  }
  await pool.end();
}
