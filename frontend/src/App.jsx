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
import StudentDashboardPage from "./pages/student/StudentDashboardPage.jsx";
import TimetablePage from "./pages/shared/TimetablePage.jsx";
import NotificationsPage from "./pages/shared/NotificationsPage.jsx";
import ProfilePage from "./pages/shared/ProfilePage.jsx";
import AbsencePage from "./pages/faculty/AbsencePage.jsx";
import EmergencyAbsencePage from "./pages/faculty/EmergencyAbsencePage.jsx";
import SuggestionsPage from "./pages/faculty/SuggestionsPage.jsx";
import InboxPage from "./pages/shared/InboxPage.jsx";
import ReportsPage from "./pages/shared/ReportsPage.jsx";
import DepartmentSelectPage from "./pages/shared/DepartmentSelectPage.jsx";

function Placeholder({ title }) {
  return <section className="page-container"><h1 className="page-title">{title}</h1><p className="text-slate-600">This screen is scaffolded. Connect it to the backend API and implement its workflow.</p></section>;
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
          <Route path="/dashboard" element={<Placeholder title="Dashboard" />} />
          <Route path="/dean" element={<ProtectedRoute roles={["dean"]}><DeanDashboardPage /></ProtectedRoute>} />
          <Route path="/hod" element={<ProtectedRoute roles={["hod"]}><HodDashboardPage /></ProtectedRoute>} />
          <Route path="/faculty" element={<ProtectedRoute roles={["faculty"]}><FacultyDashboardPage /></ProtectedRoute>} />
          <Route path="/student" element={<ProtectedRoute roles={["student"]}><StudentDashboardPage /></ProtectedRoute>} />
          <Route path="/department/select" element={<DepartmentSelectPage />} />
          <Route path="/timetable" element={<TimetablePage />} />
          <Route path="/absence" element={<ProtectedRoute roles={["faculty"]}><AbsencePage /></ProtectedRoute>} />
          <Route path="/absence/emergency" element={<ProtectedRoute roles={["faculty"]}><EmergencyAbsencePage /></ProtectedRoute>} />
          <Route path="/suggestions" element={<ProtectedRoute roles={["faculty", "hod"]}><SuggestionsPage /></ProtectedRoute>} />
          <Route path="/inbox" element={<InboxPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
