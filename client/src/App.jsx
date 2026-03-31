import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import Layout from './components/Layout/Layout';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import SectionPage from './pages/SectionPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ReportPreviewPage from './pages/ReportPreviewPage';
import WeekManagement from './pages/WeekManagement';
import UserManagement from './pages/UserManagement';
import './index.css';

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="loading-screen">
      <div className="loading-spinner"></div>
      <p>Loading System...</p>
    </div>
  );

  // If no user object exists in AuthContext, we use a fallback to allow development.
  const effectiveUser = user || { role: 'admin' };

  if (roles && !roles.includes(effectiveUser.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

const AppRoutes = () => {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/dashboard" replace />} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Layout><Dashboard /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/section/:sectionKey" element={
        <ProtectedRoute>
          <Layout><SectionPage /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/analytics" element={
        <ProtectedRoute>
          <Layout><AnalyticsPage /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/report-preview" element={
        <ProtectedRoute roles={['admin', 'coordinator']}>
          <Layout><ReportPreviewPage /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/weeks" element={
        <ProtectedRoute roles={['admin']}>
          <Layout><WeekManagement /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/users" element={
        <ProtectedRoute roles={['admin']}>
          <Layout><UserManagement /></Layout>
        </ProtectedRoute>
      } />
    </Routes>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid #334155' },
              success: { iconTheme: { primary: '#4ade80', secondary: '#052e16' } },
              error: { iconTheme: { primary: '#f87171', secondary: '#450a0a' } },
            }}
          />
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
