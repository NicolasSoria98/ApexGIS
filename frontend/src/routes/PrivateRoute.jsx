import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import LoadingSpinner from '../components/common/LoadingSpinner';

/**
 * Protects routes behind authentication and optional role check.
 * - Not authenticated → redirect /login
 * - Wrong role       → redirect /dashboard/executive
 * - OK               → render <Outlet />
 */
const PrivateRoute = ({ allowedRoles }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) return <LoadingSpinner fullScreen />;

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard/executive" replace />;
  }

  return <Outlet />;
};

export default PrivateRoute;
