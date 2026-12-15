import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import FormField from '../../components/FormField';
import { ApiError } from '../../api/client';
import { createPizza, fetchCategories, fetchPizza, updatePizza, type PizzaInput } from '../../api/pizzas';
import { BUILT_IN_IMAGES, DOUGH_TYPES, SIZE_OPTIONS, type Pizza } from '../../types/pizza';
import { isValid, serverFieldErrors, type Errors } from '../../utils/validation';

// The form keeps numbers as text while the user types them.
// sizes maps each chosen size (cm) to the price typed for it.
type PizzaForm = {
  title: string;
  imageUrl: string;
  rating: string;
  categoryId: string;
  sizes: Record<number, string>;
  types: number[];
};

const EMPTY_FORM: PizzaForm = {
  title: '',
  imageUrl: BUILT_IN_IMAGES[0],
  rating: '5',
  categoryId: '',
  sizes: { 26: '', 30: '', 40: '' },
  types: [0, 1],
};

function toForm(pizza: Pizza): PizzaForm {
  return {
    title: pizza.title,
    imageUrl: pizza.imageUrl,
    rating: String(pizza.rating),
    categoryId: String(pizza.categoryId),
    sizes: Object.fromEntries(pizza.sizes.map((option) => [option.size, String(option.price)])),
    types: pizza.types,
  };
}

// Chosen sizes in ascending order.
function chosenSizes(form: PizzaForm): number[] {
  return Object.keys(form.sizes)
    .map(Number)
    .sort((a, b) => a - b);
}

function isValidPrice(text: string): boolean {
  const price = Number(text);
  return text.trim() !== '' && Number.isInteger(price) && price > 0 && price <= 1_000_000;
}

// Same rules as pizzaBody in server/src/schemas.js.
function validatePizza(form: PizzaForm): Errors<PizzaForm> {
  const rating = Number(form.rating);
  const sizes = chosenSizes(form);
  const imageUrl = form.imageUrl.trim();
  return {
    title: !form.title.trim()
      ? 'Title is required'
      : form.title.trim().length > 100
        ? 'Title must be at most 100 characters'
        : undefined,
    imageUrl:
      !imageUrl || imageUrl.length > 500
        ? 'Image is required'
        : !imageUrl.startsWith('/') && !imageUrl.startsWith('https://')
          ? 'Use a built-in image or an https:// link'
          : undefined,
    rating:
      form.rating === '' || !Number.isInteger(rating) || rating < 0 || rating > 10
        ? 'Rating must be a whole number from 0 to 10'
        : undefined,
    categoryId: form.categoryId ? undefined : 'Choose a category',
    sizes: !sizes.length
      ? 'Choose at least one size'
      : sizes.some((size) => !isValidPrice(form.sizes[size]))
        ? 'Each size needs a price: a whole number of UZS between 1 and 1,000,000'
        : undefined,
    types: form.types.length ? undefined : 'Choose at least one dough',
  };
}

function toggle(list: number[], value: number): number[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value].sort((a, b) => a - b);
}

// Adds a size with an empty price, or removes it with its price.
function toggleSize(sizes: Record<number, string>, size: number): Record<number, string> {
  if (size in sizes) {
    const rest = { ...sizes };
    delete rest[size];
    return rest;
  }
  return { ...sizes, [size]: '' };
}

// Loads the pizza (when editing) and then shows the form.
function AdminPizzaFormPage() {
  const { id } = useParams();
  const pizzaId = id === undefined ? null : Number(id);

  const pizza = useQuery({
    queryKey: ['pizza', pizzaId],
    queryFn: () => fetchPizza(pizzaId!),
    enabled: pizzaId !== null,
  });

  if (pizzaId !== null && pizza.isPending) return <p className="text-gray-text">Loading…</p>;
  if (pizza.isError) return <p className="alert-error">{pizza.error.message}</p>;

  // key: remount the form if we switch from one pizza to another.
  return <PizzaFormFields key={pizzaId ?? 'new'} pizzaId={pizzaId} initial={pizza.data ? toForm(pizza.data) : EMPTY_FORM} />;
}

function PizzaFormFields({ pizzaId, initial }: { pizzaId: number | null; initial: PizzaForm }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const categories = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });

  const [form, setForm] = useState<PizzaForm>(initial);
  const [errors, setErrors] = useState<Errors<PizzaForm>>({});
  const [submitted, setSubmitted] = useState(false);

  const save = useMutation({
    mutationFn: (input: PizzaInput) => (pizzaId === null ? createPizza(input) : updatePizza(pizzaId, input)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pizzas'] });
      queryClient.invalidateQueries({ queryKey: ['pizza'] });
      navigate('/admin/pizzas');
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 400) {
        setErrors(serverFieldErrors<PizzaForm>(error.details));
      }
    },
  });

  const update = <K extends keyof PizzaForm>(field: K, value: PizzaForm[K]) => {
    const next = { ...form, [field]: value };
    setForm(next);
    if (submitted) setErrors(validatePizza(next));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    const found = validatePizza(form);
    setErrors(found);
    if (!isValid(found)) return;
    save.mutate({
      title: form.title.trim(),
      imageUrl: form.imageUrl.trim(),
      rating: Number(form.rating),
      categoryId: Number(form.categoryId),
      sizes: chosenSizes(form).map((size) => ({ size, price: Number(form.sizes[size]) })),
      types: form.types,
    });
  };

  const chipClass = (active: boolean) =>
    `cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
      active ? 'border-black bg-black text-white' : 'border-gray-300 text-gray-text hover:border-black'
    }`;

  return (
    <form className="grid gap-8 lg:grid-cols-[1fr_280px]" onSubmit={handleSubmit} noValidate>
      <div className="card space-y-5">
        <h3 className="text-lg font-bold">{pizzaId === null ? 'Add a pizza' : `Edit pizza #${pizzaId}`}</h3>

        <FormField
          label="Title"
          name="title"
          maxLength={100}
          value={form.title}
          error={errors.title}
          onChange={(event) => update('title', event.target.value)}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Rating (0–10)"
            name="rating"
            type="number"
            min={0}
            max={10}
            value={form.rating}
            error={errors.rating}
            onChange={(event) => update('rating', event.target.value)}
          />
        </div>

        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Category</span>
          <select
            name="categoryId"
            className={`input ${errors.categoryId ? 'input-error' : ''}`}
            value={form.categoryId}
            onChange={(event) => update('categoryId', event.target.value)}
          >
            <option value="">Choose…</option>
            {categories.data?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {errors.categoryId && <span className="mt-1 block text-xs text-red-600">{errors.categoryId}</span>}
        </label>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Sizes and prices (UZS)</legend>
          <div className="flex flex-wrap gap-2">
            {SIZE_OPTIONS.map((size) => (
              <label key={size} className={chipClass(size in form.sizes)}>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={size in form.sizes}
                  onChange={() => update('sizes', toggleSize(form.sizes, size))}
                />
                {size} cm
              </label>
            ))}
          </div>
          {chosenSizes(form).length > 0 && (
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {chosenSizes(form).map((size) => (
                <label key={size} className="block">
                  <span className="mb-1 block text-xs font-semibold text-gray-text">{size} cm price</span>
                  <input
                    name={`price-${size}`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1000}
                    className={`input ${errors.sizes && !isValidPrice(form.sizes[size]) ? 'input-error' : ''}`}
                    value={form.sizes[size]}
                    onChange={(event) => update('sizes', { ...form.sizes, [size]: event.target.value })}
                  />
                </label>
              ))}
            </div>
          )}
          {errors.sizes && <span className="mt-1 block text-xs text-red-600">{errors.sizes}</span>}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Dough</legend>
          <div className="flex flex-wrap gap-2">
            {DOUGH_TYPES.map((label, type) => (
              <label key={type} className={chipClass(form.types.includes(type))}>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={form.types.includes(type)}
                  onChange={() => update('types', toggle(form.types, type))}
                />
                {label}
              </label>
            ))}
          </div>
          {errors.types && <span className="mt-1 block text-xs text-red-600">{errors.types}</span>}
        </fieldset>

        {save.isError && !(save.error instanceof ApiError && save.error.status === 400 && save.error.details.length) && (
          <p className="alert-error" role="alert">
            {save.error.message}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Link to="/admin/pizzas" className="btn-outline">
            Cancel
          </Link>
          <button type="submit" className="btn-primary" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : pizzaId === null ? 'Add pizza' : 'Save changes'}
          </button>
        </div>
      </div>

      <div className="card h-fit space-y-4">
        <h3 className="text-lg font-bold">Picture</h3>
        <div className="flex h-48 items-center justify-center rounded-xl bg-gray-bg">
          {form.imageUrl.trim() ? (
            <img src={form.imageUrl.trim()} alt="Preview" className="h-40 w-40 object-contain" />
          ) : (
            <span className="text-sm text-gray-text">No image</span>
          )}
        </div>
        <div className="grid grid-cols-5 gap-2">
          {BUILT_IN_IMAGES.map((src) => (
            <button
              key={src}
              type="button"
              aria-label={`Use ${src}`}
              className={`rounded-lg border-2 p-1 ${form.imageUrl === src ? 'border-orange' : 'border-transparent hover:border-gray-300'}`}
              onClick={() => update('imageUrl', src)}
            >
              <img src={src} alt="" className="aspect-square w-full object-contain" />
            </button>
          ))}
        </div>
        <FormField
          label="…or an image link"
          name="imageUrl"
          placeholder="https://…"
          maxLength={500}
          value={form.imageUrl}
          error={errors.imageUrl}
          onChange={(event) => update('imageUrl', event.target.value)}
        />
      </div>
    </form>
  );
}

export default AdminPizzaFormPage;
