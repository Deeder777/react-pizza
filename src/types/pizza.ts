// The shape of one pizza, as it will eventually arrive from a real API.
// We define this BEFORE writing any component. Decide what the data
// looks like first, then build UI that consumes it — not the other way round.
export type Pizza = {
  id: string;
  title: string;
  price: number;
  imageUrl: string;
  // Not every pizza offers every size/dough combo, so these are arrays,
  // not two fixed fields. A pizza might only come in one size.
  sizes: number[]; // e.g. [26, 30, 40] — centimeters
  types: number[]; // e.g. [0, 1] — indices, see DOUGH_TYPES below
  category: number; // index into CATEGORIES, used for filtering in Lesson 3
};

// The design shows two dough options. The API (and our data) stores which
// ones a pizza supports as plain numbers — 0 or 1 — not the Russian words.
// This is completely normal: numeric codes are cheaper to send over a
// network than strings, and the UI is the only place that needs to turn
// a 0 into "тонкое". Keep that translation in exactly one place.
export const DOUGH_TYPES = ['тонкое', 'традиционное'];

// From the Figma file's category pills. Index 0 here is intentionally
// "Мясные", not "Все" — "Все" means "no filter applied", it isn't a
// category a pizza actually belongs to. We wire this up in Lesson 3.
export const CATEGORIES = ['Мясные', 'Вегетарианская', 'Гриль', 'Острые', 'Закрытые'];
