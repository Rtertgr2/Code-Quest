import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";

export default function CourseDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  function load() {
    api(`/api/courses/${id}/missions`)
      .then(setData)
      .catch((e) => setMsg(e.message));
  }

  useEffect(load, [id]);

  async function complete(mission) {
    setBusy(true);
    setMsg("");
    try {
      const r = await api(`/api/missions/${mission.id}/complete`, { method: "POST" });
      setMsg(r.alreadyCompleted ? "ด่านนี้ทำเสร็จไปแล้ว" : `เสร็จสิ้น! ได้ ${r.xp} คะแนน`);
      load();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (!data) return <div className="loading">กำลังโหลด...</div>;

  const completedCount = data.missions.filter((m) => m.completed_at).length;
  const totalPoints = data.missions.reduce((s, m) => s + (m.completed_at ? m.max_points : 0), 0);

  return (
    <div>
      <Link to="/" className="back-link">← กลับหน้าวิชา</Link>
      <h1 className="page-title" style={{ color: data.course.color }}>{data.course.name}</h1>
      <p className="page-sub">{data.course.description}</p>
      <p className="score-chip">
        คะแนนรวม: <b>{totalPoints}</b> / {data.missions.reduce((s, m) => s + m.max_points, 0)} · ทำแล้ว{" "}
        {completedCount}/{data.missions.length} ด่าน
      </p>
      {msg && <div className="alert alert-info">{msg}</div>}

      <div className="mission-list">
        {data.missions.map((m, i) => (
          <div key={m.id} className={`mission-item ${m.completed_at ? "done" : ""}`}>
            <div className="mission-num">{m.completed_at ? "✓" : i + 1}</div>
            <div className="mission-body">
              <h3>{m.title}</h3>
              <p>{m.description}</p>
            </div>
            <div className="mission-side">
              <span className="mission-points">{m.max_points} คะแนน</span>
              {m.completed_at ? (
                <span className="badge-done">เสร็จแล้ว</span>
              ) : (
                <button className="btn btn-primary btn-sm" onClick={() => complete(m)} disabled={busy}>
                  ทำด่านนี้
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}