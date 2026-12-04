import { CATEGORIES } from '../types/pizza';
import './Categories.scss';

// "Все" isn't a category any pizza actually has — it means "no filter
// applied". We add it here, at the UI layer only, on top of the real
// category list from types/pizza.ts. Reusing that array instead of
// retyping the five names again keeps a single source of truth.
const tabs = ['Все', ...CATEGORIES];

type CategoriesProps = {
  value: number;
  onChangeCategory: (index: number) => void;
};

// This component no longer decides which tab is active — it's told,
// via `value`, and it reports clicks back up via `onChangeCategory`
// instead of handling them itself. That's what "controlled" means:
// the data lives in the parent, this component just displays it.
function Categories({ value, onChangeCategory }: CategoriesProps) {
  return (
    <ul className="categories">
      {tabs.map((tab, index) => (
        <li
          key={tab}
          className={index === value ? 'active' : ''}
          onClick={() => onChangeCategory(index)}
        >
          {tab}
        </li>
      ))}
    </ul>
  );
}

export default Categories;
