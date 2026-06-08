import { Routes, Route, Navigate } from 'react-router-dom';
import AuthLayout    from '../layouts/AuthLayout';
import MainLayout    from '../layouts/MainLayout';
import PrivateRoute  from './PrivateRoute';
import LoginPage                  from '../pages/auth/LoginPage';
import ExecutiveDashboardPage     from '../pages/dashboard/ExecutiveDashboardPage';
import OperationalDashboardPage   from '../pages/dashboard/OperationalDashboardPage';
import ClientsPage                from '../pages/clients/ClientsPage';
import UsersPage                  from '../pages/users/UsersPage';
import SimulationPage             from '../pages/simulation/SimulationPage';
import GeographyPage              from '../pages/geography/GeographyPage';
import NotFoundPage               from '../pages/errors/NotFoundPage';
import { ROLES } from '../utils/constants';

const AppRoutes = () => (
  <Routes>
    {/* ── Public / auth ──────────────────────────────────────────── */}
    <Route element={<AuthLayout />}>
      <Route path="/login" element={<LoginPage />} />
    </Route>

    {/* ── Protected ──────────────────────────────────────────────── */}
    <Route element={<PrivateRoute />}>
      <Route element={<MainLayout />}>

        {/* Dashboard routes */}
        <Route
          path="/dashboard/executive"
          element={<ExecutiveDashboardPage />}
        />
        <Route
          element={
            <PrivateRoute
              allowedRoles={[ROLES.ADMIN, ROLES.CLIENT_SUCCESS]}
            />
          }
        >
          <Route
            path="/dashboard/operational"
            element={<OperationalDashboardPage />}
          />
        </Route>

        {/* Module routes — placeholder pages until each module is implemented */}
        <Route
          element={
            <PrivateRoute allowedRoles={[ROLES.ADMIN, ROLES.CLIENT_SUCCESS]} />
          }
        >
          <Route path="/clients"    element={<ClientsPage />} />
          <Route path="/simulation" element={<SimulationPage />} />
          <Route path="/geography"  element={<GeographyPage />} />
        </Route>
        <Route
          element={<PrivateRoute allowedRoles={[ROLES.ADMIN]} />}
        >
          <Route path="/users" element={<UsersPage />} />
        </Route>

      </Route>
    </Route>

    {/* ── Redirects ──────────────────────────────────────────────── */}
    <Route path="/"  element={<Navigate to="/dashboard/executive" replace />} />
    <Route path="*"  element={<NotFoundPage />} />
  </Routes>
);

export default AppRoutes;
