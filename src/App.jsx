import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import ProtectedRoute, { PublicOnlyRoute } from './components/ProtectedRoute.jsx';
import DashboardLayout from './components/DashboardLayout.jsx';
import { FullPageLoader } from './components/ui/Spinner.jsx';
import { getHomePath } from './utils/format.js';
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import ForgotPassword from './pages/auth/ForgotPassword.jsx';
import StudentDashboard from './pages/student/StudentDashboard.jsx';
import StudentQuizzes from './pages/student/Quizzes.jsx';
import QuizInstructions from './pages/student/QuizInstructions.jsx';
import Exam from './pages/student/Exam.jsx';
import StudentResults from './pages/student/Results.jsx';
import ResultDetail from './pages/student/ResultDetail.jsx';
import StudentAttempts from './pages/student/Attempts.jsx';
import Profile from './pages/student/Profile.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import SubjectManagement from './pages/admin/Subject.jsx';
import AdminQuizzes from './pages/admin/Quizzes.jsx';
import QuizForm from './pages/admin/QuizForm.jsx';
import QuizQuestions from './pages/admin/QuizQuestions.jsx';
import QuizStatistics from './pages/admin/QuizStatistics.jsx';
import AdminStudents from './pages/admin/Students.jsx';
import AdminResults from './pages/admin/Results.jsx';
import AdminAttempts from './pages/admin/Attempts.jsx';
import AuthorizedStudents from './pages/admin/AuthorizedStudents.jsx';
import NotFound from './pages/NotFound.jsx';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  return <Navigate to={getHomePath(user)} replace />;
}

function LegacyAdminRedirect() {
  const location = useLocation();
  const target = `${location.pathname.replace(/^\/admin/, '/teacher')}${location.search}`;
  return <Navigate to={target} replace />;
}

export default function App() {
  return (
    <Routes future={{ v7_relativeSplatPath: true }}>
      <Route path="/" element={<HomeRedirect />} />

      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <Login />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <Register />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicOnlyRoute>
            <ForgotPassword />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/reset-password"
        element={
          <PublicOnlyRoute>
            <ForgotPassword />
          </PublicOnlyRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute roles={['student']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/quizzes" element={<StudentQuizzes />} />
        <Route path="/student/quizzes/:id" element={<QuizInstructions />} />
        <Route path="/student/results" element={<StudentResults />} />
        <Route path="/student/results/:id" element={<ResultDetail />} />
        <Route path="/student/attempts" element={<StudentAttempts />} />
        <Route path="/student/profile" element={<Profile />} />
      </Route>

      <Route
        path="/student/exam/:attemptId"
        element={
          <ProtectedRoute roles={['student']}>
            <Exam />
          </ProtectedRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute roles={['teacher', 'admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/teacher/dashboard" element={<AdminDashboard />} />
        <Route path="/teacher/subject" element={<SubjectManagement />} />
        <Route path="/teacher/quizzes" element={<AdminQuizzes />} />
        <Route path="/teacher/quizzes/new" element={<QuizForm />} />
        <Route path="/teacher/quizzes/:id/edit" element={<QuizForm />} />
        <Route path="/teacher/quizzes/:id/questions" element={<QuizQuestions />} />
        <Route path="/teacher/quizzes/:id/statistics" element={<QuizStatistics />} />
        <Route path="/teacher/quizzes/:id/authorized-students" element={<AuthorizedStudents />} />
        <Route path="/teacher/quizzes/:id/attempt-history" element={<AuthorizedStudents />} />
        <Route path="/teacher/students" element={<AdminStudents />} />
        <Route path="/teacher/results" element={<AdminResults />} />
        <Route path="/teacher/results/:id" element={<ResultDetail />} />
        <Route path="/teacher/attempts" element={<AdminAttempts />} />
        <Route path="/teacher/profile" element={<Profile />} />
      </Route>

      <Route path="/admin/*" element={<LegacyAdminRedirect />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
