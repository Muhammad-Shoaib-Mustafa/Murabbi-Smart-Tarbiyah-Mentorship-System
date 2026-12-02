const mongoose = require("mongoose");
const User = require("../models/User");
const { formatUser, buildProfileUpdate } = require("./authController");
const { removeUserAndLinkedRecords } = require("../services/userCleanup");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ========================================
// LIST ALL USERS (admin)
// Supports ?role=mentee|mentor|admin, ?status=active|inactive, ?search=
// ========================================

const listUsers = async (req, res) => {
  try {
    const filter = {};
    const { role, status } = req.query;
    const search = String(req.query.search || "").trim();

    if (["mentee", "mentor", "admin", "coordinator"].includes(role)) filter.role = role;
    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { fullName: regex },
        { email: regex },
        { rollNo: regex },
        { department: regex },
      ];
    }

    const users = await User.find(filter)
      .populate("assignedMentor", "fullName email department role")
      .sort({ createdAt: -1 })
      .limit(2000);

    const mentorLoad = await User.aggregate([
      { $match: { role: "mentee", assignedMentor: { $ne: null } } },
      { $group: { _id: "$assignedMentor", count: { $sum: 1 } } },
    ]);
    const loadById = new Map(mentorLoad.map((row) => [String(row._id), row.count]));

    return res.status(200).json({
      success: true,
      count: users.length,
      users: users.map((user) => ({
        ...formatUser(user),
        menteeCount: user.role === "mentor" ? loadById.get(String(user._id)) || 0 : undefined,
      })),
    });
  } catch (error) {
    console.error("List users error:", error);
    return res.status(500).json({ success: false, message: "Unable to load users." });
  }
};

// ========================================
// UPDATE ANY USER (admin)
// ========================================

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID." });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    let update;
    try {
      update = buildProfileUpdate(req.body, user.role);
    } catch (validationError) {
      return res.status(400).json({ success: false, message: validationError.message });
    }

    if (req.body.email !== undefined) {
      const email = String(req.body.email || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ success: false, message: "Enter a valid email address." });
      }
      const taken = await User.findOne({ email, _id: { $ne: user._id } });
      if (taken) {
        return res.status(409).json({ success: false, message: "Another account already uses this email." });
      }
      update.email = email;
    }

    if (req.body.isActive !== undefined) {
      if (typeof req.body.isActive !== "boolean") {
        return res.status(400).json({ success: false, message: "isActive must be true or false." });
      }
      if (String(user._id) === String(req.user._id) && req.body.isActive === false) {
        return res.status(400).json({ success: false, message: "You cannot deactivate your own account." });
      }
      update.isActive = req.body.isActive;
    }

    // Role and permission management
    if (req.body.role !== undefined && req.body.role !== user.role) {
      const newRole = String(req.body.role);
      if (!["mentee", "mentor", "admin", "coordinator"].includes(newRole)) {
        return res.status(400).json({ success: false, message: "Role must be Student, Mentor, Coordinator or Admin." });
      }
      if (String(user._id) === String(req.user._id)) {
        return res.status(400).json({ success: false, message: "You cannot change your own role." });
      }
      update.role = newRole;
      // A former student no longer has a mentor; a former mentor's students
      // become unassigned so the admin can reallocate them.
      if (user.role === "mentee") update.assignedMentor = null;
      if (user.role === "mentor") {
        await User.updateMany({ role: "mentee", assignedMentor: user._id }, { $set: { assignedMentor: null } });
      }
    }

    const saved = await User.findByIdAndUpdate(
      id,
      { $set: update },
      { new: true, runValidators: true }
    ).populate("assignedMentor", "fullName email department role");

    return res.status(200).json({
      success: true,
      message: "User details updated.",
      user: formatUser(saved),
    });
  } catch (error) {
    console.error("Admin update user error:", error);
    return res.status(500).json({ success: false, message: "Unable to update the user." });
  }
};

// ========================================
// DELETE ANY USER (admin)
// ========================================

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID." });
    }

    if (String(id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: "You cannot delete your own account." });
    }

    const removed = await removeUserAndLinkedRecords(id);

    if (!removed) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.status(200).json({
      success: true,
      message: `${removed.fullName} and their linked records were deleted.`,
    });
  } catch (error) {
    console.error("Admin delete user error:", error);
    return res.status(500).json({ success: false, message: "Unable to delete the user." });
  }
};

// ========================================
// PUBLIC MENTOR DIRECTORY (any signed-in user)
// ========================================

const listMentors = async (req, res) => {
  try {
    const mentors = await User.find({ role: "mentor", isActive: true }).sort({ fullName: 1 });
    const load = await User.aggregate([
      { $match: { role: "mentee", assignedMentor: { $ne: null } } },
      { $group: { _id: "$assignedMentor", count: { $sum: 1 } } },
    ]);
    const loadById = new Map(load.map((row) => [String(row._id), row.count]));

    return res.status(200).json({
      success: true,
      mentors: mentors.map((mentor) => {
        const user = formatUser(mentor);
        return {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          role: "mentor",
          department: user.department,
          avatar: user.avatar,
          bio: user.bio,
          categories: user.categories,
          linkedin: user.linkedin,
          github: user.github,
          website: user.website,
          officeHours: user.officeHours,
          availability: user.availability,
          capacity: user.capacity,
          menteeCount: loadById.get(String(mentor._id)) || 0,
        };
      }),
    });
  } catch (error) {
    console.error("List mentors error:", error);
    return res.status(500).json({ success: false, message: "Unable to load mentors." });
  }
};

module.exports = { listUsers, updateUser, deleteUser, listMentors };
