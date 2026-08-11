import jwt from "jsonwebtoken";

export const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-5minweb-platform";

export function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "ไม่มีการล็อกอิน" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Token หมดอายุหรือไม่ถูกต้อง" });
  }
}

export function roleRequired(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "ไม่มีสิทธิ์เข้าถึง" });
    }
    next();
  };
}

export async function courseTeacherRequired(courseId, req) {
  const { db } = await import("./db.js");
  if (req.user.role === "admin") return true;
  if (req.user.role !== "teacher") return false;
  const row = db
    .prepare("SELECT 1 FROM course_teachers WHERE course_id = ? AND teacher_id = ?")
    .get(courseId, req.user.id);
  return !!row;
}
