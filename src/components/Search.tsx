import { useEffect, useState } from 'react';

type SearchProps = {
  value: string;
  onSearch: (value: string) => void;
};

// Search box for the menu. It waits until the user stops typing for 400 ms
// before reporting the text, so we send one request per word, not per key.
function Search({ value, onSearch }: SearchProps) {
  const [text, setText] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => onSearch(text), 400);
    return () => clearTimeout(timer);
  }, [text, onSearch]);

  return (
    <div className="relative w-full sm:w-72">
      <svg
        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-gray-text"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        className="input pl-11"
        placeholder="Search pizzas…"
        aria-label="Search pizzas"
        maxLength={100}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
    </div>
  );
}

export default Search;
