import { useCallback } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Categories from '../components/Categories';
import Sort from '../components/Sort';
import Search from '../components/Search';
import PizzaBlock from '../components/PizzaBlock';
import { fetchCategories, fetchPizzas } from '../api/pizzas';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setCategory, setSearch, setSort } from '../store/slices/filterSlice';

function Home() {
  const filters = useAppSelector((state) => state.filter);
  const dispatch = useAppDispatch();

  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: 10 * 60 * 1000, // categories almost never change
  });

  // The filters are part of the query key: every combination is cached
  // separately, and changing a filter fetches the matching list from the API.
  const pizzas = useQuery({
    queryKey: ['pizzas', filters],
    queryFn: () => fetchPizzas(filters),
    // Keep showing the old list while the new one loads (no flicker).
    placeholderData: keepPreviousData,
  });

  const handleSearch = useCallback((text: string) => dispatch(setSearch(text)), [dispatch]);

  const activeCategory = categories.data?.find((category) => category.id === filters.categoryId);
  const title = filters.search.trim()
    ? `Results for “${filters.search.trim()}”`
    : `${activeCategory?.name ?? 'All'} pizzas`;

  return (
    <div className="content">
      <div className="content__top">
        <Categories
          categories={categories.data ?? []}
          value={filters.categoryId}
          onChangeCategory={(id) => dispatch(setCategory(id))}
        />
        <Sort value={filters.sort} onChangeSort={(sort) => dispatch(setSort(sort))} />
      </div>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-extrabold">{title}</h2>
        <Search value={filters.search} onSearch={handleSearch} />
      </div>

      {pizzas.isPending && (
        <div className="content__items" aria-busy="true" aria-label="Loading pizzas">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="flex animate-pulse flex-col items-center gap-4">
              <div className="h-[200px] w-[200px] rounded-full bg-gray-line" />
              <div className="h-5 w-2/3 rounded bg-gray-line" />
              <div className="h-20 w-full rounded-xl bg-gray-line" />
            </div>
          ))}
        </div>
      )}

      {pizzas.isError && (
        <div className="alert-error flex flex-wrap items-center justify-between gap-3">
          <span>Could not load the menu: {pizzas.error.message}</span>
          <button type="button" className="btn-outline btn-sm" onClick={() => pizzas.refetch()}>
            Try again
          </button>
        </div>
      )}

      {pizzas.isSuccess && pizzas.data.length === 0 && (
        <p className="py-16 text-center text-gray-text">No pizzas match your search. Try another word or category.</p>
      )}

      {pizzas.isSuccess && pizzas.data.length > 0 && (
        <div className={`content__items transition-opacity ${pizzas.isPlaceholderData ? 'opacity-50' : ''}`}>
          {pizzas.data.map((pizza) => (
            <PizzaBlock key={pizza.id} pizza={pizza} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Home;
