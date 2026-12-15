import { z } from 'zod';

// Validation rules for everything a client can send. Each route names the
// schema it expects; see middleware/validate.js.

// Route and query parameters arrive as strings, so ids are coerced.
const id = z.coerce.number().int().positive();

export const idParams = z.object({ id });

// --- auth -----------------------------------------------------------

const email = z.email().max(254).transform((value) => value.toLowerCase());
const name = z.string().trim().min(1).max(100);

export const registerBody = z.object({
  email,
  name,
  // bcrypt ignores everything past 72 bytes, so longer passwords are refused.
  password: z
    .string()
    .min(8)
    .max(72)
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 bytes')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

export const loginBody = z.object({
  email,
  password: z.string().min(1).max(72),
});

export const updateProfileBody = z.object({ name });

// --- pizzas ---------------------------------------------------------

export const pizzaListQuery = z.object({
  category: id.optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(['rating', 'price', 'title']).default('rating'),
  order: z.enum(['asc', 'desc']).optional(),
});

// Each size carries its own price. The pizza's "from" price is not sent:
// the server works it out as the cheapest size.
const pizzaSize = z.object({
  size: z.number().int().min(10).max(100),
  price: z.number().int().positive().max(1_000_000),
});

export const pizzaBody = z.object({
  title: z.string().trim().min(1).max(100),
  imageUrl: z.string().trim().min(1).max(500),
  rating: z.number().int().min(0).max(10).default(0),
  categoryId: z.number().int().positive(),
  sizes: z
    .array(pizzaSize)
    .min(1)
    .max(10)
    .refine(
      (sizes) => new Set(sizes.map((entry) => entry.size)).size === sizes.length,
      'Each size can be listed only once',
    ),
  types: z.array(z.union([z.literal(0), z.literal(1)])).min(1).max(2),
});

// --- orders ---------------------------------------------------------

export const ORDER_STATUSES = ['pending', 'preparing', 'delivering', 'completed', 'cancelled'];

export const orderBody = z.object({
  address: z.string().trim().min(5).max(300),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/, 'Invalid phone number'),
  items: z
    .array(
      z.object({
        pizzaId: z.number().int().positive(),
        size: z.number().int().positive(),
        type: z.union([z.literal(0), z.literal(1)]),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1)
    .max(50),
});

export const orderStatusBody = z.object({
  status: z.enum(ORDER_STATUSES),
});
