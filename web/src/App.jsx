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
import SubscriptionPage from './pages/SubscriptionPage';

// Collaborative pages
import GroupsPage from './pages/GroupsPage';
import GroupDetailPage from './pages/GroupDetailPage';
import StudyLogPage from './pages/StudyLogPage';
import PeerPapersPage from './pages/PeerPapersPage';
import PeerPaperSolvePage from './pages/PeerPaperSolvePage';
import RevisionPage from './pages/RevisionPage';

// Referrals
import ReferralPage from './pages/ReferralPage';

// Marketplace + Wallet
import MarketplacePage from './pages/MarketplacePage';
import CreateMarketPaperPage from './pages/CreateMarketPaperPage';
import MarketPaperSolvePage from './pages/MarketPaperSolvePage';
import WalletPage from './pages/WalletPage';

// Admin pages
import AdminReferralsPage from './pages/admin/AdminReferralsPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminQuestionsPage from './pages/admin/AdminQuestionsPage';
import AdminBulkUploadPage from './pages/admin/AdminBulkUploadPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminInstitutesPage from './pages/admin/AdminInstitutesPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminTestsPage from './pages/admin/AdminTestsPage';
import AdminRequestsPage from './pages/admin/AdminRequestsPage';
import AdminNotificationsPage from './pages/admin/AdminNotificationsPage';
import AdminPromoCodesPage from './pages/admin/AdminPromoCodesPage';
import AdminWithdrawalsPage from './pages/admin/AdminWithdrawalsPage';
import AdminMarketPapersPage from './pages/admin/AdminMarketPapersPage';
import AdminLayout from './components/admin/AdminLayout';

// Legal pages (public)
import TermsPage from './pages/TermsPage';
import PrivacyPage from './pages/PrivacyPage';
import RefundPage from './pages/RefundPage';

const PrivateRoute = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const ProfileRoute = ({ children }) => {
  const { user, isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!user?.profileCompleted) return <Navigate to="/setup" replace />;
  // Subscription gate: admins bypass it
  if (!user?.isAdmin && !user?.hasSubscription) return <Navigate to="/subscribe" replace />;
  return children;
};

// Auth + profile complete, but NO subscription required (for marketplace browsing)
const ProfileCompleteRoute = ({ children }) => {
  const { user, isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!user?.profileCompleted) return <Navigate to="/setup" replace />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { isAuthenticated, isAdmin } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
};

export default function App() {
  const { fetchProfile, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) fetchProfile();
  }, [isAuthenticated]);

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/refund" element={<RefundPage />} />

      {/* Auth required, no subscription check */}
      <Route path="/setup" element={<PrivateRoute><SetupPage /></PrivateRoute>} />
      <Route path="/subscribe" element={<PrivateRoute><SubscriptionPage /></PrivateRoute>} />
      <Route path="/result/:testId" element={<PrivateRoute><ResultPage /></PrivateRoute>} />

      {/* Auth + profile + subscription required */}
      <Route path="/dashboard" element={<ProfileRoute><DashboardPage /></ProfileRoute>} />
      <Route path="/test/:testId" element={<ProfileRoute><TestPage /></ProfileRoute>} />
      <Route path="/history" element={<ProfileRoute><HistoryPage /></ProfileRoute>} />
      <Route path="/groups" element={<ProfileRoute><GroupsPage /></ProfileRoute>} />
      <Route path="/groups/:groupId" element={<ProfileRoute><GroupDetailPage /></ProfileRoute>} />
      <Route path="/study-log" element={<ProfileRoute><StudyLogPage /></ProfileRoute>} />
      <Route path="/papers" element={<ProfileRoute><PeerPapersPage /></ProfileRoute>} />
      <Route path="/papers/create" element={<ProfileRoute><PeerPapersPage /></ProfileRoute>} />
      <Route path="/papers/:paperId/solve/:assignmentId" element={<ProfileRoute><PeerPaperSolvePage /></ProfileRoute>} />
      <Route path="/revision" element={<ProfileRoute><RevisionPage /></ProfileRoute>} />

      {/* Marketplace — browse & solve: no subscription needed; create & wallet: subscription required */}
      <Route path="/market" element={<ProfileCompleteRoute><MarketplacePage /></ProfileCompleteRoute>} />
      <Route path="/market/:id/solve" element={<ProfileCompleteRoute><MarketPaperSolvePage /></ProfileCompleteRoute>} />
      <Route path="/market/create" element={<ProfileRoute><CreateMarketPaperPage /></ProfileRoute>} />
      <Route path="/wallet" element={<ProfileRoute><WalletPage /></ProfileRoute>} />
      <Route path="/referral" element={<ProfileRoute><ReferralPage /></ProfileRoute>} />

      {/* Admin routes */}
      <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="questions" element={<AdminQuestionsPage />} />
        <Route path="bulk-upload" element={<AdminBulkUploadPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="institutes" element={<AdminInstitutesPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="tests" element={<AdminTestsPage />} />
        <Route path="requests" element={<AdminRequestsPage />} />
        <Route path="notifications" element={<AdminNotificationsPage />} />
        <Route path="promo-codes" element={<AdminPromoCodesPage />} />
        <Route path="withdrawals" element={<AdminWithdrawalsPage />} />
        <Route path="market-papers" element={<AdminMarketPapersPage />} />
        <Route path="referrals" element={<AdminReferralsPage />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
