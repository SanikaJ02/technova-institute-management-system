
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import { NotFound, Unauthorized } from "./pages/ErrorPages";
import ProtectedRoute from "./routes/ProtectedRoute";
import DashboardLayout from "./components/layout/DashboardLayout";

import AdminDashboard from "./pages/admin/AdminDashboard";
import StudentsPage from "./pages/admin/StudentsPage";
import StudentDetailsPage from "./pages/admin/StudentDetailsPage";
import FacultyPage from "./pages/admin/FacultyPage";
import BatchesPage from "./pages/admin/BatchesPage";
import AttendancePage from "./pages/admin/AttendancePage";
import PaymentsPage from "./pages/admin/PaymentsPage";
import AdmissionsPage from "./pages/admin/AdmissionsPage";

import FacultyDashboard from "./pages/faculty/FacultyDashboard";
import FacultyBatchPage from "./pages/faculty/FacultyBatchPage";
import StudentDashboard from "./pages/student/StudentDashboard";
import StudentBatchesPage from "./pages/student/BatchesPage";
import ApplicationsPage from "./pages/student/ApplicationsPage";
import ApplyPage from "./pages/student/ApplyPage";

function App() {

  return (
      <BrowserRouter>
        <Routes>

          {/* Public Routes */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Admin Routes */}
          <Route element={<ProtectedRoute allowedRole="ADMIN" />}>
            <Route
                path="/admin"
                element={<DashboardLayout title="Admin Dashboard" />}
            >
              <Route index element={<AdminDashboard />} />
              <Route path="students" element={<StudentsPage />} />
              <Route path="students/:studentId" element={<StudentDetailsPage />} />
              <Route path="faculty" element={<FacultyPage />} />
              <Route path="batches" element={<BatchesPage />} />
              <Route path="attendance" element={<AttendancePage />} />
              <Route path="payments" element={<PaymentsPage />} />
              <Route path="admissions" element={<AdmissionsPage />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
          </Route>

          {/* Faculty Routes */}
          <Route element={<ProtectedRoute allowedRole="FACULTY" />}>
            <Route
                path="/faculty"
                element={<DashboardLayout title="Faculty Dashboard" />}
            >
              <Route index element={<FacultyDashboard />} />
              <Route path="batches/:batchId" element={<FacultyBatchPage />} />
              <Route path="*" element={<Navigate to="/faculty" replace />} />
            </Route>
          </Route>

          {/* Student Routes */}
          <Route element={<ProtectedRoute allowedRole="STUDENT" />}>
            <Route
                path="/student"
                element={<DashboardLayout title="Student Dashboard" />}
            >
              <Route index element={<StudentDashboard />} />
              <Route path="batches" element={<StudentBatchesPage />} />
              <Route path="apply/:batchId" element={<ApplyPage />} />
              <Route path="applications" element={<ApplicationsPage />} />
              <Route path="*" element={<Navigate to="/student" replace />} />
            </Route>
          </Route>

          {/* Unauthorized Route */}
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Invalid Route */}
          <Route path="*" element={<NotFound />} />

        </Routes>
      </BrowserRouter>
  );
}

export default App;
