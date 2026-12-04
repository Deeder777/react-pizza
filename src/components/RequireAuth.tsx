import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';

type RequireAuthProps = {
  children: ReactNode;
  adminOnly?: boolean;
};

// Wraps pages that need a logged-in user. A visitor is sent to /login and
// brought back here afterwards. This only hides pages in the browser:
// the real protection is the server, which checks the JWT on every request.
function RequireAuth({ children, adminOnly = false }: RequireAuthProps) {
  const user = useAppSelector((state) => state.auth.user);
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default RequireAuth;
