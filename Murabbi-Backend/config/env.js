// Validates configuration at startup. In production, unsafe settings stop the
// server instead of running with weak defaults. In development the same
// problems are reported as warnings.
const { passwordProblem } = require("../services/passwordPolicy");

const PLACEHOLDER_SECRETS = new Set([
  "",
  "replace_with_a_long_random_secret",
  "secret",
  "changeme",
  "test-secret",
]);

function checkEnv(env = process.env) {
  const production = env.NODE_ENV === "production";
  const errors = [];
  const warnings = [];

  const secret = String(env.JWT_SECRET || "");
  if (!secret) errors.push("JWT_SECRET is required.");
  else if (PLACEHOLDER_SECRETS.has(secret) || secret.length < 32) {
    (production ? errors : warnings).push("JWT_SECRET should be a random value of at least 32 characters.");
  }

  if (!env.MONGO_URI) errors.push("MONGO_URI is required.");

  if (production) {
    if (!env.FRONTEND_URL) errors.push("FRONTEND_URL must list the allowed frontend origins in production.");
    else if (/localhost|127\.0\.0\.1/.test(env.FRONTEND_URL)) warnings.push("FRONTEND_URL still points at localhost.");

    if (env.CHAT_ENCRYPTION_KEY && env.CHAT_ENCRYPTION_KEY.length < 32) {
      errors.push("CHAT_ENCRYPTION_KEY should be at least 32 characters.");
    }
    if (!env.CHAT_ENCRYPTION_KEY) warnings.push("CHAT_ENCRYPTION_KEY is not set; stored chats are encrypted with a key derived from JWT_SECRET.");

    if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD && passwordProblem(env.ADMIN_PASSWORD)) {
      errors.push("ADMIN_PASSWORD does not meet the password policy.");
    }
    if (!env.SMTP_USER || !env.SMTP_PASS) warnings.push("SMTP is not configured; verification and reset emails cannot be sent.");
    if (!env.GEMINI_API_KEY && !env.OPENAI_API_KEY) warnings.push("No AI key is set; the chat will use built-in fallback replies.");
  }

  const expiresIn = String(env.JWT_EXPIRES_IN || "1d");
  if (!/^\d+[smhd]?$/.test(expiresIn)) errors.push("JWT_EXPIRES_IN must look like 30m, 12h or 7d.");

  return { errors, warnings };
}

module.exports = { checkEnv };
