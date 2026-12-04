import { Link, useLocation } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import OrderCard from '../components/OrderCard';
import { cancelOrder, fetchOrders } from '../api/orders';
import { useAppSelector } from '../store/hooks';

function OrdersPage() {
  const user = useAppSelector((state) => state.auth.user);
  const location = useLocation();
  const placedOrderId: number | undefined = location.state?.placedOrderId;
  const queryClient = useQueryClient();

  const orders = useQuery({ queryKey: ['orders', user?.id], queryFn: fetchOrders });

  const cancel = useMutation({
    mutationFn: cancelOrder,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  });

  const handleCancel = (id: number) => {
    if (window.confirm(`Cancel order #${id}? This cannot be undone.`)) cancel.mutate(id);
  };

  // An admin's GET /api/orders returns everybody's orders; this page shows only their own.
  const myOrders = orders.data?.filter((order) => order.userId === user?.id) ?? [];

  return (
    <div className="content">
      <h2 className="page-title">My orders</h2>

      {placedOrderId && myOrders.some((order) => order.id === placedOrderId) && (
        <p className="alert-success mb-6" role="status">
          Thank you! Order #{placedOrderId} has been placed. We will start preparing it shortly.
        </p>
      )}
      {cancel.isError && (
        <p className="alert-error mb-6" role="alert">
          {cancel.error.message}
        </p>
      )}

      {orders.isPending && <p className="text-gray-text">Loading your orders…</p>}
      {orders.isError && <p className="alert-error">Could not load orders: {orders.error.message}</p>}

      {orders.isSuccess && myOrders.length === 0 && (
        <div className="py-16 text-center">
          <p className="mb-6 text-gray-text">You have not placed any orders yet.</p>
          <Link to="/" className="btn-primary">
            Choose a pizza
          </Link>
        </div>
      )}

      <div className="space-y-5">
        {myOrders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            actions={
              order.status === 'pending' && (
                <button
                  type="button"
                  className="btn-danger btn-sm"
                  disabled={cancel.isPending && cancel.variables === order.id}
                  onClick={() => handleCancel(order.id)}
                >
                  Cancel order
                </button>
              )
            }
          />
        ))}
      </div>
    </div>
  );
}

export default OrdersPage;
