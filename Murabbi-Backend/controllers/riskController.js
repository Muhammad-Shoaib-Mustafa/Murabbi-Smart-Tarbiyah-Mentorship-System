const mongoose = require("mongoose");
const RiskSignal = require("../models/RiskSignal");
const User = require("../models/User");
const ChatMessage = require("../models/ChatMessage");
const { raiseRiskSignal, severityOf } = require("../services/riskSignals");
const { createForUser } = require("./notificationController");

const CONCERN_CATEGORIES = [
  "Wellbeing",
  "Harassment or bullying",
  "Academic pressure",
  "AI response concern",
  "Safety",
  "Other",
];

const formatSignal = (signal) => {
  const item = signal.toObject ? signal.toObject() : signal;
  return {
    id: String(item._id),
    studentId: item.student?._id ? String(item.student._id) : String(item.student || ""),
    studentEmail: item.student?.email || "",
    studentName: item.student?.fullName || "",
    studentDepartment: item.student?.department || "",
    level: item.level,
    severity: severityOf(item.level),
    source: item.source,
    reason: item.reason || "",
    details: item.details || "",
    acknowledged: Boolean(item.acknowledged),
    acknowledgedAt: item.acknowledgedAt,
    escalated: Boolean(item.escalated),
    escalatedAt: item.escalatedAt,
    followUpNote: item.followUpNote || "",
    at: item.createdAt,
    createdAt: item.createdAt,
  };
};

// Students the current user may see risk signals for.
const visibleStudentFilter = async (user) => {
  if (user.role === "admin") return {};
  if (user.role === "mentor") {
    const mentees = await User.find({ assignedMentor: user._id }).select("_id");
    return { student: { $in: mentees.map((mentee) => mentee._id) } };
  }
  return { student: user._id };
};

const findVisibleSignal = async (id, user) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return RiskSignal.findOne({ _id: id, ...(await visibleStudentFilter(user)) });
};

// ========================================
// LIST RISK SIGNALS (mentor / admin)
// ?days=30 window, ?open=true hides acknowledged alerts,
// ?severity=High|Medium, ?source=chat|inactivity|login|attendance|concern,
// ?escalated=true
// ========================================

exports.getSignals = async (req, res) => {
  try {
    const filter = await visibleStudentFilter(req.user);
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 365);
    filter.createdAt = { $gte: new Date(Date.now() - days * 86400000) };

    if (req.query.open === "true") filter.acknowledged = false;
    if (req.query.escalated === "true") filter.escalated = true;
    if (req.query.severity === "High") filter.level = "distress";
    if (req.query.severity === "Medium") filter.level = { $in: ["stress", "inactivity"] };
    if (["chat", "inactivity", "login", "attendance", "concern", "manual"].includes(req.query.source)) {
      filter.source = req.query.source;
    }

    const signals = await RiskSignal.find(filter)
      .populate("student", "fullName email department")
      .sort({ createdAt: -1 })
      .limit(1000);

    return res.status(200).json({
      success: true,
      count: signals.length,
      signals: signals.map((signal) => formatSignal(signal)),
    });
  } catch (error) {
    console.error("Get risk signals error:", error);
    return res.status(500).json({ success: false, message: "Unable to load risk alerts." });
  }
};

// ========================================
// ACKNOWLEDGE A RISK SIGNAL (mentor / admin), with an optional follow-up note
// ========================================

exports.acknowledgeSignal = async (req, res) => {
  try {
    const signal = await findVisibleSignal(req.params.id, req.user);
    if (!signal) {
      return res.status(404).json({ success: false, message: "Risk alert not found." });
    }

    signal.acknowledged = true;
    signal.acknowledgedBy = req.user._id;
    signal.acknowledgedAt = new Date();
    if (req.body?.note !== undefined) {
      signal.followUpNote = String(req.body.note || "").trim().slice(0, 1000);
    }
    await signal.save();
    await signal.populate("student", "fullName email department");

    return res.status(200).json({
      success: true,
      message: "Risk alert acknowledged.",
      signal: formatSignal(signal),
    });
  } catch (error) {
    console.error("Acknowledge risk signal error:", error);
    return res.status(500).json({ success: false, message: "Unable to update the risk alert." });
  }
};

// ========================================
// ESCALATE A RISK SIGNAL TO ADMINISTRATORS (mentor)
// ========================================

exports.escalateSignal = async (req, res) => {
  try {
    const signal = await findVisibleSignal(req.params.id, req.user);
    if (!signal) {
      return res.status(404).json({ success: false, message: "Risk alert not found." });
    }
    if (signal.escalated) {
      return res.status(400).json({ success: false, message: "This alert has already been escalated." });
    }

    signal.escalated = true;
    signal.escalatedBy = req.user._id;
    signal.escalatedAt = new Date();
    if (req.body?.note !== undefined) {
      signal.followUpNote = String(req.body.note || "").trim().slice(0, 1000);
    }
    await signal.save();
    await signal.populate("student", "fullName email department");

    const admins = await User.find({ role: "admin", isActive: true }).select("_id fullName email role");
    await Promise.all(
      admins.map((admin) =>
        createForUser(admin, req.user, {
          title: "Risk alert escalated",
          message: `${req.user.fullName} escalated a ${severityOf(signal.level).toLowerCase()} risk alert for ${signal.student?.fullName || "a student"}.`,
          type: "risk-alert",
          link: "/admin/risk-alerts",
          channels: ["inapp", "email"],
        }).catch((error) => console.error("Escalation notification failed:", error.message))
      )
    );

    return res.status(200).json({
      success: true,
      message: "Alert escalated to the administrators.",
      signal: formatSignal(signal),
    });
  } catch (error) {
    console.error("Escalate risk signal error:", error);
    return res.status(500).json({ success: false, message: "Unable to escalate the risk alert." });
  }
};

// ========================================
// REPORT A CONCERN (student)
// ========================================

exports.reportConcern = async (req, res) => {
  try {
    const category = CONCERN_CATEGORIES.includes(req.body?.category) ? req.body.category : "Other";
    const details = String(req.body?.details || "").trim();
    const urgent = req.body?.urgent === true;

    if (details.length < 5) {
      return res.status(400).json({ success: false, message: "Please describe the concern in a few words." });
    }

    const signal = await raiseRiskSignal({
      studentId: req.user._id,
      level: urgent ? "distress" : "stress",
      source: "concern",
      reason: category,
      details,
    });

    if (!signal) {
      return res.status(400).json({ success: false, message: "Only students can report a concern." });
    }

    return res.status(201).json({
      success: true,
      message: "Your concern was sent to your mentor and the administrators.",
      concern: {
        id: String(signal._id),
        category,
        urgent,
        acknowledged: false,
        at: signal.createdAt,
      },
    });
  } catch (error) {
    console.error("Report concern error:", error);
    return res.status(500).json({ success: false, message: "Unable to send your concern." });
  }
};

// Student: own reported concerns and their status.
exports.getMyConcerns = async (req, res) => {
  try {
    const rows = await RiskSignal.find({ student: req.user._id, source: "concern" })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return res.json({
      success: true,
      concerns: rows.map((row) => ({
        id: String(row._id),
        category: row.reason,
        details: row.details,
        urgent: row.level === "distress",
        acknowledged: Boolean(row.acknowledged),
        followUpNote: row.followUpNote || "",
        at: row.createdAt,
      })),
    });
  } catch (error) {
    console.error("Get concerns error:", error);
    return res.status(500).json({ success: false, message: "Unable to load your concerns." });
  }
};

// ========================================
// SENTIMENT SUMMARY PER STUDENT (mentor / admin)
// Counts the sentiment levels of the student's AI chat messages and their
// alerts. Only counts are returned, never chat text.
// ========================================

exports.getSentimentSummary = async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 365);
    const since = new Date(Date.now() - days * 86400000);

    const studentFilter = req.user.role === "admin"
      ? { role: "mentee" }
      : { role: "mentee", assignedMentor: req.user._id };
    const students = await User.find(studentFilter)
      .select("_id fullName email department lastLoginAt")
      .lean();
    const ids = students.map((student) => student._id);

    const [moods, alerts] = await Promise.all([
      ChatMessage.aggregate([
        { $match: { user: { $in: ids }, sender: "user", createdAt: { $gte: since } } },
        { $group: { _id: { user: "$user", level: "$sentimentLevel" }, count: { $sum: 1 } } },
      ]),
      RiskSignal.aggregate([
        { $match: { student: { $in: ids }, createdAt: { $gte: since } } },
        {
          $group: {
            _id: "$student",
            total: { $sum: 1 },
            open: { $sum: { $cond: ["$acknowledged", 0, 1] } },
            high: { $sum: { $cond: [{ $eq: ["$level", "distress"] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const moodByStudent = new Map();
    moods.forEach((row) => {
      const key = String(row._id.user);
      const entry = moodByStudent.get(key) || {};
      entry[row._id.level || "neutral"] = row.count;
      moodByStudent.set(key, entry);
    });
    const alertsByStudent = new Map(alerts.map((row) => [String(row._id), row]));

    const summary = students.map((student) => {
      const mood = moodByStudent.get(String(student._id)) || {};
      const alert = alertsByStudent.get(String(student._id)) || { total: 0, open: 0, high: 0 };
      const messages = Object.values(mood).reduce((sum, count) => sum + count, 0);
      const negative = (mood.stress || 0) + (mood.distress || 0);
      let trend = "Stable";
      if (messages === 0) trend = "No chats";
      else if (negative / messages >= 0.5) trend = "Declining";
      else if ((mood.positive || 0) > negative) trend = "Positive";
      return {
        studentId: String(student._id),
        studentName: student.fullName,
        studentEmail: student.email,
        department: student.department || "",
        lastLoginAt: student.lastLoginAt || null,
        messages,
        positive: mood.positive || 0,
        neutral: mood.neutral || 0,
        stress: mood.stress || 0,
        distress: mood.distress || 0,
        trend,
        alerts: alert.total,
        openAlerts: alert.open,
        riskLevel: alert.high > 0 ? "High" : alert.open > 0 || negative > 0 ? "Medium" : "Low",
      };
    });

    return res.json({ success: true, days, summary });
  } catch (error) {
    console.error("Sentiment summary error:", error);
    return res.status(500).json({ success: false, message: "Unable to load the sentiment summary." });
  }
};

exports.CONCERN_CATEGORIES = CONCERN_CATEGORIES;
exports.formatSignal = formatSignal;
