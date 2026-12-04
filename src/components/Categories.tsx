import type { Category } from '../types/pizza';
import './Categories.scss';

type CategoriesProps = {
  categories: Category[];
  value: number | null; // null = "All"
  onChangeCategory: (categoryId: number | null) => void;
};

// "All" is not a category any pizza belongs to: it means "no filter", so it
// is added here in the UI only, in front of the list from the API.
function Categories({ categories, value, onChangeCategory }: CategoriesProps) {
  const tabs = [{ id: null, name: 'All' }, ...categories];

  return (
    <ul className="categories" aria-label="Pizza categories">
      {tabs.map((tab) => (
        <li key={tab.id ?? 'all'}>
          <button
            type="button"
            className={tab.id === value ? 'active' : ''}
            aria-pressed={tab.id === value}
            onClick={() => onChangeCategory(tab.id)}
          >
            {tab.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

export default Categories;
