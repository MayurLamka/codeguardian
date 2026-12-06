
import { Navigate, Routes, Route } from "react-router-dom";

import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";

import { useAuthStore } from "./store/auth.store";

import { DashboardLayout } from "./layout/DashboardLayout";
import { DashboardPage } from "./pages/DashboardPage";
import { RepositoriesPage } from "./pages/RepositoriesPage";
import { RepositoryDetailsPage } from "./pages/RepositoryDetailsPage";
import { ReviewHistoryPage } from "./pages/ReviewHistoryPage";
import { ReviewDetailsPage } from "./pages/ReviewDetailsPage";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  return isAuthenticated
    ? children
    : <Navigate to="/login" replace />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/repositories" element={<RepositoriesPage />} />

        <Route
          path="/repositories/:repositoryId"
          element={<RepositoryDetailsPage />}
        />

        <Route path="/reviews" element={<ReviewHistoryPage />} />
        <Route path="/reviews/:reviewId" element={<ReviewDetailsPage />} />

        {/* Keep existing sidebar destinations working */}
        <Route
          path="/pull-requests"
          element={<Navigate to="/repositories" replace />}
        />
        <Route
          path="/profile"
          element={<Navigate to="/dashboard" replace />}
        />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
