import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { removeItem, clearItems, decrementItem, incrementItem } from '../store/slices/cartSlice';
import { DOUGH_TYPES } from '../types/pizza';
import { formatPrice } from '../utils/format';
import cartIcon from '../assets/icons/cart.svg';
import trashIcon from '../assets/icons/trash.svg';
import arrowLeftIcon from '../assets/icons/grey-arrow-left.svg';
import plusIcon from '../assets/icons/plus.svg';
import emptyCartImg from '../assets/empty-cart.png';
import './CartPage.scss';

function CartPage() {
  const items = useAppSelector((state) => state.cart.items);
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const totalCount = items.reduce((sum, item) => sum + item.count, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.price * item.count, 0);

  const handleCheckout = () => {
    // Ordering needs an account; after logging in the user comes back here.
    if (user) navigate('/checkout');
    else navigate('/login', { state: { from: '/checkout' } });
  };

  const handleClear = () => {
    if (window.confirm('Remove all pizzas from the cart?')) dispatch(clearItems());
  };

  if (items.length === 0) {
    return (
      <div className="content cart-empty">
        <h2>Your cart is empty 😕</h2>
        <p>
          You have not added any pizza yet.
          <br />
          Go back to the menu to choose one.
        </p>
        <img src={emptyCartImg} alt="" />
        <Link to="/" className="cart-empty__back">
          Back to the menu
        </Link>
      </div>
    );
  }

  return (
    <div className="content">
      <div className="cart-top">
        <h2>
          <img src={cartIcon} alt="" /> Cart
        </h2>
        <button type="button" className="cart-clear" onClick={handleClear}>
          <img src={trashIcon} alt="" />
          <span>Clear cart</span>
        </button>
      </div>

      <div className="cart-list">
        {items.map((item) => (
          <div className="cart-item" key={item.id}>
            <img className="cart-item__img" src={item.imageUrl} alt="" />
            <div className="cart-item__info">
              <h3>{item.title}</h3>
              <p>
                {DOUGH_TYPES[item.type]} dough, {item.size} cm
              </p>
            </div>
            <div className="cart-item__count">
              <button
                type="button"
                className="circle-btn"
                onClick={() => dispatch(decrementItem(item.id))}
                aria-label={`One less ${item.title}`}
              >
                −
              </button>
              <b>{item.count}</b>
              <button
                type="button"
                className="circle-btn"
                onClick={() => dispatch(incrementItem(item.id))}
                aria-label={`One more ${item.title}`}
                disabled={item.count >= 50}
              >
                <img src={plusIcon} alt="" />
              </button>
            </div>
            <div className="cart-item__price">
              <b>{formatPrice(item.price * item.count)}</b>
            </div>
            <button
              type="button"
              className="circle-btn cart-item__remove"
              onClick={() => dispatch(removeItem(item.id))}
              aria-label={`Remove ${item.title}`}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="cart-bottom">
        <div className="cart-bottom__details">
          <span>
            Pizzas: <b>{totalCount}</b>
          </span>
          <span>
            Total: <b className="cart-bottom__sum">{formatPrice(totalPrice)}</b>
          </span>
        </div>
        <div className="cart-bottom__buttons">
          <Link to="/" className="button-outline">
            <img src={arrowLeftIcon} alt="" />
            <span>Back to the menu</span>
          </Link>
          <button type="button" className="button-pay" onClick={handleCheckout}>
            {user ? 'Checkout' : 'Log in to order'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CartPage;
