import { useEffect, useRef, useState } from 'react';
import type { SortProperty } from '../api/pizzas';
import './Sort.scss';

const SORT_ITEMS: { label: string; value: SortProperty }[] = [
  { label: 'popularity', value: 'rating' },
  { label: 'price', value: 'price' },
  { label: 'name', value: 'title' },
];

type SortProps = {
  value: SortProperty;
  onChangeSort: (value: SortProperty) => void;
};

function Sort({ value, onChangeSort }: SortProps) {
  const [isOpen, setIsOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);
  const activeSort = SORT_ITEMS.find((item) => item.value === value) ?? SORT_ITEMS[0];

  // Close the popup when the user clicks anywhere outside it.
  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (!sortRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isOpen]);

  const handleSelect = (nextValue: SortProperty) => {
    onChangeSort(nextValue);
    setIsOpen(false);
  };

  return (
    <div className="sort" ref={sortRef}>
      <span>Sort by:</span>
      <button
        type="button"
        className="sort__current"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        {activeSort.label}
      </button>

      {isOpen && (
        <div className="sort__popup" role="listbox">
          {SORT_ITEMS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="option"
              aria-selected={item.value === value}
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
