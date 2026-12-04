import { Link } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import { formatPrice } from '../utils/format';
import './CartButton.scss';

function CartButton() {
  const totalCount = useAppSelector((state) =>
    state.cart.items.reduce((sum, item) => sum + item.count, 0),
  );
  const totalPrice = useAppSelector((state) =>
    state.cart.items.reduce((sum, item) => sum + item.price * item.count, 0),
  );

  return (
    <Link to="/cart" className="cart-button" aria-label={`Cart: ${totalCount} items, ${formatPrice(totalPrice)}`}>
      <span className="cart-button__sum">{formatPrice(totalPrice)}</span>
      <span className="cart-button__divider" />
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path
          d="M6.33 16.33a1.33 1.33 0 1 0 0-2.66 1.33 1.33 0 0 0 0 2.66ZM14.33 16.33a1.33 1.33 0 1 0 0-2.66 1.33 1.33 0 0 0 0 2.66ZM1.03 1.03H3.7l1.79 8.94c.06.3.23.58.47.78.25.19.55.3.86.29h6.48c.31 0 .61-.1.86-.3.24-.19.41-.47.47-.77l1.07-5.6H4.37"
          stroke="white"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>{totalCount}</span>
    </Link>
  );
}

export default CartButton;
