import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import LoadingSpinner from '../components/common/LoadingSpinner';

// Redirects authenticated users away from public pages (e.g., /login)
const AuthLayout = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading)         return <LoadingSpinner fullScreen />;
  if (isAuthenticated) return <Navigate to="/dashboard/executive" replace />;

  return <Outlet />;
};

export default AuthLayout;
