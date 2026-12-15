import type { Category, Pizza } from '../types/pizza';
import { apiRequest } from './client';

export type SortProperty = 'rating' | 'price' | 'title';

export type PizzaFilters = {
  categoryId: number | null;
  search: string;
  sort: SortProperty;
};

// Filtering, searching and sorting all happen in the database; the
// browser only builds the query string.
export function fetchPizzas({ categoryId, search, sort }: PizzaFilters): Promise<Pizza[]> {
  const params = new URLSearchParams({ sort });
  if (categoryId !== null) params.set('category', String(categoryId));
  if (search.trim()) params.set('search', search.trim());
  return apiRequest<Pizza[]>(`/api/pizzas?${params}`);
}

export function fetchPizza(id: number): Promise<Pizza> {
  return apiRequest<Pizza>(`/api/pizzas/${id}`);
}

export function fetchCategories(): Promise<Category[]> {
  return apiRequest<Category[]>('/api/categories');
}

// Admin only. The same body is used for create and update. The "from"
// price is not sent: the server takes the cheapest size.
export type PizzaInput = Omit<Pizza, 'id' | 'price'>;

export function createPizza(pizza: PizzaInput): Promise<Pizza> {
  return apiRequest<Pizza>('/api/pizzas', { method: 'POST', body: pizza });
}

export function updatePizza(id: number, pizza: PizzaInput): Promise<Pizza> {
  return apiRequest<Pizza>(`/api/pizzas/${id}`, { method: 'PUT', body: pizza });
}

export function deletePizza(id: number): Promise<void> {
  return apiRequest<void>(`/api/pizzas/${id}`, { method: 'DELETE' });
}
