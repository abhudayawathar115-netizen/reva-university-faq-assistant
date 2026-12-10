
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { ChatbotPage } from './pages/student/ChatbotPage';
import { FaqBrowsePage } from './pages/student/FaqBrowsePage';
import { ChatHistoryPage } from './pages/student/ChatHistoryPage';
import { FeedbackPage } from './pages/student/FeedbackPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminFaqManagementPage } from './pages/admin/AdminFaqManagementPage';
import { AdminFeedbackManagementPage } from './pages/admin/AdminFeedbackManagementPage';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Authenticated App Shell */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<StudentDashboardPage />} />
            <Route path="/chat" element={<ChatbotPage />} />
            <Route path="/faqs" element={<FaqBrowsePage />} />
            <Route path="/history" element={<ChatHistoryPage />} />
            <Route path="/feedback" element={<FeedbackPage />} />

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/faqs"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminFaqManagementPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/feedback"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminFeedbackManagementPage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
