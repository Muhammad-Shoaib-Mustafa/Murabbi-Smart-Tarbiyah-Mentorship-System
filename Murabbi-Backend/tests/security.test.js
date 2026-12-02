// Security tests: headers, CORS, injection, password policy, token handling,
// sign-in lockout and production configuration checks.
// Requires a running MongoDB. Uses its own database, wiped on each run.

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { spawn, execFileSync, spawnSync } = require("node:child_process");
const path = require("node:path");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const { checkEnv } = require("../config/env");
const { passwordProblem } = require("../services/passwordPolicy");

const ROOT = path.resolve(__dirname, "..");
const PORT = 5057;
const BASE = `http://127.0.0.1:${PORT}/api`;
const MONGO_URI = process.env.MONGO_URI_TEST_SECURITY || "mongodb://127.0.0.1:27017/murabbi_test_security";
const PASSWORD = "Murabbi@123";
const SECRET = "test-secret-that-is-long-enough-for-hs256-signing";
const env = {
  ...process.env,
  MONGO_URI,
  PORT: String(PORT),
  JWT_SECRET: SECRET,
  JWT_EXPIRES_IN: "2h",
  FRONTEND_URL: "http://localhost:5173",
  GEMINI_API_KEY: "",
  OPENAI_API_KEY: "",
  SMTP_USER: "",
  SMTP_PASS: "",
  NODE_ENV: "test",
  SEED_PASSWORD: PASSWORD,
  LOGIN_RATE_LIMIT_MAX: "5",
};

let server;
const tokens = {};

const api = async (method, url, { token, body, headers = {}, raw } = {}) => {
  const response = await fetch(BASE + url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: raw !== undefined ? raw : body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data, headers: response.headers };
};

const login = async (email, role, password = PASSWORD) => {
  const { status, data } = await api("POST", "/auth/login", { body: { email, password, role } });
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
  tokens.student = await login("student.demo@murabbi.com", "mentee");
});

after(() => {
  if (server) server.kill();
});

test("responses carry security headers and a request id", async () => {
  const { headers } = await api("GET", "/health");
  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.equal(headers.get("x-frame-options"), "SAMEORIGIN");
  assert.equal(headers.get("x-powered-by"), null);
  assert.match(headers.get("content-security-policy"), /default-src 'none'/);
  assert.ok(headers.get("x-request-id"));
});

test("CORS only allows the configured frontend origin", async () => {
  const allowed = await api("GET", "/health", { headers: { Origin: "http://localhost:5173" } });
  assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:5173");

  const blocked = await api("GET", "/health", { headers: { Origin: "https://evil.example" } });
  assert.equal(blocked.headers.get("access-control-allow-origin"), null);
});

test("MongoDB operator injection in the body is rejected", async () => {
  const { status } = await api("POST", "/auth/login", {
    body: { email: { $ne: null }, password: { $ne: null }, role: "admin" },
  });
  assert.equal(status, 400);

  const nested = await api("PATCH", "/auth/me", { token: tokens.student, body: { bio: "ok", "profile.role": "admin" } });
  assert.equal(nested.status, 400);
});

test("malformed JSON returns a clean 400", async () => {
  const { status, data } = await api("POST", "/auth/login", { raw: "{not json" });
  assert.equal(status, 400);
  assert.match(data.message, /not valid JSON/);
});

test("weak passwords are rejected everywhere a password is set", async () => {
  assert.ok(passwordProblem("password"));
  assert.ok(passwordProblem("Password1"));
  assert.equal(passwordProblem("Password1!"), null);

  const signup = await api("POST", "/auth/signup", {
    body: { fullName: "Weak Pass", email: "weak@murabbi.test", password: "password1", role: "mentee", department: "CS", semester: "1st Semester" },
  });
  assert.equal(signup.status, 400);

  const change = await api("POST", "/auth/change-password", {
    token: tokens.student,
    body: { currentPassword: PASSWORD, newPassword: "short" },
  });
  assert.equal(change.status, 400);

  const adminCreate = await api("POST", "/admin/users", {
    token: tokens.admin,
    body: { fullName: "Weak Staff", email: "weakstaff@murabbi.test", password: "abcdefgh", role: "coordinator", department: "Affairs" },
  });
  assert.equal(adminCreate.status, 400);
});

test("changing the password invalidates older tokens and returns a new one", async () => {
  const created = await api("POST", "/admin/users", {
    token: tokens.admin,
    body: { fullName: "Token Tester", email: "token.tester@murabbi.test", password: PASSWORD, role: "coordinator", department: "Affairs" },
  });
  assert.equal(created.status, 201, created.data.message);
  const oldToken = await login("token.tester@murabbi.test", "coordinator");

  // iat has one-second resolution, so make sure the change happens later.
  await new Promise((resolve) => setTimeout(resolve, 2100));

  const changed = await api("POST", "/auth/change-password", {
    token: oldToken,
    body: { currentPassword: PASSWORD, newPassword: "Stronger@456" },
  });
  assert.equal(changed.status, 200, changed.data.message);
  assert.ok(changed.data.token);

  const stale = await api("GET", "/auth/me", { token: oldToken });
  assert.equal(stale.status, 401);

  const fresh = await api("GET", "/auth/me", { token: changed.data.token });
  assert.equal(fresh.status, 200);
});

test("tokens signed with another algorithm or secret are rejected", async () => {
  const student = await mongoose.connect(MONGO_URI).then(() =>
    mongoose.connection.collection("users").findOne({ email: "student.demo@murabbi.com" })
  );
  await mongoose.disconnect();

  const otherAlg = jwt.sign({ id: String(student._id), role: "admin" }, SECRET, { algorithm: "HS512" });
  assert.equal((await api("GET", "/auth/me", { token: otherAlg })).status, 401);

  const otherSecret = jwt.sign({ id: String(student._id), role: "admin" }, "not-the-secret", { algorithm: "HS256" });
  assert.equal((await api("GET", "/auth/me", { token: otherSecret })).status, 401);

  const expired = jwt.sign({ id: String(student._id), role: "mentee" }, SECRET, { algorithm: "HS256", expiresIn: -10 });
  assert.equal((await api("GET", "/auth/me", { token: expired })).status, 401);

  const decoded = jwt.decode(tokens.student, { complete: true });
  assert.equal(decoded.header.alg, "HS256");
  assert.ok(decoded.payload.exp - decoded.payload.iat <= 2 * 60 * 60);
});

test("repeated failed sign-ins lock out that email for a while", async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { status } = await api("POST", "/auth/login", {
      body: { email: "student3.demo@murabbi.com", password: "Wrong@1234", role: "mentee" },
    });
    assert.equal(status, 401);
  }
  const locked = await api("POST", "/auth/login", {
    body: { email: "student3.demo@murabbi.com", password: PASSWORD, role: "mentee" },
  });
  assert.equal(locked.status, 429);

  // Other accounts from the same network are not affected.
  await login("mentor.demo@murabbi.com", "mentor");
});

test("unknown routes and server errors return JSON without stack traces", async () => {
  const missing = await api("GET", "/does-not-exist");
  assert.equal(missing.status, 404);
  assert.equal(missing.data.success, false);
  assert.ok(!JSON.stringify(missing.data).includes("at "));
});

test("production configuration refuses weak or missing settings", () => {
  const weak = checkEnv({ NODE_ENV: "production", JWT_SECRET: "replace_with_a_long_random_secret", MONGO_URI: "mongodb://db/murabbi" });
  assert.ok(weak.errors.some((error) => /JWT_SECRET/.test(error)));
  assert.ok(weak.errors.some((error) => /FRONTEND_URL/.test(error)));

  const badAdmin = checkEnv({
    NODE_ENV: "production",
    JWT_SECRET: "x".repeat(48),
    MONGO_URI: "mongodb://db/murabbi",
    FRONTEND_URL: "https://murabbi.example.edu",
    ADMIN_EMAIL: "admin@example.edu",
    ADMIN_PASSWORD: "admin",
  });
  assert.ok(badAdmin.errors.some((error) => /ADMIN_PASSWORD/.test(error)));

  const good = checkEnv({
    NODE_ENV: "production",
    JWT_SECRET: "x".repeat(48),
    CHAT_ENCRYPTION_KEY: "y".repeat(48),
    MONGO_URI: "mongodb://db/murabbi",
    FRONTEND_URL: "https://murabbi.example.edu",
    JWT_EXPIRES_IN: "12h",
  });
  assert.deepEqual(good.errors, []);

  const dev = checkEnv({ NODE_ENV: "development", JWT_SECRET: "short", MONGO_URI: "mongodb://localhost/murabbi" });
  assert.deepEqual(dev.errors, []);
  assert.ok(dev.warnings.length > 0);
});

test("the server will not start in production with an unsafe configuration", () => {
  const result = spawnSync("node", ["server.js"], {
    cwd: ROOT,
    env: { ...env, NODE_ENV: "production", JWT_SECRET: "short", FRONTEND_URL: "", PORT: "5058" },
    encoding: "utf8",
    timeout: 15000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /JWT_SECRET/);
});

test("demo accounts are not seeded in production", () => {
  const result = spawnSync("node", ["database/seed.js"], {
    cwd: ROOT,
    env: { ...env, NODE_ENV: "production" },
    encoding: "utf8",
    timeout: 15000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Refusing to seed/);
});
