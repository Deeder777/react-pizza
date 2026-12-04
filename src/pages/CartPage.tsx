import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { removeItem, clearItems, decrementItem, incrementItem } from '../store/slices/cartSlice';
import { DOUGH_TYPES } from '../types/pizza';
import cartIcon from '../assets/icons/cart.svg';
import trashIcon from '../assets/icons/trash.svg';
import arrowLeftIcon from '../assets/icons/grey-arrow-left.svg';
import plusIcon from '../assets/icons/plus.svg';
import emptyCartImg from '../assets/empty-cart.png';
import './CartPage.scss';

function CartPage() {
  const items = useAppSelector((state) => state.cart.items);
  const dispatch = useAppDispatch();

  const totalCount = items.reduce((sum, item) => sum + item.count, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.price * item.count, 0);

  if (items.length === 0) {
    return (
      <div className="content cart-empty">
        <h2>Корзина пустая 😕</h2>
        <p>
          Вероятней всего, вы не заказывали ещё пиццу.
          <br />
          Для того, чтобы заказать пиццу, перейди на главную страницу.
        </p>
        <img src={emptyCartImg} alt="Корзина пуста" />
        <Link to="/" className="cart-empty__back">
          Вернуться назад
        </Link>
      </div>
    );
  }

  return (
    <div className="content">
      <div className="cart-top">
        <h2>
          <img src={cartIcon} alt="" /> Корзина
        </h2>
        <button className="cart-clear" onClick={() => dispatch(clearItems())}>
          <img src={trashIcon} alt="" />
          <span>Очистить корзину</span>
        </button>
      </div>

      <div className="cart-list">
        {items.map((item) => (
          <div className="cart-item" key={item.id}>
            <img className="cart-item__img" src={item.imageUrl} alt={item.title} />
            <div className="cart-item__info">
              <h3>{item.title}</h3>
              <p>
                {DOUGH_TYPES[item.type]} тесто, {item.size} см.
              </p>
            </div>
            <div className="cart-item__count">
              <button
                className="circle-btn"
                onClick={() => dispatch(decrementItem(item.id))}
                aria-label="Убрать одну"
              >
                −
              </button>
              <b>{item.count}</b>
              <button
                className="circle-btn"
                onClick={() => dispatch(incrementItem(item.id))}
                aria-label="Добавить одну"
              >
                <img src={plusIcon} alt="" />
              </button>
            </div>
            <div className="cart-item__price">
              <b>{item.price * item.count} ₽</b>
            </div>
            <button
              className="circle-btn cart-item__remove"
              onClick={() => dispatch(removeItem(item.id))}
              aria-label="Удалить"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="cart-bottom">
        <div className="cart-bottom__details">
          <span>
            Всего пицц: <b>{totalCount} шт.</b>
          </span>
          <span>
            Сумма заказа: <b className="cart-bottom__sum">{totalPrice} ₽</b>
          </span>
        </div>
        <div className="cart-bottom__buttons">
          <Link to="/" className="button-outline">
            <img src={arrowLeftIcon} alt="" />
            <span>Вернуться назад</span>
          </Link>
          {/* No real checkout flow exists yet — this is a stub for now. */}
          <button className="button-pay">Оплатить сейчас</button>
        </div>
      </div>
    </div>
  );
}

export default CartPage;
