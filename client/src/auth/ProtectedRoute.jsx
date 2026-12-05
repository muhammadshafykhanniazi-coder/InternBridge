import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthContext.jsx';
import { FullPageSpinner } from '../components/ui/Spinner.jsx';
import ForbiddenPage from '../pages/ForbiddenPage.jsx';

// Wraps pages that need a login.
// - Not logged in -> /login (and come back here afterwards).
// - Temporary password -> /change-password first.
// - permissions given and none held -> "no access" page.
export default function ProtectedRoute({ permissions = [] }) {
  const { user, loading, can } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.mustChangePassword && location.pathname !== '/change-password') return <Navigate to="/change-password" replace />;
  if (permissions.length && !can(...permissions)) return <ForbiddenPage />;
  return <Outlet />;
}
