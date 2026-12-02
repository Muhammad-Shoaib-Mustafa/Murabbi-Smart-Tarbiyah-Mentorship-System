
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// VERIFY TOKEN + CHECK USER STATUS
const protect = async (req, res, next) => {
  try {
    let token;

    // Read Bearer token from Authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. Please log in."
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing in .env");
      return res.status(500).json({
        success: false,
        message: "Server authentication configuration error."
      });
    }

    // Verify JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get latest user information from MongoDB
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account no longer exists."
      });
    }

    // IMPORTANT: Block deactivated accounts
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Please contact the administrator."
      });
    }

    // Attach latest user information to request
    req.user = {
      id: user._id.toString(),
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      department: user.department,
      semester: user.semester,
      rollNo: user.rollNo,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified
    };

    next();

  } catch (error) {
    console.error("Authentication Error:", error.message);

    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Authentication failed."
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
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ") || !process.env.JWT_SECRET) {
      return next();
    }

    const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (user && user.isActive) {
      req.user = {
        id: user._id.toString(),
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role
      };
    }
  } catch {
    // Invalid tokens are treated as anonymous requests here.
  }

  next();
};

module.exports = {
  protect,
  authorize,
  optionalAuth
};
