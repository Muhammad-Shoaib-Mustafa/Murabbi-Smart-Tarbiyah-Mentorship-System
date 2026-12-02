const mongoose = require("mongoose");
const RiskSignal = require("../models/RiskSignal");
const User = require("../models/User");

const formatSignal = (signal) => {
  const item = signal.toObject ? signal.toObject() : signal;
  return {
    id: String(item._id),
    studentId: item.student?._id ? String(item.student._id) : String(item.student || ""),
    studentEmail: item.student?.email || "",
    studentName: item.student?.fullName || "",
    level: item.level,
    source: item.source,
    reason: item.reason || "",
    acknowledged: Boolean(item.acknowledged),
    acknowledgedAt: item.acknowledgedAt,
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

// ========================================
// LIST RISK SIGNALS
// ?days=14 limits the window, ?open=true hides acknowledged alerts
// ========================================

exports.getSignals = async (req, res) => {
  try {
    const filter = await visibleStudentFilter(req.user);
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 365);
    filter.createdAt = { $gte: new Date(Date.now() - days * 86400000) };

    if (req.query.open === "true") filter.acknowledged = false;

    const signals = await RiskSignal.find(filter)
      .populate("student", "fullName email")
      .sort({ createdAt: -1 })
      .limit(1000);

    return res.status(200).json({
      success: true,
      count: signals.length,
      signals: signals.map(formatSignal),
    });
  } catch (error) {
    console.error("Get risk signals error:", error);
    return res.status(500).json({ success: false, message: "Unable to load risk alerts." });
  }
};

// ========================================
// ACKNOWLEDGE A RISK SIGNAL (mentor / admin)
// ========================================

exports.acknowledgeSignal = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid alert ID." });
    }

    const filter = { _id: id, ...(await visibleStudentFilter(req.user)) };
    const signal = await RiskSignal.findOneAndUpdate(
      filter,
      { $set: { acknowledged: true, acknowledgedBy: req.user._id, acknowledgedAt: new Date() } },
      { new: true }
    ).populate("student", "fullName email");

    if (!signal) {
      return res.status(404).json({ success: false, message: "Risk alert not found." });
    }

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

exports.formatSignal = formatSignal;
