import { useState } from 'react';
import type { Pizza } from '../types/pizza';
import { DOUGH_TYPES } from '../types/pizza';
import { getCartItemId } from '../types/cart';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { addItems } from '../store/slices/cartSlice';
import { formatPrice } from '../utils/format';
import './PizzaBlock.scss';

type PizzaBlockProps = {
  pizza: Pizza;
};

function PizzaBlock({ pizza }: PizzaBlockProps) {
  // Each card remembers its OWN dough and size selection.
  const [activeType, setActiveType] = useState(pizza.types[0]);
  const [activeSize, setActiveSize] = useState(pizza.sizes[0]?.size);
  // The price shown and added to the cart is the price of the chosen size.
  const activePrice = pizza.sizes.find((option) => option.size === activeSize)?.price ?? pizza.price;
  const dispatch = useAppDispatch();

  // How many of this pizza (any size or dough) are already in the cart.
  const countInCart = useAppSelector((state) =>
    state.cart.items
      .filter((item) => item.pizzaId === pizza.id)
      .reduce((sum, item) => sum + item.count, 0),
  );

  const handleAdd = () => {
    dispatch(
      addItems({
        id: getCartItemId(pizza.id, activeType, activeSize),
        pizzaId: pizza.id,
        title: pizza.title,
        price: activePrice,
        imageUrl: pizza.imageUrl,
        type: activeType,
        size: activeSize,
        count: 1,
      }),
    );
  };

  return (
    <article className="pizza-block">
      <img
        className="pizza-block__image"
        src={pizza.imageUrl}
        alt={pizza.title}
        width={200}
        height={200}
        loading="lazy"
      />
      <h4 className="pizza-block__title">{pizza.title}</h4>

      <div className="pizza-block__selector">
        <ul aria-label="Dough">
          {pizza.types.map((typeId) => (
            <li key={typeId}>
              <button
                type="button"
                className={typeId === activeType ? 'active' : ''}
                aria-pressed={typeId === activeType}
                onClick={() => setActiveType(typeId)}
              >
                {DOUGH_TYPES[typeId]}
              </button>
            </li>
          ))}
        </ul>
        <ul aria-label="Size">
          {pizza.sizes.map(({ size }) => (
            <li key={size}>
              <button
                type="button"
                className={size === activeSize ? 'active' : ''}
                aria-pressed={size === activeSize}
                onClick={() => setActiveSize(size)}
              >
                {size} cm
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="pizza-block__bottom">
        <div className="pizza-block__price">{formatPrice(activePrice)}</div>
        <button type="button" className="pizza-block__add" onClick={handleAdd}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M6 1v10M1 6h10" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <span>Add</span>
          {countInCart > 0 && <i className="pizza-block__count">{countInCart}</i>}
        </button>
      </div>
    </article>
  );
}

export default PizzaBlock;
