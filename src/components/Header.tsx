import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import logo from '../assets/logo.png';
import CartButton from './CartButton';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../store/slices/authSlice';
import './Header.scss';

function Header() {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    dispatch(logout());
    // Forget this user's cached orders so the next user cannot see them.
    queryClient.removeQueries({ queryKey: ['orders'] });
    setMenuOpen(false);
    navigate('/');
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `header__link ${isActive ? 'header__link--active' : ''}`;
  const close = () => setMenuOpen(false);

  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" className="header__logo" onClick={close}>
          <img src={logo} width={38} height={38} alt="" />
          <div>
            <h1>React Pizza</h1>
            <p>the tastiest pizza in the universe</p>
          </div>
        </Link>

        <button
          type="button"
          className="header__burger"
          aria-label="Menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={`header__nav ${menuOpen ? 'header__nav--open' : ''}`} aria-label="Main">
          <NavLink to="/" end className={linkClass} onClick={close}>
            Menu
          </NavLink>
          {user ? (
            <>
              <NavLink to="/orders" className={linkClass} onClick={close}>
                My orders
              </NavLink>
              {user.role === 'admin' && (
                <NavLink to="/admin" className={linkClass} onClick={close}>
                  Admin
                </NavLink>
              )}
              <NavLink to="/profile" className={linkClass} onClick={close} title={user.email}>
                {user.name}
              </NavLink>
              <button type="button" className="header__link" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass} onClick={close}>
                Log in
              </NavLink>
              <NavLink to="/register" className={linkClass} onClick={close}>
                Sign up
              </NavLink>
            </>
          )}
        </nav>

        <CartButton />
      </div>
    </header>
  );
}

export default Header;
