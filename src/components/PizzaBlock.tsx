import { useState } from 'react';
import type { Pizza } from '../types/pizza';
import { DOUGH_TYPES } from '../types/pizza';
import { getCartItemId } from '../types/cart';
import { useAppDispatch } from '../store/hooks';
import { addItems } from '../store/slices/cartSlice';
import './PizzaBlock.scss';

type PizzaBlockProps = {
  pizza: Pizza;
};

function PizzaBlock({ pizza }: PizzaBlockProps) {
  // Each card remembers its OWN selection. Nothing outside this
  // component needs to know which size or dough is picked here, so
  // this state has no business living anywhere else.
  const [activeType, setActiveType] = useState(pizza.types[0]);
  const [activeSize, setActiveSize] = useState(pizza.sizes[0]);
  const dispatch = useAppDispatch();

  const handleAdd = () => {
    dispatch(
      addItems({
        id: getCartItemId(pizza.id, activeType, activeSize),
        title: pizza.title,
        price: pizza.price,
        imageUrl: pizza.imageUrl,
        type: activeType,
        size: activeSize,
        count: 1,
      }),
    );
  };

  return (
    <div className="pizza-block">
      <img className="pizza-block__image" src={pizza.imageUrl} alt={pizza.title} />
      <h4 className="pizza-block__title">{pizza.title}</h4>

      <div className="pizza-block__selector">
        <ul>
          {pizza.types.map((typeId) => (
            <li
              key={typeId}
              className={typeId === activeType ? 'active' : ''}
              onClick={() => setActiveType(typeId)}
            >
              {DOUGH_TYPES[typeId]}
            </li>
          ))}
        </ul>
        <ul>
          {pizza.sizes.map((size) => (
            <li
              key={size}
              className={size === activeSize ? 'active' : ''}
              onClick={() => setActiveSize(size)}
            >
              {size} см.
            </li>
          ))}
        </ul>
      </div>

      <div className="pizza-block__bottom">
        <div className="pizza-block__price">от {pizza.price} ₽</div>
        <button className="pizza-block__add" onClick={handleAdd}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M6 1v10M1 6h10"
              stroke="white"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <span>Добавить</span>
        </button>
      </div>
    </div>
  );
}

export default PizzaBlock;
