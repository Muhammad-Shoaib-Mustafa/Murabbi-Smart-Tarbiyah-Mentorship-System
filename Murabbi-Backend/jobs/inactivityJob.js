const cron = require("node-cron");
const User = require("../models/User");
const Goal = require("../models/Goal");
const MentorSession = require("../models/MentorSession");
const RiskSignal = require("../models/RiskSignal");
const { raiseRiskSignal } = require("../services/riskSignals");

const DAY = 24 * 60 * 60 * 1000;
const INACTIVE_AFTER_DAYS = Number(process.env.INACTIVITY_DAYS || 14);

let started = false;

/**
 * Flags students who have not created or updated a goal and have had no
 * mentor session for INACTIVE_AFTER_DAYS days. Each student is flagged at
 * most once a week. Returns the number of new alerts raised.
 */
async function checkInactiveStudents(now = new Date()) {
  const cutoff = new Date(now.getTime() - INACTIVE_AFTER_DAYS * DAY);
  const weekAgo = new Date(now.getTime() - 7 * DAY);

  const students = await User.find({
    role: "mentee",
    isActive: true,
    createdAt: { $lte: cutoff },
  }).select("_id");

  let raised = 0;

  for (const student of students) {
    const [recentGoal, recentSession, recentAlert] = await Promise.all([
      Goal.exists({ owner: student._id, updatedAt: { $gte: cutoff } }),
      MentorSession.exists({
        mentee: student._id,
        $or: [{ updatedAt: { $gte: cutoff } }, { startAt: { $gte: cutoff } }],
      }),
      RiskSignal.exists({
        student: student._id,
        level: "inactivity",
        createdAt: { $gte: weekAgo },
      }),
    ]);

    if (recentGoal || recentSession || recentAlert) continue;

    const signal = await raiseRiskSignal({
      studentId: student._id,
      level: "inactivity",
      source: "inactivity",
      reason: `No goal updates or sessions in ${INACTIVE_AFTER_DAYS} days`,
    });

    if (signal) raised += 1;
  }

  return raised;
}

function startInactivityJob() {
  if (started) return;
  started = true;

  // Every day at 09:00 in the configured timezone.
  cron.schedule(
    "0 9 * * *",
    async () => {
      try {
        const raised = await checkInactiveStudents();
        if (raised) console.log(`[Murabbi] Inactivity alerts raised: ${raised}`);
      } catch (error) {
        console.error("[Murabbi] Inactivity job failed:", error.message);
      }
    },
    { timezone: process.env.APP_TIMEZONE || "Asia/Karachi" }
  );

  console.log("[Murabbi] Inactivity risk scheduler started.");
}

module.exports = { startInactivityJob, checkInactiveStudents };
