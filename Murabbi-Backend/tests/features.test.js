// API tests for the features from the project's feature list: coordinator
// role, encrypted chat history, concerns and escalation, session rules,
// system settings, analytics, goal approval and role management.
// Requires a running MongoDB. Uses its own database, wiped on each run.
//
//   npm test

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { spawn, execFileSync } = require("node:child_process");
const path = require("node:path");
const mongoose = require("mongoose");

const ROOT = path.resolve(__dirname, "..");
const PORT = 5056;
const BASE = `http://127.0.0.1:${PORT}/api`;
const MONGO_URI = process.env.MONGO_URI_TEST_FEATURES || "mongodb://127.0.0.1:27017/murabbi_test_features";
const PASSWORD = "Murabbi@123";
const env = {
  ...process.env,
  MONGO_URI,
  PORT: String(PORT),
  JWT_SECRET: "test-secret",
  GEMINI_API_KEY: "",
  OPENAI_API_KEY: "",
  SMTP_USER: "",
  SMTP_PASS: "",
  NODE_ENV: "test",
  SEED_PASSWORD: PASSWORD,
};

let server;
const tokens = {};

const api = async (method, url, { token, body } = {}) => {
  const response = await fetch(BASE + url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
};

const login = async (email, role) => {
  const { status, data } = await api("POST", "/auth/login", { body: { email, password: PASSWORD, role } });
  assert.equal(status, 200, data.message);
  return data.token;
};

// Monday 10:00 local time, `weeks` weeks from now.
const mondayIn = (weeks, hour) => {
  const date = new Date();
  date.setDate(date.getDate() + ((8 - date.getDay()) % 7 || 7) + 7 * weeks);
  date.setHours(hour, 0, 0, 0);
  return date;
};

before(async () => {
  await mongoose.connect(MONGO_URI);
  await mongoose.connection.dropDatabase();

  execFileSync("node", ["database/seed.js"], { cwd: ROOT, env, stdio: "ignore" });

  server = spawn("node", ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Server did not start")), 15000);
    server.stdout.on("data", (chunk) => {
      if (String(chunk).includes("MURAABI BACKEND STARTED")) {
        clearTimeout(timer);
        resolve();
      }
    });
    server.on("exit", (code) => reject(new Error(`Server exited with ${code}`)));
  });

  tokens.admin = await login("admin.demo@murabbi.com", "admin");
  tokens.mentor = await login("mentor.demo@murabbi.com", "mentor");
  tokens.mentor2 = await login("mentor2.demo@murabbi.com", "mentor");
  tokens.student = await login("student.demo@murabbi.com", "mentee");
  tokens.student3 = await login("student3.demo@murabbi.com", "mentee");
  tokens.coordinator = await login("coordinator.demo@murabbi.com", "coordinator");
});

after(async () => {
  if (server) server.kill();
  await mongoose.disconnect();
});

test("coordinators manage community programs; students cannot", async () => {
  const start = mondayIn(2, 9).toISOString();
  const end = mondayIn(2, 13).toISOString();
  const program = {
    title: "Blood donation camp",
    category: "Social welfare",
    description: "Annual blood donation camp with the university clinic.",
    date: start.slice(0, 10),
    startDate: start,
    endDate: end,
    startTime: "09:00",
    endTime: "13:00",
    venue: "Clinic hall",
    capacity: 60,
  };
  const created = await api("POST", "/community", { token: tokens.coordinator, body: program });
  assert.equal(created.status, 201, created.data.message);

  const denied = await api("POST", "/community", { token: tokens.student, body: program });
  assert.equal(denied.status, 403);

  const adminOnly = await api("GET", "/admin/users", { token: tokens.coordinator });
  assert.equal(adminOnly.status, 403);
});

test("AI chat works without a provider and keeps encrypted, expiring history", async () => {
  const chat = await api("POST", "/ai/chat", {
    token: tokens.student3,
    body: { message: "How should I plan my revision week?", agentType: "AI_Mentor" },
  });
  assert.equal(chat.status, 200);
  assert.equal(chat.data.success, true);
  assert.equal(chat.data.fallback, true);
  assert.ok(chat.data.reply.length > 20);

  const stored = await mongoose.connection.collection("chatmessages").find({}).toArray();
  assert.equal(stored.length, 2);
  assert.ok(stored.every((row) => !String(row.textEncrypted).includes("revision")));
  assert.ok(stored.every((row) => row.expiresAt instanceof Date));

  const history = await api("GET", "/ai/history", { token: tokens.student3 });
  assert.equal(history.data.messages[0].text, "How should I plan my revision week?");
  assert.equal(history.data.retentionDays, 180);

  const keep = await api("PATCH", "/ai/history/save", { token: tokens.student3, body: { saved: true } });
  assert.equal(keep.status, 200);
  const kept = await mongoose.connection.collection("chatmessages").find({}).toArray();
  assert.ok(kept.every((row) => row.expiresAt === null && row.saved === true));

  const otherUser = await api("GET", "/ai/history", { token: tokens.student });
  assert.equal(otherUser.data.messages.length, 0);

  const cleared = await api("DELETE", "/ai/history", { token: tokens.student3 });
  assert.equal(cleared.data.deleted, 2);
});

test("students report concerns; mentors see them, escalate and add notes", async () => {
  const report = await api("POST", "/risk-alerts/concerns", {
    token: tokens.student,
    body: { category: "Harassment or bullying", details: "A classmate keeps sending me rude messages.", urgent: true },
  });
  assert.equal(report.status, 201, report.data.message);

  const alerts = await api("GET", "/risk-alerts?source=concern", { token: tokens.mentor });
  const alert = alerts.data.signals.find((signal) => signal.source === "concern");
  assert.ok(alert);
  assert.equal(alert.severity, "High");
  assert.match(alert.details, /rude messages/);

  const otherMentor = await api("GET", "/risk-alerts?source=concern", { token: tokens.mentor2 });
  assert.ok(!otherMentor.data.signals.some((signal) => signal.id === alert.id));

  const escalated = await api("PATCH", `/risk-alerts/${alert.id}/escalate`, {
    token: tokens.mentor,
    body: { note: "Spoke to the student, needs admin follow-up." },
  });
  assert.equal(escalated.status, 200, escalated.data.message);
  assert.equal(escalated.data.signal.escalated, true);

  const adminView = await api("GET", "/risk-alerts?escalated=true", { token: tokens.admin });
  assert.ok(adminView.data.signals.some((signal) => signal.id === alert.id));

  const adminNotes = await api("GET", "/notifications", { token: tokens.admin });
  const notes = adminNotes.data.notifications || adminNotes.data.data || [];
  assert.ok(notes.some((item) => item.title === "Risk alert escalated"));

  const mine = await api("GET", "/risk-alerts/concerns/my", { token: tokens.student });
  assert.equal(mine.data.concerns[0].category, "Harassment or bullying");

  const summary = await api("GET", "/risk-alerts/summary", { token: tokens.mentor });
  const row = summary.data.summary.find((item) => item.studentEmail === "student.demo@murabbi.com");
  assert.equal(row.riskLevel, "High");
});

test("students can book at most three sessions a week with the same mentor", async () => {
  for (const hour of [9, 11, 14]) {
    const booked = await api("POST", "/sessions", {
      token: tokens.student3,
      body: { topic: `Planning ${hour}`, startAt: mondayIn(3, hour).toISOString(), durationMinutes: 30 },
    });
    assert.equal(booked.status, 201, booked.data.message);
  }

  const fourth = await api("POST", "/sessions", {
    token: tokens.student3,
    body: { topic: "One more", startAt: mondayIn(3, 16).toISOString(), durationMinutes: 30 },
  });
  assert.equal(fourth.status, 409);
  assert.equal(fourth.data.code, "WEEKLY_LIMIT");

  const nextWeek = await api("POST", "/sessions", {
    token: tokens.student3,
    body: { topic: "Next week", startAt: mondayIn(4, 9).toISOString(), durationMinutes: 30 },
  });
  assert.equal(nextWeek.status, 201, nextWeek.data.message);

  const mentorNotes = await api("GET", "/notifications", { token: tokens.mentor2 });
  const list = mentorNotes.data.notifications || mentorNotes.data.data || [];
  assert.ok(list.some((item) => item.title === "New session request"));

  const all = await api("GET", "/sessions/my?limit=500", { token: tokens.admin });
  assert.equal(all.status, 200);
  assert.ok(all.data.sessions.length >= 4);
});

test("session reminders are sent once for confirmed sessions starting within a day", async () => {
  const Session = mongoose.connection.collection("mentorsessions");
  const student = await mongoose.connection.collection("users").findOne({ email: "student3.demo@murabbi.com" });
  const soon = new Date(Date.now() + 3 * 60 * 60 * 1000);
  await Session.insertOne({
    mentee: student._id,
    mentor: student.assignedMentor,
    topic: "Reminder check",
    description: "",
    startAt: soon,
    endAt: new Date(soon.getTime() + 30 * 60 * 1000),
    durationMinutes: 30,
    mode: "online",
    status: "confirmed",
    reminderSentAt: null,
    rescheduleHistory: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const { sendSessionReminders } = require("../jobs/sessionReminderJob");
  assert.equal(await sendSessionReminders(), 1);
  assert.equal(await sendSessionReminders(), 0);
});

test("inactivity checks raise login and activity alerts", async () => {
  const users = mongoose.connection.collection("users");
  const longAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  await users.updateOne(
    { email: "student2.demo@murabbi.com" },
    { $set: { lastLoginAt: longAgo, createdAt: longAgo } }
  );
  await mongoose.connection.collection("goals").updateMany({}, { $set: { updatedAt: longAgo } });

  const { checkInactiveStudents } = require("../jobs/inactivityJob");
  const raised = await checkInactiveStudents();
  assert.ok(raised >= 1);

  const student2 = await users.findOne({ email: "student2.demo@murabbi.com" });
  const signals = await mongoose.connection.collection("risksignals").find({ student: student2._id }).toArray();
  assert.ok(signals.some((signal) => signal.source === "login"));
});

test("mentors approve goals and students see the decision", async () => {
  const goals = await api("GET", "/goals/my", { token: tokens.student });
  const goal = goals.data.goals[0];
  assert.ok(goal);

  const review = await api("PATCH", `/goals/${goal.id}/review`, {
    token: tokens.mentor,
    body: { decision: "approved" },
  });
  assert.equal(review.status, 200, review.data.message);
  assert.equal(review.data.goal.approvalStatus, "approved");

  const bad = await api("PATCH", `/goals/${goal.id}/review`, { token: tokens.mentor, body: { decision: "maybe" } });
  assert.equal(bad.status, 400);

  const notMine = await api("PATCH", `/goals/${goal.id}/review`, { token: tokens.mentor2, body: { decision: "rejected" } });
  assert.equal(notMine.status, 403);

  const after = await api("GET", "/goals/my", { token: tokens.student });
  assert.equal(after.data.goals.find((item) => item.id === goal.id).approvalStatus, "approved");
});

test("analytics show KPIs, trends and mentor ranking, and can hide student names", async () => {
  const overview = await api("GET", "/analytics/overview?anonymize=true", { token: tokens.admin });
  assert.equal(overview.status, 200, overview.data.message);
  assert.equal(overview.data.kpis.students, 3);
  assert.equal(overview.data.trends.length, 8);
  assert.equal(overview.data.mentorRanking[0].rank, 1);
  assert.ok(overview.data.students.every((row) => /^Student \d+$/.test(row.name) && !row.email));

  const named = await api("GET", "/analytics/overview?department=Software%20Engineering", { token: tokens.admin });
  assert.ok(named.data.students.every((row) => row.department === "Software Engineering"));
  assert.ok(named.data.students.some((row) => row.name === "Zainab Noor"));

  const denied = await api("GET", "/analytics/overview", { token: tokens.mentor });
  assert.equal(denied.status, 403);

  const growth = await api("GET", "/analytics/my-growth", { token: tokens.student });
  assert.equal(growth.status, 200);
  assert.equal(typeof growth.data.growthScore, "number");
});

test("admins create staff accounts and change roles", async () => {
  const created = await api("POST", "/admin/users", {
    token: tokens.admin,
    body: { fullName: "Sana Coordinator", email: "sana.coord@murabbi.com", password: PASSWORD, role: "coordinator", department: "Student Affairs" },
  });
  assert.equal(created.status, 201, created.data.message);
  await login("sana.coord@murabbi.com", "coordinator");

  const changed = await api("PATCH", `/admin/users/${created.data.user.id}`, {
    token: tokens.admin,
    body: { role: "mentor" },
  });
  assert.equal(changed.status, 200, changed.data.message);
  assert.equal(changed.data.user.role, "mentor");

  const admin = await mongoose.connection.collection("users").findOne({ email: "admin.demo@murabbi.com" });
  const self = await api("PATCH", `/admin/users/${admin._id}`, { token: tokens.admin, body: { role: "mentee" } });
  assert.equal(self.status, 400);
});

test("system settings are saved, public helplines are shown and maintenance mode blocks non-admins", async () => {
  const publicSettings = await api("GET", "/settings/public");
  assert.ok(publicSettings.data.settings.helplines.length > 0);

  const saved = await api("PUT", "/settings", {
    token: tokens.admin,
    body: { maintenanceMode: true, maxSessionsPerWeek: 4, helplines: [{ name: "Campus counseling", phone: "042 111 000" }] },
  });
  assert.equal(saved.status, 200, saved.data.message);
  assert.equal(saved.data.settings.maxSessionsPerWeek, 4);

  const blocked = await api("POST", "/auth/login", {
    body: { email: "student.demo@murabbi.com", password: PASSWORD, role: "mentee" },
  });
  assert.equal(blocked.status, 503);
  await login("admin.demo@murabbi.com", "admin");

  const notAdmin = await api("PUT", "/settings", { token: tokens.mentor, body: { maintenanceMode: false } });
  assert.equal(notAdmin.status, 403);

  await api("PUT", "/settings", { token: tokens.admin, body: { maintenanceMode: false } });
  const helplines = await api("GET", "/settings/public");
  assert.equal(helplines.data.settings.helplines[0].name, "Campus counseling");
});

test("mentors save feedback and a progress rating that the student can read", async () => {
  const sessions = await api("GET", "/sessions/my", { token: tokens.mentor });
  const completed = sessions.data.sessions.find((session) => session.status === "completed");
  assert.ok(completed);

  const saved = await api("PATCH", `/sessions/${completed._id}/notes`, {
    token: tokens.mentor,
    body: { mentorFeedback: "Great planning. Next step: weekly review on Fridays.", mentorRating: 4 },
  });
  assert.equal(saved.status, 200, saved.data.message);

  const invalid = await api("PATCH", `/sessions/${completed._id}/notes`, {
    token: tokens.mentor,
    body: { mentorFeedback: "Too high", mentorRating: 9 },
  });
  assert.equal(invalid.status, 400);

  const studentView = await api("GET", "/sessions/my", { token: tokens.student });
  const mine = studentView.data.sessions.find((session) => session._id === completed._id);
  assert.equal(mine.mentorRating, 4);
  assert.match(mine.mentorFeedback, /weekly review/);
});
