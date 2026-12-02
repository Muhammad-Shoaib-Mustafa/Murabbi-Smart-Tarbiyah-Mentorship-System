const { userFromToken } = require("../services/tokens");

const bearerToken = (req) => {
  const header = String(req.headers.authorization || "");
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
};

const toRequestUser = (user) => ({
  id: user._id.toString(),
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  department: user.department,
  semester: user.semester,
  rollNo: user.rollNo,
  isActive: user.isActive,
  isEmailVerified: user.isEmailVerified,
});

// VERIFY TOKEN + CHECK USER STATUS
const protect = async (req, res, next) => {
  try {
    const user = await userFromToken(bearerToken(req));
    req.user = toRequestUser(user);
    return next();
  } catch (error) {
    return res.status(error.status || 401).json({
      success: false,
      message: error.status ? error.message : "Authentication failed.",
    });
  }
};

// CHECK USER ROLE
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required."
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource."
      });
    }

    next();
  };
};

// ATTACH USER IF A VALID TOKEN IS PRESENT, BUT NEVER BLOCK THE REQUEST
const optionalAuth = async (req, res, next) => {
  const token = bearerToken(req);
  if (token) {
    try {
      req.user = toRequestUser(await userFromToken(token));
    } catch {
      // Invalid tokens are treated as anonymous requests here.
    }
  }
  next();
};

module.exports = {
  protect,
  authorize,
  optionalAuth
};
