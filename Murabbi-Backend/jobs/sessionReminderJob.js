const cron = require("node-cron");
const MentorSession = require("../models/MentorSession");

const HOUR = 60 * 60 * 1000;
let started = false;

/**
 * Sends a reminder to the mentor and mentee of every confirmed session that
 * starts within the next 24 hours and has not been reminded yet.
 * Returns the number of sessions reminded.
 */
async function sendSessionReminders(now = new Date()) {
  const { createForUser } = require("../controllers/notificationController");

  const sessions = await MentorSession.find({
    status: "confirmed",
    reminderSentAt: null,
    startAt: { $gt: now, $lte: new Date(now.getTime() + 24 * HOUR) },
  })
    .populate("mentee", "_id fullName email role")
    .populate("mentor", "_id fullName email role");

  let reminded = 0;

  for (const session of sessions) {
    const when = new Date(session.startAt).toLocaleString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: process.env.APP_TIMEZONE || "Asia/Karachi",
    });

    const pairs = [
      [session.mentee, session.mentor, "/mentee/sessions"],
      [session.mentor, session.mentee, "/mentor/schedule"],
    ];

    await Promise.all(
      pairs
        .filter(([recipient]) => recipient)
        .map(([recipient, other, link]) =>
          createForUser(recipient, null, {
            title: "Session reminder",
            message: `Reminder: your session "${session.topic}" with ${other?.fullName || "your mentor"} is on ${when}.`,
            type: "session",
            link,
            channels: ["inapp", "email"],
          }).catch((error) => console.error("Session reminder failed:", error.message))
        )
    );

    session.reminderSentAt = now;
    await session.save();
    reminded += 1;
  }

  return reminded;
}

function startSessionReminderJob() {
  if (started) return;
  started = true;

  // Every 30 minutes.
  cron.schedule(
    "*/30 * * * *",
    async () => {
      try {
        const count = await sendSessionReminders();
        if (count) console.log(`[Murabbi] Session reminders sent: ${count}`);
      } catch (error) {
        console.error("[Murabbi] Session reminder job failed:", error.message);
      }
    },
    { timezone: process.env.APP_TIMEZONE || "Asia/Karachi" }
  );

  console.log("[Murabbi] Session reminder scheduler started.");
}

module.exports = { startSessionReminderJob, sendSessionReminders };
