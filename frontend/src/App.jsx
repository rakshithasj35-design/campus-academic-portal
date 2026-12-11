import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import PublicLayout from "./layouts/PublicLayout";
import DashboardLayout from "./layouts/DashboardLayout";

// Public Pages
import HomePage from "./pages/public/HomePage";
import AboutPage from "./pages/public/AboutPage";
import ContactPage from "./pages/public/ContactPage";
import RegisterPage from "./pages/public/RegisterPage";
import LoginPage from "./pages/public/LoginPage";
import AdminLoginPage from "./pages/public/AdminLoginPage";
import FacultyLoginPage from "./pages/public/FacultyLoginPage";
import StudentLoginPage from "./pages/public/StudentLoginPage";
import ForgotPasswordPage from "./pages/public/ForgotPasswordPage";

// Admin Pages (26)
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminProfilePage from "./pages/admin/AdminProfilePage";
import ManageStudentsPage from "./pages/admin/ManageStudentsPage";
import AddStudentPage from "./pages/admin/AddStudentPage";
import EditStudentPage from "./pages/admin/EditStudentPage";
import ViewStudentDetailsPage from "./pages/admin/ViewStudentDetailsPage";
import ManageFacultyPage from "./pages/admin/ManageFacultyPage";
import AddFacultyPage from "./pages/admin/AddFacultyPage";
import EditFacultyPage from "./pages/admin/EditFacultyPage";
import ViewFacultyDetailsPage from "./pages/admin/ViewFacultyDetailsPage";
import ManageSectionsPage from "./pages/admin/ManageSectionsPage";
import AddSectionPage from "./pages/admin/AddSectionPage";
import EditSectionPage from "./pages/admin/EditSectionPage";
import ManageCoursesPage from "./pages/admin/ManageCoursesPage";
import AddCoursePage from "./pages/admin/AddCoursePage";
import EditCoursePage from "./pages/admin/EditCoursePage";
import ViewCourseDetailsPage from "./pages/admin/ViewCourseDetailsPage";
import AdminViewAttendancePage from "./pages/admin/AdminViewAttendancePage";
import AdminViewMarksPage from "./pages/admin/AdminViewMarksPage";
import ManageUsersPage from "./pages/admin/ManageUsersPage";
import AdminAttendanceReportsPage from "./pages/admin/AdminAttendanceReportsPage";
import AdminMarksReportsPage from "./pages/admin/AdminMarksReportsPage";
import StudentSearchPage from "./pages/admin/StudentSearchPage";
import FacultySearchPage from "./pages/admin/FacultySearchPage";
import CourseSearchPage from "./pages/admin/CourseSearchPage";
import AdminSettingsPage from "./pages/admin/AdminSettingsPage";

// Faculty Pages (13)
import FacultyDashboardPage from "./pages/faculty/FacultyDashboardPage";
import FacultyProfilePage from "./pages/faculty/FacultyProfilePage";
import FacultyCoursesPage from "./pages/faculty/FacultyCoursesPage";
import FacultyCourseDetailsPage from "./pages/faculty/FacultyCourseDetailsPage";
import FacultyStudentsPage from "./pages/faculty/FacultyStudentsPage";
import MarkAttendancePage from "./pages/faculty/MarkAttendancePage";
import FacultyViewAttendancePage from "./pages/faculty/FacultyViewAttendancePage";
import UpdateAttendancePage from "./pages/faculty/UpdateAttendancePage";
import EnterMarksPage from "./pages/faculty/EnterMarksPage";
import UpdateMarksPage from "./pages/faculty/UpdateMarksPage";
import FacultyViewMarksPage from "./pages/faculty/FacultyViewMarksPage";
import FacultyAttendanceReportsPage from "./pages/faculty/FacultyAttendanceReportsPage";
import FacultyPerformanceReportsPage from "./pages/faculty/FacultyPerformanceReportsPage";

// Student Pages (14)
import StudentDashboardPage from "./pages/student/StudentDashboardPage";
import StudentProfilePage from "./pages/student/StudentProfilePage";
import StudentPersonalDetailsPage from "./pages/student/StudentPersonalDetailsPage";
import StudentSectionPage from "./pages/student/StudentSectionPage";
import StudentCoursesPage from "./pages/student/StudentCoursesPage";
import StudentCourseDetailsPage from "./pages/student/StudentCourseDetailsPage";
import StudentAttendancePage from "./pages/student/StudentAttendancePage";
import StudentAttendancePercentagePage from "./pages/student/StudentAttendancePercentagePage";
import StudentMarksPage from "./pages/student/StudentMarksPage";
import StudentIA1Page from "./pages/student/StudentIA1Page";
import StudentIA2Page from "./pages/student/StudentIA2Page";
import StudentIA3Page from "./pages/student/StudentIA3Page";
import StudentAssignmentPage from "./pages/student/StudentAssignmentPage";
import StudentPerformanceReportPage from "./pages/student/StudentPerformanceReportPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/faculty/login" element={<FacultyLoginPage />} />
            <Route path="/student/login" element={<StudentLoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>

          {/* Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={["Admin"]} />}>
            <Route path="/admin" element={<DashboardLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="profile" element={<AdminProfilePage />} />
              <Route path="students" element={<ManageStudentsPage />} />
              <Route path="students/add" element={<AddStudentPage />} />
              <Route path="students/edit/:id" element={<EditStudentPage />} />
              <Route path="students/view/:id" element={<ViewStudentDetailsPage />} />
              <Route path="faculty" element={<ManageFacultyPage />} />
              <Route path="faculty/add" element={<AddFacultyPage />} />
              <Route path="faculty/edit/:id" element={<EditFacultyPage />} />
              <Route path="faculty/view/:id" element={<ViewFacultyDetailsPage />} />
              <Route path="sections" element={<ManageSectionsPage />} />
              <Route path="sections/add" element={<AddSectionPage />} />
              <Route path="sections/edit/:id" element={<EditSectionPage />} />
              <Route path="courses" element={<ManageCoursesPage />} />
              <Route path="courses/add" element={<AddCoursePage />} />
              <Route path="courses/edit/:id" element={<EditCoursePage />} />
              <Route path="courses/view/:id" element={<ViewCourseDetailsPage />} />
              <Route path="attendance" element={<AdminViewAttendancePage />} />
              <Route path="marks" element={<AdminViewMarksPage />} />
              <Route path="users" element={<ManageUsersPage />} />
              <Route path="reports" element={<Navigate to="/admin/reports/attendance" replace />} />
              <Route path="reports/attendance" element={<AdminAttendanceReportsPage />} />
              <Route path="reports/marks" element={<AdminMarksReportsPage />} />
              <Route path="search/students" element={<StudentSearchPage />} />
              <Route path="search/faculty" element={<FacultySearchPage />} />
              <Route path="search/courses" element={<CourseSearchPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>

          {/* Faculty Routes */}
          <Route element={<ProtectedRoute allowedRoles={["Faculty"]} />}>
            <Route path="/faculty" element={<DashboardLayout />}>
              <Route index element={<Navigate to="/faculty/dashboard" replace />} />
              <Route path="dashboard" element={<FacultyDashboardPage />} />
              <Route path="profile" element={<FacultyProfilePage />} />
              <Route path="courses" element={<FacultyCoursesPage />} />
              <Route path="courses/:id" element={<FacultyCourseDetailsPage />} />
              <Route path="students" element={<FacultyStudentsPage />} />
              <Route path="attendance" element={<FacultyViewAttendancePage />} />
              <Route path="attendance/mark" element={<MarkAttendancePage />} />
              <Route path="attendance/update" element={<UpdateAttendancePage />} />
              <Route path="marks" element={<FacultyViewMarksPage />} />
              <Route path="marks/add" element={<EnterMarksPage />} />
              <Route path="marks/update" element={<UpdateMarksPage />} />
              <Route path="marks/edit/:id" element={<UpdateMarksPage />} />
              <Route path="reports" element={<Navigate to="/faculty/reports/attendance" replace />} />
              <Route path="reports/attendance" element={<FacultyAttendanceReportsPage />} />
              <Route path="reports/performance" element={<FacultyPerformanceReportsPage />} />
            </Route>
          </Route>

          {/* Student Routes */}
          <Route element={<ProtectedRoute allowedRoles={["Student"]} />}>
            <Route path="/student" element={<DashboardLayout />}>
              <Route index element={<Navigate to="/student/dashboard" replace />} />
              <Route path="dashboard" element={<StudentDashboardPage />} />
              <Route path="profile" element={<StudentProfilePage />} />
              <Route path="personal-details" element={<StudentPersonalDetailsPage />} />
              <Route path="section" element={<StudentSectionPage />} />
              <Route path="courses" element={<StudentCoursesPage />} />
              <Route path="courses/:id" element={<StudentCourseDetailsPage />} />
              <Route path="attendance" element={<StudentAttendancePage />} />
              <Route path="attendance-percentage" element={<StudentAttendancePercentagePage />} />
              <Route path="marks" element={<StudentMarksPage />} />
              <Route path="marks/ia1" element={<StudentIA1Page />} />
              <Route path="marks/ia2" element={<StudentIA2Page />} />
              <Route path="marks/ia3" element={<StudentIA3Page />} />
              <Route path="marks/assignment" element={<StudentAssignmentPage />} />
              <Route path="reports" element={<StudentPerformanceReportPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
