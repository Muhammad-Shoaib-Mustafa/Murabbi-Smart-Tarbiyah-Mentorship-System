const cron = require("node-cron");
const User = require("../models/User");
const Goal = require("../models/Goal");
const MentorSession = require("../models/MentorSession");
const RiskSignal = require("../models/RiskSignal");
const { raiseRiskSignal } = require("../services/riskSignals");
const { getSettings } = require("../services/systemSettings");

const DAY = 24 * 60 * 60 * 1000;

let started = false;

// Was an alert from this source raised for the student in the last week?
const alertedRecently = (studentId, source, since) =>
  RiskSignal.exists({ student: studentId, source, createdAt: { $gte: since } });

/**
 * Runs the automatic wellbeing checks for every active student:
 * - no goal updates or sessions for `inactivityDays` days (source "inactivity")
 * - no sign-in for `loginInactivityDays` days (source "login")
 * - two or more missed or cancelled sessions in the last 30 days (source "attendance")
 * Each kind of alert is raised at most once a week per student.
 * Returns the number of new alerts raised.
 */
async function checkInactiveStudents(now = new Date()) {
  const settings = await getSettings();
  const inactivityDays = Number(process.env.INACTIVITY_DAYS || settings.inactivityDays || 14);
  const loginDays = Number(settings.loginInactivityDays || 21);
  const cutoff = new Date(now.getTime() - inactivityDays * DAY);
  const loginCutoff = new Date(now.getTime() - loginDays * DAY);
  const monthAgo = new Date(now.getTime() - 30 * DAY);
  const weekAgo = new Date(now.getTime() - 7 * DAY);
  const twoDaysAgo = new Date(now.getTime() - 2 * DAY);

  const students = await User.find({ role: "mentee", isActive: true })
    .select("_id createdAt lastLoginAt");

  let raised = 0;
  const raise = async (studentId, source, reason) => {
    const signal = await raiseRiskSignal({ studentId, level: "inactivity", source, reason });
    if (signal) raised += 1;
  };

  for (const student of students) {
    // 1. Goal and session activity
    if (student.createdAt <= cutoff) {
      const [recentGoal, recentSession, recentAlert] = await Promise.all([
        Goal.exists({ owner: student._id, updatedAt: { $gte: cutoff } }),
        MentorSession.exists({
          mentee: student._id,
          $or: [{ updatedAt: { $gte: cutoff } }, { startAt: { $gte: cutoff } }],
        }),
        alertedRecently(student._id, "inactivity", weekAgo),
      ]);
      if (!recentGoal && !recentSession && !recentAlert) {
        await raise(student._id, "inactivity", `No goal updates or sessions in ${inactivityDays} days`);
      }
    }

    // 2. Login frequency
    const lastSeen = student.lastLoginAt || student.createdAt;
    if (lastSeen <= loginCutoff && !(await alertedRecently(student._id, "login", weekAgo))) {
      await raise(student._id, "login", `Has not signed in for ${loginDays} days`);
    }

    // 3. Session attendance: cancelled sessions, or confirmed sessions that
    // ended more than two days ago and were never completed.
    const missed = await MentorSession.countDocuments({
      mentee: student._id,
      startAt: { $gte: monthAgo, $lte: now },
      $or: [
        { status: "cancelled" },
        { status: "confirmed", endAt: { $lte: twoDaysAgo } },
      ],
    });
    if (missed >= 2 && !(await alertedRecently(student._id, "attendance", weekAgo))) {
      await raise(student._id, "attendance", `${missed} missed or cancelled sessions in the last 30 days`);
    }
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
