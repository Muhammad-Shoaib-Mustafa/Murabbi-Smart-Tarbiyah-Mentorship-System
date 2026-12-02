// Minimal structured logger. In production every line is one JSON object
// (easy to ship to any log service); in development lines are readable text.
// LOG_LEVEL can be debug, info, warn or error (default info).
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

const threshold = () => LEVELS[String(process.env.LOG_LEVEL || "info").toLowerCase()] || LEVELS.info;
const isProduction = () => process.env.NODE_ENV === "production";

const serializeError = (error) =>
  error instanceof Error
    ? { name: error.name, message: error.message, ...(isProduction() ? {} : { stack: error.stack }) }
    : error;

function write(level, message, meta = {}) {
  if (process.env.NODE_ENV === "test" && level !== "error" && !process.env.LOG_LEVEL) return;
  if (LEVELS[level] < threshold()) return;

  const fields = {};
  for (const [key, value] of Object.entries(meta || {})) {
    fields[key] = key === "error" || value instanceof Error ? serializeError(value) : value;
  }

  const stream = level === "error" || level === "warn" ? process.stderr : process.stdout;

  if (isProduction()) {
    stream.write(`${JSON.stringify({ time: new Date().toISOString(), level, message, ...fields })}\n`);
    return;
  }

  const extra = Object.keys(fields).length ? ` ${JSON.stringify(fields)}` : "";
  stream.write(`[${new Date().toISOString()}] ${level.toUpperCase()} ${message}${extra}\n`);
}

module.exports = {
  debug: (message, meta) => write("debug", message, meta),
  info: (message, meta) => write("info", message, meta),
  warn: (message, meta) => write("warn", message, meta),
  error: (message, meta) => write("error", message, meta),
};
