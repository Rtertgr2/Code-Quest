import bcrypt from "bcryptjs";
import db from "./db.js";

const courses = [
  { code: "WEB101", name: "Web Development", description: "HTML, CSS, JavaScript, PHP/Node และ Database", color: "#22d3ee" },
  { code: "GAME201", name: "Game Development", description: "เขียนเกมด้วย JavaScript: loop, canvas, sprite, score", color: "#a78bfa" },
  { code: "IOT301", name: "IoT", description: "Arduino ผ่าน Wokwi และวงจรลอจิกพื้นฐาน", color: "#34d399" },
];

const teachers = [
  { username: "tweb", password: "teacher123", full_name: "ครูสมชาย ใจดี", course: "WEB101" },
  { username: "tgame", password: "teacher123", full_name: "ครูสมหญิง รักเกม", course: "GAME201" },
  { username: "tiot", password: "teacher123", full_name: "ครูอนุชา วงจร", course: "IOT301" },
];

const missionsPerCourse = {
  WEB101: [
    { title: "Your First Website", description: "สร้างหน้าเว็บแรกด้วย HTML CSS JavaScript", points: 10 },
    { title: "About Me", description: "เพิ่มย่อหน้า ลิงก์ และลิสต์", points: 10 },
    { title: "Add an Image", description: "แสดงรูปภาพและ alt text", points: 10 },
    { title: "Profile Card", description: "การ์ดโปรไฟล์ด้วย CSS", points: 10 },
    { title: "PHP Basics", description: "พื้นฐาน PHP และตัวแปร", points: 20 },
    { title: "Database CRUD", description: "สร้างตารางและ CRUD เบื้องต้น", points: 20 },
  ],
  GAME201: [
    { title: "JS Loop & Events", description: "ลูปและ event พื้นฐานเกม", points: 10 },
    { title: "Click Counter Game", description: "เกมนับคลิก", points: 15 },
    { title: "Canvas Drawing", description: "วาดด้วย canvas", points: 15 },
    { title: "Sprite & Movement", description: "ตัวละครเคลื่อนที่", points: 20 },
    { title: "Score & Win Condition", description: "ระบบคะแนนและเงื่อนไขชนะ", points: 20 },
  ],
  IOT301: [
    { title: "Blink LED", description: "กระพริบ LED ด้วย Arduino (Wokwi)", points: 10 },
    { title: "Logic Gates", description: "วงจร AND OR NOT และ truth table", points: 15 },
    { title: "Button + LED", description: "ปุ่มกดควบคุม LED", points: 15 },
    { title: "Traffic Light", description: "ไฟจราจร 3 ดวง", points: 20 },
  ],
};

export function seed() {
  const hasUsers = db.prepare("SELECT COUNT(*) AS c FROM users").get().c > 0;
  if (hasUsers) {
    console.log("ข้อมูลมีอยู่แล้ว — ข้าม seed");
    return;
  }

  const insertUser = db.prepare(
    "INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)"
  );
  const insertCourse = db.prepare(
    "INSERT INTO courses (code, name, description, color) VALUES (?, ?, ?, ?)"
  );
  const insertTeacher = db.prepare(
    "INSERT INTO course_teachers (course_id, teacher_id) VALUES (?, ?)"
  );
  const insertStudent = db.prepare(
    "INSERT INTO course_students (course_id, student_id) VALUES (?, ?)"
  );
  const insertMission = db.prepare(
    "INSERT INTO missions (course_id, title, description, sort_order, max_points) VALUES (?, ?, ?, ?, ?)"
  );

  const seedAll = db.transaction(() => {
    const courseIds = {};
    for (const c of courses) {
      const { lastInsertRowid } = insertCourse.run(c.code, c.name, c.description, c.color);
      courseIds[c.code] = lastInsertRowid;
    }

    for (const t of teachers) {
      const hash = bcrypt.hashSync(t.password, 10);
      const { lastInsertRowid } = insertUser.run(t.username, hash, t.full_name, "teacher");
      insertTeacher.run(courseIds[t.course], lastInsertRowid);
    }

    const adminHash = bcrypt.hashSync("admin123", 10);
    insertUser.run("admin", adminHash, "ผู้ดูแลระบบ", "admin");

    const studentHash = bcrypt.hashSync("student123", 10);
    const studentIds = [];
    for (let i = 1; i <= 40; i++) {
      const name = `นักเรียน${String(i).padStart(2, "0")}`;
      const { lastInsertRowid } = insertUser.run(
        `s${String(i).padStart(2, "0")}`,
        studentHash,
        name,
        "student"
      );
      studentIds.push(lastInsertRowid);
    }

    for (const sid of studentIds) {
      for (const cid of Object.values(courseIds)) {
        insertStudent.run(cid, sid);
      }
    }

    for (const [code, missions] of Object.entries(missionsPerCourse)) {
      missions.forEach((m, i) => {
        insertMission.run(courseIds[code], m.title, m.description, i + 1, m.points);
      });
    }
  });

  seedAll();
  console.log("Seed เสร็จ: 3 คอร์ส, 3 ครู, 1 admin, 40 นักเรียน, 15 ด่าน");
}

if (process.argv[1] && process.argv[1].endsWith("seed.js")) {
  seed();
}
