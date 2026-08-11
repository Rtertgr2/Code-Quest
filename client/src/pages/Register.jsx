import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(username.trim(), password, fullName.trim());
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-logo">5</div>
        <h1>สมัครสมาชิก</h1>
        <p className="auth-sub">ลงทะเบียนเป็นนักเรียน</p>
        <form onSubmit={submit} className="auth-form">
          <label>
            ชื่อ-นามสกุล
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="เช่น ณัฐดนัย สุขใจ"
              autoFocus
              required
            />
          </label>
          <label>
            ชื่อผู้ใช้
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="เช่น s01"
              required
            />
          </label>
          <label>
            รหัสผ่าน (อย่างน้อย 6 ตัว)
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </label>
          {error && <div className="alert">{error}</div>}
          <button className="btn btn-primary" disabled={busy}>
            {busy ? "กำลังสมัคร..." : "สมัครสมาชิก"}
          </button>
        </form>
        <p className="auth-switch">
          มีบัญชีอยู่แล้ว? <Link to="/login">เข้าสู่ระบบ</Link>
        </p>
      </div>
    </div>
  );
}