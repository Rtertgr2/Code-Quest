import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function StudentHome() {
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/courses")
      .then(setCourses)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      <h1 className="page-title">วิชาของฉัน</h1>
      <p className="page-sub">เลือกวิชาที่เรียน — ทำด่านให้ครบเพื่อเก็บคะแนน</p>
      {error && <div className="alert">{error}</div>}
      <div className="course-grid">
        {courses.map((c) => {
          const pct = c.mission_count ? Math.round((c.completed_count / c.mission_count) * 100) : 0;
          return (
            <Link key={c.id} to={`/course/${c.id}`} className="course-card" style={{ "--accent": c.color }}>
              <div className="course-badge">{c.code}</div>
              <h2>{c.name}</h2>
              <p className="course-desc">{c.description}</p>
              <div className="course-progress">
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%`, background: c.color }} />
                </div>
                <span>
                  {c.completed_count}/{c.mission_count} ด่าน · {pct}%
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}