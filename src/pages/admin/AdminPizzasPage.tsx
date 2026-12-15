import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deletePizza, fetchCategories, fetchPizzas } from '../../api/pizzas';
import { DOUGH_TYPES } from '../../types/pizza';
import { formatPrice } from '../../utils/format';

// Admin list of every pizza, with links to edit and a delete button.
function AdminPizzasPage() {
  const queryClient = useQueryClient();
  const pizzas = useQuery({
    queryKey: ['pizzas', { categoryId: null, search: '', sort: 'title' }],
    queryFn: () => fetchPizzas({ categoryId: null, search: '', sort: 'title' }),
  });
  const categories = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });
  const categoryName = (id: number) => categories.data?.find((category) => category.id === id)?.name ?? '—';

  const remove = useMutation({
    mutationFn: deletePizza,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['pizzas'] }),
  });

  const handleDelete = (id: number, title: string) => {
    if (window.confirm(`Delete “${title}” from the menu?`)) remove.mutate(id);
  };

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-text">{pizzas.data ? `${pizzas.data.length} pizzas on the menu` : ' '}</p>
        <Link to="/admin/pizzas/new" className="btn-primary">
          + Add pizza
        </Link>
      </div>

      {remove.isError && (
        <p className="alert-error mb-4" role="alert">
          {remove.error.message}
        </p>
      )}
      {pizzas.isPending && <p className="text-gray-text">Loading…</p>}
      {pizzas.isError && <p className="alert-error">{pizzas.error.message}</p>}

      {pizzas.data && (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-gray-bg text-xs text-gray-text uppercase">
              <tr>
                <th className="px-4 py-3">Pizza</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Options</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pizzas.data.map((pizza) => (
                <tr key={pizza.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={pizza.imageUrl} alt="" className="h-10 w-10 object-contain" />
                      <span className="font-semibold">{pizza.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">{categoryName(pizza.categoryId)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">from {formatPrice(pizza.price)}</td>
                  <td className="px-4 py-3 text-gray-text">
                    {pizza.sizes.map((option) => option.size).join(', ')} cm · {pizza.types.map((type) => DOUGH_TYPES[type]).join(', ')}
                  </td>
                  <td className="px-4 py-3">{pizza.rating}/10</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link to={`/admin/pizzas/${pizza.id}`} className="btn-outline btn-sm">
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        disabled={remove.isPending}
                        onClick={() => handleDelete(pizza.id, pizza.title)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default AdminPizzasPage;
