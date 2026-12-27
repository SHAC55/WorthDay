import { Navigate, Route, Routes } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute.jsx";
import { useAuth } from "../hooks/useAuth.js";

// Temporary placeholder pages
import LoginPage from "../features/auth/pages/LoginPage.jsx";
import RegisterPage from "../features/auth/pages/RegisterPage.jsx";
import VerifyEmailPage from "../features/auth/pages/VerifyEmailPage.jsx";
import DashboardPage from "../features/dashboard/pages/DashboardPage.jsx";

import ProfilePage from "../features/auth/pages/ProfilePage.jsx";

import AppLayout from "../components/layout/AppLayout.jsx";
import ForgotPasswordPage from "../features/auth/pages/ForgotPasswordPage.jsx";
import TasksPage from "../features/tasks/pages/TasksPage.jsx";
import TaskDetailsPage from "../features/tasks/pages/TaskDetailsPage.jsx";
import TaskEditPage from "../features/tasks/pages/TaskEditPage.jsx";
import FinanceDashboard from "../features/finance/pages/FinanceDashboard.jsx";
import WalletDetailsPage from "../features/finance/pages/WalletDetailsPage.jsx";

const AppRoutes = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div>Restoring session...</div>;
  }

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={isAuthenticated ? "/app" : "/login"} replace />}
      />

      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/app" element={<DashboardPage />} />
          <Route path="/app/profile" element={<ProfilePage />} />
          <Route path="/app/tasks" element={<TasksPage />} />
          <Route path="/app/tasks/:taskId" element={<TaskDetailsPage />} />
          <Route path="/app/tasks/:taskId/edit" element={<TaskEditPage />} />
          <Route path="/app/finance" element={<FinanceDashboard />} />
            <Route
            path="/app/finance/wallets/:walletId"
            element={<WalletDetailsPage />}
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
