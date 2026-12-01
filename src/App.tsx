import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { ProtectedVipRoute } from './components/ProtectedVipRoute';
import { AuthPage } from './pages/AuthPage';
import { IntroductionPage } from './pages/IntroductionPage';
import { PaymentPage } from './pages/PaymentPage';
import { PaymentWaitingPage } from './pages/PaymentWaitingPage';
import { VipDashboardPage } from './pages/VipDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export function App() {
  return (
    <Router>
      <div className="min-h-screen bg-zinc-950 text-slate-800 antialiased relative">
        {/* Navigation Bar (hidden on /admin & /dashboard routes automatically) */}
        <Navbar />

        {/* Routes Definition */}
        <Routes>
          {/* Member Auth: Login & Register */}
          <Route path="/" element={<AuthPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/login" element={<AuthPage />} />

          {/* VIP Member Portal Dashboard (Guarded) */}
          <Route
            path="/dashboard"
            element={
              <ProtectedVipRoute>
                <VipDashboardPage />
              </ProtectedVipRoute>
            }
          />

          {/* Dedicated Admin Portal Routes */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedVipRoute requireAdmin>
                <AdminDashboardPage />
              </ProtectedVipRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedVipRoute requireAdmin>
                <AdminDashboardPage />
              </ProtectedVipRoute>
            }
          />
          <Route path="/admin/approvals" element={<Navigate to="/admin/dashboard" replace />} />

          {/* VIP Member Registration Flow */}
          <Route path="/introduction" element={<IntroductionPage />} />
          <Route
            path="/payment"
            element={
              <ProtectedVipRoute allowFree>
                <PaymentPage />
              </ProtectedVipRoute>
            }
          />
          <Route path="/payment/waiting" element={<PaymentWaitingPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
