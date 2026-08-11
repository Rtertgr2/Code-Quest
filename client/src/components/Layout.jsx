import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

const roleLabel = {
  student: "นักเรียน",
  teacher: "อาจารย์",
  admin: "ผู้ดูแลระบบ",
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="logo">
          <span className="logo-mark">5</span> Code Quest
        </Link>
        <div className="topbar-right">
          <span className="user-chip">
            {user.fullName} · {roleLabel[user.role] || user.role}
          </span>
          <button className="btn btn-ghost" onClick={handleLogout}>
            ออกจากระบบ
          </button>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}