import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/auth/ProtectedRoute.jsx";
import AppLayout from "./layouts/AppLayout.jsx";
import AuthLayout from "./layouts/AuthLayout.jsx";
import LoginPage from "./pages/auth/LoginPage.jsx";
import NotFoundPage from "./pages/errors/NotFoundPage.jsx";
import UnauthorizedPage from "./pages/errors/UnauthorizedPage.jsx";
import DeanDashboardPage from "./pages/dean/DeanDashboardPage.jsx";
import HodDashboardPage from "./pages/hod/HodDashboardPage.jsx";
import FacultyDashboardPage from "./pages/faculty/FacultyDashboardPage.jsx";
import AffectedClassesPage from "./pages/faculty/AffectedClassesPage.jsx";
import CompensationPage from "./pages/faculty/CompensationPage.jsx";
import StudentDashboardPage from "./pages/student/StudentDashboardPage.jsx";
import StudentTimetableChangesPage from "./pages/student/StudentTimetableChangesPage.jsx";
import TimetablePage from "./pages/shared/TimetablePage.jsx";
import NotificationsPage from "./pages/shared/NotificationsPage.jsx";
import ProfilePage from "./pages/shared/ProfilePage.jsx";
import AbsencePage from "./pages/faculty/AbsencePage.jsx";
import EmergencyAbsencePage from "./pages/faculty/EmergencyAbsencePage.jsx";
import SuggestionsPage from "./pages/faculty/SuggestionsPage.jsx";
import InboxPage from "./pages/shared/InboxPage.jsx";
import RequestStatusPage from "./pages/shared/RequestStatusPage.jsx";
import ReportsPage from "./pages/shared/ReportsPage.jsx";
import DepartmentSelectPage from "./pages/shared/DepartmentSelectPage.jsx";
import { useAuth } from "./context/AuthContext.jsx";

function DashboardRedirect() {
  const { user } = useAuth();
  if (user?.role === "dean") return <Navigate to="/dean" replace />;
  if (user?.role === "hod") return <Navigate to="/hod" replace />;
  if (user?.role === "faculty") return <Navigate to="/faculty" replace />;
  if (user?.role === "student") return <Navigate to="/student" replace />;
  return <Navigate to="/unauthorized" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route path="/dean" element={<ProtectedRoute roles={["dean"]}><DeanDashboardPage /></ProtectedRoute>} />
          <Route path="/dean/dashboard" element={<ProtectedRoute roles={["dean"]}><DeanDashboardPage /></ProtectedRoute>} />
          <Route path="/hod" element={<ProtectedRoute roles={["hod"]}><HodDashboardPage /></ProtectedRoute>} />
          <Route path="/faculty" element={<ProtectedRoute roles={["faculty"]}><FacultyDashboardPage /></ProtectedRoute>} />
          <Route path="/faculty/affected-classes" element={<ProtectedRoute roles={["faculty"]}><AffectedClassesPage /></ProtectedRoute>} />
          <Route path="/faculty/compensation" element={<ProtectedRoute roles={["faculty"]}><CompensationPage /></ProtectedRoute>} />
          <Route path="/student" element={<ProtectedRoute roles={["student"]}><StudentDashboardPage /></ProtectedRoute>} />
          <Route path="/student/changes" element={<ProtectedRoute roles={["student"]}><StudentTimetableChangesPage /></ProtectedRoute>} />
          <Route path="/department/select" element={<DepartmentSelectPage />} />
          <Route path="/timetable" element={<TimetablePage />} />
          <Route path="/absence" element={<ProtectedRoute roles={["faculty"]}><AbsencePage /></ProtectedRoute>} />
          <Route path="/absence/emergency" element={<ProtectedRoute roles={["faculty"]}><EmergencyAbsencePage /></ProtectedRoute>} />
          <Route path="/suggestions" element={<ProtectedRoute roles={["dean", "hod", "faculty"]}><SuggestionsPage /></ProtectedRoute>} />
          <Route path="/inbox" element={<ProtectedRoute roles={["dean", "hod", "faculty"]}><InboxPage /></ProtectedRoute>} />
          <Route path="/requests/status" element={<RequestStatusPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/reports" element={<ProtectedRoute roles={["dean", "hod", "faculty"]}><ReportsPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
