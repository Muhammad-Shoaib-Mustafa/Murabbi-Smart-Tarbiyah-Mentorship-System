// End-to-end API smoke tests. Requires a running MongoDB.
// Uses a separate database (MONGO_URI_TEST, default murabbi_test) and wipes it.
//
//   npm test

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { spawn, execFileSync } = require("node:child_process");
const path = require("node:path");
const mongoose = require("mongoose");

const ROOT = path.resolve(__dirname, "..");
const PORT = 5055;
const BASE = `http://127.0.0.1:${PORT}/api`;
const MONGO_URI = process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/murabbi_test";
const PASSWORD = "Murabbi@123";
const env = {
  ...process.env,
  MONGO_URI,
  PORT: String(PORT),
  JWT_SECRET: "test-secret",
  GEMINI_API_KEY: "",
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

before(async () => {
  await mongoose.connect(MONGO_URI);
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();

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
  tokens.student = await login("student.demo@murabbi.com", "mentee");
  tokens.student3 = await login("student3.demo@murabbi.com", "mentee");
});

after(() => {
  if (server) server.kill();
});

test("health check reports the database as connected", async () => {
  const { status, data } = await api("GET", "/health");
  assert.equal(status, 200);
  assert.equal(data.database, "connected");
});

test("previously unmounted routes are reachable", async () => {
  for (const url of ["/events", "/volunteers/my-registrations", "/participation/my-participation", "/recordings/my-recordings"]) {
    const { status, data } = await api("GET", url, { token: tokens.student });
    assert.equal(status, 200, `${url}: ${data.message}`);
  }
});

test("students can update their own profile", async () => {
  const { status, data } = await api("PATCH", "/auth/me", {
    token: tokens.student,
    body: { phone: "03001234567", bio: "Loves algorithms", gpa: "3.6", role: "admin" },
  });
  assert.equal(status, 200, data.message);
  assert.equal(data.user.phone, "03001234567");
  assert.equal(data.user.gpa, "3.6");
  assert.equal(data.user.role, "mentee", "role must not be changeable");
});

test("mentors can save availability and categories", async () => {
  const { status, data } = await api("PATCH", "/auth/me", {
    token: tokens.mentor,
    body: { categories: ["academic"], availability: { days: "Monday, Friday", startTime: "10:00", endTime: "15:00" } },
  });
  assert.equal(status, 200, data.message);
  assert.deepEqual(data.user.availability.days, ["Monday", "Friday"]);

  const bad = await api("PATCH", "/auth/me", {
    token: tokens.mentor,
    body: { availability: { days: ["Monday"], startTime: "16:00", endTime: "15:00" } },
  });
  assert.equal(bad.status, 400);
});

test("mentor directory lists active mentors", async () => {
  const { status, data } = await api("GET", "/auth/mentors", { token: tokens.student });
  assert.equal(status, 200);
  assert.ok(data.mentors.length >= 2);
  assert.ok(data.mentors.every((mentor) => !("password" in mentor)));
});

test("counseling request flow: student creates, mentor responds, student sees response", async () => {
  const created = await api("POST", "/counseling", {
    token: tokens.student,
    body: { topic: "Talk about exam anxiety", preference: "Online" },
  });
  assert.equal(created.status, 201, created.data.message);
  const id = created.data.request.id;

  const mentorList = await api("GET", "/counseling", { token: tokens.mentor });
  assert.ok(mentorList.data.requests.some((request) => request.id === id));

  // A student of another mentor cannot see it.
  const otherList = await api("GET", "/counseling", { token: tokens.student3 });
  assert.ok(!otherList.data.requests.some((request) => request.id === id));

  const updated = await api("PATCH", `/counseling/${id}`, {
    token: tokens.mentor,
    body: { status: "Scheduled", scheduledFor: "Monday 3 PM", response: "See you then" },
  });
  assert.equal(updated.status, 200, updated.data.message);

  const mine = await api("GET", "/counseling", { token: tokens.student });
  const request = mine.data.requests.find((item) => item.id === id);
  assert.equal(request.status, "Scheduled");
  assert.equal(request.response, "See you then");

  const forbidden = await api("PATCH", `/counseling/${id}`, {
    token: tokens.student3,
    body: { status: "Cancelled" },
  });
  assert.equal(forbidden.status, 403);
});

test("stressful AI chat raises a risk alert for the mentor without storing the text", async () => {
  const chat = await api("POST", "/ai/chat", {
    token: tokens.student,
    body: { message: "I am so stressed and overwhelmed about exams", agentType: "AI_Psychiatrist" },
  });
  assert.equal(chat.data.sentiment.level, "stress");
  assert.equal(chat.data.riskAlertRaised, true);

  const alerts = await api("GET", "/risk-alerts", { token: tokens.mentor });
  assert.equal(alerts.status, 200);
  const alert = alerts.data.signals.find((signal) => signal.studentEmail === "student.demo@murabbi.com");
  assert.ok(alert);
  assert.ok(!alert.reason.includes("overwhelmed"));

  const ack = await api("PATCH", `/risk-alerts/${alert.id}/acknowledge`, { token: tokens.mentor });
  assert.equal(ack.status, 200);

  const studentView = await api("GET", "/risk-alerts", { token: tokens.student });
  assert.equal(studentView.status, 403);

  const notifications = await api("GET", "/notifications", { token: tokens.mentor });
  const list = notifications.data.notifications || notifications.data.data || [];
  assert.ok(list.some((item) => item.type === "risk-alert"));
});

test("admin can list, edit, deactivate and delete users", async () => {
  const list = await api("GET", "/admin/users", { token: tokens.admin });
  assert.equal(list.status, 200);
  const student = list.data.users.find((user) => user.email === "student2.demo@murabbi.com");
  assert.ok(student);

  const edit = await api("PATCH", `/admin/users/${student.id}`, {
    token: tokens.admin,
    body: { department: "Data Science", isActive: false },
  });
  assert.equal(edit.status, 200, edit.data.message);
  assert.equal(edit.data.user.department, "Data Science");
  assert.equal(edit.data.user.isActive, false);

  const blocked = await api("POST", "/auth/login", {
    body: { email: "student2.demo@murabbi.com", password: PASSWORD, role: "mentee" },
  });
  assert.equal(blocked.status, 403);

  const removed = await api("DELETE", `/admin/users/${student.id}`, { token: tokens.admin });
  assert.equal(removed.status, 200, removed.data.message);

  const after = await api("GET", "/admin/users", { token: tokens.admin });
  assert.ok(!after.data.users.some((user) => user.email === "student2.demo@murabbi.com"));

  const notAdmin = await api("GET", "/admin/users", { token: tokens.mentor });
  assert.equal(notAdmin.status, 403);
});
