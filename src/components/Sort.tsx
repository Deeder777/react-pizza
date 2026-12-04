import { useState } from 'react';
import './Sort.scss';

export type SortProperty = 'rating' | 'price' | 'title';

type SortItem = {
  label: string;
  value: SortProperty;
};

const SORT_ITEMS: SortItem[] = [
  { label: 'популярности', value: 'rating' },
  { label: 'по цене', value: 'price' },
  { label: 'по алфавиту', value: 'title' },
];

type SortProps = {
  value?: SortProperty;
  onChangeSort?: (value: SortProperty) => void;
};

function Sort({ value = 'rating', onChangeSort }: SortProps) {
  const [isOpen, setIsOpen] = useState(false);
  const activeSort = SORT_ITEMS.find((item) => item.value === value) ?? SORT_ITEMS[0];

  const handleSelect = (nextValue: SortProperty) => {
    onChangeSort?.(nextValue);
    setIsOpen(false);
  };

  return (
    <div className="sort">
      <span>Сортировка по:</span>
      <b onClick={() => setIsOpen((prev) => !prev)}>{activeSort.label}</b>

      {isOpen && (
        <div className="sort__popup">
          {SORT_ITEMS.map((item) => (
            <button
              key={item.value}
              type="button"
              className={item.value === value ? 'active' : ''}
              onClick={() => handleSelect(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default Sort;
