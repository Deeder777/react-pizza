import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Categories from '../components/Categories';
import Sort, { type SortProperty } from '../components/Sort';
import PizzaBlock from '../components/PizzaBlock';
import { fetchPizzas } from '../api/pizzas';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setActiveCategory } from '../store/slices/categorySlice';

function Home() {
  const categoryIndex = useAppSelector((state) => state.category.activeCategory);
  const dispatch = useAppDispatch();
  const [sortProperty, setSortProperty] = useState<SortProperty>('rating');

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['pizzas'],
    queryFn: fetchPizzas,
  });

  const visiblePizzas = useMemo(() => {
    if (!data) return [];

    let result = [...data];

    if (categoryIndex !== 0) {
      result = result.filter((pizza) => pizza.category === categoryIndex - 1);
    }

    switch (sortProperty) {
      case 'price':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'title':
        result.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'rating':
      default:
        break;
    }

    return result;
  }, [categoryIndex, data, sortProperty]);

  return (
    <div className="content">
      <div className="content__top">
        <Categories
          value={categoryIndex}
          onChangeCategory={(index) => dispatch(setActiveCategory(index))}
        />
        <Sort value={sortProperty} onChangeSort={setSortProperty} />
      </div>

      <h2 className="content__title">Все пиццы</h2>

      {isPending && <p>Загрузка пицц…</p>}

      {isError && (
        <div>
          <p>Не удалось загрузить пиццы 😕 ({error.message})</p>
          <button onClick={() => refetch()}>Попробовать ещё раз</button>
        </div>
      )}

      {visiblePizzas.length > 0 && (
        <div className="content__items">
          {visiblePizzas.map((pizza) => (
            <PizzaBlock key={pizza.id} pizza={pizza} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Home;
