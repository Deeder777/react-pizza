import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import FormField from '../components/FormField';
import { createOrder } from '../api/orders';
import { ApiError } from '../api/client';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearItems } from '../store/slices/cartSlice';
import { DOUGH_TYPES } from '../types/pizza';
import { formatPrice } from '../utils/format';
import { checkAddress, checkPhone, isValid, serverFieldErrors, type Errors } from '../utils/validation';

type CheckoutForm = { address: string; phone: string };

function validateCheckout(form: CheckoutForm): Errors<CheckoutForm> {
  return { address: checkAddress(form.address), phone: checkPhone(form.phone) };
}

function CheckoutPage() {
  const items = useAppSelector((state) => state.cart.items);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<CheckoutForm>({ address: '', phone: '' });
  const [errors, setErrors] = useState<Errors<CheckoutForm>>({});
  const [submitted, setSubmitted] = useState(false);

  const order = useMutation({
    mutationFn: createOrder,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      dispatch(clearItems());
      navigate('/orders', { state: { placedOrderId: created.id } });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 400) {
        setErrors(serverFieldErrors<CheckoutForm>(error.details));
      }
    },
  });

  // Nothing to order (e.g. the page was opened directly): back to the cart.
  // Only while no order has been sent: after a successful order the cart is
  // emptied on purpose and we are on our way to /orders.
  if (items.length === 0 && order.isIdle) return <Navigate to="/cart" replace />;

  const total = items.reduce((sum, item) => sum + item.price * item.count, 0);

  const handleChange = (field: keyof CheckoutForm, value: string) => {
    const next = { ...form, [field]: value };
    setForm(next);
    // After the first submit, re-check as the user types.
    if (submitted) setErrors(validateCheckout(next));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    const found = validateCheckout(form);
    setErrors(found);
    if (!isValid(found)) return;

    order.mutate({
      address: form.address.trim(),
      phone: form.phone.trim(),
      // Only WHAT is ordered is sent. The server works out the prices itself.
      items: items.map((item) => ({
        pizzaId: item.pizzaId,
        size: item.size,
        type: item.type,
        quantity: item.count,
      })),
    });
  };

  return (
    <div className="content">
      <h2 className="page-title">Checkout</h2>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <form className="card space-y-5" onSubmit={handleSubmit} noValidate>
          <h3 className="text-lg font-bold">Delivery details</h3>
          <FormField
            label="Delivery address"
            name="address"
            autoComplete="street-address"
            placeholder="Tashkent, Amir Temur street 1, apt 5"
            value={form.address}
            error={errors.address}
            onChange={(event) => handleChange('address', event.target.value)}
          />
          <FormField
            label="Phone number"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+998 90 123-45-67"
            value={form.phone}
            error={errors.phone}
            onChange={(event) => handleChange('phone', event.target.value)}
          />
          <p className="text-sm text-gray-text">Payment is made in cash or by card to the courier on delivery.</p>

          {order.isError && !(order.error instanceof ApiError && order.error.status === 400 && order.error.details.length) && (
            <p className="alert-error" role="alert">
              {order.error.message}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <Link to="/cart" className="btn-outline">
              Back to cart
            </Link>
            <button type="submit" className="btn-primary" disabled={order.isPending}>
              {order.isPending ? 'Placing order…' : `Place order · ${formatPrice(total)}`}
            </button>
          </div>
        </form>

        <aside className="card h-fit">
          <h3 className="mb-4 text-lg font-bold">Your order</h3>
          <ul className="divide-y divide-gray-200">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-3">
                <img src={item.imageUrl} alt="" className="h-12 w-12 object-contain" />
                <div className="flex-1 text-sm">
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-gray-text">
                    {DOUGH_TYPES[item.type]}, {item.size} cm × {item.count}
                  </p>
                </div>
                <span className="text-sm font-semibold whitespace-nowrap">{formatPrice(item.price * item.count)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t border-gray-200 pt-4 font-bold">
            <span>Total</span>
            <span className="text-orange">{formatPrice(total)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default CheckoutPage;
