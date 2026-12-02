const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const logger = require("../utils/logger");

// Allowed browser origins come from FRONTEND_URL (comma separated).
const allowedOrigins = () =>
  String(process.env.FRONTEND_URL || "http://localhost:5173,http://localhost:5174")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

// CORS options: requests without an Origin header (server-to-server, curl,
// health checks) are allowed; browsers must come from an allowed origin.
const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins().includes(origin.replace(/\/$/, ""))) return callback(null, true);
    return callback(null, false);
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 600,
};

// Reject request bodies that try MongoDB operator injection ({"$gt": ""})
// or dotted keys. Query strings use Express's simple parser, so they cannot
// carry nested objects.
const hasUnsafeKey = (value, depth = 0) => {
  if (depth > 20 || value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some((item) => hasUnsafeKey(item, depth + 1));
  return Object.keys(value).some(
    (key) => key.startsWith("$") || key.includes(".") || hasUnsafeKey(value[key], depth + 1)
  );
};

function rejectOperatorInjection(req, res, next) {
  if (hasUnsafeKey(req.body) || hasUnsafeKey(req.params)) {
    return res.status(400).json({ success: false, message: "Invalid characters in request." });
  }
  return next();
}

// Gives every request an id (echoed in X-Request-Id) and logs one line when
// it finishes, without bodies or tokens.
function requestLogger(req, res, next) {
  const incoming = String(req.headers["x-request-id"] || "");
  req.id = /^[\w-]{8,64}$/.test(incoming) ? incoming : crypto.randomUUID();
  res.setHeader("X-Request-Id", req.id);
  const started = process.hrtime.bigint();

  res.on("finish", () => {
    if (req.path === "/api/health") return;
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    const level = res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info";
    logger[level]("request", {
      requestId: req.id,
      method: req.method,
      path: req.originalUrl.split("?")[0],
      status: res.statusCode,
      ms: Math.round(ms),
      userId: req.user?.id,
    });
  });

  next();
}

const limitMessage = (message) => ({ success: false, message });
const number = (value, fallback) => (Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : fallback);

// Overall API limit per IP (RATE_LIMIT_MAX requests per 15 minutes).
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: () => number(process.env.RATE_LIMIT_MAX, 1000),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: (req) => req.path === "/health",
  message: limitMessage("Too many requests. Please slow down and try again shortly."),
});

// Failed sign-ins per IP and email. Successful sign-ins do not count.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: () => number(process.env.LOGIN_RATE_LIMIT_MAX, 10),
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => `${rateLimit.ipKeyGenerator(req.ip)}:${String(req.body?.email || "").trim().toLowerCase()}`,
  message: limitMessage("Too many failed sign-in attempts. Please wait 15 minutes and try again."),
});

// Account creation and verification codes per IP.
const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: () => number(process.env.SIGNUP_RATE_LIMIT_MAX, 20),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: limitMessage("Too many sign-up attempts from this network. Please try again later."),
});

module.exports = {
  allowedOrigins,
  corsOptions,
  rejectOperatorInjection,
  requestLogger,
  apiLimiter,
  loginLimiter,
  signupLimiter,
  hasUnsafeKey,
};
