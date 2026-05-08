import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/authStore';

// User pages
import LoginPage from './pages/LoginPage';
import SetupPage from './pages/SetupPage';
import DashboardPage from './pages/DashboardPage';
import TestPage from './pages/TestPage';
import ResultPage from './pages/ResultPage';
import HistoryPage from './pages/HistoryPage';

// Admin pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminQuestionsPage from './pages/admin/AdminQuestionsPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminInstitutesPage from './pages/admin/AdminInstitutesPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminTestsPage from './pages/admin/AdminTestsPage';
import AdminLayout from './components/admin/AdminLayout';

const PrivateRoute = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const ProfileRoute = ({ children }) => {
  const { user, isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!user?.profileCompleted) return <Navigate to="/setup" replace />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { isAuthenticated, role, isAdmin, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const hasAdminAccess = role !== 'student'
    || isAdmin
    || user?.isAdmin
    || user?.role === 'super_admin'
    || user?.role === 'institute_admin';
  if (!hasAdminAccess) return <Navigate to="/dashboard" replace />;
  return children;
};

export default function App() {
  const { fetchProfile, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) fetchProfile();
  }, [isAuthenticated]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/setup" element={<PrivateRoute><SetupPage /></PrivateRoute>} />
      <Route path="/dashboard" element={<ProfileRoute><DashboardPage /></ProfileRoute>} />
      <Route path="/test/:testId" element={<ProfileRoute><TestPage /></ProfileRoute>} />
      <Route path="/result/:testId" element={<PrivateRoute><ResultPage /></PrivateRoute>} />
      <Route path="/history" element={<ProfileRoute><HistoryPage /></ProfileRoute>} />

      {/* Admin routes */}
      <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="questions" element={<AdminQuestionsPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="institutes" element={<AdminInstitutesPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="tests" element={<AdminTestsPage />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
