import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function TeacherDashboard() {
  const { courseId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/courses")
      .then((cs) => {
        setCourses(cs);
        if (!courseId && cs.length > 0) navigate(`/teacher/${cs[0].id}`, { replace: true });
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!courseId) return;
    setError("");
    api(`/api/teacher/students/${courseId}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [courseId]);

  function exportCSV() {
    if (!data) return;
    const header = "ชื่อ,ชื่อผู้ใช้,ด่านที่ทำ,คะแนน,รวมคะแนนเต็ม\n";
    const rows = data.students.map(
      (s) => `${s.full_name},${s.username},${s.completed_count}/${s.total_count},${s.total_points},${s.max_points}`
    );
    const blob = new Blob(["\uFEFF" + header + rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `score_${data.courseId}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const active = courses.find((c) => String(c.id) === String(courseId));

  return (
    <div>
      <h1 className="page-title">กระดานคะแนน</h1>
      <p className="page-sub">
        อาจารย์ {user.fullName} — ดูผลการเรียนของวิชาที่ท่านสอน
      </p>

      <div className="course-tabs">
        {courses.map((c) => (
          <Link
            key={c.id}
            to={`/teacher/${c.id}`}
            className={`course-tab ${String(c.id) === String(courseId) ? "active" : ""}`}
            style={{ "--accent": c.color }}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {error && <div className="alert">{error}</div>}

      {data && (
        <>
          <div className="dash-bar">
            <div className="dash-stat">
              <span className="stat-num">{data.students.length}</span>
              <span className="stat-label">นักเรียน</span>
            </div>
            <div className="dash-stat">
              <span className="stat-num">{active ? active.mission_count : "?"}</span>
              <span className="stat-label">ด่านทั้งหมด</span>
            </div>
            <button className="btn btn-primary" onClick={exportCSV}>
              ⬇ Export Excel (CSV)
            </button>
          </div>

          <div className="table-wrap">
            <table className="score-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>ชื่อ-นามสกุล</th>
                  <th>ชื่อผู้ใช้</th>
                  <th>ด่านที่ทำ</th>
                  <th>คะแนน</th>
                  <th>เปอร์เซ็นต์</th>
                </tr>
              </thead>
              <tbody>
                {data.students.map((s, i) => {
                  const pct = s.max_points ? Math.round((s.total_points / s.max_points) * 100) : 0;
                  return (
                    <tr key={s.id}>
                      <td>{i + 1}</td>
                      <td>{s.full_name}</td>
                      <td className="mono">{s.username}</td>
                      <td>
                        {s.completed_count}/{s.total_count}
                      </td>
                      <td className="mono">
                        {s.total_points}/{s.max_points}
                      </td>
                      <td>
                        <div className="mini-progress">
                          <div className="progress-track">
                            <div className="progress-fill" style={{ width: `${pct}%` }} />
                          </div>
                          <span>{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}