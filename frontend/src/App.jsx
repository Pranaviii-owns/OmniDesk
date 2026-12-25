import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/common/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import InfoPage from './pages/InfoPage';
import DashboardPage from './pages/DashboardPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage';

import SectorsPage from './pages/personal/SectorsPage';
import SectorWebsitesPage from './pages/personal/SectorWebsitesPage';
import SavedWebsitesPage from './pages/personal/SavedWebsitesPage';
import PersonalChatPage from './pages/personal/PersonalChatPage';

import OrganizationsPage from './pages/organization/OrganizationsPage';
import CreateOrganizationPage from './pages/organization/CreateOrganizationPage';
import OrganizationDetailPage from './pages/organization/OrganizationDetailPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes — logged-in users redirected from landing/auth to dashboard */}
            <Route
              path="/"
              element={
                <PublicOnlyRoute>
                  <LandingPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <RegisterPage />
                </PublicOnlyRoute>
              }
            />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Footer informational pages */}
            <Route path="/about" element={<InfoPage type="about" />} />
            <Route path="/contact" element={<InfoPage type="contact" />} />
            <Route path="/privacy" element={<InfoPage type="privacy" />} />
            <Route path="/terms" element={<InfoPage type="terms" />} />

            {/* Protected dashboard & profile */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <ProfileSettingsPage />
                </ProtectedRoute>
              }
            />

            {/* Personal Customer Support Module */}
            <Route
              path="/personal/sectors"
              element={
                <ProtectedRoute>
                  <SectorsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/personal/sectors/:sectorId"
              element={
                <ProtectedRoute>
                  <SectorWebsitesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/personal/saved"
              element={
                <ProtectedRoute>
                  <SavedWebsitesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/personal/chat/:mode/:id"
              element={
                <ProtectedRoute>
                  <PersonalChatPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/personal/chat/:mode"
              element={
                <ProtectedRoute>
                  <PersonalChatPage />
                </ProtectedRoute>
              }
            />

            {/* Organization Customer Support Module */}
            <Route
              path="/organizations"
              element={
                <ProtectedRoute>
                  <OrganizationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organizations/new"
              element={
                <ProtectedRoute>
                  <CreateOrganizationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organizations/:id"
              element={
                <ProtectedRoute>
                  <OrganizationDetailPage />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
