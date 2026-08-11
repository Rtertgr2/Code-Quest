import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import path from "path";
import { fileURLToPath } from "url";
import db from "./db.js";
import { signToken, authRequired, roleRequired } from "./auth.js";
import { seed } from "./seed.js";

seed();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(cors());
app.use(express.json());

const clientDist = path.join(__dirname, "..", "..", "client", "dist");
app.use(express.static(clientDist));

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.post("/api/auth/register", (req, res) => {
  const { username, password, fullName } = req.body || {};
  if (!username || !password || !fullName) {
    return res.status(400).json({ error: "กรอกข้อมูลให้ครบ" });
  }
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return res.status(400).json({ error: "ชื่อผู้ใช้ต้องเป็นตัวอักษร/ตัวเลข 3-20 ตัว" });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "รหัสผ่านอย่างน้อย 6 ตัว" });
  }
  const exists = db.prepare("SELECT 1 FROM users WHERE username = ?").get(username);
  if (exists) return res.status(409).json({ error: "ชื่อผู้ใช้นี้มีอยู่แล้ว" });

  const hash = bcrypt.hashSync(password, 10);
  const insertUser = db.prepare(
    "INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, 'student')"
  );
  const { lastInsertRowid } = insertUser.run(username, hash, fullName);

  const enroll = db.prepare("INSERT INTO course_students (course_id, student_id) VALUES (?, ?)");
  const enrollAll = db.transaction(() => {
    const courseIds = db.prepare("SELECT id FROM courses").all();
    for (const c of courseIds) enroll.run(c.id, lastInsertRowid);
  });
  enrollAll();

  const user = { id: lastInsertRowid, username, role: "student" };
  res.status(201).json({ token: signToken(user), user: { id: user.id, username, fullName, role: "student" } });
});

app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: "กรอกข้อมูลให้ครบ" });

  const row = db.prepare("SELECT * FROM users WHERE username = ?").get(username);
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
  }

  res.json({
    token: signToken(row),
    user: { id: row.id, username: row.username, fullName: row.full_name, role: row.role },
  });
});

app.get("/api/auth/me", authRequired, (req, res) => {
  const row = db
    .prepare("SELECT id, username, full_name, role FROM users WHERE id = ?")
    .get(req.user.id);
  if (!row) return res.status(404).json({ error: "ไม่พบผู้ใช้" });
  res.json({ id: row.id, username: row.username, fullName: row.full_name, role: row.role });
});

app.get("/api/courses", authRequired, (req, res) => {
  if (req.user.role === "student") {
    const courses = db
      .prepare(
        `SELECT c.id, c.code, c.name, c.description, c.color,
                (SELECT COUNT(*) FROM missions m WHERE m.course_id = c.id) AS mission_count,
                (SELECT COUNT(*) FROM mission_progress p
                  JOIN missions m ON m.id = p.mission_id
                  WHERE m.course_id = c.id AND p.student_id = ?) AS completed_count
         FROM courses c
         JOIN course_students cs ON cs.course_id = c.id
         WHERE cs.student_id = ?
         ORDER BY c.id`
      )
      .all(req.user.id, req.user.id);
    return res.json(courses);
  }

  if (req.user.role === "teacher") {
    const courses = db
      .prepare(
        `SELECT c.id, c.code, c.name, c.description, c.color,
                (SELECT COUNT(*) FROM missions m WHERE m.course_id = c.id) AS mission_count
         FROM courses c
         JOIN course_teachers ct ON ct.course_id = c.id
         WHERE ct.teacher_id = ?
         ORDER BY c.id`
      )
      .all(req.user.id);
    return res.json(courses);
  }

  const courses = db
    .prepare(
      `SELECT c.id, c.code, c.name, c.description, c.color,
              (SELECT COUNT(*) FROM missions m WHERE m.course_id = c.id) AS mission_count
       FROM courses c ORDER BY c.id`
    )
    .all();
  res.json(courses);
});

app.get("/api/courses/:id/missions", authRequired, (req, res) => {
  const courseId = Number(req.params.id);
  const course = db.prepare("SELECT * FROM courses WHERE id = ?").get(courseId);
  if (!course) return res.status(404).json({ error: "ไม่พบคอร์ส" });

  let missions;
  if (req.user.role === "student") {
    missions = db
      .prepare(
        `SELECT m.id, m.title, m.description, m.sort_order, m.max_points,
                p.completed_at AS completed_at
         FROM missions m
         LEFT JOIN mission_progress p ON p.mission_id = m.id AND p.student_id = ?
         WHERE m.course_id = ?
         ORDER BY m.sort_order`
      )
      .all(req.user.id, courseId);
  } else {
    missions = db
      .prepare(
        `SELECT m.id, m.title, m.description, m.sort_order, m.max_points
         FROM missions m WHERE m.course_id = ? ORDER BY m.sort_order`
      )
      .all(courseId);
  }
  res.json({ course, missions });
});

app.get("/api/teacher/students/:courseId", authRequired, roleRequired("teacher", "admin"), (req, res) => {
  const courseId = Number(req.params.courseId);
  if (req.user.role === "teacher") {
    const owns = db
      .prepare("SELECT 1 FROM course_teachers WHERE course_id = ? AND teacher_id = ?")
      .get(courseId, req.user.id);
    if (!owns) return res.status(403).json({ error: "คุณไม่ได้สอนคอร์สนี้" });
  }

  const students = db
    .prepare(
      `SELECT u.id, u.username, u.full_name,
              (SELECT COUNT(*) FROM mission_progress p
                JOIN missions m ON m.id = p.mission_id
                WHERE m.course_id = ? AND p.student_id = u.id) AS completed_count,
              (SELECT COUNT(*) FROM missions m WHERE m.course_id = ?) AS total_count,
              (SELECT COALESCE(SUM(p.xp_earned), 0) FROM mission_progress p
                JOIN missions m ON m.id = p.mission_id
                WHERE m.course_id = ? AND p.student_id = u.id) AS total_points,
              (SELECT COALESCE(SUM(m.max_points), 0) FROM missions m WHERE m.course_id = ?) AS max_points
       FROM users u
       JOIN course_students cs ON cs.student_id = u.id
       WHERE cs.course_id = ? AND u.role = 'student'
       ORDER BY u.full_name`
    )
    .all(courseId, courseId, courseId, courseId, courseId);

  res.json({ courseId, students });
});

app.post("/api/missions/:id/complete", authRequired, roleRequired("student"), (req, res) => {
  const missionId = Number(req.params.id);
  const mission = db.prepare("SELECT * FROM missions WHERE id = ?").get(missionId);
  if (!mission) return res.status(404).json({ error: "ไม่พบด่าน" });

  const enrolled = db
    .prepare(
      "SELECT 1 FROM course_students cs JOIN missions m ON m.course_id = cs.course_id WHERE cs.student_id = ? AND m.id = ?"
    )
    .get(req.user.id, missionId);
  if (!enrolled) return res.status(403).json({ error: "คุณไม่ได้ลงเรียนคอร์สนี้" });

  const already = db
    .prepare("SELECT 1 FROM mission_progress WHERE student_id = ? AND mission_id = ?")
    .get(req.user.id, missionId);
  if (already) return res.json({ alreadyCompleted: true, xp: mission.max_points });

  db.prepare("INSERT INTO mission_progress (student_id, mission_id, xp_earned) VALUES (?, ?, ?)").run(
    req.user.id,
    missionId,
    mission.max_points
  );
  res.json({ completed: true, xp: mission.max_points });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(clientDist, "index.html"));
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`http://localhost:${PORT}`);
});
