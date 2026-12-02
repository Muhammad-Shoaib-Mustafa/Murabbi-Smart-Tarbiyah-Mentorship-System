const logger = require("../utils/logger");

function notFound(req, res) {
  res.status(404).json({ success: false, message: "API route not found" });
}

// Turns known error types into clear 4xx responses and hides internal
// details of unexpected errors in production.
// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = Number(error.status || error.statusCode) || 500;
  let message = error.expose || status < 500 ? error.message : "Internal Server Error";

  if (error.type === "entity.parse.failed") {
    status = 400;
    message = "The request body is not valid JSON.";
  } else if (error.type === "entity.too.large") {
    status = 413;
    message = "The request body is too large.";
  } else if (error.name === "CastError") {
    status = 400;
    message = "Invalid ID or value in the request.";
  } else if (error.name === "ValidationError") {
    status = 400;
    message = Object.values(error.errors || {}).map((item) => item.message).join(" ") || "Invalid data.";
  } else if (error.code === 11000) {
    status = 409;
    message = "A record with these details already exists.";
  }

  if (status >= 500) {
    logger.error("unhandled error", { requestId: req.id, path: req.originalUrl, error });
    if (process.env.NODE_ENV !== "production") message = error.message || message;
  }

  res.status(status).json({ success: false, message, requestId: req.id });
}

module.exports = { notFound, errorHandler };
