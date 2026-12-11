export const ORDER_STATUSES = ['pending', 'preparing', 'delivering', 'completed', 'cancelled'] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

// Keep the admin controls in sync with the server's order lifecycle rules.
export const STATUS_TRANSITIONS = {
  pending: ['preparing', 'cancelled'],
  preparing: ['delivering', 'cancelled'],
  delivering: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
} as const satisfies Record<OrderStatus, readonly OrderStatus[]>;

export type OrderItem = {
  pizzaId: number;
  title: string;
  imageUrl: string;
  size: number;
  type: number;
  quantity: number;
  unitPrice: number; // price at the moment of ordering
};

export type Order = {
  id: number;
  userId: number;
  customerName: string;
  customerEmail: string;
  status: OrderStatus;
  totalPrice: number;
  address: string;
  phone: string;
  createdAt: string;
  items: OrderItem[];
};

// The body of POST /api/orders. Prices are NOT sent: the server looks them up.
export type NewOrder = {
  address: string;
  phone: string;
  items: { pizzaId: number; size: number; type: number; quantity: number }[];
};
