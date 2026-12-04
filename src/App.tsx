import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import RequireAuth from './components/RequireAuth';
import Home from './pages/Home';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import OrdersPage from './pages/OrdersPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';
import AdminLayout from './pages/admin/AdminLayout';
import AdminPizzasPage from './pages/admin/AdminPizzasPage';
import AdminPizzaFormPage from './pages/admin/AdminPizzaFormPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import { fetchMe } from './api/auth';
import { useAppDispatch } from './store/hooks';
import { store } from './store/store';
import { userUpdated } from './store/slices/authSlice';
import './App.scss';
import './pages/CartPage.scss';

const YEAR = new Date().getFullYear();

function App() {
  const dispatch = useAppDispatch();

  // A token saved from an earlier visit may be expired, or the user's
  // name/role may have changed. Ask the server who we are once on start-up.
  // (If the token is refused, apiRequest logs us out automatically.)
  // `dispatch` never changes, so this runs once, not again after every login.
  useEffect(() => {
    if (store.getState().auth.token) {
      fetchMe()
        .then((user) => dispatch(userUpdated(user)))
        .catch(() => {});
    }
  }, [dispatch]);

  return (
    <div className="wrapper">
      <Header />

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/checkout"
            element={
              <RequireAuth>
                <CheckoutPage />
              </RequireAuth>
            }
          />
          <Route
            path="/orders"
            element={
              <RequireAuth>
                <OrdersPage />
              </RequireAuth>
            }
          />
          <Route
            path="/profile"
            element={
              <RequireAuth>
                <ProfilePage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth adminOnly>
                <AdminLayout />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="pizzas" replace />} />
            <Route path="pizzas" element={<AdminPizzasPage />} />
            <Route path="pizzas/new" element={<AdminPizzaFormPage />} />
            <Route path="pizzas/:id" element={<AdminPizzaFormPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <footer className="border-t border-gray-line px-5 py-6 text-center text-xs text-gray-text sm:px-[60px]">
        © {YEAR} React Pizza · UDE5007CM Web Development coursework
      </footer>
    </div>
  );
}

export default App;
