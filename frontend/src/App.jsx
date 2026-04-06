import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import LoginRegister from './components/LoginRegister';
import Dashboard from './components/Dashboard';
import CreateRequest from './components/CreateRequest';
import VendorManagement from './components/VendorManagement';
import VerifyPanel from './components/VerifyPanel';
import DashboardLayout from './components/DashboardLayout';

// Vendor Pages
import VendorDashboard from './pages/vendor/VendorDashboard';
import VendorAudits from './pages/vendor/VendorAudits';
import SubmitResponse from './pages/vendor/SubmitResponse';
import Profile from './pages/Profile';
import RecentAudits from './pages/RecentAudits';

const ProtectedRoute = ({ children, requireRole }) => {
  const { user } = useContext(AuthContext);
  if (!user) return <Navigate to="/login" />;
  if (requireRole && user.role !== requireRole) return <Navigate to="/" />;
  return children;
};

function App() {
  const { user } = useContext(AuthContext);

  return (
    <Router>
      {!user ? (
        <Routes>
          <Route path="/*" element={<LoginRegister />} />
        </Routes>
      ) : (
        <DashboardLayout>
          <Routes>
            {/* Send different roles to different default dashboards? */}
            {user.role === 'VENDOR' ? (
              <Route path="/" element={<Navigate to="/vendor-dashboard" />} />
            ) : (
              <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            )}
            
            <Route path="/recent-audits" element={<ProtectedRoute><RecentAudits /></ProtectedRoute>} />
            <Route path="/vendor-dashboard" element={<ProtectedRoute requireRole="VENDOR"><VendorDashboard /></ProtectedRoute>} />
            <Route path="/vendor-audits" element={<ProtectedRoute requireRole="VENDOR"><VendorAudits /></ProtectedRoute>} />
            <Route path="/vendor-submit" element={<ProtectedRoute requireRole="VENDOR"><SubmitResponse /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            
            <Route path="/create" element={<ProtectedRoute><CreateRequest /></ProtectedRoute>} />
            <Route path="/my-vendors" element={<ProtectedRoute><VendorManagement /></ProtectedRoute>} />
            <Route path="/vendors" element={<ProtectedRoute requireRole="AUDITOR"><VendorManagement /></ProtectedRoute>} />
            <Route path="/verify" element={<ProtectedRoute requireRole="AUDITOR"><VerifyPanel /></ProtectedRoute>} />
          </Routes>
        </DashboardLayout>
      )}
    </Router>
  );
}

export default App;
