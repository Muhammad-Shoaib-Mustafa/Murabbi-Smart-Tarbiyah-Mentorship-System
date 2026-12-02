
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const {
  sendVerificationEmail,
  sendPasswordResetEmail
} = require("../services/notificationDelivery");

// ==========================================
// TOKEN GENERATION
// ==========================================

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// ==========================================
// USER RESPONSE FORMAT
// ==========================================

const formatUser = (user) => {
  const assignedMentor = user.assignedMentor || null;

  const populatedMentor =
    assignedMentor &&
    typeof assignedMentor === "object" &&
    assignedMentor.email
      ? assignedMentor
      : null;

  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    department: user.department,
    semester: user.semester,
    rollNo: user.rollNo,
    avatar: user.avatar || null,
    isEmailVerified: user.isEmailVerified,

    assignedMentor: populatedMentor
      ? {
          id: populatedMentor._id || populatedMentor.id,
          _id: populatedMentor._id || populatedMentor.id,
          fullName: populatedMentor.fullName,
          email: populatedMentor.email,
          department: populatedMentor.department,
          role: populatedMentor.role || "mentor",
        }
      : assignedMentor,

    assignedMentorId: populatedMentor
      ? String(populatedMentor._id || populatedMentor.id)
      : assignedMentor
        ? String(assignedMentor)
        : null,

    assignedMentorEmail: populatedMentor?.email || null,
    mentorEmail: populatedMentor?.email || null,

    isActive: user.isActive !== false,
    phone: user.phone || "",
    bio: user.bio || "",
    gpa: user.gpa || "",
    categories: Array.isArray(user.categories) ? user.categories : [],
    linkedin: user.linkedin || "",
    github: user.github || "",
    website: user.website || "",
    officeHours: user.officeHours || "",
    availability: user.availability
      ? {
          days: Array.isArray(user.availability.days) ? user.availability.days : [],
          startTime: user.availability.startTime || "09:00",
          endTime: user.availability.endTime || "17:00",
        }
      : null,
    capacity: user.capacity || 8,
    createdAt: user.createdAt,
  };
};

// ==========================================
// HELPERS
// ==========================================

const safeCompare = (a, b) => {
  const first = Buffer.from(String(a || ""));
  const second = Buffer.from(String(b || ""));

  if (first.length !== second.length) return false;

  return crypto.timingSafeEqual(first, second);
};

const normalizeEmail = (email) =>
  String(email || "").trim().toLowerCase();

const generateVerificationCode = () =>
  crypto.randomInt(100000, 1000000).toString();

const hashVerificationCode = (code) =>
  crypto.createHash("sha256").update(String(code)).digest("hex");

const VERIFICATION_EXPIRY_MINUTES = 10;

const createVerificationDetails = () => {
  const code = generateVerificationCode();

  return {
    code,
    hash: hashVerificationCode(code),
    expiresAt: new Date(
      Date.now() + VERIFICATION_EXPIRY_MINUTES * 60 * 1000
    ),
  };
};

// ==========================================
// CONFIGURED ADMIN
// ==========================================

const createConfiguredAdmin = async (email, password, role) => {
  const configuredEmail = normalizeEmail(process.env.ADMIN_EMAIL);
  const configuredPassword = process.env.ADMIN_PASSWORD;

  if (
    role !== "admin" ||
    !configuredEmail ||
    !configuredPassword ||
    !safeCompare(email, configuredEmail) ||
    !safeCompare(password, configuredPassword)
  ) {
    return null;
  }

  try {
    const admin = await User.create({
      fullName: "System Administrator",
      email: configuredEmail,
      password: configuredPassword,
      role: "admin",
      department: "Administration",
      isActive: true,
      isEmailVerified: true,
    });

    return admin;
  } catch (error) {
    if (error.code === 11000) {
      return User.findOne({ email: configuredEmail }).select("+password");
    }

    throw error;
  }
};

// ==========================================
// SIGNUP
// ==========================================

const signup = async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      role,
      department,
      semester,
      rollNo,
      phone,
    } = req.body;

    if (!fullName || !email || !password || !role || !department) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    if (!["mentee", "mentor"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration role.",
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    if (role === "mentee" && !semester) {
      return res.status(400).json({
        success: false,
        message: "Semester is required for students.",
      });
    }

    const normalizedEmail = normalizeEmail(email);

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      if (!existingUser.isEmailVerified && role === existingUser.role) {
        return res.status(409).json({
          success: false,
          code: "EMAIL_NOT_VERIFIED",
          requiresEmailVerification: true,
          message:
            "An account already exists with this email but is not verified. Please request a new verification code.",
        });
      }

      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const verification = createVerificationDetails();

    const user = await User.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      password,
      role,
      department: String(department).trim(),
      semester: semester || null,
      rollNo: rollNo || null,
      phone: phone || null,
      isActive: true,
      isEmailVerified: false,
      emailVerificationCodeHash: verification.hash,
      emailVerificationExpiresAt: verification.expiresAt,
    });

    try {
      await sendVerificationEmail(user, verification.code);

      return res.status(201).json({
        success: true,
        requiresEmailVerification: true,
        emailSent: true,
        message:
          "Your account has been created. Please check your email for the verification code before signing in.",
        user: formatUser(user),
      });
    } catch (emailError) {
      console.error("Signup verification email error:", emailError);

      return res.status(503).json({
        success: false,
        accountCreated: true,
        requiresEmailVerification: true,
        emailSent: false,
        message:
          "Your account was created, but the verification email could not be sent. Please use Resend Verification Code.",
      });
    }
  } catch (error) {
    console.error("Signup error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create your account. Please try again.",
    });
  }
};

// ==========================================
// VERIFY EMAIL
// ==========================================

const verifyEmail = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    const code = String(
      req.body.code ||
      req.body.otp ||
      req.body.verificationCode ||
      ""
    ).trim();

    if (!email || !code) {
      return res.status(400).json({
        success: false,
        message: "Email and verification code are required.",
      });
    }

    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 6-digit verification code.",
      });
    }

    const user = await User.findOne({ email }).select(
      "+emailVerificationCodeHash +emailVerificationExpiresAt"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Account not found.",
      });
    }

    if (user.isEmailVerified) {
      return res.status(200).json({
        success: true,
        message: "Your email is already verified. You can sign in.",
      });
    }

    if (
      !user.emailVerificationCodeHash ||
      !user.emailVerificationExpiresAt
    ) {
      return res.status(400).json({
        success: false,
        message: "No active verification code found. Please request a new code.",
      });
    }

    if (user.emailVerificationExpiresAt.getTime() < Date.now()) {
      user.emailVerificationCodeHash = null;
      user.emailVerificationExpiresAt = null;
      await user.save();

      return res.status(400).json({
        success: false,
        code: "VERIFICATION_CODE_EXPIRED",
        message: "Your verification code has expired. Please request a new one.",
      });
    }

    const submittedHash = hashVerificationCode(code);

    if (!safeCompare(submittedHash, user.emailVerificationCodeHash)) {
      return res.status(400).json({
        success: false,
        message: "Incorrect verification code. Please try again.",
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationCodeHash = null;
    user.emailVerificationExpiresAt = null;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Email verified successfully. You can now sign in.",
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Email verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify your email. Please try again.",
    });
  }
};

// ==========================================
// RESEND VERIFICATION CODE
// ==========================================

const resendVerification = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email address is required.",
      });
    }

    const user = await User.findOne({ email }).select(
      "+emailVerificationCodeHash +emailVerificationExpiresAt"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No account found with this email address.",
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        success: false,
        message: "This email is already verified. You can sign in.",
      });
    }

    if (!["mentee", "mentor"].includes(user.role)) {
      return res.status(400).json({
        success: false,
        message: "Email verification is not required for this account.",
      });
    }

    const verification = createVerificationDetails();

    user.emailVerificationCodeHash = verification.hash;
    user.emailVerificationExpiresAt = verification.expiresAt;

    await user.save();

    try {
      await sendVerificationEmail(user, verification.code);

      return res.status(200).json({
        success: true,
        emailSent: true,
        message: "A new verification code has been sent to your email.",
      });
    } catch (emailError) {
      console.error("Resend verification email error:", emailError);

      return res.status(503).json({
        success: false,
        emailSent: false,
        message:
          "Unable to send the verification email. Please try again later.",
      });
    }
  } catch (error) {
    console.error("Resend verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to resend verification code.",
    });
  }
};

// ==========================================
// FORGOT PASSWORD - SEND RESET OTP
// ==========================================

const forgotPassword = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email address is required."
      });
    }

    const user = await User.findOne({ email }).select(
      "+passwordResetCodeHash +passwordResetExpiresAt"
    );

    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If an account exists with this email, a password reset code has been sent."
      });
    }

    const reset = createVerificationDetails();

    user.passwordResetCodeHash = reset.hash;
    user.passwordResetExpiresAt = reset.expiresAt;

    await user.save();

    try {
      await sendPasswordResetEmail(user, reset.code);

      return res.status(200).json({
        success: true,
        message: "If an account exists with this email, a password reset code has been sent."
      });
    } catch (emailError) {
      console.error("Password reset email error:", emailError);

      user.passwordResetCodeHash = null;
      user.passwordResetExpiresAt = null;
      await user.save();

      return res.status(503).json({
        success: false,
        message: "Unable to send the password reset email. Please try again later."
      });
    }
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process your password reset request."
    });
  }
};

// ==========================================
// RESET PASSWORD - VERIFY OTP AND UPDATE
// ==========================================

const resetPassword = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    const code = String(
      req.body.code ||
      req.body.otp ||
      req.body.resetCode ||
      ""
    ).trim();

    const newPassword = String(req.body.newPassword || "");
    const confirmPassword = String(req.body.confirmPassword || "");

    if (!email || !code || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, reset code, new password and confirmation are required."
      });
    }

    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 6-digit reset code."
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New password and confirmation do not match."
      });
    }

    const strongPassword =
      newPassword.length >= 8 &&
      /^[A-Z]/.test(newPassword) &&
      /[a-z]/.test(newPassword) &&
      /\d/.test(newPassword) &&
      /[^A-Za-z0-9]/.test(newPassword);

    if (!strongPassword) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters and include an uppercase first letter, a lowercase letter, a number and a special character."
      });
    }

    const user = await User.findOne({ email }).select(
      "+passwordResetCodeHash +passwordResetExpiresAt"
    );

    if (
      !user ||
      !user.passwordResetCodeHash ||
      !user.passwordResetExpiresAt
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset code. Please request a new one."
      });
    }

    if (user.passwordResetExpiresAt.getTime() < Date.now()) {
      user.passwordResetCodeHash = null;
      user.passwordResetExpiresAt = null;
      await user.save();

      return res.status(400).json({
        success: false,
        code: "RESET_CODE_EXPIRED",
        message: "Your reset code has expired. Please request a new one."
      });
    }

    const submittedHash = hashVerificationCode(code);

    if (!safeCompare(submittedHash, user.passwordResetCodeHash)) {
      return res.status(400).json({
        success: false,
        message: "Incorrect reset code. Please try again."
      });
    }

    user.password = newPassword;

    user.passwordResetCodeHash = null;
    user.passwordResetExpiresAt = null;

    // Entering the emailed reset code proves the user owns this address,
    // which lets admin-created accounts activate themselves.
    user.isEmailVerified = true;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Your password has been reset successfully. You can now sign in."
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset your password. Please try again."
    });
  }
};

// ==========================================
// LOGIN
// ==========================================

const login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = normalizeEmail(email);
let user = await User.findOne({
  email: normalizedEmail,
})
  .select("+password")
  .populate("assignedMentor", "fullName email department role");

    if (!user && role === "admin") {
      user = await createConfiguredAdmin(
        normalizedEmail,
        password,
        role
      );
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Email or password is incorrect.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive. Please contact the administrator.",
      });
    }

    if (role && user.role !== role) {
      return res.status(401).json({
        success: false,
        message: "Email or password is incorrect.",
      });
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Email or password is incorrect.",
      });
    }

    if (
      ["mentee", "mentor"].includes(user.role) &&
      !user.isEmailVerified
    ) {
      return res.status(403).json({
        success: false,
        code: "EMAIL_NOT_VERIFIED",
        requiresEmailVerification: true,
        message: "Please verify your email before signing in.",
      });
    }

    // Maintenance mode blocks everyone except administrators.
    const { getSettings } = require("../services/systemSettings");
    const settings = await getSettings();
    if (settings.maintenanceMode && user.role !== "admin") {
      return res.status(503).json({
        success: false,
        code: "MAINTENANCE",
        message: "Murabbi is under maintenance. Please try again later.",
      });
    }

    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to sign in. Please try again.",
    });
  }
};

// ==========================================
// GET CURRENT USER
// ==========================================

const getMe = async (req, res) => {
  try {
    const user = await User.findById(
      req.user.id || req.user._id
    ).populate(
      "assignedMentor",
      "fullName email department role"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve user information.",
    });
  }
};

// ==========================================
// UPDATE CURRENT USER PROFILE
// ==========================================

const PROFILE_FIELDS = {
  common: ["fullName", "department", "phone", "avatar", "bio"],
  mentee: ["semester", "rollNo", "gpa"],
  mentor: ["categories", "linkedin", "github", "website", "officeHours", "availability", "capacity"],
  admin: [],
};

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const buildProfileUpdate = (body = {}, role = "mentee") => {
  const allowed = [...PROFILE_FIELDS.common, ...(PROFILE_FIELDS[role] || [])];
  const update = {};

  for (const field of allowed) {
    if (body[field] === undefined) continue;
    const value = body[field];

    if (field === "fullName") {
      const name = String(value || "").trim();
      if (name.length < 2 || name.length > 100) {
        throw new Error("Full name must be between 2 and 100 characters.");
      }
      update.fullName = name;
    } else if (field === "avatar") {
      const avatar = String(value || "");
      if (avatar && !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(avatar) && !/^https?:\/\//i.test(avatar)) {
        throw new Error("Profile picture must be an image.");
      }
      if (avatar.length > 400000) {
        throw new Error("Profile picture is too large. Please choose a smaller image.");
      }
      update.avatar = avatar;
    } else if (field === "categories") {
      if (!Array.isArray(value)) throw new Error("Categories must be a list.");
      update.categories = value.map((item) => String(item).trim()).filter(Boolean).slice(0, 20);
    } else if (field === "availability") {
      const days = Array.isArray(value?.days)
        ? value.days
        : String(value?.days || "").split(",");
      const startTime = String(value?.startTime || "09:00");
      const endTime = String(value?.endTime || "17:00");
      if (!TIME_PATTERN.test(startTime) || !TIME_PATTERN.test(endTime)) {
        throw new Error("Availability times must use the HH:MM format.");
      }
      if (startTime >= endTime) {
        throw new Error("Availability end time must be after the start time.");
      }
      update.availability = {
        days: days.map((day) => String(day).trim()).filter(Boolean),
        startTime,
        endTime,
      };
    } else if (field === "capacity") {
      const capacity = Number(value);
      if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100) {
        throw new Error("Mentee capacity must be a whole number between 1 and 100.");
      }
      update.capacity = capacity;
    } else {
      update[field] = String(value ?? "").trim().slice(0, 1500);
    }
  }

  return update;
};

const updateMe = async (req, res) => {
  try {
    let update;
    try {
      update = buildProfileUpdate(req.body, req.user.role);
    } catch (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError.message,
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id || req.user._id,
      { $set: update },
      { new: true, runValidators: true }
    ).populate("assignedMentor", "fullName email department role");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update your profile.",
    });
  }
};

// ==========================================
// CHANGE PASSWORD
// ==========================================

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current and new passwords are required.",
      });
    }

    if (String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters.",
      });
    }

    const user = await User.findById(req.user.id || req.user._id).select("+password");

    if (!user || !(await user.comparePassword(currentPassword))) {
      return res.status(401).json({
        success: false,
        message: "Your current password is incorrect.",
      });
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to change your password.",
    });
  }
};

// ==========================================
// DELETE CURRENT USER ACCOUNT
// ==========================================

const deleteMe = async (req, res) => {
  try {
    if (req.user.role === "admin") {
      return res.status(400).json({
        success: false,
        message: "Administrator accounts cannot be self-deleted.",
      });
    }

    const { removeUserAndLinkedRecords } = require("../services/userCleanup");
    const removed = await removeUserAndLinkedRecords(req.user.id || req.user._id);

    if (!removed) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Your account and linked records were deleted.",
    });
  } catch (error) {
    console.error("Delete account error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete your account.",
    });
  }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  signup,
  login,
  getMe,
  updateMe,
  changePassword,
  deleteMe,
  formatUser,
  buildProfileUpdate,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword
};
