import { NavLink, Outlet } from 'react-router-dom';

// Frame shared by all admin pages: a title and two tabs.
function AdminLayout() {
  const tabClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
      isActive ? 'bg-black text-white' : 'text-gray-text hover:bg-gray-bg hover:text-black'
    }`;

  return (
    <div className="content">
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <h2 className="mr-auto text-2xl font-extrabold">Admin panel</h2>
        <nav className="flex gap-1" aria-label="Admin sections">
          <NavLink to="/admin/pizzas" className={tabClass}>
            Menu
          </NavLink>
          <NavLink to="/admin/orders" className={tabClass}>
            Orders
          </NavLink>
        </nav>
      </div>
      <Outlet />
    </div>
  );
}

export default AdminLayout;
