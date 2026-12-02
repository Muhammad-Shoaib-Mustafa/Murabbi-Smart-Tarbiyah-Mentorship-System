
const User = require("../models/User");
const mongoose = require("mongoose");
const { passwordProblem, POLICY_MESSAGE } = require("../services/passwordPolicy");

// ========================================
// ADMIN DASHBOARD STATISTICS
// ========================================

const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalStudents,
      totalMentors,
      totalAdmins,
      activeUsers,
      inactiveUsers
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "mentee" }),
      User.countDocuments({ role: "mentor" }),
      User.countDocuments({ role: "admin" }),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: false })
    ]);

    let totalSessions = 0;

    if (mongoose.connection.readyState === 1) {
      totalSessions = await mongoose.connection
        .collection("Sessions")
        .countDocuments({});
    }

    return res.status(200).json({
      success: true,
      message: "Admin dashboard statistics retrieved successfully.",
      statistics: {
        totalUsers,
        totalStudents,
        totalMentors,
        totalAdmins,
        activeUsers,
        inactiveUsers,
        totalSessions
      },
      lastUpdated: new Date()
    });

  } catch (error) {
    console.error("Admin Dashboard Statistics Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve dashboard statistics."
    });
  }
};


// ========================================
// ADMIN PROFILE
// ========================================

const getAdminProfile = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      message: "Admin profile retrieved successfully.",
      user: req.user
    });

  } catch (error) {
    console.error("Admin Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve admin profile."
    });
  }
};


// ========================================
// GET ALL STUDENTS + SEARCH + PAGINATION
// ========================================

const getAllStudents = async (req, res) => {
  try {
    const search = (req.query.search || "").trim();

    const page = Math.max(
      parseInt(req.query.page, 10) || 1,
      1
    );

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      100
    );

    const filter = {
      role: "mentee"
    };

    if (search) {
      const safeSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const searchRegex = new RegExp(safeSearch, "i");

      filter.$or = [
        { fullName: searchRegex },
        { email: searchRegex },
        { rollNo: searchRegex },
        { department: searchRegex }
      ];
    }

    const [students, totalStudents] = await Promise.all([
      User.find(filter)
        .select("-password")
        .populate("assignedMentor", "fullName email department")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      message: "Students retrieved successfully.",
      students,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalStudents / limit),
        totalStudents,
        limit,
        hasNextPage: page * limit < totalStudents,
        hasPreviousPage: page > 1
      }
    });

  } catch (error) {
    console.error("Get Students Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve students."
    });
  }
};


// ========================================
// GET SINGLE STUDENT DETAILS
// ========================================

const getStudentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID."
      });
    }

    const student = await User.findOne({
      _id: id,
      role: "mentee"
    })
      .select("-password")
      .populate("assignedMentor", "fullName email department")
      .lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student details retrieved successfully.",
      student
    });

  } catch (error) {
    console.error("Get Student Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve student details."
    });
  }
};


// ========================================
// ACTIVATE / DEACTIVATE STUDENT
// ========================================

const updateStudentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID."
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false."
      });
    }

    const student = await User.findOneAndUpdate(
      {
        _id: id,
        role: "mentee"
      },
      {
        $set: { isActive }
      },
      {
        new: true,
        runValidators: true
      }
    )
      .select("-password")
      .populate("assignedMentor", "fullName email department");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Student account activated successfully."
        : "Student account deactivated successfully.",
      student
    });

  } catch (error) {
    console.error("Update Student Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update student status."
    });
  }
};


// ========================================
// DELETE STUDENT
// ========================================

const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID."
      });
    }

    const student = await User.findOneAndDelete({
      _id: id,
      role: "mentee"
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student account deleted successfully.",
      deletedStudent: {
        id: student._id,
        fullName: student.fullName,
        email: student.email
      }
    });

  } catch (error) {
    console.error("Delete Student Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete student."
    });
  }
};


// ========================================
// GET ALL MENTORS + SEARCH + PAGINATION
// ========================================

const getAllMentors = async (req, res) => {
  try {
    const search = (req.query.search || "").trim();

    const page = Math.max(
      parseInt(req.query.page, 10) || 1,
      1
    );

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      100
    );

    const filter = {
      role: "mentor"
    };

    if (search) {
      const safeSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const searchRegex = new RegExp(safeSearch, "i");

      filter.$or = [
        { fullName: searchRegex },
        { email: searchRegex },
        { department: searchRegex }
      ];
    }

    const [mentors, totalMentors] = await Promise.all([
      User.find(filter)
        .select("-password")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      message: "Mentors retrieved successfully.",
      mentors,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalMentors / limit),
        totalMentors,
        limit,
        hasNextPage: page * limit < totalMentors,
        hasPreviousPage: page > 1
      }
    });

  } catch (error) {
    console.error("Get Mentors Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve mentors."
    });
  }
};


// ========================================
// GET INDIVIDUAL MENTOR DETAILS
// ========================================

const getMentorById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mentor ID."
      });
    }

    const mentor = await User.findOne({
      _id: id,
      role: "mentor"
    })
      .select("-password")
      .lean();

    if (!mentor) {
      return res.status(404).json({
        success: false,
        message: "Mentor not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Mentor details retrieved successfully.",
      mentor
    });

  } catch (error) {
    console.error("Get Mentor Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve mentor details."
    });
  }
};


// ========================================
// ACTIVATE / DEACTIVATE MENTOR
// ========================================

const updateMentorStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mentor ID."
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false."
      });
    }

    const mentor = await User.findOneAndUpdate(
      {
        _id: id,
        role: "mentor"
      },
      {
        $set: { isActive }
      },
      {
        new: true,
        runValidators: true
      }
    ).select("-password");

    if (!mentor) {
      return res.status(404).json({
        success: false,
        message: "Mentor not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Mentor account activated successfully."
        : "Mentor account deactivated successfully.",
      mentor
    });

  } catch (error) {
    console.error("Update Mentor Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update mentor status."
    });
  }
};


// ========================================
// ASSIGN / CHANGE / REMOVE STUDENT MENTOR
// ========================================

const updateStudentMentor = async (req, res) => {
  try {
    const { id } = req.params;

    // Ensure mentorId is provided
    if (
      !req.body ||
      !Object.prototype.hasOwnProperty.call(req.body, "mentorId")
    ) {
      return res.status(400).json({
        success: false,
        message: "mentorId is required. Provide a mentor ID or null."
      });
    }

    const { mentorId } = req.body;

    // Validate student ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID."
      });
    }

    // Validate mentor ID unless removing assignment
    if (
      mentorId !== null &&
      (typeof mentorId !== "string" ||
        !mongoose.Types.ObjectId.isValid(mentorId))
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid mentorId or null to remove assignment."
      });
    }

    // Find student
    const student = await User.findOne({
      _id: id,
      role: "mentee"
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    // Remove mentor assignment
    if (mentorId === null) {
      student.assignedMentor = null;
      await student.save();

      return res.status(200).json({
        success: true,
        message: "Mentor assignment removed successfully.",
        student: {
          id: student._id,
          fullName: student.fullName,
          email: student.email,
          assignedMentor: null
        }
      });
    }

    // Find mentor
    const mentor = await User.findOne({
      _id: mentorId,
      role: "mentor"
    }).select("fullName email department isActive");

    if (!mentor) {
      return res.status(404).json({
        success: false,
        message: "Mentor not found."
      });
    }

    // Prevent assigning inactive mentors
    if (!mentor.isActive) {
      return res.status(400).json({
        success: false,
        message: "Cannot assign an inactive mentor."
      });
    }

    // Assign or change mentor
    student.assignedMentor = mentor._id;
    await student.save();

    return res.status(200).json({
      success: true,
      message: "Mentor assigned to student successfully.",
      student: {
        id: student._id,
        fullName: student.fullName,
        email: student.email,
        assignedMentor: {
          id: mentor._id,
          fullName: mentor.fullName,
          email: mentor.email,
          department: mentor.department
        }
      }
    });

  } catch (error) {
    console.error("Update Student Mentor Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update student mentor assignment."
    });
  }
};


// ========================================
// EXPORT CONTROLLERS
// ========================================
// Create Student / Mentor account from Admin Portal
const createAdminUser = async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      role,
      department,
      phone,
      rollNo,
      semester
    } = req.body;

    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!fullName || !cleanEmail || !password || !role || !department) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields."
      });
    }

    if (!["mentee", "mentor", "coordinator", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be Student, Mentor, Coordinator or Admin."
      });
    }

    // Staff accounts (coordinator, admin) are created by an administrator who
    // already knows the person, so they do not go through email verification.
    const isStaffRole = ["coordinator", "admin"].includes(role);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address."
      });
    }

    if (passwordProblem(password)) {
      return res.status(400).json({
        success: false,
        message: POLICY_MESSAGE
      });
    }

    if (role === "mentee" && !semester) {
      return res.status(400).json({
        success: false,
        message: "Semester is required for Student accounts."
      });
    }

    const existingUser = await User.findOne({ email: cleanEmail });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    const crypto = require("crypto");
    const { sendVerificationEmail } = require("../services/notificationDelivery");

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    const user = new User({
      fullName: String(fullName).trim(),
      email: cleanEmail,
      password,
      role,
      department: String(department).trim(),
      phone: phone || "",
      rollNo: rollNo || "",
      semester: semester || null,
      isActive: true,
      isEmailVerified: isStaffRole,
      emailVerificationCodeHash: isStaffRole ? undefined : otpHash,
      emailVerificationExpiresAt: isStaffRole ? undefined : new Date(Date.now() + 10 * 60 * 1000)
    });

    await user.save();

    if (isStaffRole) {
      return res.status(201).json({
        success: true,
        message: "Account created. The user can sign in with the temporary password.",
        user: {
          id: user._id,
          _id: user._id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          department: user.department,
          phone: user.phone,
          isActive: user.isActive,
          isEmailVerified: user.isEmailVerified
        }
      });
    }

    try {
      await sendVerificationEmail(user, otp);
    } catch (emailError) {
      console.error("Admin-created account verification email failed:", emailError);

      return res.status(503).json({
        success: false,
        accountCreated: true,
        message: "Account was created, but the verification email could not be sent. Please resend the verification code."
      });
    }

    return res.status(201).json({
      success: true,
      message: "Account created. Verification code sent to the user's email.",
      user: {
        id: user._id,
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        department: user.department,
        phone: user.phone,
        rollNo: user.rollNo,
        semester: user.semester,
        isActive: user.isActive,
        isEmailVerified: user.isEmailVerified
      }
    });

  } catch (error) {
    console.error("Admin create user error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to create account."
    });
  }
};
module.exports = {
  getDashboardStats,
  getAdminProfile,

  // Student Management
  getAllStudents,
  getStudentById,
  updateStudentStatus,
  deleteStudent,
  updateStudentMentor,

  // Mentor Management
  getAllMentors,
  getMentorById,
  updateMentorStatus,

  // Admin-created accounts
  createAdminUser
};