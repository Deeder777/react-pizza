import type { NewOrder, Order, OrderStatus } from '../types/order';
import { apiRequest } from './client';

// A customer gets their own orders; an admin gets everyone's.
export function fetchOrders(): Promise<Order[]> {
  return apiRequest<Order[]>('/api/orders');
}

export function createOrder(order: NewOrder): Promise<Order> {
  return apiRequest<Order>('/api/orders', { method: 'POST', body: order });
}

export function cancelOrder(id: number): Promise<void> {
  return apiRequest<void>(`/api/orders/${id}`, { method: 'DELETE' });
}

export function updateOrderStatus(id: number, status: OrderStatus): Promise<Order> {
  return apiRequest<Order>(`/api/orders/${id}/status`, { method: 'PATCH', body: { status } });
}
