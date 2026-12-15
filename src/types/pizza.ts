// One size of a pizza and what it costs.
export type PizzaSize = {
  size: number; // centimetres, e.g. 26
  price: number; // whole UZS
};

// One pizza exactly as GET /api/pizzas returns it.
export type Pizza = {
  id: number;
  title: string;
  price: number; // cheapest size in whole UZS, shown as "from ..."
  imageUrl: string;
  rating: number; // 0-10, used for "sort by popularity"
  categoryId: number;
  // Not every pizza offers every size/dough combo, so these are arrays.
  sizes: PizzaSize[]; // sorted by size, each with its own price
  types: number[]; // dough codes, see DOUGH_TYPES
};

export type Category = {
  id: number;
  name: string;
};

// The API stores the dough as a number (0 or 1). Only the UI turns that
// number into words, and it does so in this one place.
export const DOUGH_TYPES = ['thin', 'traditional'];

// The sizes and dough codes the admin form offers.
export const SIZE_OPTIONS = [20, 26, 30, 35, 40];

// Pizza pictures that ship with the site (public/pizzas).
export const BUILT_IN_IMAGES = [
  '/pizzas/cheeseburger.png',
  '/pizzas/cheese.png',
  '/pizzas/mexican.png',
  '/pizzas/shrimp.png',
  '/pizzas/chicken.png',
];
