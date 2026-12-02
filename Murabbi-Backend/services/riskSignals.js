const RiskSignal = require("../models/RiskSignal");
const User = require("../models/User");
const { createForUser } = require("../controllers/notificationController");

// Do not raise more than one alert of the same level for the same student
// inside this window, so mentors are not flooded during a single chat.
const DEDUPE_WINDOW_MS = 6 * 60 * 60 * 1000;

const LABELS = {
  distress: "urgent wellbeing concern",
  stress: "signs of stress",
  inactivity: "a period of inactivity",
};

// Severity shown to staff: High for crisis language, Medium for the rest.
const severityOf = (level) => (level === "distress" ? "High" : "Medium");

/**
 * Records a risk signal for a student and notifies their mentor (and admins
 * for distress). Returns the created signal, or null when deduplicated.
 */
const raiseRiskSignal = async ({ studentId, level, source = "chat", reason = "", details = "" }) => {
  const student = await User.findById(studentId).populate(
    "assignedMentor",
    "fullName email role isActive"
  );

  if (!student || student.role !== "mentee") return null;

  // Concerns are always recorded; automatic signals are deduplicated.
  if (source !== "concern") {
    const recent = await RiskSignal.findOne({
      student: student._id,
      level,
      source,
      createdAt: { $gte: new Date(Date.now() - DEDUPE_WINDOW_MS) },
    });

    if (recent) return null;
  }

  const signal = await RiskSignal.create({
    student: student._id,
    level,
    source,
    reason: String(reason || "").slice(0, 300),
    details: source === "concern" ? String(details || "").slice(0, 1500) : "",
  });

  const title =
    source === "concern"
      ? "A student reported a concern"
      : level === "distress"
        ? "Urgent: student may need support"
        : "Student risk alert";
  const message =
    source === "concern"
      ? `${student.fullName} reported a concern (${reason || "general"}). Please review it in Risk Alerts.`
      : `${student.fullName} is showing ${LABELS[level] || "a risk signal"}. Please check in with them soon.`;

  const recipients = [];
  if (student.assignedMentor && student.assignedMentor.isActive !== false) {
    recipients.push(student.assignedMentor);
  }
  if (level === "distress" || source === "concern" || !student.assignedMentor) {
    const admins = await User.find({ role: "admin", isActive: true }).select(
      "_id fullName email role"
    );
    recipients.push(...admins);
  }

  await Promise.all(
    recipients.map((recipient) =>
      createForUser(recipient, null, {
        title,
        message,
        type: "risk-alert",
        link: recipient.role === "admin" ? "/admin/risk-alerts" : "/mentor/risk-alerts",
        channels: level === "distress" ? ["inapp", "email"] : ["inapp"],
      }).catch((error) =>
        console.error("Risk alert notification failed:", error.message)
      )
    )
  );

  return signal;
};

module.exports = { raiseRiskSignal, severityOf, DEDUPE_WINDOW_MS };
