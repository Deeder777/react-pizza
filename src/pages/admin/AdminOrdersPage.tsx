import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import OrderCard from '../../components/OrderCard';
import { cancelOrder, fetchOrders, updateOrderStatus } from '../../api/orders';
import { ORDER_STATUSES, STATUS_TRANSITIONS, type OrderStatus } from '../../types/order';
import { useAppSelector } from '../../store/hooks';

// Every customer's orders. The admin moves each one through its stages.
function AdminOrdersPage() {
  const user = useAppSelector((state) => state.auth.user);
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');

  const orders = useQuery({ queryKey: ['orders', user?.id], queryFn: fetchOrders });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['orders'] });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: OrderStatus }) => updateOrderStatus(id, status),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: cancelOrder, onSuccess: refresh });

  const visible = orders.data?.filter((order) => statusFilter === 'all' || order.status === statusFilter) ?? [];
  const error = setStatus.error ?? remove.error;

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-gray-text">Show</span>
          <select
            className="input w-auto py-2"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as OrderStatus | 'all')}
          >
            <option value="all">all orders</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        <span className="text-sm text-gray-text">{orders.data && `${visible.length} of ${orders.data.length}`}</span>
      </div>

      {error && (
        <p className="alert-error mb-4" role="alert">
          {error.message}
        </p>
      )}
      {orders.isPending && <p className="text-gray-text">Loading…</p>}
      {orders.isError && <p className="alert-error">{orders.error.message}</p>}
      {orders.isSuccess && visible.length === 0 && <p className="py-10 text-center text-gray-text">No orders here.</p>}

      <div className="space-y-5">
        {visible.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            showCustomer
            actions={
              <>
                <label className="flex items-center gap-2 text-sm">
                  <span className="text-gray-text">Status</span>
                  <select
                    className="input w-auto py-2"
                    value={order.status}
                    disabled={setStatus.isPending}
                    onChange={(event) =>
                      setStatus.mutate({ id: order.id, status: event.target.value as OrderStatus })
                    }
                  >
                    {([order.status, ...STATUS_TRANSITIONS[order.status]] as OrderStatus[]).map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="btn-danger btn-sm"
                  disabled={remove.isPending}
                  onClick={() => window.confirm(`Delete order #${order.id} permanently?`) && remove.mutate(order.id)}
                >
                  Delete
                </button>
              </>
            }
          />
        ))}
      </div>
    </section>
  );
}

export default AdminOrdersPage;
