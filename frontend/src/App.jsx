
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/auth/ProtectedRoute.jsx";
import AppLayout from "./layouts/AppLayout.jsx";
import AuthLayout from "./layouts/AuthLayout.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { AbsenceRequestsProvider } from "./context/AbsenceRequestsProvider.jsx";

import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage.jsx";
import LoginPage from "./pages/auth/LoginPage.jsx";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage.jsx";

import NotFoundPage from "./pages/errors/NotFoundPage.jsx";
import UnauthorizedPage from "./pages/errors/UnauthorizedPage.jsx";

import DeanDashboardPage from "./pages/dean/DeanDashboardPage.jsx";
import HodDashboardPage from "./pages/hod/HodDashboardPage.jsx";
import FacultyDashboardPage from "./pages/faculty/FacultyDashboardPage.jsx";

import AffectedClassesPage from "./pages/faculty/AffectedClassesPage.jsx";
import CompensationPage from "./pages/faculty/CompensationPage.jsx";
import AbsencePage from "./pages/faculty/AbsencePage.jsx";
import EmergencyAbsencePage from "./pages/faculty/EmergencyAbsencePage.jsx";
import SuggestionsPage from "./pages/faculty/SuggestionsPage.jsx";

import TimetablePage from "./pages/shared/TimetablePage.jsx";
import NotificationsPage from "./pages/shared/NotificationsPage.jsx";
import ProfilePage from "./pages/shared/ProfilePage.jsx";
import InboxPage from "./pages/shared/InboxPage.jsx";
import RequestStatusPage from "./pages/shared/RequestStatusPage.jsx";
import ReportsPage from "./pages/shared/ReportsPage.jsx";
import DepartmentSelectPage from "./pages/shared/DepartmentSelectPage.jsx";

import AbsenceManagementPage from "./pages/hod/AbsenceManagementPage.jsx";
import AbsenceRequestPage from "./pages/hod/AbsenceRequestPage.jsx";
import SubstitutionManagementPage from "./pages/hod/SubstitutionManagementPage.jsx";
import ConflictManagementPage from "src/pages/hod/ConflictManagementPage.jsx";
import FacultyManagementPage from "./pages/hod/FacultyManagementPage.jsx";
import DepartmentTimeTablePage from "./pages/hod/DepartmentTimeTablePage.jsx";

function DashboardRedirect() {
  const { user } = useAuth();

  if (user?.role === "dean") return <Navigate to="/dean" replace />;
  if (user?.role === "hod") return <Navigate to="/hod" replace />;
  if (user?.role === "faculty") return <Navigate to="/faculty" replace />;
  if (user?.role === "student") return <Navigate to="/timetable" replace />;

  return <Navigate to="/unauthorized" replace />;
}

export default function App() {
  return (
    <AbsenceRequestsProvider>
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />

          <Route path="/dashboard" element={<DashboardRedirect />} />

          <Route
            path="/dean"
            element={
              <ProtectedRoute roles={["dean"]}>
                <DeanDashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dean/dashboard"
            element={
              <ProtectedRoute roles={["dean"]}>
                <DeanDashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/hod"
            element={
              <ProtectedRoute roles={["hod"]}>
                <HodDashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/hod/absence"
            element={
              <ProtectedRoute roles={["hod"]}>
                <AbsenceManagementPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/hod/absence-request"
            element={
              <ProtectedRoute roles={["hod"]}>
                <AbsenceRequestPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/hod/substitutions"
            element={
              <ProtectedRoute roles={["hod"]}>
                <SubstitutionManagementPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/hod/conflicts"
            element={
              <ProtectedRoute roles={["hod"]}>
                <ConflictManagementPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/hod/faculty"
            element={
              <ProtectedRoute roles={["hod"]}>
                <FacultyManagementPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/hod/timetable"
            element={
              <ProtectedRoute roles={["hod"]}>
                <DepartmentTimeTablePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/faculty"
            element={
              <ProtectedRoute roles={["faculty"]}>
                <FacultyDashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/faculty/affected-classes"
            element={
              <ProtectedRoute roles={["faculty"]}>
                <AffectedClassesPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/faculty/compensation"
            element={
              <ProtectedRoute roles={["faculty"]}>
                <CompensationPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/department/select"
            element={
              <ProtectedRoute roles={["dean", "hod", "faculty"]}>
                <DepartmentSelectPage />
              </ProtectedRoute>
            }
          />
          <Route path="/timetable" element={<TimetablePage />} />

          <Route
            path="/absence"
            element={
              <ProtectedRoute roles={["faculty"]}>
                <AbsencePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/absence/emergency"
            element={
              <ProtectedRoute roles={["faculty"]}>
                <EmergencyAbsencePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/suggestions"
            element={
              <ProtectedRoute roles={["dean"]}>
                <SuggestionsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/inbox"
            element={
              <ProtectedRoute roles={["dean", "hod", "faculty"]}>
                <InboxPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/requests/status"
            element={
              <ProtectedRoute roles={["dean", "faculty"]}>
                <RequestStatusPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute roles={["dean", "hod", "faculty"]}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/reports"
            element={
              <ProtectedRoute roles={["dean", "hod", "faculty"]}>
                <ReportsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute roles={["dean", "hod", "faculty"]}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </AbsenceRequestsProvider>
  );
}
