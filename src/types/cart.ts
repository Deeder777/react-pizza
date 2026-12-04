export type CartItem = {
  id: string;
  title: string;
  price: number;
  imageUrl: string;
  type: number;
  size: number;
  count: number;
};

// A cart line is identified by pizza + dough + size, so the same pizza
// at a different size becomes a separate line.
export function getCartItemId(pizzaId: string, type: number, size: number): string {
  return `${pizzaId}_${type}_${size}`;
}
