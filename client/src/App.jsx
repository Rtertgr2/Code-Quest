import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import StudentHome from "./pages/StudentHome.jsx";
import CourseDetail from "./pages/CourseDetail.jsx";
import TeacherDashboard from "./pages/TeacherDashboard.jsx";
import Layout from "./components/Layout.jsx";

function RequireAuth({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">กำลังโหลด...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();

  function Home() {
    if (!user) return <Navigate to="/login" replace />;
    if (user.role === "student") return <StudentHome />;
    if (user.role === "teacher") return <TeacherDashboard />;
    return <div>หน้าผู้ดูแลระบบ (เร็วๆ นี้)</div>;
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Home />} />
        <Route
          path="/course/:id"
          element={
            <RequireAuth roles={["student"]}>
              <CourseDetail />
            </RequireAuth>
          }
        />
        <Route
          path="/teacher/:courseId"
          element={
            <RequireAuth roles={["teacher", "admin"]}>
              <TeacherDashboard />
            </RequireAuth>
          }
        />
      </Route>
    </Routes>
  );
}