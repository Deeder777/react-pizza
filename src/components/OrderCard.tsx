import type { ReactNode } from 'react';
import type { Order } from '../types/order';
import { DOUGH_TYPES } from '../types/pizza';
import { formatDate, formatPrice } from '../utils/format';
import StatusBadge from './StatusBadge';

type OrderCardProps = {
  order: Order;
  showCustomer?: boolean;
  actions?: ReactNode;
};

// One order with its pizzas. Used on "My orders" and in the admin panel.
function OrderCard({ order, showCustomer = false, actions }: OrderCardProps) {
  return (
    <article className="card">
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <h3 className="text-lg font-bold">Order #{order.id}</h3>
        <StatusBadge status={order.status} />
        <span className="ml-auto text-sm text-gray-text">{formatDate(order.createdAt)}</span>
      </header>

      {showCustomer && (
        <p className="mb-2 text-sm">
          <span className="text-gray-text">Customer:</span> {order.customerName} ({order.customerEmail})
        </p>
      )}
      <p className="mb-4 text-sm">
        <span className="text-gray-text">Deliver to:</span> {order.address} · {order.phone}
      </p>

      <ul className="divide-y divide-gray-100 border-y border-gray-100">
        {order.items.map((item) => (
          <li key={`${item.pizzaId}_${item.type}_${item.size}`} className="flex items-center gap-3 py-2">
            <img src={item.imageUrl} alt="" className="h-10 w-10 object-contain" loading="lazy" />
            <span className="flex-1 text-sm">
              <b>{item.title}</b>
              <span className="text-gray-text">
                {' '}
                · {DOUGH_TYPES[item.type]}, {item.size} cm × {item.quantity}
              </span>
            </span>
            <span className="text-sm whitespace-nowrap">{formatPrice(item.unitPrice * item.quantity)}</span>
          </li>
        ))}
      </ul>

      <footer className="mt-4 flex flex-wrap items-center gap-3">
        <span className="font-bold">
          Total: <span className="text-orange">{formatPrice(order.totalPrice)}</span>
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">{actions}</div>
      </footer>
    </article>
  );
}

export default OrderCard;
