const jwt = require("jsonwebtoken");
const User = require("../models/User");

const ALGORITHM = "HS256";

// Signs a session token. Lifetime comes from JWT_EXPIRES_IN (default 1 day).
function signToken(user) {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured.");
  return jwt.sign(
    { id: String(user._id), role: user.role },
    process.env.JWT_SECRET,
    {
      algorithm: ALGORITHM,
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      issuer: "murabbi",
    }
  );
}

class AuthError extends Error {
  constructor(message, status = 401) {
    super(message);
    this.status = status;
  }
}

/**
 * Verifies a token and loads the current user. Rejects tokens that are
 * expired, signed with another algorithm, issued before the last password
 * change, or that belong to deleted or deactivated accounts.
 */
async function userFromToken(token) {
  if (!token) throw new AuthError("Not authorized. Please log in.");
  if (!process.env.JWT_SECRET) throw new AuthError("Server authentication configuration error.", 500);

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ALGORITHM] });
  } catch {
    throw new AuthError("Invalid or expired authentication token.");
  }

  const user = await User.findById(decoded.id);
  if (!user) throw new AuthError("User account no longer exists.");
  if (!user.isActive) {
    throw new AuthError("Your account has been deactivated. Please contact the administrator.", 403);
  }

  // Tokens issued before a password change are no longer valid.
  if (user.passwordChangedAt && decoded.iat * 1000 < user.passwordChangedAt.getTime() - 1000) {
    throw new AuthError("Your password was changed. Please sign in again.");
  }

  return user;
}

module.exports = { signToken, userFromToken, AuthError };
