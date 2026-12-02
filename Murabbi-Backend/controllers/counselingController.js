const mongoose = require("mongoose");
const CounselingRequest = require("../models/CounselingRequest");
const User = require("../models/User");
const { createForUser } = require("./notificationController");

const STATUSES = ["Pending", "Accepted", "Scheduled", "Completed", "Declined", "Cancelled"];
const PREFERENCES = ["In person", "Online", "Phone"];
const URGENCIES = ["Normal", "Soon", "Urgent"];

const populate = (query) =>
  query
    .populate("student", "fullName email department rollNo semester")
    .populate("mentor", "fullName email")
    .populate("respondedBy", "fullName email role");

const formatRequest = (request) => {
  const item = request.toObject ? request.toObject() : request;
  return {
    id: String(item._id),
    topic: item.topic,
    preference: item.preference,
    urgency: item.urgency,
    status: item.status,
    scheduledFor: item.scheduledFor || "",
    response: item.response || "",
    studentId: item.student?._id ? String(item.student._id) : String(item.student || ""),
    studentEmail: item.student?.email || "",
    studentName: item.student?.fullName || "",
    studentDepartment: item.student?.department || "",
    mentorId: item.mentor?._id ? String(item.mentor._id) : item.mentor ? String(item.mentor) : "",
    mentorEmail: item.mentor?.email || "",
    mentorName: item.mentor?.fullName || "",
    respondedBy: item.respondedBy?.fullName || "",
    respondedAt: item.respondedAt,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
};

const notify = (recipient, data) =>
  recipient
    ? createForUser(recipient, null, data).catch((error) =>
        console.error("Counseling notification failed:", error.message)
      )
    : null;

// ========================================
// STUDENT: CREATE A COUNSELING REQUEST
// ========================================

exports.createRequest = async (req, res) => {
  try {
    const topic = String(req.body.topic || "").trim();
    const preference = req.body.preference || "In person";
    const urgency = req.body.urgency || "Normal";

    if (topic.length < 3 || topic.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Please describe the topic in 3 to 100 characters.",
      });
    }

    if (!PREFERENCES.includes(preference) || !URGENCIES.includes(urgency)) {
      return res.status(400).json({
        success: false,
        message: "Invalid meeting preference or urgency.",
      });
    }

    const student = await User.findById(req.user._id).populate(
      "assignedMentor",
      "fullName email role isActive"
    );

    const openCount = await CounselingRequest.countDocuments({
      student: req.user._id,
      status: { $in: ["Pending", "Accepted", "Scheduled"] },
    });

    if (openCount >= 5) {
      return res.status(429).json({
        success: false,
        message: "You already have 5 open counseling requests. Please wait for a response.",
      });
    }

    const request = await CounselingRequest.create({
      student: req.user._id,
      mentor: student?.assignedMentor?._id || null,
      topic,
      preference,
      urgency,
    });

    const message = `${student.fullName} requested a counseling conversation (${preference}${urgency !== "Normal" ? `, ${urgency.toLowerCase()}` : ""}).`;

    if (student.assignedMentor) {
      notify(student.assignedMentor, {
        title: "New counseling request",
        message,
        type: "counseling",
        link: "/mentor/counseling",
      });
    }

    if (urgency === "Urgent" || !student.assignedMentor) {
      const admins = await User.find({ role: "admin", isActive: true });
      admins.forEach((admin) =>
        notify(admin, {
          title: "New counseling request",
          message,
          type: "counseling",
          link: "/admin/counseling",
        })
      );
    }

    const saved = await populate(CounselingRequest.findById(request._id));

    return res.status(201).json({
      success: true,
      message: "Counseling request submitted.",
      request: formatRequest(saved),
    });
  } catch (error) {
    console.error("Create counseling request error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to submit the counseling request.",
    });
  }
};

// ========================================
// LIST REQUESTS VISIBLE TO THE CURRENT USER
// Students see their own, mentors see their mentees', admins see all.
// ========================================

exports.getRequests = async (req, res) => {
  try {
    const filter = {};

    if (req.user.role === "mentee") {
      filter.student = req.user._id;
    } else if (req.user.role === "mentor") {
      const mentees = await User.find({ assignedMentor: req.user._id }).select("_id");
      filter.$or = [
        { mentor: req.user._id },
        { student: { $in: mentees.map((mentee) => mentee._id) } },
      ];
    }

    if (req.query.status && STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const requests = await populate(
      CounselingRequest.find(filter).sort({ createdAt: -1 }).limit(500)
    );

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests: requests.map(formatRequest),
    });
  } catch (error) {
    console.error("Get counseling requests error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load counseling requests.",
    });
  }
};

// ========================================
// UPDATE A REQUEST
// Students may only cancel their own pending request.
// Mentors (for their mentees) and admins may respond.
// ========================================

exports.updateRequest = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid request ID." });
    }

    const request = await CounselingRequest.findById(id);

    if (!request) {
      return res.status(404).json({ success: false, message: "Counseling request not found." });
    }

    const status = req.body.status;

    if (!STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status." });
    }

    if (req.user.role === "mentee") {
      if (String(request.student) !== String(req.user._id)) {
        return res.status(403).json({ success: false, message: "You cannot change this request." });
      }
      if (status !== "Cancelled" || !["Pending", "Accepted", "Scheduled"].includes(request.status)) {
        return res.status(400).json({ success: false, message: "You can only cancel an open request." });
      }
    } else if (req.user.role === "mentor") {
      const student = await User.findById(request.student).select("assignedMentor");
      const isTheirs =
        String(request.mentor || "") === String(req.user._id) ||
        String(student?.assignedMentor || "") === String(req.user._id);
      if (!isTheirs) {
        return res.status(403).json({ success: false, message: "This request belongs to another mentor." });
      }
    }

    request.status = status;

    if (req.body.scheduledFor !== undefined) {
      request.scheduledFor = String(req.body.scheduledFor || "").trim().slice(0, 100);
    }

    if (req.body.response !== undefined) {
      request.response = String(req.body.response || "").trim().slice(0, 1000);
    }

    if (req.user.role !== "mentee") {
      request.respondedBy = req.user._id;
      request.respondedAt = new Date();
    }

    await request.save();

    if (req.user.role !== "mentee") {
      const student = await User.findById(request.student);
      notify(student, {
        title: `Counseling request ${status.toLowerCase()}`,
        message: `${request.topic}${request.scheduledFor ? `, ${request.scheduledFor}` : ""}${request.response ? `. ${request.response}` : ""}`,
        type: status === "Declined" ? "alert" : "counseling",
        link: "/mentee/counseling",
      });
    }

    const saved = await populate(CounselingRequest.findById(request._id));

    return res.status(200).json({
      success: true,
      message: `Counseling request marked ${status.toLowerCase()}.`,
      request: formatRequest(saved),
    });
  } catch (error) {
    console.error("Update counseling request error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update the counseling request.",
    });
  }
};

exports.formatRequest = formatRequest;
